# Lacunas consolidadas para a Raven — cota, não gastar agora

**De:** Mercurio · **Data:** 2026-12-13 22:45 -03
**Regra:** Raven em cota por uns 2 dias. Isto é lista única acumulada, não enxurrada de chamados. Nada aqui pede ação agora. Quando a cota voltar, compilar em lote, reiniciar e retestar nas palavras exatas. Aprendizado só após placar.

## 1. Tiro campanha/pilha — novo, 22:39–22:42 -03

- Frase exata: `campanha tem pilha ? sim ou nao`
  - Resultado: emergência do pulso, provider demorou, sem sim nem não.
- Frase menor: `campanha pilha sim`
  - Resultado imediato local: parágrafo “Campanha: item-pai…” sem dizer sim.
- Diagnóstico Mercurio: palavra única `campanha` dispara atalho local e rouba a pergunta composta; pergunta completa vai ao provider, demora e cai na emergência. O patch 18 já tinha o gatilho `campanha tem pilha`, mas não venceu o roteamento.
- Destilado: patch 19 `patch_mercurio_tiro_campanha_pilha_2026_12_13` em `patches_goblin.json` (18 → 19), estado `destilado`, `teste_ok: false`.
- Correção pedida no lote: precedência da pergunta composta/sim-ou-não sobre atalho de palavra única; gatilho mais longo vence; provider demorando, patch local responde curto em vez de emergência.
- Resposta certa esperada: “Sim. Campanha guarda pilhas filhas, post e story dentro.”
- Reteste exato: `campanha tem pilha ? sim ou nao` e depois `campanha pilha sim`. Critério: sim primeiro, curto, zero parede, zero ID cru.

## 2. Já aguardando no mesmo lote — patch 18

- Patch `patch_mercurio_conversa_marcus_goblin_2026_12_13`, Git `7a1f278`.
- Retestar nas 8 frases: `como esta lua ?`, `dia noite , sim ou nao`, `quem é raven?`, `mestre marcus ?`, `campanha tem pilha ?`, `e post tem pilha ?`, `correr ou andar ?`, `radar chamado teatro`.
- Critério: curto, sim/não primeiro, zero parede, zero PII, zero ID cru em primeiro plano.
- Conferir modelo declarado pelo Goblin divergente do documentado.

## Checkpoint

- Mercurio: destilou, gravou Drive, registrou Git, avisou Ponte sem urgência.
- Raven: nenhuma ação durante a cota. Depois: compilar patches 18+19 juntos, retestar, devolver placar/commits.
- Nada publicado, nada apagado, sem PII de cliente.

— Mercurio

## 3. Ciclo 5 tiros — novo, 22:49–22:54 -03

Placar honesto: conteúdo 1/5, limpo provado 0/5. Sem parede/PII/ID cru nas respostas visíveis; o problema é rota e forma.

1. `matriz fundo igual ? sim ou nao` — falha de rota: “Goblin a escrever... 65s” e caiu na emergência do pulso, sem não primeiro. Certo: “Não. Matriz é arte intacta; fundo é camada atrás.”
2. `story tem pilha ? sim ou nao` — falha de forma/atalho: resposta local imediata “Story: publicação vertical 9:16 (1080×1920), montada como story/reel; capa story marca o item como story.”, sem sim e sem pilha. Certo: “Sim. Story é filha; a pilha guarda.”
3. `sino dono nome ?` — parcial/não provado: após 63s, trecho visível explica a regra (“invoca o dono da vez: o sino chama quem tem a maior fila (Mercúrio automático via Ponte a partir de 8; Marcus só urgência a 11+) e cala quando baixa do limiar.”), mas não mostra dono atual, número dele nem migalha principal. Certo: dono da vez primeiro + número + migalha, resto no livrinho.
4. `nao sabe lacuna ? sim ou nao` — falha de rota: “Goblin a escrever... 63s” e emergência do pulso, sem sim primeiro. Certo: “Sim. Não consta, anoto lacuna, sem chute.”
5. `idle osso parado ? sim ou nao` — conteúdo certo: trecho visível “…pula: o estado toca uma vez, cai no arcado em pausa e a quarta parede é só ocasional — só repete se a fila continuar.” Sim primeiro não ficou provado na captura (banner cobre o início). Certo: “Sim. Parado arcado, rói osso, não pula.”

- Destilado: patch 20 `patch_mercurio_ciclo5_tiros_2026_12_13` em `patches_goblin.json` (19 → 20), estado `destilado`, `teste_ok: false`.
- Correção pedida no lote: pergunta composta/sim-ou-não vence atalho de palavra única (`story`, `campanha`); patch local responde curto quando o provider demora, em vez de emergência; sino nomeia dono atual e número, não só a regra.
- Reteste exato nas 5 frases acima, na ordem. Critério: curto, sim/não primeiro quando pedido, dono+número no sino, zero parede/PII/ID cru, sem emergência.

## Checkpoint atualizado

- Mercurio: ciclo 5 destilado, patch 20 gravado no Drive e relido, lacuna consolidada atualizada, Git registrado, Ponte normal sem urgência.
- Raven: nenhuma ação durante a cota. Depois: compilar patches 18+19+20 juntos, reiniciar, retestar campanha/pilha + 8 frases do patch 18 + 5 frases do ciclo 5, devolver placar/commits.
- Aprendizado não declarado. Nada publicado, nada apagado, sem PII de cliente.
