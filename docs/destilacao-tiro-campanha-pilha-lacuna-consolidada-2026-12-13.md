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
