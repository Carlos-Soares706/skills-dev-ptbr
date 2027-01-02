import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { varrer } from "../skills/revisar-diff/scripts/varrer-diff.mjs";

const script = fileURLToPath(new URL("../skills/revisar-diff/scripts/varrer-diff.mjs", import.meta.url));
const diff = (arquivo, ...linhas) =>
  `diff --git a/${arquivo} b/${arquivo}\n--- a/${arquivo}\n+++ b/${arquivo}\n@@ -0,0 +1,${linhas.length} @@\n` +
  linhas.map((l) => `+${l}`).join("\n") + "\n";
const nomes = (...a) => varrer(diff(...a)).map((x) => x.nome);
// Montados em partes para o repositório não conter nada com cara de segredo.
const falsoAws = "AKIA" + "A1".repeat(8);
const falsoGithub = "gh" + "p_" + "a1".repeat(18);

test("acha cada tipo de problema", () => {
  assert.deepEqual(nomes("a.txt", "<".repeat(7) + " HEAD"), ["marcador de conflito"]);
  assert.deepEqual(nomes("a.pem", "-----BEGIN RSA " + "PRIVATE KEY-----"), ["chave privada"]);
  assert.deepEqual(nomes("a.ts", `const k = "${falsoAws}"`), ["possível segredo"]);
  assert.deepEqual(nomes("a.yml", `token: ${falsoGithub}`), ["possível segredo"]);
  assert.deepEqual(nomes("a.ts", "  debugger;"), ["debugger esquecido"]);
  assert.deepEqual(nomes("src/a.test.ts", "it.only('x', () => {})"), ["teste com .only"]);
  assert.deepEqual(nomes("a.tsx", "console.log(x)"), ["console.log"]);
  assert.deepEqual(nomes("a.py", "# TODO: tratar erro"), ["pendência no código"]);
});
test("não confunde código normal com problema", () => {
  assert.deepEqual(nomes("a.md", "Título", "=======", "use console.log(x)"), []);
  assert.deepEqual(nomes("a.ts", "// console.log(x)", "console.error(e)", "const debuggerAtivo = 1"), []);
  assert.deepEqual(nomes("a.ts", "const todo = lista", "form.only(campos)"), []);
});
test("não acusa .only escrito dentro de um texto entre aspas", () => {
  const acusados = (linha) => nomes("src/a.test.ts", linha);
  assert.deepEqual(acusados(`assert.equal(nomes("it.only('x', () => {})"), 1)`), []);
  assert.deepEqual(acusados("const s = 'test.only(';"), []);
  assert.deepEqual(acusados("const s = `describe.only(`;"), []);
  assert.deepEqual(acusados(String.raw`const s = "diz \"it.only(\" aqui";`), []);
  // O .only de verdade continua acusado, mesmo com aspas por perto.
  assert.deepEqual(acusados(`it.only("não usa it.only(", () => {})`), ["teste com .only"]);
  assert.deepEqual(acusados(`const s = "a"; it.only('b', f)`), ["teste com .only"]);
  assert.deepEqual(acusados(`it.only("don't", f)`), ["teste com .only"]);
  assert.deepEqual(acusados("it.only(`texto que continua na outra linha"), ["teste com .only"]);
});
test("reconhece as outras formas de rodar um teste só", () => {
  const formas = [
    "fdescribe('grupo', () => {",
    "  fit('caso', () => {})",
    "fit(",
    "fdescribe(Carrinho.name, () => {",
    "fit.each([[1, 2]])('soma %i', f)",
    "fdescribe.each`",
    "fit.failing('caso', f)",
    "it.only.each([1, 2])('caso %i', f)",
    "test.only.each`a | b`('caso', f)",
    "test.only.failing('caso', f)",
    "test.concurrent.only.each([1])('caso', f)",
    "test.describe.only('grupo', () => {",
    "test.describe.serial.only(() => {",
    "test.describe.parallel.only('grupo', () => {",
  ];
  for (const f of formas) assert.deepEqual(nomes("src/a.test.ts", f), [f.includes(".only") ? "teste com .only" : "teste com fit ou fdescribe"], f);
});
test("não confunde a palavra fit com teste", () => {
  const linhas = [
    "// small + medium fit (50 + 700 = 750); large is dropped.",
    "modelo.fit('dados', 10)",
    "const r = fit(50, 700)",
    "benefit('x')",
    "const s = \"fit('caso')\"",
  ];
  for (const l of linhas) assert.deepEqual(nomes("src/a.test.ts", l), [], l);
  assert.deepEqual(nomes("src/a.ts", "fit('contain')"), []);
  assert.deepEqual(nomes("tests/test_a.py", "fit('dados')"), []);
});
test("acha debugger com comentário no fim da linha", () => {
  for (const l of [
    "debugger; // tirar",
    "  debugger // tirar",
    "debugger;// eslint-disable-line no-debugger",
    "debugger; /* tirar */",
    "debugger /* continua na outra linha",
  ]) assert.deepEqual(nomes("src/a.ts", l), ["debugger esquecido"], l);
  const marcada = varrer(diff("src/a.ts", "debugger; // varrer-diff: ignorar"));
  assert.deepEqual(marcada.map((a) => a.nivel), ["IGNORADO"]);
  for (const l of ["// debugger; // tirar", "/* debugger; */", "debuggerAtivo // tirar", "debugger: true, // opção", "debugger = 1 // x", 'const s = "debugger; // tirar"']) {
    assert.deepEqual(nomes("src/a.ts", l), [], l);
  }
});
test("acha debugger junto com outro código na mesma linha", () => {
  for (const l of [
    "if (x) debugger;",
    "  if (total < 0) debugger",
    "if (x) { debugger }",
    "itens.forEach((i) => { debugger; somar(i); });",
    "} else debugger;",
    "carregar(); debugger; // tirar",
    "debugger; return total;",
    "case 1: debugger; break;",
    "default: debugger;",
    "/* tirar */ debugger;",
    'if (url === "http://a.b") debugger;',
  ]) assert.deepEqual(nomes("src/a.ts", l), ["debugger esquecido"], l);
  for (const l of [
    "// if (x) debugger;",
    "somar(); // antes era: if (x) debugger;",
    "/* if (x) debugger; */",
    " * if (x) debugger;",
    'const s = "if (x) debugger;";',
    "abrir(painel.debugger);",
    "const { debugger: d } = painel;",
    "const o = { debugger: true };",
    "const o = { debugger() {} };",
    "if (x) debuggerAtivo();",
    "<p>Abra o debugger; depois recarregue</p>",
  ]) assert.deepEqual(nomes("src/a.tsx", l), [], l);
});
test("olha só as linhas adicionadas e acerta o número da linha", () => {
  const d = "--- a/x.js\n+++ b/x.js\n@@ -10,3 +10,3 @@ f()\n ctx\n-console.log(1)\n+console.log(2)\n fim\n@@ -40 +40,2 @@\n a\n+debugger\n";
  assert.deepEqual(varrer(d).map((a) => `${a.arquivo}:${a.linha}`), ["x.js:11", "x.js:41"]);
});
test("não confunde código que começa com ++ ou -- com cabeçalho", () => {
  const d = "--- a/x.js\n+++ b/x.js\n@@ -1,2 +1,2 @@\n--- a\n-b\n+++ i\n+debugger\n";
  assert.deepEqual(varrer(d).map((a) => `${a.arquivo}:${a.linha}`), ["x.js:2"]);
});
test("roda num repositório real, com acento no nome e sem mostrar o segredo", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "varrer-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd: dir, stdio: "pipe" });
  const rodar = (...a) => spawnSync(process.execPath, [script, ...a], { cwd: dir, encoding: "utf8" });
  git("init", "-q", "-b", "main");
  fs.writeFileSync(path.join(dir, "ação nova.js"), "let a = 1;\n");
  git("add", ".");
  git("commit", "-qm", "inicio");
  assert.equal(rodar().status, 0);

  fs.appendFileSync(path.join(dir, "ação nova.js"), `const k = "${falsoAws}";\n`);
  const r = rodar();
  assert.equal(r.status, 1);
  assert.match(r.stdout, /GRAVE ação nova\.js:2 possível segredo/);
  assert.ok(!r.stdout.includes(falsoAws));
  assert.equal(rodar("--staged").status, 0);

  git("checkout", "-qb", "feat");
  git("commit", "-qam", "x");
  assert.equal(rodar("--base", "main").status, 1);
  assert.equal(rodar("--base", "nao-existe").status, 2);
  assert.equal(rodar("--base").status, 2);
});
test("inclui os arquivos novos que ainda não estão no Git", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "varrer-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd: dir, stdio: "pipe" });
  const rodar = (cwd, ...a) => spawnSync(process.execPath, [script, ...a], { cwd, encoding: "utf8" });
  const escrever = (nome, conteudo) => fs.writeFileSync(path.join(dir, nome), conteudo);
  git("init", "-q", "-b", "main");
  fs.mkdirSync(path.join(dir, "sub"));
  escrever(".gitignore", "ignorado.js\n");
  escrever("sub/a.js", "let a = 1;\n");
  git("add", ".");
  git("commit", "-qm", "inicio");

  escrever("ação nova.js", `let b = 2;\r\nconst k = "${falsoAws}";\r\ndebugger`);
  escrever("ignorado.js", "debugger\n");
  escrever("imagem.js", Buffer.from("\0\ndebugger\n"));
  // Outro repositório dentro deste: o Git lista só a pasta.
  fs.mkdirSync(path.join(dir, "outro"));
  execFileSync("git", ["init", "-q"], { cwd: path.join(dir, "outro"), stdio: "pipe" });
  escrever("outro/b.js", "debugger\n");

  // De uma subpasta o resultado é o mesmo: o diff também olha o repositório todo.
  for (const cwd of [dir, path.join(dir, "sub")]) {
    const r = rodar(cwd);
    assert.equal(r.status, 1, r.stderr);
    assert.deepEqual(r.stdout.trim().split("\n"), [
      "GRAVE ação nova.js:2 possível segredo",
      "GRAVE ação nova.js:3 debugger esquecido",
      "2 grave(s), 0 aviso(s).",
    ]);
  }
  // Os outros modos continuam olhando só o que foi pedido.
  assert.equal(rodar(dir, "--staged").status, 0);
  assert.equal(rodar(dir, "--base", "main").status, 0);
});
test("acha breakpoint() e print( esquecidos em Python", () => {
  for (const l of ["    breakpoint()", "breakpoint()  # tirar depois", "import pdb; pdb.set_trace()", "ipdb.set_trace()"]) {
    assert.deepEqual(nomes("app/pedido.py", l), ["breakpoint esquecido"], l);
  }
  for (const l of ["print(total)", "    print (f'total: {total}')", "print("]) {
    assert.deepEqual(nomes("app/pedido.py", l), ["print"], l);
  }
});
test("não confunde código Python normal com depuração", () => {
  const linhas = [
    "# breakpoint()",
    "x = 1  # pdb.set_trace()",
    'ajuda = "use breakpoint() para parar"',
    "def breakpoint():",
    "depurador.breakpoint()",
    "set_breakpoint()",
    "# print(x)",
    "    >>> print(total)",
    "pprint(total)",
    "relatorio.print()",
    "print(erro, file=sys.stderr)",
  ];
  for (const l of linhas) assert.deepEqual(nomes("app/pedido.py", l), [], l);
  assert.deepEqual(nomes("src/a.js", "print()", "breakpoint()"), []);
  assert.deepEqual(nomes("README.md", "breakpoint()"), []);
});
test("ignora a linha marcada com comentário, mas mostra o que ignorou", () => {
  const niveis = (arquivo, linha) => varrer(diff(arquivo, linha)).map((a) => `${a.nivel} ${a.nome}`);
  const casos = [
    ["src/a.js", "console.log(total) // varrer-diff: ignorar", "console.log"],
    ["src/a.ts", "console.log(total); /* varrer-diff: ignorar */", "console.log"],
    ["app/cli.py", "print(total)  # varrer-diff: ignorar (saída do comando)", "print"],
    ["a.html", "<!-- TODO: revisar --> <!-- varrer-diff: ignorar -->", "pendência no código"],
    ["a.sql", "select 1; -- TODO trocar -- varrer-diff: ignorar", "pendência no código"],
    ["tests/a.env", `CHAVE=${falsoAws} #varrer-diff:ignorar`, "possível segredo"],
  ];
  for (const [arquivo, linha, nome] of casos) assert.deepEqual(niveis(arquivo, linha), [`IGNORADO ${nome}`], linha);
  // Vale só para a própria linha.
  assert.deepEqual(varrer(diff("src/a.js", "// varrer-diff: ignorar", "debugger")).map((a) => a.nivel), ["GRAVE"]);
});
test("não ignora quando a marca não é um comentário", () => {
  for (const l of [
    'console.log("// varrer-diff: ignorar")',
    "console.log('# varrer-diff: ignorar')",
    "console.log(varrer-diff: ignorar)",
    "console.log(x) // varrer-diff: ignorarei depois",
  ]) assert.deepEqual(nomes("src/a.js", l).length, 1, l);
  for (const l of ['console.log("// varrer-diff: ignorar")', "console.log(x) // varrer-diff: ignorarei depois"]) {
    assert.equal(varrer(diff("src/a.js", l))[0].nivel, "AVISO", l);
  }
});
test("linha ignorada não derruba a saída e aparece no resumo", () => {
  const d = diff("src/a.js", `const k = "${falsoAws}"; // varrer-diff: ignorar`, "console.log(1) // varrer-diff: ignorar", "console.log(2)");
  const d2 = diff("app/a.py", "breakpoint()  # varrer-diff: ignorar");
  const r = spawnSync(process.execPath, [script, "--stdin"], { input: d + d2, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(!r.stdout.includes(falsoAws));
  assert.deepEqual(r.stdout.trim().split("\n"), [
    "AVISO src/a.js:3 console.log",
    "IGNORADO src/a.js:1 possível segredo",
    "IGNORADO src/a.js:2 console.log",
    "IGNORADO app/a.py:1 breakpoint esquecido",
    "0 grave(s), 1 aviso(s), 3 ignorado(s).",
  ]);
});
const novo = (arquivo, ...linhas) => diff(arquivo, ...linhas).replace(`--- a/${arquivo}`, "--- /dev/null");
const resumo = (d) => varrer(d).map((a) => `${a.nivel} ${a.arquivo}:${a.linha} ${a.nome}`);

test("acha arquivo .env adicionado ao Git", () => {
  for (const arquivo of [".env", "api/.env", ".env.local", ".env.production", ".env.example.local"]) {
    assert.deepEqual(resumo(novo(arquivo, "PORTA=3000", "DEBUG=1")), [`GRAVE ${arquivo}:1 arquivo .env no Git`], arquivo);
  }
  // Binário (o PowerShell 5.1 grava em UTF-16) e renomeado não têm a linha "+++".
  const binario = "diff --git a/.env b/.env\nnew file mode 100644\nBinary files /dev/null and b/.env differ\n";
  assert.deepEqual(resumo(binario), ["GRAVE .env:1 arquivo .env no Git"]);
  const renomeado = (de, para) => `diff --git a/${de} b/${para}\nsimilarity index 100%\nrename from ${de}\nrename to ${para}\n`;
  assert.deepEqual(resumo(renomeado("config.txt", "b/.env")), ["GRAVE b/.env:1 arquivo .env no Git"]);
  assert.deepEqual(resumo(renomeado(".env", ".env.local")), []);
});

test("não acusa .env de exemplo, nem .env que já estava no Git", () => {
  for (const arquivo of [".env.example", ".env.sample", ".env.template", ".env.dist", ".env.exemplo", ".env.local.example", "src/env.ts", ".envrc", ".env/leia.md"]) {
    assert.deepEqual(resumo(novo(arquivo, "PORTA=")), [], arquivo);
  }
  assert.deepEqual(resumo(diff(".env", "PORTA=3000")), []);
  const apagado = "--- a/.env\n+++ /dev/null\n@@ -1 +0,0 @@\n-PORTA=3000\n";
  assert.deepEqual(resumo(apagado), []);
});

test("a marca na primeira linha ignora o .env que é para subir", () => {
  assert.deepEqual(resumo(novo(".env", "# varrer-diff: ignorar (só valores públicos)", "PORTA=3000")), ["IGNORADO .env:1 arquivo .env no Git"]);
  assert.deepEqual(resumo(novo(".env", "PORTA=3000", "# varrer-diff: ignorar")), ["GRAVE .env:1 arquivo .env no Git"]);
});

test("acha o .env num repositório real, antes e depois do git add", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "varrer-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd: dir, stdio: "pipe" });
  const rodar = (...a) => spawnSync(process.execPath, [script, ...a], { cwd: dir, encoding: "utf8" }).stdout.trim().split("\n");
  git("init", "-q", "-b", "main");
  git("commit", "-qm", "inicio", "--allow-empty");
  fs.writeFileSync(path.join(dir, ".env"), "SENHA=abc\n");
  fs.writeFileSync(path.join(dir, ".env.local"), Buffer.from("\uFEFFSENHA=abc\r\n", "utf16le"));
  fs.writeFileSync(path.join(dir, ".env.vazio"), "");
  const esperado = ["GRAVE .env:1 arquivo .env no Git", "GRAVE .env.local:1 arquivo .env no Git", "2 grave(s), 0 aviso(s)."];
  assert.deepEqual(rodar(), esperado);
  git("add", ".");
  assert.deepEqual(rodar(), esperado);
  assert.deepEqual(rodar("--staged"), esperado);
  git("commit", "-qm", "x");
  assert.deepEqual(rodar(), ["0 grave(s), 0 aviso(s)."]);
});
