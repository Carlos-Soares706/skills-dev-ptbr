---
name: revisar-diff
description: Revisa em português as mudanças do Git antes do commit ou do pull request. Um script acha restos de depuração, segredos e conflitos; depois a revisão procura erros de lógica com cenário concreto. Use quando o usuário pedir para "revisar meu código", "revisar antes de subir", "ver se esqueci alguma coisa" ou "revisar esse diff".
---

# Revisar diff

O objetivo é achar o que quebraria em produção. Gosto pessoal não é achado.

## 1. Escolha o que revisar

- Mudanças ainda sem commit: `git diff HEAD`. Arquivos novos fora do stage não aparecem nele: na raiz do projeto, liste com `git ls-files --others --exclude-standard` e leia esses arquivos também.
- Uma branch inteira: `git diff <base>...HEAD`, com a branch principal como base.

Se o diff estiver vazio e não houver arquivo novo, diga isso e pare.

## 2. Rode a varredura automática

O script fica na pasta desta skill e olha só as linhas adicionadas. Sem opção, inclui os arquivos novos que ainda não passaram por `git add`, menos os que o `.gitignore` esconde:

```bash
node <pasta-da-skill>/scripts/varrer-diff.mjs                  # tudo que ainda não tem commit
node <pasta-da-skill>/scripts/varrer-diff.mjs --staged         # só o que está em stage
node <pasta-da-skill>/scripts/varrer-diff.mjs --base main      # a branch atual contra a main
```

Ele aponta marcador de conflito, possível segredo, arquivo `.env` adicionado ao Git, `debugger`, teste com `.only`, `fit` ou `fdescribe` (que faz os outros testes não rodarem), `console.log` e `TODO`. Em Python, aponta também `breakpoint()`, `pdb.set_trace()` e `print(` no começo da linha. Confira cada item no código: um `console.log` ou um `print` numa ferramenta de linha de comando está certo. O script não mostra o valor dos segredos. Não mostre você também.

Arquivo `.env` é apontado quando é novo no repositório (ou renomeado para `.env`), porque costuma guardar senhas. Os modelos `.env.example`, `.env.sample`, `.env.template`, `.env.dist`, `.env.exemplo` e `.env.modelo` passam. Se o arquivo não deveria subir, tire do stage com `git rm --cached <arquivo>` e coloque no `.gitignore`. Se ele só tem valores públicos e o usuário quer subir, a marca abaixo vale na primeira linha do arquivo.

Uma linha com o comentário `varrer-diff: ignorar` (depois de `//`, `#`, `/*`, `<!--` ou `--`) não conta como erro, mas aparece como `IGNORADO`. Confira esses itens também, principalmente se a marca foi colocada nesta mudança. Não coloque a marca sem o usuário pedir.

Se um segredo real já foi para um commit, apagar a linha não resolve: avise que a chave precisa ser trocada.

## 3. Leia a mudança

Abra os arquivos inteiros, não só o trecho do diff, e veja quem chama as funções alteradas. Procure nesta ordem:

1. **Lógica:** condição invertida, limite errado por um, caso que ficou de fora.
2. **Vazio e erro:** nulo, lista vazia, rede que falha, promessa sem `await`, erro engolido.
3. **Acesso:** rota ou consulta sem conferir de quem é o dado, entrada do usuário em SQL, HTML ou comando.
4. **Dados:** migração que perde informação, operação que roda duas vezes, data e fuso.
5. **Contrato:** função, API ou campo que mudou e ainda é usado do jeito antigo em outro lugar.
6. **Testes:** comportamento novo sem teste, ou teste que passaria mesmo com o código errado.

## 4. Confirme antes de relatar

Para cada suspeita, escreva a entrada ou o estado que causa o problema e o resultado errado. Se não conseguir montar esse cenário, investigue mais ou descarte. Não preencha a lista para parecer completo.

## 5. Relate

Comece pelo mais grave:

```text
[GRAVE] src/pedido.ts:42 - desconto aplicado duas vezes
Quando: o pedido tem cupom e o usuário recarrega a página de pagamento.
Resultado: o total cai de R$ 90 para R$ 81.
Correção: calcular a partir do subtotal, não do total salvo.
```

- **GRAVE:** perde dado, expõe dado ou quebra o uso normal.
- **MÉDIO:** quebra em caso menos comum.
- **LEVE:** não quebra, mas vai atrapalhar em breve.

Se não achou nada, diga "não achei problemas" e o que você olhou. Diga também o que não deu para conferir. Não altere o código sem o usuário pedir.
