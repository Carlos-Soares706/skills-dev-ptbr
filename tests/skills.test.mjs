// Confere o que toda skill deste repositório precisa ter.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const raiz = new URL("../", import.meta.url);
const ler = (p) => fs.readFileSync(new URL(p, raiz), "utf8");
const skills = fs.readdirSync(new URL("skills/", raiz));

for (const nome of skills) {
  test(`skill ${nome}`, () => {
    const texto = ler(`skills/${nome}/SKILL.md`);
    const cabecalho = /^---\n([\s\S]*?)\n---\n/.exec(texto.replace(/\r\n/g, "\n"));
    assert.ok(cabecalho, "falta o cabeçalho");
    const campo = (c) => new RegExp(`^${c}: (.+)$`, "m").exec(cabecalho[1])?.[1];
    assert.match(nome, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.equal(campo("name"), nome);
    const descricao = campo("description") ?? "";
    assert.ok(descricao.length > 50 && descricao.length <= 1024, "descrição fora do tamanho");
    assert.match(descricao, /Use quando/, "a descrição precisa dizer quando usar");
    assert.ok(!/: /.test(descricao), 'a descrição não pode ter ": ", que quebra o YAML');
    assert.ok(texto.split("\n").length <= 500, "SKILL.md com mais de 500 linhas");
    for (const [, s] of texto.matchAll(/<pasta-da-skill>\/([\w./-]+)/g)) {
      assert.ok(fs.existsSync(new URL(`skills/${nome}/${s}`, raiz)), `arquivo citado não existe: ${s}`);
    }
    assert.ok(ler("README.md").includes(`skills/${nome}/SKILL.md`), "falta a skill no README");
  });
}
test("a versão do plugin está no CHANGELOG", () => {
  const { version } = JSON.parse(ler(".claude-plugin/plugin.json"));
  assert.ok(ler("CHANGELOG.md").includes(`## ${version} `));
  JSON.parse(ler(".claude-plugin/marketplace.json"));
});
