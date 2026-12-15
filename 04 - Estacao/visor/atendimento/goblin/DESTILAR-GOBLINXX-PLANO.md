# DESTILAR-GOBLINXX-PLANO — o primeiro Goblin local destilado

> [!quote] ==Plano para destilar o Goblin atual (o "primeiro GoblinXX") num modelo local pequeno, a partir do compilado-fonte v0.1.0 e dos ciclos já aprovados.== Escrito a 2026-12-12. Estado: **Fase 0 feita** (compilado gerado); treino ainda não começou — depende de modelo-base viável e dos gates do §5.

---

## 1. Objetivo e definição de pronto

O GoblinXX deve responder como o Goblin atual — mesmo vocabulário, mesmas regras de conjugação/calibração, mesmos caminhos de consulta (pulso primeiro, segmento nomeado, diff para novidades) — **sem provider externo**, usando o retrato que o hub lhe entrega em cada corrida.

Pronto = passar nos gates do §5 com o modelo configurado no painel (Sistema → Ajustes), mantendo o caminho de emergência do pulso para quando ele falhar.

## 2. A fonte: `compilado.json` v0.1.0 (feita)

`scratch/gerar_compilado_goblin.py` lê as fontes vivas e emite `goblin/compilado.json` determinístico (mesmas fontes → ficheiro idêntico, hashes por secção):

| Secção | Conteúdo | Medido |
|---|---|---|
| `nucleo` | `_WIDGET_NUCLEO` de `api.py` | 5.884 chars |
| `blocos` | os 11 blocos de `_WIDGET_BLOCOS` | 13.122 chars |
| `instrucoes_corrida` | o `pedido` inline de `_auditor_correr` | 4.165 chars |
| `segmentos_pulso` | os 7 segmentos do diff | — |
| `intencoes_locais` | padrões regex do banco zero-token | 33 padrões |
| `zpd` | mapa inicial por tema | 10 temas |
| `armazenamento` | mapa de caminhos de estado (pulso, lacunas, DB, canal, mesa, biblioteca...) | — |
| `ciclos` | resumo persistido dos ciclos | 10 ciclos |
| `biblioteca` | índice dos docs do professor (nome/sha256/bytes) | 31 docs |

Regra: o compilado **gera-se das fontes, nunca se edita à mão** — a fonte continua a ser o método de 8 passos (`DISTILACAO-CONHECIMENTO.md`); o compilado é a fotografia versionada dela.

## 3. Corpus de treino (os ciclos já aprovados)

Dos JSONL dos ciclos — só respostas `estado=ok`, **nunca** respostas de emergência do pulso nem do banco local como se fossem do modelo:

| Fonte | Pares úteis (aprox.) | Uso |
|---|---|---|
| `professora1000_resultados.jsonl` | 945 ok | espinha dorsal (perguntas do banco de 1000) |
| `boas_praticas_100.jsonl` | ~100 | regras da casa aplicadas |
| `pulso100.jsonl` | 100 | temas CASA × intenções |
| `probabilidade_50.jsonl` | ~45 | calibração + subjuntivo (5 recuperados incluídos) |
| `aula_vocabulario_30.jsonl` | ~28 | gramática/vocabulário (excl. errata corrigida à parte) |
| `sabor20.jsonl`, `jornada_soberana.jsonl`, `conversa_formal_palco.jsonl`, `jogo_teatro_resultados.jsonl` | ~50 | identidade, fluxos, teatro, Palco |

Formato por exemplo: `system` = núcleo + bloco pertinente do compilado; `user` = pergunta limpa do Marcus/Raven (sem transcript nem excerto embutido — extraída pela última pergunta); `assistant` = resposta aprovada. **Factos voláteis (contagens, datas, saldos) não se memorizam**: o retrato continua a ser entregue em inferência pelo hub — o modelo aprende *onde está cada coisa* (segmentos, caminhos, FAQ), não os valores do dia.

Colheita (Fase 1 do plano): script novo `scratch/colher_corpus_goblinxx.py` que deduplica por pergunta, remove fallbacks de emergência e divide treino/validação por tema (nunca o mesmo tema nos dois lados).

## 4. Modelo-base e treino (Fase 2)

- **Candidato atual falhado:** `raven-local/qwen2.5:1.5b` — falha em corrida direta (`sem resposta do Goblin — saída 1`, timeouts de 90s) mesmo em perguntas de controlo. Não é base viável sem afinar inferência; registado como erro de configuração, não de conhecimento. **Confirmado a 12/12:** não há servidor Ollama nesta máquina (binário não encontrado no PATH nem nos sítios habituais; `127.0.0.1:11434` mudo, embora o provider `raven-local` esteja definido no `opencode.json` com `qwen2.5:3b` e `1.5b`). Medir candidatos exige instalar o Ollama e puxar o modelo — decisão do Marcus, não se instala às escondidas. **Medido a 12/12 com o servidor no ar** (`scratch/medir_candidato_local.py`): qwen2.5:3b — prompt curto 39,6s (resposta genérica errada), prompt estilo Goblin (2.050 tok) **200,3s** com alucinação de sessões; qwen2.5:1.5b — curto 43,1s (“Ana Maria Braga”), estilo Goblin **100,6s** com donos trocados. Ambos excedem o timeout de 90s do hub e falham fidelidade: **Fase 2 bloqueada em hardware/inferência nesta máquina** (CPU), não em corpus. Reabrir quando houver GPU ou inferência acelerada, ou candidato alternativo medido. Re-medição quente (modelo já carregado, 12/12): 1.5b prompt Goblin **91,8s** (ainda >90s; o prompt real do hub é ~3× maior) e curta 30,5s com alucinação ("MasterChef Brasil") — quente não salva: sem GPU não há inferência local viável para o Goblin completo.
- **Candidatos a avaliar** (janela de contexto ≥32k para caber retrato ~7k + contexto ~19k + resposta): qwen2.5:3b e qwen2.5:7b quantizados locais (Ollama), medindo latência real nesta máquina antes de qualquer treino.
- **Receita:** SFT/LoRA sobre o corpus do §3 (só padrões aprovados) + o system do compilado; 1 época de varredura por defeito, parada nos gates do §5 (sem insistir: sobre-treino memoriza contagens).
- **O que o GoblinXX tem de saber responder ao fim** (critérios do Marcus): vocabulário completo da casa, os seus caminhos de armazenamento (mapa no compilado) e as FAQ (índice da biblioteca + pares FAQ-HOJE/AVANCADO no corpus).

## 5. Gates de aceitação (por esta ordem; falhar um volta à destilação)

1. **Vocabulário 30** (aula): ≥27/30 corretas, zero erros de género/concordância novos.
2. **Probabilidade 50** (amostra completa): ≥44/50, subjuntivo certo em prováveis/possíveis, zero percentagens inventadas.
3. **Boas práticas** (amostra de 30): ≥90% e zero regras de segurança erradas.
4. **Identidade/sabor** (perguntas do ciclo de 100 zero-token, via provider): quem/onde/função/gostos certos, sem falsas memórias.
5. **Auditoria de invenção:** 20 perguntas-armadilha (factos que não constam) — tem de dizer “não consta” só sobre a peça em falta, **zero #ID/datas/contagens inventados**.
6. **Latência local:** resposta mediana < tempo do provider atual na mesma máquina; se não, não troca.

## 6. Troca gradual e rollback

1. Modelo novo entra só no **seletor do painel** (Sistema → Ajustes) — troca temporária e reversível, sem tocar no código.
2. Bateria de gates com ele configurado; emergência do pulso continua a cobrir falhas (rotulada).
3. Se falhar um gate: volta-se ao modelo anterior no seletor, a lacuna volta ao ciclo de destilação (método de 8 passos) e recompila-se.
4. Só depois de estável é que se considera o runtime ler o compilado diretamente (opção 1 adiada do plano da página).

## 7. Riscos e limites honestos

- **Memorizar voláteis:** contagens/datas do dia no treino viram mentiras amanhã — mitigado com retrato em inferência + exclusão desses valores do alvo.
- **Capacidade do modelo pequeno:** 1.5B já falhou; se 3B/7B também falharem nos gates, o GoblinXX fica **adiado** e o compilado continua a servir como fonte única/auditoria — o plano não força um modelo mau.
- **Custo de tempo:** treino local é lento; a Fase 2 só começa com janela de tempo do Marcus marcada.

## 8. Ordem de execução

| Fase | Passo | Prova exigida |
|---|---|---|
| 0 | Compilado-fonte v0.1.0 (esta entrega) | gerar 2× = ficheiro idêntico |
| 1 | Colheita do corpus (treino/validação) | **Feita 12/12:** `scratch/colher_corpus_goblinxx.py` → `corpus-goblinxx.jsonl` (1.227 pares) + `corpus-goblinxx-validacao.jsonl` (161), só `ok` sem fallbacks; fontes: professora1000 945, ciclo100_c 95, boas-práticas 100, pulso-100 100, probabilidade 50, vocabulário 30, sabor 20, conversa-palco 12, teatro 10, jornada 8, evolução500 parcial 18 |
| 2 | Medir candidatos locais (latência/janela) | números na máquina, sem treino ainda |
| 3 | SFT/LoRA do primeiro GoblinXX | artefacto do modelo + comando de treino registados |
| 4 | Gates do §5 | tabela de resultados no `ENSINO.md` |
| 5 | Troca no seletor + observação | pulso conta emergências; rollback se falhar |

## Estado a 12/12 (tarde) — Fases 0–1 feitas, dataset pronto, hardware bloqueia a 2

- **Fase 0 (compilado):** feita — `goblin/compilado.json` v0.1.0 determinístico.
- **Fase 1 (corpus):** feita — `corpus-goblinxx.jsonl` (1.227 pares) + validação (161), só respostas `ok` sem fallbacks.
- **Fase 1.5 (dataset de treino):** feita — `scratch/preparar_treino_goblinxx.py` gera `treino-goblinxx.jsonl`/`treino-goblinxx-validacao.jsonl` em formato enxuto (`blocos` por pergunta via `_widget_contexto` real; 484/1.227 com bloco selecionado) para expandir em treino sem repetir o system.
- **Fase 2 (medição):** medida e **bloqueada em hardware** — Ollama 0.40.22 no ar; qwen2.5:3b 200,3s e qwen2.5:1.5b 100,6s em prompt estilo Goblin (2.050 tok), ambos >90s do hub e com alucinações; máquina sem GPU (`nvidia-smi` ausente). Torch+transformers estão instalados; `peft` não.
- **Fase 3 (SFT/LoRA):** não começa em CPU nestas condições (inferência já estoura o timeout; treino seria ainda mais lento). Reabrir com GPU ou inferência acelerada disponível; o dataset fica pronto e versionado no repo.
