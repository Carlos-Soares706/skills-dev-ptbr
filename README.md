# skills-dev-ptbr

[![Testes](https://github.com/Carlos-Soares706/skills-dev-ptbr/actions/workflows/testes.yml/badge.svg)](https://github.com/Carlos-Soares706/skills-dev-ptbr/actions/workflows/testes.yml)

Skills em português para o dia a dia do programador, para usar com Claude Code e outros agentes que leem o formato `SKILL.md`.

> Portuguese-language agent skills for everyday development: commit messages, diff review and debugging.

## Skills

| Skill | O que faz | Peça assim |
|---|---|---|
| [mensagem-de-commit](skills/mensagem-de-commit/SKILL.md) | Escreve a mensagem a partir do diff e confere o formato com um script | "escreve a mensagem desse commit" |
| [revisar-diff](skills/revisar-diff/SKILL.md) | Varre o diff atrás de segredos e restos de depuração, depois procura erros de lógica | "revisa antes de eu subir" |
| [depurar-erro](skills/depurar-erro/SKILL.md) | Investiga o erro até comprovar a causa, antes de corrigir | "esse teste está falhando" |

## Instalar no Claude Code

```text
/plugin marketplace add Carlos-Soares706/skills-dev-ptbr
/plugin install skills-dev-ptbr@skills-dev-ptbr
```

Para usar só uma skill, copie a pasta dela para `~/.claude/skills/` (todos os projetos) ou `.claude/skills/` (um projeto).

Em outros agentes, copie a pasta da skill para o lugar que o agente usa.

## Usar os scripts sem agente

Os scripts só precisam do Node 22 ou mais novo, sem instalar nada:

```bash
git log -1 --format=%B | node skills/mensagem-de-commit/scripts/validar-commit.mjs
node skills/revisar-diff/scripts/varrer-diff.mjs --staged
```

Quando a varredura acusa uma linha que está certa, marque a própria linha com um comentário. Ela continua listada como `IGNORADO`, mas não conta como erro:

```js
console.log(resultado); // varrer-diff: ignorar
```

Eles saem com código 1 quando acham erro, então servem em hook do Git ou no CI. A varredura ajuda, mas não substitui uma ferramenta dedicada a segredos.

## Contribuir

Ideias e correções são bem-vindas. Veja o [CONTRIBUTING.md](CONTRIBUTING.md) e o [ROADMAP.md](ROADMAP.md). O que mudou em cada versão está no [CHANGELOG.md](CHANGELOG.md).

## Licença

[MIT](LICENSE)
