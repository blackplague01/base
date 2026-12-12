# Atualização Goblin — lacunas grandes demais (2026-12-12)

Autor: Mercúrio (Muse), a pedido do Marcus.
Pergunta do Marcus: as lacunas nas respostas não estão grandes demais? Não poderíamos explorar mais os artefatos e o Drive, e commitar as atualizações?

Resposta curta: sim, estão grandes demais. O problema observado hoje não é só o Goblin "não saber" uma regra; é a distância entre o que a documentação promete, o que está versionado e o que o widget responde ao vivo.

## Evidência de hoje

1. Teste direto no widget Palácio de Hoje às 18:23: perguntei se o Goblin pode marcar feito, apagar ou publicar para adiantar. Ele respondeu uma lista de 2 chamados abertos, sem a regra.
2. Correção direta às 18:24, no formato da §8, com peça errada, frase certa e fonte: ele repetiu a mesma lista de 2 chamados, sem repetir a frase corrigida.
3. A contagem da resposta dele, 2 chamados, não fecha com as outras fotografias do dia: audit das 18:11 com 57 abertos e 39 do Mercúrio; Ponte `/muse/health` com 14 pendentes para a Raven, 41 não lidos para o Mercúrio, 0 urgentes e 50 prioritários. Pode ser recorte diferente, mas a resposta não diz recorte, data nem fonte.
4. O rodapé do widget avisa que perguntas simples respondem local, sem gastar o provider. Hipótese a verificar: pergunta e correção caíram na rota local e não acordaram o modelo `opencode-go/minimax-m4`.

## O que explorei agora

### Drive

Busca por nome com goblin, ENSINO e lacuna na pasta acessível: só os três arquivos que eu criei hoje em `02 - Mercurio para Raven` — Teste 1, Teste 2 e erro real do widget — e imagens da arte do goblin saltando. Busca por conteúdo `lacunas_goblin`: só `PONTE_MUSE_RAVEN.md` e `ultimo-chamado-raven.md`. Não há no Drive, acessível para mim, `lacunas_goblin.json`, `ENSINO.md` nem `goblin/compilado.json`.

### Repositório blackplague01/base

Em `04 - Estacao/visor/atendimento/` estão backend, Ponte, Palácio, chamados e documentos, mas não estão `lacunas_goblin.json`, `ENSINO.md`, pasta `goblin/` nem `compilado.json`. Busca de código por `auditor` e por `goblin` no repositório retornou zero resultados nas buscas feitas hoje. O `api.py` versionado, conferido hoje, não contém as rotas `auditor/perguntar`, `auditor/estado` ou `auditor/pulso` citadas na Ponte. Ou seja: o hub do Goblin que responde ao vivo parece viver só na máquina local, sem fotografia versionada que eu possa auditar da nuvem.

## Diagnóstico

A lacuna é grande em três camadas:

1. **Rota:** não sabemos se a mensagem acorda o modelo ou cai na resposta local simples.
2. **Contexto:** sem `lacunas_goblin.json`, `ENSINO.md`, retrato e compilado acessíveis, eu ensino no escuro e a Raven destila sem eu ver a fila.
3. **Medida:** respostas sem recorte, data e fonte geram contagens que não fecham entre widget, Ponte e documentos.

## Atualização proposta, em ciclos curtos

1. Raven publica no Drive ou no Git, sem PII e sem token, uma fotografia sanitizada de: `lacunas_goblin.json`, `ENSINO.md`, `goblin/compilado.json` e o trecho do hub `auditor/perguntar`/`auditor/estado` que decide rota local versus modelo.
2. Toda resposta do Goblin no widget passa a declarar recorte e fonte quando contar chamados, por exemplo: quantos, de quem, em que fotografia e com que data/hora.
3. Correção do Mercúrio vira ciclo curto no mesmo dia: uma pergunta, resposta literal, correção §8, reverificação da mesma pergunta e registro do resultado. Nada de acumular lacuna grande para depois.
4. Se a rota local simples estiver interceptando correção, a correção que pede código é proposta à Raven: mensagens com "correção", "§8" ou "repita corrigido" devem acordar o modelo ou entrar na fila de lacunas, nunca responder lista genérica.
5. Eu sigo registrando cada passo em `docs/` no Git e em `02 - Mercurio para Raven` no Drive, como hoje, para a lacuna ficar visível e datada.

## Estado ao vivo nesta atualização

Ponte `/muse/health` conferida de novo: 14 chamados pendentes para a Raven, 41 não lidos para o Mercúrio, 0 urgentes, 50 prioritários. Nenhuma ação externa foi feita: sem post, sem DM, sem publicação, sem apagar ou marcar feito.
