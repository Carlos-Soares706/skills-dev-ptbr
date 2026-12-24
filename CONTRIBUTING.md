# Como contribuir

1. Para uma skill nova, abra uma issue antes, contando o problema que ela resolve.
2. Cada skill fica em `skills/<nome>/SKILL.md`, em português, com `name` igual ao da pasta e uma `description` que diz quando usar.
3. Scripts usam só o Node, sem dependências, e têm teste em `tests/`.
4. Rode `npm test`.
5. Anote a mudança no `CHANGELOG.md`.

## O que entra

- Instrução que muda o que o agente faz. Conselho genérico, como "escreva código limpo", não entra.
- Correção com um caso real: o que você pediu, o que o agente fez e o que deveria ter feito.
- Falso positivo ou problema não detectado pelos scripts, com um teste que mostre o caso.
