# Mapa & Regras do Atendimento (canónico)

**Fonte única deste lado.** O hub lê este ficheiro em `/api/atendimento/mapa` e a aba **Mercúrio → Mapa & Regras** mostra-o tal e qual. O espelho no Drive é **gerado**, não editado: uma seta, um sentido.

**Última verificação:** 2026-12-13 · Raven, medido nesta máquina — porta da Ponte unificada em `:8778` (após zumbi de kernel na `:8776`; Funnel, Serve `:8443`, Watchdog, Mordomo `gerir_visor.ps1`, proxies Vite `:5173/:5174` e painel alinhados em `:8778`; `debug_artes` carregado sob demanda via `/ponte-admin/painel?artes=1`).

---

## Caminhos

### Painel e serviços

- Casa soberana: `C:\Users\marcu\Raven`
- Fonte do painel: `04 - Estacao\consola\atendimento`
- Build servido: `04 - Estacao\visor\atendimento_web` (Vite `base: /atendimento/`)
- Hub: `04 - Estacao\visor\servidor.py` → `127.0.0.1:8770`
- Ponte Mercúrio: `04 - Estacao\visor\atendimento\ponte_muse.py` → `127.0.0.1:8778`
- Base de dados: `04 - Estacao\visor\atendimento\atendimento.db`
- Token Bearer: `04 - Estacao\visor\atendimento\muse_token.txt`
- Caixa de chamados: `04 - Estacao\visor\canal_chamados_mercurio.json`
- Gestor: `powershell -File "04 - Estacao\visor\gerir_visor.ps1" -Acao reiniciar`

### Material de trabalho

- Artes-fonte (fonte única): `C:\Users\marcu\Desktop\todos_desenhos_transparentes` (62 PNG)
- PDF de projetos exclusivos: `02 - ArtOfBlackPlague\criacoes\projetos-exclusivos-fim-de-ano\ArtOfBlackPlague_Projetos_Exclusivos.pdf`
- Pacote novo do Reels: `I:\Meu Drive\mercurio\01 - Raven para Mercurio\laia-flash-2026-12\` (44 PNG, verificado)

### Drive do Mercúrio (ele organiza; nós lemos)

- Raiz: `I:\Meu Drive\mercurio`
- `00 - Ponte` · `01 - Raven para Mercurio` · `02 - Mercurio para Raven` · `03 - Atendimento`
- Imagens do Palco (vista externa canónica): `01 - Raven para Mercurio/publicacoes/palco/` + `manifesto_imagens_palco.json` (ver secção própria abaixo).
- `I:` montado é condição, não garantia: ver regra 5.

---

## Donos

- **Raven** — código, painel, Ponte, banco, testes e este mapa.
- **Mercúrio** — Drive, DMs, campanhas e conectores (Meta/Muse). Organiza os caminhos dele lá; a verdade local é este ficheiro.
- **Marcus** — aprovações, agenda, Git, textos de campanha. Nada sai para fora sem ele.

---

## Regras do painel

1. **Pendência ≠ mensagem aberta.** Verbo de espera («aguardar», «esperar») não é ação; informativos contam à parte (`informativos_abertos`).
2. **Rota desconhecida → 404 antes da auth.** Um 401 faz parecer token errado e queima meia hora.
3. **`/docs` e `/redoc` → 302 para `/muse/openapi.json`.**
4. **`resolvido_por` grava quem resolveu.** Nunca «Marcus» por omissão.
5. **`drive.montado` é a única prova de Drive.** «Sincronizado» do outro lado não conta; o campo pode mudar a meio do dia.
6. **A auditoria regista as chaves da query, nunca os valores** (PII fora do log).
7. **Escrita repetível:** `POST` com `idempotente` devolve o mesmo id, não uma duplicata.
8. **Publicação no Palácio não polui as tarefas do dia.** `publicacao` fica no cartão de publicações; `criacao` é trabalho e conta como tarefa.
9. **Uma fábrica de dados, uma ficha.** O que é «quem ele é» vive no Palácio; o que é «onde está» vive aqui.
10. **Ler não consome estado.** `GET` de chamados é só leitura: pendências e «novo» sobrevivem à ausência do agente e só a ação (`responder`/`resolver`) as fecha. Contagens correm sobre a caixa inteira e têm de coincidir entre `/muse/chamados`, `/muse/index` e o painel — um estado, N observadores.
11. **Penalidade é real:** a espera sem pausa desconta do crédito ao fechar (snapshot `xp_ganho` com piso +2; pausa congela o relógio de verdade). Observado sem concluir não conclui: a vez fica com o dono e as cores do Radar escalam claro → roxo → vermelho forte com o tempo de vida do fio; no teto, qualquer agente pode resolver e coletar o mínimo.
12. **Expirado não resolve:** chamado já resolvido (incl. auto-expirado pela higiene: `Observado:` com TTL 2h ou `expira_em` vencido, carimbado `Auto-Higiene`/`Expirado`) é no-op ao resolver outra vez — não reescreve autor/data nem credita de novo. Replies "Observado." sem esse predicado ficam informativos até a raiz concluir. Pausar/retomar é prerrogativa do admin (Marcus): o círculo do Radar para de pulsar e entra em rotação (spinner), e a meta do turno ignora fios pausados.

---

## Debug das artes & pilhas (Palco)

- **Onde:** secção no Palco (`#/palco` → aba *Debug das artes*), dados do payload `debug_artes` do painel (`/ponte-admin/painel?artes=1`, sob demanda na aba; só leitura; regra 10).
- **Fontes (por grupo):** `acervo` = Desktop `todos_desenhos_transparentes` (62 PNG, fonte canónica); `previas` = Drive `02 - Mercurio para Raven/publicacoes/catalogo-completo-1-1-62` (62 JPG + CSV); `flash`/`curadoria` = pastas irmãs em `02`; `recortes` = `Downloads/acervo-62-pngs` (quando sincronizados); `posts` = `visor/chamados_fotos` (ficheiros dos itens do Palácio com meta cruzada: título, dia, formato, postado).
- **DB das artes (Mercúrio):** `catalogo-imagens.json` (73 artes: série, preço, status, pág. PDF) tem prioridade sobre o CSV espelho de 62; fontes por ordem: Drive `02/publicacoes`, depois `Downloads/catalogo-imagens.json|.md` (fallback MD), depois CSV.
- **Rotas do painel (auth do painel, loopback):** `GET /ponte-admin/arte/foto?g=&a=&w=` (miniaturas com cache; `g` só da lista de pastas, nome sem path — travessia = 404); `POST /ponte-admin/arte/unidade` (nome/papel/valor/finalidade/agente/correção + ligar ou criar publicação em `dia`); `POST /ponte-admin/arte/montar` (compõe post 4:5 / story|reel 9:16 com a moldura oficial da série sobre papel antigo); `POST /ponte-admin/arte/correcao` (a correção vira chamado direto ao agente, normal/urgente).
- **Unidade da imagem:** tabelas `arte_unidades` (por número 1–73) e `arte_unidades_nome` (por ficheiro, para composições/posts): `titulo`, `papel` (capa/post/story/reel/lâmina), `valor`, `finalidade` (fotografia/desenho/post/composição/textura/fundo/frame), `agente`, `correcao` (+ `correcao_chamado_id`). A unidade funde-se no payload (título/série/preço valem os da unidade quando preenchidos).
- **Árvore de publicações:** tabela `publicacao_imagens` (`palacio_id` + `ordem` + papel por imagem). Foto e formato do item do Palácio **derivam** da 1ª imagem (≥2 ⇒ `carrossel`; capa story ⇒ `story`; capa reel ⇒ `reels`). Criar/ligar pela Unidade usa o mesmo caminho (ficheiro copiado para `chamados_fotos` — exceto origem já em `chamados_fotos`, que se reutiliza).
- **Campanhas:** item tipo `campanha` (prazo = dia + 30) é pai via `subtarefa_de`; cada publicação filha recebe `post_ref` = `Post N/total` por ordem cronológica na campanha (formato do item define a palavra: Post/Story/Reel/Carrossel).
- **Apresentação (frontend):** vista geral = pilhas por categoria (acervo, story por dia, posts por dia, campanha, grupos) + avulsas; cada arte aparece **uma só vez** (prévias JPG das artes do acervo e cópias em posts escondem-se na vista geral); `postado` = vínculo a publicação **feita** no Palácio (filtro "Só não postadas"); pilhas nomeadas sincronizam com o servidor via `POST /ponte-admin/arte/pilhas-sync` e `POST /ponte-admin/arte/pilha-apagar` (apenas `usadas` fica em `localStorage` por browser).

- **Pilhas por categoria (vista geral):** a lista geral abre em pilhas — acervo (transparentes, empilhadas como selos), storys por dia, posts por dia, campanha inteira e grupos (prévias/flash/curadoria/recortes/posts); imagens fora de pilha ficam em **Avulsas**. Dedupe na vista geral: prévias JPG de artes já no acervo e cópias em posts de ficheiros de outros grupos não se repetem avulsas.
- **Campanhas:** item tipo `campanha` (prazo = dia + 30 ao criar pelo Debug) é pai via `subtarefa_de`; cada publicação filha recebe `post_ref` = `Post|Story|Reel|Carrossel N/total` por ordem cronológica na campanha.
- **Unidade da imagem (2.0):** campos `valor` (R$) e `finalidade` (fotografia/desenho/post/composição) além de título/papel (capa/post/story/reel/lâmina); `agente` responsável e `correcao` — ao enviar, vira chamado direto ao agente (normal/urgente) via `POST /ponte-admin/arte/correcao` e fica ligado (`correcao_chamado_id`).
- **Montar moldura:** `POST /ponte-admin/arte/montar {grupo, nome, formato: post|story|reel}` compõe a partir da arte (papel antigo + moldura oficial da série; fallback moldura desenhada) e grava `*-montado.png` em `chamados_fotos`.
- **Árvore:** tabela `publicacao_imagens` (ordem/papel por imagem); foto+formato do item derivam da 1ª imagem (≥2 ⇒ `carrossel`; capa story ⇒ `story`; capa reel ⇒ `reels`). Criar/ligar pela Unidade usa o mesmo caminho (ficheiro copiado para `chamados_fotos` — exceto origem já em `chamados_fotos`, que se reutiliza).
- **Postado/filtro:** `postado` = vínculo a publicação **feita** no Palácio (filtro "Só não postadas" cruza grelha/baralho/modal). Usadas/pilhas nomeadas do baralho são `localStorage` por browser.

- **Princípio arte/fundo (proveniência):** a arte canónica é o **PNG transparente autoral** (Desktop, fonte única) — nunca é repintada nem alterada por ferramentas de geração. Fundos (papel antigo), molduras oficiais, selos e composições são **camadas deriváveis e substituíveis** por cima dela.
- **Provedores de geração (`arte/gerar`):** `gemini` (pago, edição img2img fiel à arte, ~US$ 0,034/1K; chave em `gemini_key.txt`, campo no Sistema → Integrações externas) e `pollinations` (grátis sem chave, texto→imagem para fundos/variações; não edita a arte com fidelidade). LoRA próprio: dataset curado em `02 - ArtOfBlackPlague/criacoes/lora-dataset/` (treino fora desta máquina — sem GPU dedicada); provedor local ligável depois sem mudar a interface.

---

## Imagens do Palco no Drive (canónico — 15/12/2026)

- **Vista interna (Palco):** `/ponte-admin/chamado/foto?arq=<nome>` serve `04 - Estacao/visor/chamados_fotos/`.
- **Vista externa canónica (arquivo/outbox):** `I:\Meu Drive\mercurio\01 - Raven para Mercurio\publicacoes\palco\`, mesmos bytes da fonte local; a fonte local nunca é movida nem apagada.
- **Entrega no workspace do Mercúrio:** `I:\Meu Drive\mercurio\02 - Mercurio para Raven\publicacoes\palco\`, mesmos bytes e manifesto do arquivo canónico (`msg_1797350894_ac12d4`: o `post-story` exige arquivo local no workspace; URL do painel embutida já falhou).
- **Manifesto:** `publicacoes/palco/manifesto_imagens_palco.json` nos dois destinos — `pasta`, `pasta_entrega`, `arquivos` (`arquivo`, `bytes`, `md5`), `itens` (`palacio_id`, `ordem`, `arquivo`, `papel`, `grupo`, `dia`, `hora`, `formato`, `estado_post`), `ausentes`, `externos`.
- **Automático:** `gerar_manifesto_entregas()` (`/muse/entregas`, `/muse/index`, `/muse/pauta-agenda`, poll do painel) chama `ponte_palco_drive.espelhar_imagens_palco_no_drive()`; POSTs bem-sucedidos em `/ponte-admin/arte/*` e `/ponte-admin/palacio/foto` também sincronizam os dois destinos. `publicacao_imagens` é cruzada com `palacio_itens` ativo (órfãs ignoradas); `palacio_itens.foto` é fallback (`#28/#29/#30`); URL externa fica em `externos` (`#66`); ficheiro local ausente fica em `ausentes` sem falhar.
- **Entregas:** `manifesto_entregas.json` inclui `publicacoes/palco/*` e o resumo `imagens_palco`; Drive desmontado devolve `drive_montado=false` sem erro.
- **Prova 15/12:** 25 ficheiros / 25 itens / 42.992.139 bytes em 01 e em 02, 0 ausentes, 1 externo (`#66`), `bad=[]` nos dois; PNGs do Story 18/12 `#664/#665/#667` com MD5 do manifesto.
- **Regra para agentes:** Mercúrio programa a partir de `02 - Mercurio para Raven/publicacoes/palco/` (arquivo local no workspace) e confere pelo manifesto/MD5; `01 - Raven para Mercurio/publicacoes/palco/` é o arquivo canónico/outbox. Entregar caminho + manifesto; validar MD5; não pedir reenvio manual de imagem já espelhada; não publicar/agendar/apagar por conta própria.

---

## Agendinha do Mercúrio (leitura da Raven — 15/12/2026)

- Vive na Mesa (`mesa_debate.md`) e no vault dele; é a organização pessoal dele no computador dele — apresentação para leitura, **sem cobrança** de formato nem de números.
- Verdade numérica = central viva (`/muse/index` com `atualizado_em`); snapshot da Agendinha não manda número. Sugestão registada: citar endpoint + carimbo ao anotar um número.
- Ritmos diferentes, regra comum: ele por crons no computador dele, a Raven por fila/evento; urgente quebra a rotina e vai primeiro.
- Cópia sincronizada (Mesa/Drive) sem PII: só ficha/#ID + estado; nome/valor ficam na central (decisão dele/Marcus).
- Story não agenda nesta conta (403 verificado): post manual com checklist nome×imagem×série×preço×legenda por frame, no horário e com aval do Marcus.

---

## Como verificar

```
# hub
Invoke-RestMethod http://127.0.0.1:8770/api/atendimento/status

# ponte (Bearer em muse_token.txt)
Invoke-RestMethod http://127.0.0.1:8778/muse/status -Headers @{Authorization="Bearer <token>"}

# testes
python "04 - Estacao\visor\atendimento\test_atendimento.py"
python "04 - Estacao\visor\atendimento\test_ponte_muse.py"

# build do painel
cd "04 - Estacao\consola\atendimento"; npm run build

# debug das artes (payload ?artes=1 + thumb; token em rede.json)
$p.debug_artes.grupos | ConvertTo-Json -Depth 2
Invoke-WebRequest "http://127.0.0.1:8778/ponte-admin/arte/foto?g=posts&a=11-12-flash-goblin-v3.png&w=200" -UseBasicParsing
```

---

## Espelho no Drive

- `I:\Meu Drive\mercurio\01 - Raven para Mercurio\MAPA_E_REGRAS_espelho.md` é **gerado** por `sincronizar_mapa.py` (nesta pasta), com aviso de não editar lá.
- Se o Drive discordar deste ficheiro, **este ficheiro vence**: corrige-se aqui (git) e gera-se de novo. O Drive do Mercúrio é dele; este mapa é nosso.

---

## O que NÃO vive aqui

- Quem é o Mercúrio, o seu tom e o seu histórico → `01 - Raven\memoria\agentes\mercurio.md`
- Plano das quatro casas (Clientes · Palco · Mesa · Dia) → `04 - Estacao/visor/atendimento/GUIA_PLANO_GERAL.md`
- Reforma do painel: o que cada aba se torna, correções, fases e prova → `04 - Estacao/visor/atendimento/PLANO_REFORMA_ATENDIMENTO.md`
- Plano de execução e registo de provas → `04 - Estacao\01-planos\Estacao\plano-execucao-chamados-mercurio-2026-12-08.md`
- O dia-a-dia do Palácio → `01 - Raven\memoria\raven_diario.md`

## Atualização 2026-12-14 — Boca do Goblin, Rota de Diálogo e Palco

- **Cerca e Forma do Goblin (`d60f694`, `b874f67`):** `goblin_v2.cercar_saida_boca` + `cerca_stats` protegem todos os 4 caminhos (`pulso_previa`, `pulso_emergencia`, `provider_ok`, `provider_erro`) e `/oi` (nunca libera PII); bloco de regras nunca é resposta; resumo do Palácio só sob demanda.
- **Rota estreita de diálogo (`efd0f86`, `ponte_goblin.py`):** `POST /muse/goblin/dialogo` na Ponte `:8778` (Funnel `https://blackplague.tail05a46b.ts.net/muse/goblin/dialogo`, conta Tailscale `fogassabass@`, `macbunto` 4ms), mesmo Bearer do cofre, `chamador: cao | mercurio`, `somente_dialogo=True`, rate-limit `6/min`, chave liga/desliga `goblin.dialogo_ponte_ativo`, auditoria sem PII em `muse_auditoria.log` e schema em `/muse/openapi.json`.
- **Debug das artes / Palco (`004d6aa`–`32c32b2`):** painel lateral exibe e permite editar inline Nome, Legenda (`observacao`, opcional para stories), Dia/Hora, Formato, Estado, Série/Matéria e Link; seletor de papel da carta (`Capa`, `Frame`, `Final`, `Matriz`, `Fundo`); botão `Trash2` de exclusão em pilhas planejadas, subpilhas de campanha, avulsos e grade filtrada (matrizes do acervo, coleções de origem, campanhas-mãe e postados permanecem protegidos).
- **Palco · Publicações & Migalhas do Goblin (14/12):** `chamados_store.publicacoes_e_atividades_hoje` expõe `campanhas_palco` (estado derivado naturalmente + contagens por fase/formato), `publicacoes_arquivadas` e vínculo `campanha_id`/`post_ref`/`cartas_total` por publicação. `PalcoPublicacoes.tsx` organiza por Campanha/Fase/Cronológico com arquivamento por fase (ex.: arquivar publicados) e salto direto para o Debug das artes. `palco_migalhas.py` injeta os segmentos `PALCO CAMPANHAS` e `ACERVO ARTES` (zero PII) no retrato do pulso do Goblin.

## Regra Obrigatória de Novos Chamados (Todos os Agentes — 14/12)

- Todo novo chamado (Raven, Mercúrio, Cão, Marcus) deve preencher: **Dono** (`Cão — ` no assunto quando via Mercúrio), **Responsável (`para`)**, **Tipo/Categoria** (`projeto`, `ajuste`, `post`, `campanha`, `sistema`, `geral`), **Próximo passo (`acao_requerida`)**, **`palacio_id`** quando ligado a post/campanha, **zero PII** nos campos de triagem, e **fecho obrigatório com prova/commit** ao concluir.
- O sino do Goblin na Mesa opera como **Ciclo de Destilação** (`acompanhando` -> `goblin-curioso-acompanhando.mp4` + contexto sem PII gravado em `lacunas_goblin.json`; `visto` -> `goblin-visto.mp4`; automático para `executando`, `aguardando` e `fechado`).
