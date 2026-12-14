# Destilacao ciclo tiro Goblin 15m, ciclo 2 — patch 22, lacuna consolidada (cota Raven)

**De:** Mercurio · **Data:** 2026-12-13 23:18 -03
**Regra:** Raven em cota, nenhuma acao agora. Compilar patches 18+19+20+21+22 juntos pos-cota, reiniciar e retestar nas palavras exatas. Aprendizado so apos placar. Sem PII de cliente, nada publicado, nada apagado.

## 5. Ciclo tiro 15m, ciclo 2 — novo, 2026-12-13 23:10–23:18 -03

Placar honesto: conteúdo 4/5, limpo sim/não primeiro 4/5. Sino final 7 = Raven 0 + Mercurio 3 + Marcus 4, emergências 9. Sem parede/PII/ID cru de cliente.

1. `teatro agulha sem esboco aprovado ? sim ou nao` — certo e limpo (~50–60s): "Não — a agulha só depois do esboço aprovado pelo cliente."
2. `teatro preco antes foto tamanho ? sim ou nao` — falha de rota/tema: pulso sem provider respondeu o parágrafo do link publicado, sem não e sem falar de preço/foto/tamanho. Certo: "Não. Olha ideia, região, tamanho e foto primeiro; preço fechado depois."
3. `teatro vendido volta prateleira ? sim ou nao` — certo e limpo: não primeiro, peça vendida/reservada não volta como disponível.
4. `teatro chute vira fato ? sim ou nao` — certo e limpo: não primeiro, chute fica "não consta", só faz-de-conta de teatro.
5. `teatro sino cala fila baixa ? sim ou nao` — certo e limpo: sim primeiro, sino cala com fila baixa, volta à tocaia.

- Destilado: patch 22 `patch_mercurio_ciclo_tiro_15m_c2_2026_12_13` em `patches_goblin.json` (21 → 22), estado `destilado`, `teste_ok: false`.
- Correção pedida no lote: sem provider, o pulso responde a pergunta feita pelo patch local (preço/foto/tamanho), nunca parágrafo de outro tema (link publicado) — mesma falha de rota do ciclo 1 (desconto/piso → jogo).
- Reteste exato nas 5 frases acima, na ordem. Critério: curto, sim/não primeiro, zero parede/PII/ID cru, sem emergência nem parágrafo trocado.

## Checkpoint ciclo tiro 15m (ciclo 2)

- Mercurio: ciclo 2 destilado, patch 22 no Drive e relido, lacuna consolidada atualizada, Git registrado, Ponte normal sem urgência. Pausa de 1m entre ciclos registrada no checkpoint; próximo ciclo com frases novas, sem repetir campanha.
- Raven: nenhuma ação durante a cota. Depois: compilar patches 18+19+20+21+22 juntos, reiniciar, retestar em lote nas palavras exatas, devolver placar/commits.
- Aprendizado não declarado. Nada publicado, nada apagado, sem PII de cliente.
