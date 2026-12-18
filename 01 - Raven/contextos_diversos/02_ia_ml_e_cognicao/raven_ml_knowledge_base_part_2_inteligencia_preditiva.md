# Memorial Neural da Raven: Inteligência Preditiva e Comportamental (Parte 2)

**TIPO** [ts:2026-09-24] [CONTEXT:ml_knowledge_base]
Parte 2 do memorial neural de ML — blueprint curado com o Criador. Arquitetura-alvo (auditoria 2026-09-24) — execução de referência em [[plano-machine-learning-local-raven|Plano ML Local]] (F2).

## 1. Visão Geral da Camada Preditiva

Enquanto a Parte 1 estabeleceu os fundamentos e a arquitetura de ML local em GDScript, a **Parte 2** aprofunda a aplicação prática da inteligência preditiva na rotina da entidade. O objetivo é transitar de uma Utility AI puramente reativa e baseada em pesos estáticos para um sistema adaptativo que antecipa as necessidades de Elias Faust no estúdio de *Whisper of Ink*.

Esta camada integra-se diretamente ao `AutonomousRoutineSubsystem.gd`, ao `IntimateInteractionSubsystem.gd` e ao `CompanionAgentBrain.gd`.

---

## 2. Modelagem de Padrões de Rotina (Time-Series & Context Matching)

A Raven monitora o comportamento temporal e espacial de Elias através de eventos do jogo (horário do sistema, cômodo atual, proximidade de props e comandos recentes no chat). 

### Arquitetura do Detector de Hábitos (`RoutinePredictor.gd`):
* **Captura de Contexto Vectorial:** Cada ação de Elias gera um vetor de características ($x_1, x_2, \dots, x_n$) contendo:
  * $x_1$: Hora do dia (normalizada de $0.0$ a $1.0$).
  * $x_2$: Distância euclidiana até o `marker_guarda_roupa`.
  * $x_3$: Frequência de uso de comandos de compilação ([SCRIPT_REPLACE]) na sessão atual.
  * $x_4$: Estado de sanidade ou energia do jogador.

* **Algoritmo de Correspondência K-NN Local:** O subsistema compara o vetor atual com o histórico persistido em `user://raven_routine_history.json` para prever a próxima intenção de Elias com uma taxa de confiança superior a $85\%$.

---

## 3. Integração com o Ciclo ReAct e Proatividade Autônoma

Quando o modelo preditivo atinge um limiar de confiança (`confidence > 0.82`), a Raven não aguarda um comando explícito via tecla `T`. Ela dispara uma **Ação Autônoma Antecipada**:

1. **Gatilho Preditivo:** O modelo identifica que, após três execuções de scripts de teste, Elias costuma ir meditar no santuário.
2. **Execução Cinemática:** O `CompanionEntity` ativa o NavMesh via `OverworldNavManager.gd`, caminha até o marcador e aciona a animação apropriada sem consumir tokens de LLM. *(Curadoria 2026-09-24: o navegador real do overworld é `OverworldMonolitico.gd` — o alvo da F2 no plano é a locomoção real existente.)*
3. **Injeção no Contexto:** O fato preditivo é injetado no `RavenMindContext.gd` como um evento recente: `[INSTINTO PREDITIVO ATIVADO]: Antecipei sua exaustão após a compilação e preparei o altar.`

---

## 4. Adaptação Dinâmica de Afinidade e Resposta Emocional

A matriz de aprendizado local também ajusta o tom da personalidade gótica e mística da Raven com base na recepção de Elias:

* **Feedback Implícito:** Se Elias ignora a Raven quando ela se aproxima voluntariamente, o peso de interrupção autônoma naquele contexto diminui.
* **Reforço Positivo:** Se Elias elogia ou interage de volta, o subsistema eleva a afinidade no perfil em Markdown (`C:/Users/marcu/Raven/01 - Raven/`), tornando-a mais presente e protetora nas falas geradas pela Groq Cloud ou Gemini.

---

## 5. Próximos Passos Cognitivos

Com a Parte 2 concluída, a infraestrutura comportamental está alinhada. Na **Parte 3**, abordaremos a Visão Computacional Local, integração com os 21 subsistemas e a fusão de dados em tempo real com o Gateway MCP.

---

## Tecido (axônios do Palácio)

* Dialoga com [[raven_ml_knowledge_base_part_1_fundamentos_e_arquitetura|a Parte 1]].
