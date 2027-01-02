#!/usr/bin/env node
// Procura nas linhas ADICIONADAS de um diff coisas que não deveriam subir.
// Sem opção, olha tudo que ainda não tem commit, inclusive os arquivos novos.
// Um comentário "varrer-diff: ignorar" tira a linha da contagem, mas ela continua listada.
// Uso: node varrer-diff.mjs [--staged | --base <branch> | --stdin]
// Saída: 0 = nada grave (pode ter avisos), 1 = achou algo grave, 2 = erro ao rodar.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const JS = /\.(?:[cm]?[jt]sx?|vue|svelte|astro)$/i;
const PY = /\.pyw?$/i;
const TESTE = /(?:^|\/)(?:tests?|__tests__|e2e|spec)\/|[._-](?:test|spec|cy)\.[^/]+$/i;

// Texto entre aspas que abre e fecha na mesma linha. Aspas sem par ficam como estão.
const ENTRE_ASPAS = /(["'`])(?:\\.|(?!\1)[^\\])*\1/g;

// A marca só vale no começo de um comentário: // # /* <!-- --
const IGNORAR = /(?:\/\/|#|\/\*|<!--|--)\s*varrer-diff:\s*ignorar(?![\w-])/;

// .env, .env.local, .env.production... Os modelos, como .env.example, são feitos para subir.
const ENV = /(?:^|\/)\.env(?:\.[^/]*)?$/i;
const MODELO_ENV = /\.(?:example|sample|template|dist|exemplo|modelo)$/i;
const ehEnv = (arquivo) => ENV.test(arquivo) && !MODELO_ENV.test(arquivo);
const achadoEnv = (arquivo) => ({ nivel: "GRAVE", nome: "arquivo .env no Git", arquivo, linha: 1 });
const temMarca = (conteudo) => IGNORAR.test(conteudo.replace(ENTRE_ASPAS, "$1$1"));

// arquivo: o caminho precisa casar com todos os padrões.
// semTexto: a regra ignora o que está entre aspas.
const REGRAS = [
  { nivel: "GRAVE", nome: "marcador de conflito", re: /^(?:<{7} |>{7} |\|{7} )/ },
  { nivel: "GRAVE", nome: "chave privada", re: /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/ },
  {
    nivel: "GRAVE",
    nome: "possível segredo",
    re: /\b(?:AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36,}|github_pat_\w{50,}|sk_live_[A-Za-z0-9]{16,}|xox[abprs]-[A-Za-z0-9-]{20,})/,
  },
  {
    nivel: "GRAVE",
    nome: "debugger esquecido",
    // Pula o que está em comentário. Antes dele só vale o que termina um comando ou abre outro: ; { } ) else case
    re: /^(?!\s*\*)(?:\/\*.*?\*\/|(?!\/[/*]).)*debugger(?<=(?:^|[;{})]|\*\/|\belse\s|\b(?:case\s.*|default\s*):)\s*debugger)\s*(?:$|[;}]|\/[/*])/,
    arquivo: [JS],
    semTexto: true,
  },
  {
    nivel: "GRAVE",
    nome: "breakpoint esquecido",
    // Antes da chamada não pode haver "#" (comentário), ponto (método de outro objeto) nem "def".
    re: /^[^#]*(?<![\w.])(?<!def )(?:breakpoint|i?pdb\.set_trace)\s*\(\s*\)/,
    arquivo: [PY],
    semTexto: true,
  },
  {
    nivel: "GRAVE",
    nome: "teste com .only",
    // Inclui as formas compostas: test.describe.serial.only( e it.only.each(
    re: /\b(?:describe|it|test|context)(?:\.(?:describe|concurrent|sequential|serial|parallel))*\.only(?:\.(?:each|failing|concurrent|sequential))*\s*[(`]/,
    arquivo: [TESTE],
    semTexto: true,
  },
  {
    nivel: "GRAVE",
    nome: "teste com fit ou fdescribe",
    // "fit" também é palavra comum: só vale com um texto logo depois do parêntese, ou com a linha acabando nele.
    re: /(?<![\w$.])(?:fdescribe\s*\(|fit(?:\.failing)?\s*\(\s*(?:["'`]|$)|(?:fdescribe|fit)(?:\.failing)?\.each\s*[(`])/,
    arquivo: [TESTE, JS],
    semTexto: true,
  },
  { nivel: "AVISO", nome: "console.log", re: /^(?!\s*(?:\/\/|\*)).*\bconsole\.(?:log|debug)\s*\(/, arquivo: [JS] },
  { nivel: "AVISO", nome: "print", re: /^\s*print\s*\((?!.*\bfile\s*=)/, arquivo: [PY] },
  { nivel: "AVISO", nome: "pendência no código", re: /(?:\/\/|#|\/\*|<!--|--)\s*(?:TODO|FIXME|XXX|HACK)\b/ },
];

// Nomes com acento ou espaço chegam entre aspas quando core.quotePath está ligado.
function lerCaminho(bruto, prefixo = /^b\//) {
  let c = bruto.replace(/\t$/, "");
  if (c.startsWith('"') && c.endsWith('"')) {
    const simples = { n: 10, t: 9, r: 13, '"': 34, "\\": 92 };
    const bytes = [];
    const partes = c.slice(1, -1).match(/\\[0-7]{3}|\\.|[^\\]+/g) ?? [];
    for (const p of partes) {
      if (/^\\[0-7]{3}$/.test(p)) bytes.push(parseInt(p.slice(1), 8));
      else if (p[0] === "\\") bytes.push(simples[p[1]] ?? p.charCodeAt(1));
      else bytes.push(...Buffer.from(p));
    }
    c = Buffer.from(bytes).toString("utf8");
  }
  return c.replace(prefixo, "");
}

function varrerLinha(conteudo, arquivo, linha) {
  const achados = [];
  const semAspas = conteudo.replace(ENTRE_ASPAS, "$1$1");
  const ignorada = temMarca(conteudo);
  for (const r of REGRAS) {
    if (r.arquivo && !r.arquivo.every((re) => re.test(arquivo))) continue;
    const alvo = r.semTexto ? semAspas : conteudo;
    if (r.re.test(alvo)) achados.push({ nivel: ignorada ? "IGNORADO" : r.nivel, nome: r.nome, arquivo, linha });
  }
  return achados;
}

export function varrer(diff) {
  const achados = [];
  let arquivo = "";
  let linha = 0;
  // Linhas que ainda faltam no trecho atual. Sem isso, uma linha de código
  // adicionada como "++ x" seria confundida com o cabeçalho "+++ arquivo".
  let faltaAntiga = 0;
  let faltaNova = 0;
  let criado = false;
  let origem = "";
  // Achado do .env atual: a marca na primeira linha do arquivo vale para ele.
  let env;

  for (const bruta of diff.split("\n")) {
    const texto = bruta.replace(/\r$/, "");
    if (faltaAntiga <= 0 && faltaNova <= 0) {
      if (texto.startsWith("diff --git ")) env = undefined;
      if (texto.startsWith("--- ")) criado = texto === "--- /dev/null";
      if (texto.startsWith("+++ ")) {
        arquivo = lerCaminho(texto.slice(4));
        env = criado && ehEnv(arquivo) ? achadoEnv(arquivo) : undefined;
        if (env) achados.push(env);
      }
      // Arquivo binário ou só renomeado não tem a linha "+++".
      const binario = /^Binary files \/dev\/null and (.+) differ$/.exec(texto);
      if (binario && ehEnv(lerCaminho(binario[1]))) achados.push(achadoEnv(lerCaminho(binario[1])));
      const de = /^(?:rename|copy) from (.+)$/.exec(texto);
      if (de) origem = lerCaminho(de[1], "");
      const para = /^(?:rename|copy) to (.+)$/.exec(texto);
      if (para && !ehEnv(origem) && ehEnv(lerCaminho(para[1], ""))) achados.push(achadoEnv(lerCaminho(para[1], "")));
      const trecho = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(texto);
      if (trecho) {
        faltaAntiga = Number(trecho[1] ?? 1);
        linha = Number(trecho[2]);
        faltaNova = Number(trecho[3] ?? 1);
      }
      continue;
    }
    if (texto.startsWith("\\")) continue; // "\ No newline at end of file"
    if (texto.startsWith("-")) {
      faltaAntiga--;
      continue;
    }
    if (texto.startsWith("+")) {
      if (env && linha === 1 && temMarca(texto.slice(1))) env.nivel = "IGNORADO";
      achados.push(...varrerLinha(texto.slice(1), arquivo, linha));
    } else {
      faltaAntiga--;
    }
    faltaNova--;
    linha++;
  }
  return achados;
}

function rodarGit(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
}

// O git diff não mostra arquivo que nunca passou por git add.
function varrerNovos() {
  // A partir da raiz, para ver o repositório todo e dar o mesmo caminho que o diff.
  const raiz = rodarGit(["rev-parse", "--show-toplevel"]).replace(/\r?\n$/, "");
  const achados = [];
  for (const arquivo of rodarGit(["ls-files", "--others", "--exclude-standard", "-z"], raiz).split("\0")) {
    if (!arquivo) continue;
    const caminho = path.join(raiz, arquivo);
    // Pula link e pasta de outro repositório.
    if (!fs.lstatSync(caminho).isFile()) continue;
    const bytes = fs.readFileSync(caminho);
    const linhas = bytes.toString("utf8").split("\n");
    // Antes do teste de binário: um .env em UTF-16 também guarda segredo.
    if (ehEnv(arquivo) && bytes.length) {
      const env = achadoEnv(arquivo);
      if (temMarca(linhas[0])) env.nivel = "IGNORADO";
      achados.push(env);
    }
    // Mesmo critério do Git para arquivo binário.
    if (bytes.subarray(0, 8000).includes(0)) continue;
    linhas.forEach((l, i) => achados.push(...varrerLinha(l.replace(/\r$/, ""), arquivo, i + 1)));
  }
  return achados;
}

function obterDiff(args) {
  if (args.includes("--stdin")) return fs.readFileSync(0, "utf8");
  // Opções fixas: a configuração de diff de cada pessoa não pode mudar o formato.
  const git = ["diff", "--no-color", "--no-ext-diff", "--src-prefix=a/", "--dst-prefix=b/"];
  const i = args.indexOf("--base");
  if (i >= 0) {
    const base = args[i + 1];
    if (!base || base.startsWith("-")) throw new Error("faltou o nome da branch depois de --base");
    git.push(`${base}...HEAD`);
  } else {
    git.push(args.includes("--staged") ? "--staged" : "HEAD");
  }
  git.push("--");
  return rodarGit(git);
}

function principal() {
  let achados;
  try {
    const args = process.argv.slice(2);
    achados = varrer(obterDiff(args));
    if (!["--stdin", "--base", "--staged"].some((o) => args.includes(o))) achados.push(...varrerNovos());
  } catch (e) {
    console.error(`Não consegui ler o diff: ${(e.stderr || e.message).toString().trim()}`);
    return 2;
  }
  const ordem = ["GRAVE", "AVISO", "IGNORADO"];
  achados.sort((a, b) => ordem.indexOf(a.nivel) - ordem.indexOf(b.nivel));
  for (const a of achados) console.log(`${a.nivel} ${a.arquivo}:${a.linha} ${a.nome}`);
  const graves = achados.filter((a) => a.nivel === "GRAVE").length;
  const ignorados = achados.filter((a) => a.nivel === "IGNORADO").length;
  const resto = ignorados ? `, ${ignorados} ignorado(s)` : "";
  console.log(`${graves} grave(s), ${achados.length - graves - ignorados} aviso(s)${resto}.`);
  return graves ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) process.exitCode = principal();
