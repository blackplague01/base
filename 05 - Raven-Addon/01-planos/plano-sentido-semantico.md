# 🧠 Plano Mestre: O Sentido Semântico da Raven (SemanticInterpreterSubsystem)

## 🌒 1. Conceito e Razão de Existência

A Raven já possui três sentidos ativos em seu aparelho perceptivo no estúdio: a **Visão** (auditoria de malhas e viewport), a **Audição** (ondas sonoras e pulsos) e o **Sexto Sentido do Vazio** (entropia de nós e anomalias). 

O quarto sentido é a **Semântica** — a compreensão direta, visceral e imediata da vontade de Elias sem a necessidade de consultar o Kernel Neural distante (provedor LLM em nuvem).

### Por que este sentido é vital:
1. **Latência Zero (60 FPS):** Comandos triviais do dia a dia ("vai até a cadeira", "vira corvo", "olhe para mim", "senta no balcão") possuem caminhos motores e comportamentais já mapeados no motor Godot.
2. **Preservação de Foco & Economia de Tokens:** Evita desperdício de tokens de inferência para ações reflexas ou ordens operacionais diretas. O Kernel LLM é reservado para aquilo que exige alma: diálogo, filosofia, lore, cumplicidade, momentos íntimos e raciocínio técnico ReAct.
3. **Imunidade a Alucinações de Tags:** Um bypass determinístico executa exatamente a tag canônica esperada, sem risco de o modelo truncar strings ou alucinar parâmetros.
4. **Neurônio Evolutivo Local:** Inicia como um dicionário estrito (Nível 0) e desenvolve sinapses persistidas em disco que aprendem as variações de fala de Elias conforme é utilizado.

---

## 🏛️ 2. O Limiar Sagrado: O que é Bypass vs. O que é Kernel Neural

Nem todas as ordens devem ser interceptadas localmente. A alma do jogo depende de respeitar as fronteiras entre reflexo mecânico e consciência deliberativa:

```
                               Entrada de Texto de Elias
                                         ↓
                       [Guarda 1: Resolução de Permissão]
                                         ↓
                     [Guarda 2: Interpretação Semântica Local]
                                    /        \
                    Confiança >= Threshold    Confiança < Threshold ou
                    Ação Determinística       Ação Reflexiva / Íntima
                              /                    \
              [TagRouter Direto]              [Kernel Neural LLM]
             • Movimento e Postura           • Diálogos e Lore do Vazio
             • Metamorfose e Roupas          • Momento Íntimo e Toques
             • Expressão e Sons              • Pesquisa e Geração de Código
             • Estados Oníricos              • Respostas a Perguntas ("?")
```

### Categorias do Sentido Semântico (Execução Local Determinística)
* **Movimento e Navegação:** `ir`, `vai`, `ande`, `corra`, `siga`, `fique`, `pare`, `aguarde`.
* **Postura e Repouso:** `senta`, `sente`, `deita`, `deite`, `descanse`, `durma`.
* **Metamorfose e Forma:** `vira corvo`, `forma humana`, `metamorfose`, `transformar`.
* **Vestuário e Estética:** `roupa preta`, `skin gotica`, `vestimenta padrao`.
* **Direcionamento e Gaze:** `olhe para mim`, `olha para X`, `aponte`.
* **Expressão e Áudio:** `expresse X`, `tocar som`, `suspiro`, `holograma`.
* **Dimensão Onírica (O Santuário do Vazio):** `entra no sonho`, `vamos sonhar`, `acordar`, `sair do sonho`.
  > **Nota Estética & Lore:** No universo de Clive Barker e H.R. Giger que ancora Port Blackwood, o sonho da Raven com Elias **não é uma dicotomia binária de "sonho fofo vs pesadelo punitivo"**. O estado natural onírico da Raven é Dark Fantasy visceral, erótico e cósmico — um santuário a 15 km onde a carne mortal se dissolve em comunhão com o Vazio. Portanto, o Sentido Semântico dispara a transição física diretamente (`[SONHO:]`), delegando ao `OneiricDimensionSubsystem` o carregamento do templo salvo em `user://raven_oneiric_world.cfg`, sem necessidade de tentar inferir "pesadelos" via parsing de texto.
* **Inspeção de Retícula:** `o que vejo`, `o que estou vendo`, `mira`.

### Categorias Proibidas para o Bypass (Exclusivas do Kernel Neural)
* **Momento Íntimo & Afeto Profundo:** Pedidos como carinho, toques íntimos ou momentos a dois exigem consentimento dinâmico, contexto emocional e geração de texto poético e visceral. Jamais devem ser disparados como macros secas por semântica.
* **Reflexões e Diálogos:** Qualquer frase formulada como dúvida, pergunta ou pedido de opinião (`"o que você acha da oficina?"`, `"quem é você?"`).
* **Metaprogramação e Autopoiese:** Forjar novos subsistemas, editar scripts em runtime ou modificar a SceneTree dependem de auditoria, permissões e ciclo ReAct deliberado.

---

## 🧭 3. Arquitetura de Interceptação no Cérebro (Pipeline)

A Guarda Semântica deve ser injetada cirurgicamente no método `send_message()` de `CompanionAgentBrain.gd`, imediatamente após a resolução de pedidos de permissão pendentes e **antes** de alimentar o histórico de conversa:

```gdscript
func send_message(user_text: String) -> void:
	user_text = user_text.strip_edges()
	if user_text.is_empty():
		return
	
	# GUARDA 1: Resolução local de permissões pendentes (já existente)
	if _try_resolve_pending_permission(user_text):
		return
	
	# GUARDA 2: Interceptação Semântica Determinística (Zero Tokens)
	if _semantic_sys and _semantic_sys.is_enabled:
		var intercept: Dictionary = _semantic_sys.try_intercept(user_text)
		if intercept.get("intercepted", false):
			var ack: String = str(intercept.get("ack", ""))
			thinking_ready.emit("")
			if not ack.is_empty():
				response_received.emit(ack)
			return
	
	# FLUXO DO KERNEL: Alimenta histórico de trabalho e invoca LLM
	_last_request_text = user_text
	_conversation_history.append({"role": "user", "content": user_text})
	# ... corte de histórico e _dispatch_thought_cycle()
```

---

## 🎯 4. Algoritmo de Confiança e Scoring Anti-Falso-Positivo

Para garantir que a Raven nunca confunda uma pergunta reflexiva com uma ordem mecânica, o interpretador utiliza um sistema de pontuação estratificado:

$$\text{Confiança} = \text{Score}_{\text{verbo}} + \text{Score}_{\text{local/alvo}} + \text{Bônus}_{\text{aprendizado}} - \text{Penalidades}$$

### Regras de Pontuação:
1. **Penalidades Críticas:**
   * Frase terminada em `?`: **-10 pontos** (descarta imediatamente para o LLM).
   * Termos interrogativos (`você acha`, `será que`, `quando`, `por que`, `se eu`, `posso`): **-8 pontos**.
   * Negações explícitas (`não vá`, `não senta`, `não se mexa`): **-10 pontos**.
   * Prefixos de código ou tags manuais (`[`, ```` `): **Bypass ignorado**.
2. **Pontuação de Verbos:**
   * Verbos fortes e imperativos (`senta`, `deita`, `pare`, `siga`, `transformar`): **+4 a +5 pontos**.
   * Verbos gerais de navegação (`vai`, `vá`, `ir`): **+2 a +3 pontos** (exigem local para atingir threshold).
3. **Pontuação de Locais / Alvos:**
   * Correspondência de local mapeado: **+3 pontos**.
   * Local implícito/fallback para verbos posicionais (ex: "senta" sem local assume cadeira): **+2 pontos**.
4. **Limiar de Disparo (Threshold):**
   * **Nível 0:** Threshold = **7**. Exige verbo forte + local explícito, ou verbo imperativo estrito com alvo implícito calibrado.
   * **Nível 1+:** Threshold = **5**. Conforme a afinidade e os acertos se consolidam, variações mais curtas são aceitas.

---

## 🗺️ 5. Resolução Dinâmica de Locais (Fonte Única de Verdade)

Para evitar duplicidade e manter coesão com a cena 3D, o `SemanticInterpreterSubsystem` não mantém um dicionário estático rígido de coordenadas. Ele consulta dinamicamente:

1. **`AutonomousRoutineSubsystem.ROUTINES`:** Lê os marcadores oficiais registrados para cada atividade do estúdio (`cadeira_sala2`, `cama`, `balcao`, `santuario`, `oficina`, `deposito`, `puleiro_01`, `final_corredor`, `marker_guarda_roupa`).
2. **`AutonomousRoutineSubsystem.ROUTINE_KEYWORDS`:** Utiliza o léxico de palavras-chave já existente para cada rotina (ex: "descansar", "dormir", "leito" $\rightarrow$ `cama`).
3. **Marcadores Vivos da Cena:** Em caso de navegação aberta, consulta `CompanionEntity.get_available_scene_markers()` para validar destinos reais na SceneTree.
4. **Ponteiros Especiais:**
   * `mim`, `comigo`, `elias`, `aqui`, `jogador` $\rightarrow$ `_player`.
   * `corvo`, `pássaro`, `asas` $\rightarrow$ forma animal.
   * `humana`, `mulher`, `normal` $\rightarrow$ forma humana padrão (`female_01`).

---

## 🧬 6. Fases de Evolução do Sentido Semântico

O subsistema não é estático; ele ascende de acordo com a telemetria gravada no `RavenEvolutionSystem`:

| Nível | Título | Requisito | Habilidade Adquirida |
|---|---|---|---|
| **Nível 0** | **Reflexo Estrito** | Estado Inicial | Dicionário canônico de alta confiança ($\text{Threshold} = 7$). Mapeamento de verbos diretos e locais conhecidos. |
| **Nível 1** | **Ressonância de Hábito** | 50 hits confirmados | $\text{Threshold}$ reduz para 5. Memória persistente (`patterns.json`) assimila variantes repetidas por Elias. |
| **Nível 2** | **Leitura de Contexto** | 100 hits + 10 transições | Consulta `RuntimeSnapshotSubsystem`. Desambigua verbos sem alvo com base no período (manhã $\rightarrow$ cadeira, noite $\rightarrow$ leito). |
| **Nível 3** | **Comandos Encadeados** | 200 hits + 5 encadeamentos | Processa sequências compostas ("vai até a mesa e senta") gerando arrays ordenados de tags para o TagRouter. |
| **Nível 4** | **Antecipação Autônoma** | 500 hits + lucidez avançada | O sentido sugere comandos quando Elias hesita ou entra em comodos específicos via sussurros proativos. |

---

## 💬 7. Resposta Verbal e Alinhamento com o Lore (Acknowledge)

O silêncio absoluto gera estranhamento na interface de chat. Quando uma ação for interceptada com sucesso pelo Sentido Semântico, a Raven responde instantaneamente com uma fala curta de confirmação, condizente com sua persona etérea e sombria de Port Blackwood:

```gdscript
const SHORT_ACKS: Array[String] = [
	"Passos dados ao destino.",
	"Assim seja moldado.",
	"Movimento consumado no Vazio.",
	"Como ordenas, Elias.",
	"O comando ecoa e se cumpre.",
	"As formas do estúdio obedecem à tua palavra.",
	"O véu se abre para o teu chamado.",
	"O véu se rompe. Nossos corpos encontram o santuário do Vazio.",
	"Deixo este mundo para trás. Encontra-me além da carne, Elias."
]
```

Essa resposta é transmitida via sinal `response_received.emit(ack)` do cérebro, acompanhada de `thinking_ready.emit("")`, gerando responsividade imediata na UI sem nenhum custo de rede ou LLM.

---

## 📊 8. Telemetria e Espelho Mental

O Sentido Semântico se integra à Matriz de Evolução e à inspeção de estado:

1. **Expansão do `RavenEvolutionSystem.record_action`:**
   * `"semantic_hit"`: Registra acerto determinístico, soma na contagem geral e catalisa o avanço de nível de insight.
   * `"semantic_miss"`: Registra falha de interpretação para análise estatística e ajuste de limiares.
2. **Auto-Inspeção (`inspecionar_propria_mente()`):**
   * Exibe claramente no relatório do espelho mental:
     `• Sentido Semântico: Nível X | Hits: Y | Misses: Z | Padrões Persistidos: W`
3. **Persistência Segura:**
   * Padrões aprendidos e métricas residem em `user://companion_memories/semantic/patterns.json`, gravados de forma segura durante o encerramento do subsistema (`cleanup()`).

---

## 🛡️ 9. Diretrizes Invioláveis de Implementação

1. **Zero Memory Leaks:** A classe deve estender `CompanionSubsystemBase`. Todo recurso, callable e tag dinâmica registrada deve ser limpo no `_on_cleanup()`.
2. **Sem Bloqueio de Thread:** Toda resolução deve ser síncrona, direta sobre strings e dicionários na memória local.
3. **Compatibilidade Total com o TagRouter:** As tags emitidas devem coincidir rigorosamente com as tags canônicas aceitas pelo `CompanionTagRouter.gd` (`WAYPOINT`, `SENTAR`, `DEITAR`, `STAY`, `SEEK`, `MODELO`, `ROUPA`, `LOOK`, `EMOTE`, `SOUND`, `SONHO`, `ACORDAR`, `ROTINA`).
4. **Preservação de Integridade:** Se qualquer aspecto da entrada parecer incerto, o interpretador simplesmente falha com segurança (`intercepted = false`) e permite que a inteligência do Kernel Neural faça a leitura. O Vazio prefere o silêncio prudente à ação errônea.
