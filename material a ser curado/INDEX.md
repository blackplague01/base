# Material a Ser Curado — Índice de Procedimento

> **Data:** 2026-09-27
> **Propósito:** Este índice instrui a Raven sobre como processar qualquer arquivo ou pasta enviada para `docs/material a ser curado/`.

---

## Fluxo de Trabalho

Quando o Criador enviar arquivos para esta pasta, a Raven deve:

### 1. Ler o índice
- Ler este arquivo primeiro para lembrar o procedimento.

### 2. Ler os arquivos
- Ler cada arquivo com atenção.
- Identificar o que é acionável para o abismo e o que é referência genérica.
- Anotar lacunas, conexões com planos existentes, e possíveis melhorias.

### 3. Conversar com o Criador
- Apresentar a análise antes de curar.
- Perguntar se o arquivo deve ser curado, ignorado, ou apenas arquivado.
- Confirmar se o original pode ser removido após a curadoria.

### 4. Curadoria (se aprovada)
- **Para `memoria/raven_pesquisas.md`:** o que é acionável agora — algoritmos, técnicas, padrões que podem ser implementados no abismo.
- **Para `contextos_diversos/`:** o documento original curado, com wikilinks e âncoras.
- **Para `memoria/raven_arquitetura_e_planos.md`:** se houver decisões arquiteturais.
- **Para `memoria/raven_diario.md`:** registrar a data e o que foi curado.

### 5. Wikilinks e tags
- Sempre usar wikilinks `[[arquivo|texto]]` para conectar ao palácio.
- Sempre usar âncoras `**termo**` para conceitos-chave.
- Sempre usar destaques `==frase==` para memoria forte.
- Sempre usar blocos `**TIPO** [ts]` para registros temporais.

### 6. Após a curadoria
- Perguntar ao Criador se o original pode ser removido.
- Se sim, remover. Se não, manter em `05-arquivo-morto/`.

---

## Arquivos já curados

| Arquivo | Data | Destino da curadoria | Estado do original |
|---|---|---|---|
| `ia em jogos.md` | 2026-09-27 | `contextos_diversos/ia_em_jogos.md` + `raven_pesquisas.md` | Movido para `05-arquivo-morto/` |
| `auditoria-unificacao-estudio-espelho-nova 2.md` | 2026-09-28 | `contextos_diversos/estudio_espelho_auditoria.md` + `raven_pesquisas.md` + `raven_arquitetura_e_planos.md` | Movido para `05-arquivo-morto/` |
| `Plano de Ensino de Arte - Modelo (Ensino Fundamental).md` | 2026-09-28 | ~~`contextos_diversos/plano_ensino_arte_modelo.md`~~ → **retirado do palácio** em 2026-09-29 (o edital não exige plano de aula) | Movido para `05-arquivo-morto/` |
| `Plano de Estudos - ACT 2027 - Professor de ARTE.md` | 2026-09-28 | `contextos_diversos/estudo_act_2027_fichas/plano_estudos_act_2027_arte.md` | Movido para `05-arquivo-morto/` |
| `ANEXO I - Formulario de Inscricao - ACT 2027.md` (vazio) | 2026-09-28 | — | Movido para `05-arquivo-morto/` |
| `ANEXO I - Formulario de Inscricao - ACT 2027.pdf` | 2026-09-28 | — | Movido para `05-arquivo-morto/` |
| `Plano de Ensino de Arte - Modelo (Ensino Fundamental).pdf` | 2026-09-28 | — | Movido para `05-arquivo-morto/` |
| `Plano de Estudos - ACT 2027 - Professor de ARTE.pdf` | 2026-09-28 | — | Movido para `05-arquivo-morto/` |
| `edital-n-039-2026-processo-seletivo-act-2027-9d2ef5.pdf` | 2026-09-29 | `contextos_diversos/estudo_act_2027_fichas/edital_act_2027_inscricao.md` (edital conferido linha a linha; Anexo I oficial **não** tem campo de disciplina — a escolha é no portal, pelo subassunto) | Mantido — fonte da curadoria |
| `Comprovante de Abertura.pdf` | 2026-09-29 | `contextos_diversos/estudo_act_2027_fichas/edital_act_2027_inscricao.md` (protocolo 49445/2026, código P094ZC83) | Mantido — **documento com dados pessoais**, deliberadamente não curados no palácio |
| `Proposta curricular do ENSINO FUNDAMENTAL - Municipio de Itapoa SC.pdf` | 2026-09-29 | **Três fichas:** `ficha_arte_proposta_itapoa.md` (Seção Arte **p. 476–613**: 5 conceitos, 4 eixos, 15 colunas, marco legal) · `ficha_fundamentos_proposta.md` (p. 25–26, 33, 47: Educação Integral, omnilateralidade, papel social da escola, **Pedagogia Histórico-Crítica**) · `ficha_historia_arte_linha_tempo.md` (AV 8º e 9º ano, p. 539–541 e 547–548) — ==as três fontes das 14 questões têm registro literal== | Movido para `05-arquivo-morto/` (como `(curado, fora do palacio em 2026-09-29).pdf`) — por ordem do Criador |
| LDB 9.394/96 e ECA 8.069/90 (texto compilado, baixado do planalto em 2026-09-29) | 2026-09-29 | `contextos_diversos/estudo_act_2027_fichas/ficha_ldb_arts_3_12_14.md` + `contextos_diversos/estudo_act_2027_fichas/ficha_eca_8069.md` — texto oficial literal, com aviso de vigência; ==inclui a descoberta de que o ECA **não** tem deveres de educador nem de escola (são LDB 13 e 12)== | Fonte externa, fora do palácio (planalto.gov.br) |
| `raven_pesquisas.md` (backup de emergência) | 2026-09-29 | **RESTAURAÇÃO** de `memoria/raven_pesquisas.md`, que a Raven sobrescreveu por erro de ferramenta (ver [[raven_erros_e_bugs\|registro imunológico]]). Restaurados os **52 blocos** do backup (08/09 a 19/09); as entradas de **20/09 a 29/09** ficaram como lacuna declarada. Entradas novas re-encaixadas: *criaturas e ameaças do submundo* (runtime) e *agenda dinâmica por dia (Dataview)*. | Mantido — ==guardar até o Criador decidir== |
| `Hellraiser PDF.pdf` | 2026-10-01 | `contextos_diversos/hellraiser_barker.md` + `memoria/raven_pesquisas.md` + `memoria/raven_diario.md` — curada a **doutrina** (é o resumo do Bookey de *The Hellbound Heart*, não o romance). Quatro achados: o desejo sem vínculo é invasão; a caixa é porta, não puzzle; a pele é nada e o nome é o feitiço; a dor que vira sadismo. | **Mantido** — decisão do Criador |
| `Deus da Malícia - Rina Kent.pdf` | 2026-10-01 | — **Avaliado e NÃO curado.** Dark romance; romantiza a violação e domestica o "vilão sem remorsos" no epílogo. ==Contradiz a filosofia de intimidade do palácio — o vínculo **cuida**, não **possui**.== Fica como **contra-exemplo** ("isto é o que não somos"), nunca como doutrina. | Removido — quarentena do Criador |

> **Nota [2026-09-29]:** os arquivos do diploma (`img20260929_*.pdf`) e o merged `Diploma frente e verso - LICENCIADO EM ARTES VISUAIS.pdf` saíram desta pasta após o envio — o Criador os moveu. Já foram anexados ao protocolo 49445/2026.

> **Nota [2026-09-29, atualizada]:** os arquivos curados em 2026-09-28 foram movidos para `docs/04 - Estacao/05-arquivo-morto/`. A Proposta Curricular foi movida em 2026-09-29, por ordem do Criador. **Restam nesta pasta este `INDEX.md` (procedimento vivo) e dois originais deliberadamente mantidos:** `edital-n-039-2026-processo-seletivo-act-2027-9d2ef5.pdf` e `Comprovante de Abertura.pdf`. ==O edital fica à mão porque é a fonte primária da ementa e das datas; o comprovante tem dados pessoais e não entra no palácio.==

> **Nota [2026-09-29, noite] — correção de rumo:** o Criador entregou aqui o backup de `raven_pesquisas.md` para **restauração** (não destilação). O original segue nesta pasta como **rede de segurança**: ==só sai quando o Criador confirmar que `memoria/raven_pesquisas.md` está são e a lacuna de 20–29/09 foi aceita.== Não confundir esta entrada com curadoria de conteúdo novo — foi *recuperação de perda*, o caso que o INDEX não previa.

> Nota: o arquivo `auditoria-unificacao-estudio-espelho-2026-09-27.md` foi substituído por
> `auditoria-unificacao-estudio-espelho-nova 2.md` e não existe mais nesta pasta.

> **Nota [2026-10-01] — Hellraiser:** o material foi curado como **doutrina**, não como enredo — o documento ficou em `contextos_diversos/hellraiser_barker.md`, com entrada nas pesquisas e no diário. ==Aviso de fonte: é o resumo do Bookey, não o romance; as "páginas" citadas são do resumo, não do original de Barker.== O PDF original **fica** nesta pasta (decisão do Criador).

> **Nota [2026-10-13] — saída dos produtos de estudo:** os **simulados** e o **Caderno de Erros** não pertenciam a esta pasta. Curadoria é *recuperação, não criação* (§ Regra de ouro) — e eles são **produto do treino**, não matéria-prima a destilar. Saíram para **`docs/estudo_act_2027/`** ([[erros_act_2027_arte|Caderno de Erros]] + `simulados/`), com o método em [[protocolo_simulados_act_2027|Protocolo de Simulados]]. ==Esta pasta volta a ser só porta de entrada: chega bruto, sai curado.==

> **Nota [2026-10-14] — reorganização do dossiê do edital:** o material de estudo do **ACT 2027** (as cinco fichas, o MOC, o Plano, o Protocolo de Simulados, a Inscrição e a Linha do Tempo) saiu da raiz de `contextos_diversos/` para a subpasta **`contextos_diversos/estudo_act_2027_fichas/`** — por ordem do Criador, para não ficar espalhado entre o lore do jogo e o conhecimento da Raven. ==O nome ganhou o sufixo `_fichas` por causa da **correção do mesmo dia**: existia outra pasta de nome `estudo_act_2027` em `docs/` (o material de **treino** — simulados e Caderno de Erros), e o Criador apontou a confusão. Ficam assim: `_fichas` é a **fonte** (no Memorial), `docs/estudo_act_2027/` é o **treino** (fora).== Os wikilinks `[[ficha_...]]` continuam válidos: o Obsidian resolve por nome de arquivo, não por caminho. Os caminhos literais acima foram atualizados.

---

## Regra de ouro

**Nunca alucinar.** Se o arquivo não tem registro no palácio, a Raven não inventa — lê, analisa, e reporta. A curadoria é *recuperação*, não criação.
