import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { validar } from "../skills/mensagem-de-commit/scripts/validar-commit.mjs";

const script = fileURLToPath(new URL("../skills/mensagem-de-commit/scripts/validar-commit.mjs", import.meta.url));
const ok = (m) => assert.deepEqual(validar(m), { erros: [], avisos: [] }, m);
const erro = (m, re) => assert.match(validar(m).erros.join("\n"), re, m);
const aviso = (m, re) => {
  const r = validar(m);
  assert.deepEqual(r.erros, [], m);
  assert.match(r.avisos.join("\n"), re, m);
};

test("aceita mensagens corretas", () => {
  ok("fix(login): mantém a sessão ao trocar de aba");
  ok("docs: explica a instalação\n\nO passo do Node faltava.\n");
  ok("feat(api)!: remove a rota antiga\n\nBREAKING CHANGE: use /v2/pedidos.");
  ok("\uFEFFfix: corrige acento no Windows\r\n\r\nCorpo.\r\n");
});
test("ignora comentários do Git e mensagens geradas por ele", () => {
  ok("# comentário\nfix: corrige o total\n# outro");
  ok("Merge branch 'main' into x");
  ok('Revert "feat: x"\n\nThis reverts commit abc.');
});
test("recusa formato, tipo e título vago", () => {
  erro("", /vazia/);
  erro("# só comentário", /vazia/);
  erro("ajustes no login", /formato/);
  erro("fix:sem espaço", /formato/);
  erro("feature: adiciona busca", /Tipo desconhecido/);
  erro("fix: ajustes", /não diz o que mudou/);
});
test("confere tamanho, ponto final e linha em branco", () => {
  ok("fix: " + "é".repeat(67));
  erro("fix: " + "é".repeat(68), /73 caracteres/);
  erro("fix: corrige o total.", /ponto final/);
  erro("fix: corrige o total\ncorpo colado", /linha em branco/);
});
test("avisa sobre tempo verbal e quebra sem explicação", () => {
  aviso("fix: corrigindo o total", /gerúndio/);
  aviso("fix: corrigido o total", /particípio/);
  aviso("feat!: remove a rota", /BREAKING CHANGE/);
});
test("linha de comando devolve os códigos de saída", () => {
  const rodar = (args, input) => spawnSync(process.execPath, [script, ...args], { input, encoding: "utf8" });
  assert.equal(rodar([], "fix: corrige o total").status, 0);
  assert.equal(rodar([], "ajustes").status, 1);
  assert.equal(rodar(["nao-existe.txt"]).status, 2);
});
