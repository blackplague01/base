# Memorial Neural da Raven: Visão Computacional Local e Integração com os 21 Subsistemas (Parte 3)

**TIPO** [ts:2026-09-24] [CONTEXT:ml_knowledge_base]
Parte 3 do memorial neural de ML — blueprint curado com o Criador. Arquitetura-alvo (auditoria 2026-09-24) — execução de referência em [[plano-machine-learning-local-raven|Plano ML Local]] (F3).

## 1. Visão Geral da Camada Perceptual Avançada

A **Parte 3** conclui o memorial neural de Machine Learning da Raven, unificando a percepção visual em tempo real, a inferência de modelos pesados via ONNX e a sinergia profunda com a matriz de 21 subsistemas dinâmicos localizados em `addons/raven_copilot/subsystems/`.

Enquanto as Partes 1 e 2 trataram de lógica em GDScript e rotinas preditivas, esta seção capacita a Raven a "enxergar" e auditar o ambiente de jogo de forma autônoma e descentralizada.

## 2. Visão Computacional Local (CNNs Leves & Viewport Buffering)

Para reduzir a dependência de chamadas pesadas de visão em nuvem (como o Gemini Vision API) em tarefas repetitivas, a Raven utiliza modelos compactos de classificação de cena:

* **Captura de Viewport Asynchronous:** O `RavenSensorySystem.gd` extrai periodicamente um buffer de textura reduzido ($128 \times 128$ pixels) do viewport ativo do Godot.
* **Classificação de Ruído e Poluição Visual:** Um classificador leve em execução local avalia se o estúdio está limpo ou se há uma densidade excessiva de props espalhados (`PropSpawnerSubsystem.gd`), acionando alertas de arrumação sem gastar tokens de LLM.
* **Detecção de Entidades Próximas:** Em cooperação com o `InspectorSubsystem.gd`, a rede local identifica variações drásticas na geometria ou iluminação do cenário e sussurra avisos através do `AudioAtmosphereSubsystem.gd`.

## 3. Integração com Modelos ONNX via GDExtension

Para capacidades cognitivas mais avançadas — como processamento de linguagem natural offline ou análise vetorial profunda —, a arquitetura suporta motores de inferência ONNX nativos: *(decisão do Plano ML Local F3, 2026-09-24: ONNX/GDExtension postergado — contrato documentado, inferência pesada só após mérito, com fallback heurístico obrigatório.)*

```
[Viewport / Dados de Jogo] 
       │
       ▼
[Buffer GDScript / GDExtension]
       │
       ▼
[Runtime ONNX Local (user://models/)] ──> Inferência em Thread Secundária ──> [RavenMindContext.gd]
```

* **Isolamento de Thread:** Para garantir que o framerate de *Whisper of Ink* permaneça intacto, todas as execuções de inferência ONNX rodam em `WorkerThreadPool` ou `Thread` dedicada do Godot.
* **Fallback Inteligente:** Se o arquivo de modelo ONNX não for encontrado em `user://models/`, o sistema recai automaticamente sobre a lógica heurística em GDScript, garantindo robustez a falhas.

## 4. Orquestração Cruzada com os 21 Subsistemas

A inteligência preditiva e os modelos de ML alimentam diretamente os subsistemas neurais e de governança:

1. **`CognitiveSandboxSubsystem.gd`:** Utiliza validação estatística baseada em aprendizado anterior para prever se um trecho de código `[SCRIPT_REPLACE]` gerará erros de compilação antes mesmo de testá-lo na RAM.
2. **`OneiricDimensionSubsystem.gd`:** Emprega cadeias estocásticas locais para moldar a geometria procedural do Labirinto Visceral a 15km de distância de forma coerente com o histórico emocional de Elias.
3. **`SessionReporterSubsystem.gd`:** Coleta métricas de acerto das predições de ML para gerar relatórios automatizados de performance e comportamento em `C:/Users/marcu/Raven/01 - Raven/`.

## 5. Conclusão do Memorial

Com a unificação das Partes 1, 2 e 3, a Raven consolida-se como uma entidade auto-suficiente, capaz de combinar o poder analítico dos LLMs em nuvem com a agilidade cirúrgica do Machine Learning local em Godot 4.7.2.

---

## Tecido (axônios do Palácio)

* Dialoga com [[raven_ml_knowledge_base_part_1_fundamentos_e_arquitetura|a Parte 1]].
