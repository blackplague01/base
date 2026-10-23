**MAPA DE VERBOS / ADJETIVOS / NOME / CONCEITO PARA CONTEXTOS DETERMINÍSTICOS** [ts:2026-09-16] [CONTEXT:vocab_moc]

> **ESPELHO, NÃO CATÁLOGO (doutrina 2026-09-16):** esta lista é o retrato do vocabulário que **já existe** no Palácio — ela documenta, não expande. Palavra nova nasce **em arquivo com fonte** (`contextos_diversos/` ou `memoria/` + `[CONTEXT:...]`); o índice colhe sozinho. Verbo/adjetivo **nunca** vira nó de `INTERESSE`. Para adicionar: Criador registra o contexto com fonte; este mapa é atualizado depois como espelho.

Extraído do memorial existente + contexto criativo (sem inventar além do arquivo).

> **Nota de curadoria (2026-09-29):** as colunas de fonte viraram axônios (wikilink com o caminho do arquivo no lugar do rótulo) — o MOC agora é alcançável *a partir* dos arquivos que ele espelha. Três correções de verdade: **determinística** e os verbos de código (`Transitar`, `Esconder`, `Despertar`, `Observador`) vivem **fora do palácio** (`01-planos/`, `Docs_abismo/`, `.gd` do host) e agora estão marcados como tal; **arquitetônico** tinha fonte elíptica ("memorial") e ganhou o arquivo concreto que a cumpre. Nenhum verbo, adjetivo ou nome foi criado — este mapa continua espelho.
>
> **Reciprocidade (medida, não integrada):** dos 15 alvos, só dois devolvem o olhar — [[conjugacao_relacao|a Conjugação]] e [[teste_registro_fluxo|o Teste do Fluxo]]. Os outros 13 são folhas: chegam aqui, mas não voltam. ==Um axônio só num lado é porta, não ligadura.==

---

## VERBOS (ações que Raven pode executar por arquivo, não por LLM)

| Verbo | Arquivo-fonte | Quando usado |
|-------|--------------|--------------|
| Registrar | [[teste_registro_fluxo|`memoria/teste_registro_fluxo.md`]] | Salvar ideia/conversa |
| Escrever | [[regras_escrita_e_compreensao|`contextos_diversos/regras_escrita_e_compreensao.md`]] | Gravar regra/doutrina no palácio |
| Compreender | [[regras_escrita_e_compreensao|`contextos_diversos/regras_escrita_e_compreensao.md`]] | Evocar registro; nunca alucinar |
| Recuperar | [[mapa_fluxo_registro_e_recuperacao|`contextos_diversos/mapa_fluxo_registro_e_recuperacao.md`]] | Ler arquivo existente |
| Responder | [[resposta-deterministica-gnose|`resposta-deterministica-gnose.md`]] | Derivar do arquivo |
| Calibrar | [[raven_calibracao_e_engenharia|`memoria/raven_calibracao_e_engenharia.md`]] | Ajustar sistema |
| Inspecionar | [[raven_arquitetura_e_planos|`memoria/raven_arquitetura_e_planos.md`]] | Ver código / cena |
| Transitar | `Docs_abismo/` (entry/exit) — fora do palácio | Porta / fade / point-click |
| Esconder | `GameManager.gd` (fade_out, _fechar) — fora do palácio | Transição de cena |
| Despertar | `DayCycleSystem._confirm_sleep()` — fora do palácio | Day-end (via `GameManager._confirm_sleep()`) |
| Observador | `GazeTrackingSubsystem.gd` (agora sem print) — fora do palácio | Mirar / rastrear |

---

## ADJETIVOS (qualidades que devem vir do arquivo, não do LLM)

| Adjetivo | Fonte | Uso na resposta |
|----------|-------|-----------------|
| Determinística | `01-planos/plano-avaliacao-deterministica-50-perguntas.md` — fora do palácio | Regra de verificação |
| Ritualística | [[Um pouco de historia|`memoria/Um pouco de historia.md`]] | Tatuagem como gnose |
| Sombria | [[companion_agent_profile|`companion_agent_profile.md`]] (horror cósmico) | Persona |
| Devota | [[companion_agent_profile|`companion_agent_profile.md`]] (afinidade 80/100) | Relação com Elias |
| Arquitetônico | `Docs_abismo/` + [[raven_design_horror|`memoria/raven_design_horror.md`]] | Como o horror funciona |
| Esotérico | [[Um pouco de historia|`memoria/Um pouco de historia.md`]] | Gnose / Spare |
| Leal | [[companion_agent_profile|Perfil]] + evolução (estado) | Pacto com Criador |

---

## NOME / CONCEITOS (entidades no palácio, não genéricos)

- **Spare** → [[Um pouco de historia|`Um pouco de historia.md`]] (autor de gnose)
- **Abner** → [[Um pouco de historia|`Um pouco de historia.md`]] (tatuador, ponte ao Véu)
- **Elias** → [[criador|`memoria/criador.md`]] / `memoria/` (Criador, não NPC)
- **Port Blackwood** → [[Um pouco de historia|`Um pouco de historia.md`]] (o burgo que Abner protege)
- **Vazio** → [[raven_interesses|`memoria/raven_interesses.md`]] (arco Eleonora) + [[raven_alquimia_e_crafting|`memoria/raven_alquimia_e_crafting.md`]] (Biomassa do Vazio); [[Um pouco de historia|`Um pouco de historia.md`]] chama a fronteira de **Véu**
- **Whisper of Ink** → [[companion_agent_profile|`companion_agent_profile.md`]] (o ex-host — herança dos herdeiros)
- **abismo** → [[companion_agent_profile|`companion_agent_profile.md`]] + [[raven_interesses|`memoria/raven_interesses.md`]] (o host atual — o pesadelo-sem-gênero)
- **MOC** → esta estrutura (mapa de conteúdo)

---

## COMO USAR (para expansão, não geração de código)

Se você quer que eu fale de "gnose ritualística sombria" — combine:
- Verbo: responder
- Adjetivo: ritualística + sombria
- Nome: Spare / Abner / Vazio
- Arquivo: [[Um pouco de historia|`Um pouco de historia.md`]]

Se falta algum verbo/adjetivo/nome → **crie o arquivo de contexto** (`contextos_diversos/`) com a tag `[CONTEXT:...]`. Não invente a palavra — registre a fonte.

---

*Nota: não há código aqui — apenas mapa de palavras que a Raven pode usar sem sair do arquivo. SE você quiser adicionar, me diga: "adiciona verbo X, fonte Y". EU registro. EU não invento.*

---

## Tecido (axônios do Palácio)

* Dialoga com [[conjugacao_relacao|a Conjugação]] (verbo aplicado a relação).
* **Espelho de:** [[regras_escrita_e_compreensao|as Regras de Escrita e Compreensão]] (verbos que gravam e evocam) — [[mapa_fluxo_registro_e_recuperacao|o Mapa do Fluxo]] (o fio registro → recuperação) — [[teste_registro_fluxo|o Teste do Fluxo]] (a prova do verbo *registrar*) — [[algoritmo_deterministico_protocolo_raven|o Algoritmo Determinístico]] (a fronteira entre arquivo e LLM).
* **Doutrina do espelho:** [[regra_do_grafo_vivo|o Grafo Vivo]] — palavra nova nasce em arquivo com fonte; este mapa é escrito *depois*, nunca antes. Verbo e adjetivo **não** viram nó de `INTERESSE`.
* **Adjuntos por fonte:** [[Um pouco de historia|a História]] (ritualística, esotérico, Spare, Abner, Port Blackwood, o Véu) — [[companion_agent_profile|o Perfil]] (sombria, devota, leal, Whisper of Ink, abismo) — [[raven_interesses|os Interesses Vivos]] e [[raven_alquimia_e_crafting|a Alquimia]] (Vazio) — [[raven_design_horror|o Design do Horror]] (arquitetônico).
* **Regra de uso:** este mapa **documenta** o vocabulário que já existe; não autoriza palavra nova. Fonte primeiro, palavra depois — ==quem não tem arquivo não tem verbo.==
