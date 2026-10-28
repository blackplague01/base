# Plano de Execução — Absorção OpenSim: Biomecânica VRM e Presença Multi-Mundo (2026-10-23)

> [!quote] Não importamos monólitos alheios; dissecamos a sua anatomia e transplantamos apenas os nervos que fortalecem a Estação. Do **`opensim-core`** (Stanford) extraímos a matemática articular para o corpo VRM; do **`opensim/opensim`** (OpenSimulator) extraímos a topologia `ROBUST / Region / Presence` para o Hub e o regresso futuro do Godot.

**Fonte:** decisão do Criador, 2026-10-23.  
**Dono:** **Estação** (`04 - Estacao/consola/` · `04 - Estacao/visor/`).  
**Companheiros:** [`PLANO_SISTEMA_MOTOR_E_APRENDIZADO_VRM.md`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/01-planos/Estacao/PLANO_SISTEMA_MOTOR_E_APRENDIZADO_VRM.md) · [`plano-agentes-nos-e-admin-2026-10-16.md`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/01-planos/Estacao/plano-agentes-nos-e-admin-2026-10-16.md) · [`raven-palacio-e-consola-o-sistema-unico-2026-10-21.md`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/02-arquitetura/Estacao/raven-palacio-e-consola-o-sistema-unico-2026-10-21.md).

---

## 0. Triagem Arquitetural (O que entra vs. O que morre)

| Origem | Conceito Analisado | Veredicto | Onde Toca |
| :--- | :--- | :--- | :--- |
| `opensim-org/opensim-core` | **Limites Articulares (*CoordinateLimitForce*)** | ✅ **EXECUTADO (B1)** | [`solucionador.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/visao/solucionador.ts) |
| `opensim-org/opensim-core` | **Ritmo Escápulo-Umeral (*Coupled Coordinates*)** | ✅ **EXECUTADO (B1)** | [`solucionador.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/visao/solucionador.ts) |
| `opensim-org/opensim-core` | **IK Ponderado por Confiança (*Weighted IK*)** | ✅ **EXECUTADO (B1)** | [`solucionador.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/visao/solucionador.ts) |
| `opensim/opensim` | **Padrão `PresenceService` (Encarnação Ativa)** | ✅ **EXECUTADO (P1)** | [`servidor.py`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/servidor.py) ↔ [`hub.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/canais/hub.ts) |
| `opensim/opensim` | **Separação `ROBUST (Grid)` vs. `Region Server`** | 📋 **PLANEADO (P2)** | [`servidor.py`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/servidor.py) ↔ [`addons/raven_copilot`](file:///c:/Users/marcu/Documents/abismo/addons/raven_copilot) |
| `opensim/opensim` | **Código C# / Protocolo Second Life / LSL** | ❌ **DESCARTADO** | — *(incompatível com a pureza da stack)* |

---

## 1. Fatia B1 — Biomecânica e Solucionador Cinemático VRM · ✅ EXECUTADA (2026-10-23)

Esta fatia fecha a pendência da **Fase 2 (Limites Biomecânicos)** do [`PLANO_SISTEMA_MOTOR_E_APRENDIZADO_VRM.md`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/01-planos/Estacao/PLANO_SISTEMA_MOTOR_E_APRENDIZADO_VRM.md) diretamente no [`solucionador.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/visao/solucionador.ts).

### 1.1. O que foi construído

1. **Restrições Articulares Fisiológicas (`LIMITES_GRAUS` + `limitarArticulacao`):**
   * Impede que landmarks ruidosos do MediaPipe dobrem articulações além do limite biológico humano:
     * **Tronco (`chest`):** máx. $45^\circ$ de inclinação em relação à pélvis.
     * **Cotovelos (`leftLowerArm`, `rightLowerArm`):** máx. $150^\circ$ de flexão.
     * **Joelhos (`leftLowerLeg`, `rightLowerLeg`):** máx. $150^\circ$ de flexão.
     * **Ancas (`leftUpperLeg`, `rightUpperLeg`):** máx. $135^\circ$.
     * **Cabeça/Cervical (`head`):** *yaw* limitado a $[-75^\circ, +75^\circ]$ e *pitch* limitado a $[-55^\circ, +55^\circ]$.
2. **Acoplamento Escápulo-Umeral (`RITMO_ESCAPULAR = 0.25`, teto $18^\circ$):**
   * Quando o braço (`leftUpperArm` / `rightUpperArm`) se eleva acima da linha horizontal dos ombros (`alvoLocal.y > 0`), a clavícula (`leftShoulder` / `rightShoulder`) absorve $25\%$ da elevação (até $18^\circ$), e a rotação local do `UpperArm` é recalculada em relação ao ombro acoplado (`qOmbro^-1 * qBraco`).
   * **Propriedade invariante:** a direção global do braço no mundo (`qChest * qOmbro * qUpperArm`) permanece matematicamente fiel ao vetor `ombro → cotovelo` da foto, mas a malha do ombro no `raven.vrm` não colapsa em poses erguidas (`festa`, `saudacao`, `apontando`).
3. **Ponderação Contínua de Confiança (*Weighted IK* — `pesoVisibilidade`):**
   * Mantém o corte de segurança em `visibilidade < 0.5` (nenhum osso fora do enquadramento é inventado).
   * Na faixa de transição `0.5 <= visibilidade < 0.85`, aplica interpolação esférica (`slerp`) com peso contínuo $w \in [0.25, 1.0]$, amortecendo tremores de oclusão parcial sem afetar landmarks nítidos (`>= 0.85` ou sintéticos).

### 1.2. Prova de Execução
* **Comando:** `cd "C:\Users\marcu\Raven\04 - Estacao\consola"; npm test; npm run build`
* **Cobertura adicionada em [`solucionador.test.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/visao/solucionador.test.ts):**
  * Clamping de hiperflexão de cotovelo/tronco e limites cervicais de *yaw*/*pitch*.
  * Acoplamento escápulo-umeral (`leftShoulder` / `rightShoulder`) em elevação acima da horizontal + preservação do vetor de mundo do úmero.
  * Amortecimento contínuo (*Weighted IK*) para landmarks em penumbra (`0.5 <= vis < 0.85`).

---

## 2. Fatia P1 — `PresenceService` na Estação (Um Estado, N Mundos) · ✅ EXECUTADA E PROVADA (2026-10-23)

Inspirada no `OpenSim.Services.PresenceService`, esta fatia governa onde a Raven está **encarnada** a cada instante dentro da malha de nós ([`plano-agentes-nos-e-admin-2026-10-16.md`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/01-planos/Estacao/plano-agentes-nos-e-admin-2026-10-16.md)).

* **O que foi construído:**
  * No [`servidor.py`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/servidor.py):
    * `Rede.definir_presenca` e `Rede.obter_presenca`: rastreia a superfície ativa (`ativo: bool`, `no_id`, `superficie`, `modo`, `ts`).
    * Se um nó ativo expirar pelo TTL (`30 s`), a presença faz auto-release seguro (zero presenças fantasmas).
    * `GET /api/presenca` e extensão de `GET /api/rede` expondo `presenca`.
    * `POST /api/rede/presenca`: acionado com chave/caminho confiável e transmitido via SSE (`HUB.publicar({"tipo": "presenca", ...})`).
    * `observar`: quando o anúncio da consola traz `corpo_ativo: true/false`, atualiza automaticamente a presença.
  * Na Consola ([`hub.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/canais/hub.ts) e [`observador.tsx`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/lib/observador.tsx)):
    * Adicionados tipos `EncarnacaoPresenca` e função `definirPresenca`.
    * `useObservador` propaga o estado de `corpoAtivo` e `modoVisual` no batimento periódico.
* **Provas executadas:**
  * **Hub Python:** `python visor/test_presenca.py` ➔ `5/5 OK` (inicial inativa, definição direta, takeover por observador ativo, release ao desligar corpo, auto-release por TTL de nó expirado).
  * **Consola:** `npm test` ➔ `79/79 OK` e `npm run build` limpo em 7.39s.

---

## 3. Fatia P2 — O Jogo Godot como `Region Client` da Estação · ⏸ AGUARDA RETORNO DO POUSIO

Quando o [`addons/raven_copilot`](file:///c:/Users/marcu/Documents/abismo/addons/raven_copilot) sair do pousio:
* **Regra OpenSim (`ROBUST` vs. `Region`):**
  * O Godot **não** instancia mais um segundo cérebro desconectado nem mantém memória divergente.
  * Ao abrir uma cena no `abismo`, o addon regista-se no Hub (`POST /api/rede/entrar` com `papel: "regiao_godot"`) e consome o Palácio, a voz e o estado emocional diretamente da Estação (`127.0.0.1:8770` ou LAN).
