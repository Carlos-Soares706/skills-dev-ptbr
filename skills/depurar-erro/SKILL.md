---
name: depurar-erro
description: Conduz a investigação de um erro em português, da reprodução até a causa comprovada, antes de mexer no código. Use quando o usuário colar uma mensagem de erro ou stack trace, disser "não está funcionando", "quebrou", "o teste está falhando" ou "funciona na minha máquina", ou quando uma correção anterior não resolveu.
---

# Depurar erro

Regra principal: **não corrija antes de conseguir explicar a causa.** Uma correção que "parece resolver" costuma só esconder o erro.

## 1. Reproduza

- Leia a mensagem inteira. Em stack trace, ache a primeira linha que é código do projeto, não de biblioteca.
- Consiga um comando ou uma sequência curta que faça o erro aparecer. Anote o esperado e o que aconteceu.
- Se não reproduzir, não chute: diga isso e peça o que falta (versão, dados de entrada, ambiente, log completo).

Se o erro aparece só às vezes, repita várias vezes e anote a frequência. Sem ela não dá para saber se a correção funcionou.

## 2. Reduza o espaço

- **Já funcionou antes?** Veja `git log` do trecho. Se houver um comando que mostra o erro, `git bisect` acha o commit. Ele troca os arquivos da pasta: confira antes se não há mudança sem commit e termine com `git bisect reset`.
- **Funciona num lugar e não no outro?** Liste as diferenças: versão, variável de ambiente, dados, sistema, cache.
- **Várias camadas?** Olhe o valor em cada fronteira (tela, API, banco) e ache a primeira em que ele já está errado.

## 3. Uma hipótese por vez

Escreva antes de testar:

```text
Hipótese: o total vem nulo porque a consulta roda antes do salvamento.
Se for verdade: um log nas duas pontas mostra a consulta primeiro.
Teste: registrar o horário nas duas funções.
Resultado: ...
```

Escolha o teste que pode **derrubar** a hipótese. Mude uma coisa só por teste e desfaça o que não ajudou. Depois de três hipóteses derrubadas, pare: alguma suposição de base está errada. Liste o que você deu como certo sem conferir e confira.

## 4. Comprove a causa

A causa está comprovada quando você consegue ligar e desligar o erro mexendo só nela. Pergunte também por que ela chegou ali: um nulo inesperado se corrige onde nasce, não com um `if` onde estoura.

## 5. Corrija

1. Escreva um teste que falha por causa do erro. Veja ele falhar.
2. Faça a menor mudança que corrige a causa.
3. Veja o teste passar e rode os demais.
4. Procure o mesmo padrão em outros lugares e relate o que achar.
5. Remova os logs que você colocou.

## 6. Relate

Diga em poucas linhas: a causa, como foi comprovada, o que mudou, o que você testou e o que ficou sem testar. Se a causa não foi comprovada, diga claramente que é uma suspeita.

## O que não fazer

- Aumentar timeout, repetir a chamada ou engolir a exceção sem saber o motivo.
- Atualizar dependências ou apagar cache "para ver se resolve" sem anotar o estado anterior.
- Apagar dados, ou rodar teste em produção, para reproduzir.
- Afrouxar o teste para ele passar.
