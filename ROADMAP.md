# Próximas melhorias

De cima para baixo, por prioridade. Cada item é pequeno o bastante para um dia.

- [x] revisar-diff: não acusar `.only` escrito dentro de um texto entre aspas
- [x] revisar-diff: incluir os arquivos novos que ainda não estão no Git
- [x] revisar-diff: reconhecer `fdescribe`, `fit` e `test.describe.only`
- [x] revisar-diff: apontar `print(` e `breakpoint()` esquecidos em Python
- [x] revisar-diff: permitir ignorar uma linha com um comentário
- [x] revisar-diff: apontar arquivo `.env` adicionado ao Git
- [x] revisar-diff: acusar `debugger` com comentário no fim da linha (`debugger; // tirar`)
- [x] revisar-diff: acusar `debugger` depois de outro código na mesma linha (`if (x) debugger;`)
- [ ] mensagem-de-commit: exemplo de como usar o script no hook `commit-msg`
- [ ] mensagem-de-commit: limitar o tamanho das linhas do corpo, com exceção para links
- [ ] depurar-erro: guia para erro que só aparece às vezes
- [ ] depurar-erro: guia para erro que só acontece em produção
- [ ] Nova skill: descrever-pr, que escreve a descrição do pull request a partir da branch
- [ ] Nova skill: escrever-teste, que cria testes que falham quando o código está errado
- [ ] Nova skill: explicar-codigo, para entender um projeto desconhecido
