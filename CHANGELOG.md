# Mudanças

## 0.6.2 - 2027-01-02

- revisar-diff: `debugger` na mesma linha que outro código agora é acusado, como em `if (x) debugger;`, `() => { debugger; somar(); }` e `debugger; return total;`. Dentro de comentário ou de texto entre aspas, continua sem ser acusado.

## 0.6.1 - 2027-01-01

- revisar-diff: `debugger` com comentário no fim da linha agora é acusado, como em `debugger; // tirar` e `debugger; // eslint-disable-line no-debugger`. Antes, só era visto quando estava sozinho na linha.

## 0.6.0 - 2026-12-31

- revisar-diff: a varredura agora acusa como grave um arquivo `.env` novo no Git, mesmo que as senhas nele não tenham um formato conhecido. Vale também para arquivo renomeado para `.env` e para `.env` gravado em UTF-16. Modelos como `.env.example` não são acusados.

## 0.5.0 - 2026-12-30

- revisar-diff: o comentário `varrer-diff: ignorar` tira uma linha da contagem, para falso positivo conhecido, como o `console.log` de uma ferramenta de linha de comando. A linha continua listada como `IGNORADO`, para ninguém esconder um problema sem a revisão ver.

## 0.4.0 - 2026-12-29

- revisar-diff: em arquivos Python, a varredura agora acusa `breakpoint()` e `pdb.set_trace()` esquecidos (grave, porque o programa para ali) e avisa sobre `print(` no começo da linha. `print` com `file=` não é acusado.

## 0.3.0 - 2026-12-28

- revisar-diff: a varredura agora acusa `fit` e `fdescribe` esquecidos em testes de JavaScript e TypeScript, e as formas compostas do `.only`, como `it.only.each` e `test.describe.serial.only`. Antes, elas passavam sem aviso e só parte dos testes rodava.

## 0.2.0 - 2026-12-27

- revisar-diff: a varredura sem opção agora inclui os arquivos novos que ainda não passaram por `git add`. Antes, um segredo num arquivo recém-criado não era apontado.

## 0.1.1 - 2026-12-26

- revisar-diff: `.only` escrito dentro de um texto entre aspas não é mais acusado como teste esquecido.

## 0.1.0 - 2026-12-24

- Skill mensagem-de-commit, com o script validar-commit.
- Skill revisar-diff, com o script varrer-diff.
- Skill depurar-erro.
