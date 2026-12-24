#!/usr/bin/env node
// Confere uma mensagem de commit no padrão Conventional Commits, em português.
// Uso: node validar-commit.mjs <arquivo>   ou   git log -1 --format=%B | node validar-commit.mjs
// Saída: 0 = sem erros (pode ter avisos), 1 = com erros, 2 = não conseguiu ler.
import fs from "node:fs";
import { pathToFileURL } from "node:url";

export const TIPOS = ["feat", "fix", "refactor", "perf", "test", "docs", "style", "build", "ci", "chore", "revert"];
const LIMITE_TITULO = 72;
// Mensagens que o próprio Git gera.
const GERADAS = /^(Merge |Revert "|fixup! |squash! |amend! )/;
// Títulos que não dizem o que mudou.
const VAGOS = /^(ajustes?|altera[cç][aã]o|altera[cç][oõ]es|corre[cç][aã]o|corre[cç][oõ]es|mudan[cç]as?|melhorias?|atualiza[cç][aã]o|atualiza[cç][oõ]es|wip|update|fix)$/i;

export function validar(texto) {
  const erros = [];
  const avisos = [];
  // O Git descarta as linhas que começam com "#".
  const linhas = texto.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => !l.startsWith("#"));
  while (linhas.length && !linhas[0].trim()) linhas.shift();
  const titulo = (linhas[0] ?? "").trimEnd();

  if (!titulo) return { erros: ["A mensagem está vazia."], avisos };
  if (GERADAS.test(titulo)) return { erros, avisos };

  const partes = /^([^\s(:!]+)(\([^()]+\))?(!)?: (.+)$/.exec(titulo);
  if (!partes) {
    erros.push('O título precisa ter o formato "tipo(escopo): descrição".');
  } else {
    const [, tipo, , , descricao] = partes;
    if (!TIPOS.includes(tipo)) erros.push(`Tipo desconhecido: "${tipo}". Use um destes: ${TIPOS.join(", ")}.`);
    if (VAGOS.test(descricao.trim())) erros.push(`"${descricao.trim()}" não diz o que mudou.`);
    const verbo = descricao.trim().split(/\s+/)[0];
    if (/(ando|endo|indo)$/i.test(verbo)) avisos.push(`"${verbo}" parece gerúndio. Prefira o presente, como "corrige".`);
    if (/[^aeiou](ado|ido)$/i.test(verbo)) avisos.push(`"${verbo}" parece particípio. Prefira o presente, como "corrige".`);
  }

  const tamanho = [...titulo].length;
  if (tamanho > LIMITE_TITULO) erros.push(`O título tem ${tamanho} caracteres. O limite é ${LIMITE_TITULO}.`);
  if (/[^.]\.$/.test(titulo)) erros.push("O título não leva ponto final.");
  if (linhas.length > 1 && linhas[1].trim()) erros.push("Deixe uma linha em branco entre o título e o corpo.");
  if (partes?.[3] && !linhas.some((l) => /^BREAKING[ -]CHANGE: \S/.test(l))) {
    avisos.push('O "!" indica quebra de compatibilidade. Explique no rodapé "BREAKING CHANGE: ".');
  }
  return { erros, avisos };
}

function principal() {
  let texto;
  try {
    texto = fs.readFileSync(process.argv[2] ?? 0, "utf8");
  } catch (e) {
    console.error(`Não consegui ler a mensagem: ${e.message}`);
    return 2;
  }
  const { erros, avisos } = validar(texto);
  for (const e of erros) console.log(`ERRO  ${e}`);
  for (const a of avisos) console.log(`AVISO ${a}`);
  if (!erros.length && !avisos.length) console.log("Mensagem ok.");
  return erros.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) process.exitCode = principal();
