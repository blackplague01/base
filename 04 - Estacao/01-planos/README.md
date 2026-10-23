# 🗺️ ÍNDICE DE PLANOS — A ESTAÇÃO

> **Reformulado a 2026-10-21.** Depois da divisão por dono, esta pasta tem **uma só gaveta**:
> a estação. ==Os planos do jogo foram para `Docs_abismo/`; os da Raven, para `05 - Raven-Addon/`.==
> O registo completo está em `00 - TRIAGEM-PLANOS-E-ARQUITETURA.md`.

---

## 1. A gaveta

| Pasta | Quantos | O quê |
|---|---:|---|
| **`Estacao/`** | **11** | consola, hub, TUI, canais, rede, sessões, visão, pontes, o mestre do host |

**Exemplos:** `plano-sessoes-e-abas-2026-10-17` · `plano-rce-rede-2026-10-16` ·
`plano-agenda-admin-2026-10-18` · `plano-visao-e-seguranca-2026-10-19` ·
`PIPELINE_AVATAR_VRM` · `PLANO_SISTEMA_MOTOR_E_APRENDIZADO_VRM`.

> **Movidos a 2026-10-23:** `plano-ponte-raven-finalizacao` e `plano-ponte-paridade-evolucao`
> foram para `05 - Raven-Addon/01-planos/` — o código que mudam é `addons/`. E os dois planos de
> VRM saíram do **Palácio** (`memoria/planos/`) para aqui: ==um plano não é memória.==

---

## 2. Onde estão os outros

| Dono | Casa |
|---|---|
| 🎮 **Jogo** (18: 6 planos + 12 arquiteturas) | `Docs_abismo/04 - Planos/` · `Docs_abismo/02 - Arquitetura/` |
| 🧠 **Raven / addon** (40: 33 planos + 7 arquiteturas) | `05 - Raven-Addon/` |

> **A regra:** *que ficheiro muda quando eu executo isto?*
> `assets/`·`scenes/` → Jogo · `addons/raven_copilot/` → Raven · `consola/`·`visor/`·`.opencode/` → Estação.

---

## 3. Regra de arquivamento

Quando um plano fecha: move-se para `concluidos/` **dentro da casa do dono** (hoje, a da Raven),
com o veredito na primeira linha (`✅ CONCLUÍDO` · `✅ SUPPLANTADO` · `⛔ REPROVADO no gate`).
==Não se apaga — mas também não se deixa a fingir de ativo.==

---

## 4. Fronteira

* **Planos não são memória.** Nenhum dos três leitores (Sinapse · Digest · grafo) indexa esta pasta.
* Um plano nunca vira memória por si: quando o que ele descobriu vira conhecimento, o conhecimento
  espelha-se num módulo de `01 - Raven/memoria/`.
* **Esta pasta é do Criador e do agente.** Não há escrita da consola aqui (a lei: a consola pede).
