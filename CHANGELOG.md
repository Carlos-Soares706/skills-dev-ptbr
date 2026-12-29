# Mudanças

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
