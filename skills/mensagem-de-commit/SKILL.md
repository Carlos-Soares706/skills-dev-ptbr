---
name: mensagem-de-commit
description: Escreve mensagens de commit em português no padrão Conventional Commits, a partir do diff em stage, e confere o formato com um script. Use quando o usuário pedir para "fazer o commit", "escrever a mensagem de commit", "commitar isso" ou "melhorar essa mensagem de commit".
---

# Mensagem de commit

Escreva a mensagem a partir do que mudou de verdade, não do que a conversa diz que mudou.

## Passos

1. Rode `git status --short` e `git diff --staged`. Se não houver nada em stage, mostre os arquivos alterados e pergunte quais entram. Não rode `git add -A` por conta própria.
2. Rode `git log --oneline -10`. **O padrão do repositório vence esta skill**: se o histórico está em inglês ou não usa Conventional Commits, siga o histórico e pule o passo 5.
3. Se o diff tiver mudanças sem relação entre si, proponha separar em mais de um commit antes de escrever.
4. Escreva a mensagem:

   ```text
   tipo(escopo): o que o commit faz

   Por que a mudança foi necessária e o que muda para quem usa.

   Closes #123
   ```

5. Salve a mensagem num arquivo temporário fora do repositório e confira. O script fica na pasta desta skill:

   ```bash
   node <pasta-da-skill>/scripts/validar-commit.mjs <arquivo>
   ```

   Corrija os erros. Avisos são sugestões: avalie cada um.
6. Mostre a mensagem. Só faça o commit se o usuário pediu o commit, com `git commit -F <arquivo>`.

## Tipos

| Tipo | Quando usar |
|---|---|
| `feat` | função nova para quem usa |
| `fix` | correção de erro |
| `refactor` | muda o código sem mudar o comportamento |
| `perf` | melhora de desempenho |
| `test` | só testes |
| `docs` | só documentação |
| `style` | só formatação |
| `build` / `ci` | dependências e build / integração contínua |
| `chore` | manutenção que não cabe acima |
| `revert` | desfaz um commit |

Na dúvida entre `fix` e `refactor`: se alguém percebia o problema, é `fix`.

## Regras do título

- Verbo no presente: "corrige", "adiciona", "remove". Não "corrigido" nem "corrigindo".
- Até 72 caracteres, sem ponto final.
- Diga o efeito, não o arquivo: "corrige total do carrinho com cupom", não "altera carrinho.ts".
- Mudança que quebra compatibilidade leva `!` depois do tipo e um rodapé `BREAKING CHANGE: ` explicando o que quem usa precisa fazer.

## O corpo

Escreva corpo quando o porquê não estiver óbvio no título. Não descreva o diff linha a linha. Não afirme que testou algo que não foi testado, nem cite um número de issue que não apareceu na conversa, na branch ou no código.

## Exemplo

Ruim: `ajustes no login`

Bom:

```text
fix(login): mantém a sessão ao trocar de aba

O token era lido só na carga da página, então uma aba aberta antes do
login continuava deslogada. Agora a aba escuta o evento de storage.
```
