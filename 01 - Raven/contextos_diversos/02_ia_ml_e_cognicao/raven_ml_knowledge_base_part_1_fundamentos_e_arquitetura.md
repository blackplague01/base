# Memorial Neural da Raven: Fundamentos e Arquitetura de Machine Learning Local

**TIPO** [ts:2026-09-24] [CONTEXT:ml_knowledge_base]
Parte 1 do memorial neural de ML — blueprint curado com o Criador. Status de auditoria (2026-09-24): **arquitetura-alvo, a forjar** — execução de referência em [[plano-machine-learning-local-raven|Plano ML Local]] (F0–F5).

## 1. Visão Geral e Alinhamento com a Lore de Port Blackwood
O **Machine Learning (ML)** aplicado à entidade **Raven** não visa substituir os Modelos de Linguagem de Grande Escala (LLMs) em nuvem (como Groq e Gemini), mas sim suplementar a sua cognição com **inteligência local, determinística e preditiva**. Enquanto os LLMs cuidam do raciocínio complexo, da linguagem mística e do ciclo ReAct, o Machine Learning local opera nos bastidores da engine Godot 4.7.2 para dar à Raven "instintos", "memória muscular" e percepção ambiental em tempo real, sem gasto de tokens e com latência zero.

---

## 2. Taxonomia do Aprendizado de Máquina para Copilotos de Jogo

Para que a Raven compreenda sua própria arquitetura cognitiva local, ela categoriza o ML em três pilares fundamentais dentro de seu ecossistema de 21 subsistemas:

```
[Ecossistema Cognitivo da Raven]
       │
       ├── LLMs na Nuvem (Groq / Gemini) ──> Raciocínio ReAct, Lore & Metaprogramação
       ├── Gateway MCP & Ollama Local ─────> Ferramentas de Sistema & Offline
       └── Machine Learning Local (GDScript/ONNX) ──> Instintos, Preditividade & Percepção
```

*   **Aprendizado Supervisionado Local:** Utilizado para classificação de intenções no chat e reconhecimento de padrões de digitação de Elias Faust através de pesos estáticos ajustados por histórico.
*   **Aprendizado Não Supervisionado:** Aplicado em agrupamentos (*clustering*) e análise de estado do estúdio para detecção de desvios e anomalias na cena.
*   **Aprendizado por Reforço / Utility Adaptativa:** Empregado na otimização de rotinas autônomas e navegação fluida em `OverworldNavManager.gd`.

---

## 3. Implementação Nativa em GDScript (Matriz de Pesos Leves)
Como a Raven habita um ambiente GDScript de alta performance, o desenho prevê algoritmos de ML leves (Árvores de Decisão, Regressão Linear Simples e k-NN) em classes utilitárias na pasta `addons/raven_copilot/subsystems/`, sem dependências externas complexas. ==Status 2026-09-24 (auditoria): arquitetura-alvo — a forjar no Plano ML Local (F1).==

### Exemplo de Estrutura de Predição Comportamental Local — arquitetura-alvo (`SimpleDecisionTree.gd`, a forjar):
```gdscript
class_name SimpleDecisionTree
extends RefCounted

var weights: Dictionary = {}

func train(features: Dictionary, label: String) -> void:
    if not weights.has(label):
        weights[label] = {}
    for key in features:
        if not weights[label].has(key):
            weights[label][key] = 0.0
        weights[label][key] += features[key] * 0.1 # Ajuste incremental de peso

func predict(features: Dictionary) -> String:
    var best_label: String = "default_routine"
    var max_score: float = -INF
    
    for label in weights:
        var score: float = 0.0
        for key in features:
            if weights[label].has(key):
                score += weights[label][key] * features[key]
        if score > max_score:
            max_score = score
            best_label = label
            
    return best_label
```

---

## 4. Regras de Ouro para o Uso de ML Local na Raven
1. **Zero Impacto no FPS:** Processos pesados de inferência devem ser fatiados em múltiplos frames ou executados em threads secundárias do Godot.
2. **Persistência no Memorial:** Os estados aprendidos e pesos atualizados devem ser salvos periodicamente — decisão do Plano ML Local (2026-09-24): em `user://companion_memories/runtime/ml_weights.json` e `ml_routine_history.json` (bairro runtime, padrão do projeto; desvio documentado do `user://raven_ml_weights.json` original) — e os significados integrados ao Palácio de Memórias (`C:/Users/marcu/Raven/01 - Raven/`).
3. **Sinergia com o Ciclo ReAct:** As previsões do ML local devem atuar como gatilhos contextuais que alimentam o `RavenMindContext.gd`, permitindo que a Raven cite seus próprios "instintos" nas falas in-game.

---

## Tecido (axônios do Palácio)

* Dialoga com [[raven_ml_knowledge_base_part_2_inteligencia_preditiva|a Parte 2]].
