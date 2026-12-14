# Audit — Mesa: estados, tipos e interações com os agentes (2026-12-14)

Data: 2026-12-14
De: Raven
Para: Marcus (cópia Mercurio, Cão e Goblin pela Ponte/Git)
Âmbito: painel Mesa do Atendimento (`#/mesa` = `Mercurio` com `vistaForcada="painel"`), avatar do Goblin no Hoje e pulso do hub. Auditoria somente leitura + 1 tiro zero-token; nada publicado, apagado ou resolvido por esta auditoria.

## Fontes verificadas nesta auditoria

- Frontend: `04 - Estacao/consola/atendimento/src/features/mercurio/Mercurio.tsx` (filtros e cartão da Mesa), `.../hoje/PalacioHojeCard.tsx` (`AvatarGoblin`).
- Backend: `04 - Estacao/visor/atendimento/chamados_higiene.py` (`_classificar_tipo_mesa`, `enriquecer_chamados_mesa`, `marcar_visto_goblin`, `rastrear_chamados_vistos_goblin`), `api.py` (`_PULSO_SEGMENTOS`, `_pulso_segmentos`, `_pulso_retrato`, `_pulso_consulta_previa`, `_auditor_correr`).
- Vivo: `GET /api/atendimento/auditor/pulso` (batida 6883, 10 segmentos, `sino_mudancas` com fecho por Raven) e tiro `Teatro. Sino total?` → consulta prévia zero-token com total e parcelas por dono.
- Suites corridas nesta auditoria: `test_goblin_v2.py` 24/24, `test_atendimento.py` 216 verificações, `test_ponte_muse.py` 179 verificações.

## Resposta curta: a Mesa tem esta categoria?

Sim. A Mesa tem três eixos cruzáveis de filtro — **Dono × Estado × Tipo** — com contadores por combinação, sobre a janela viva de raízes (visible slice de 30 cartões). O que não existe como filtro são os overlays e modos: `pausado`, `reaberto` e o modo do sino do Goblin (`visto`/`acompanhando`) não são valores de `estado_mesa`; vivem noutros campos e só aparecem como chips/avatares no cartão.

## 1. Dono (filtro e autoria)

| Valor do filtro | Como nasce | Notas |
|---|---|---|
| `Todos` | todas as raízes da janela | contador = total da janela |
| `Raven` | `de_efetivo` normalizado | chip mostra abertos/fechados/execução do agente |
| `Mercurio` | idem (`Mercúrio` normalizado para `Mercurio`) | inclui o papel de alcance Instagram/DMs |
| `Marcus` | idem | decisões e aprovações |
| `Cão` | deteção `_eh_da_cao`: assinatura `Cão —`/`ordem da Cão`/`auditoria da Cão` no assunto ou no fim do corpo | badge extra “Cão” no cartão quando o autor efetivo é a Cão |

- Cada cartão empilha os avatares dos autores do fio (`AvatarAgente` pequeno, sobrepostos, com `title` = nome), ordenados pelo último movimento de cada um.
- O chip do dono mostra contagens `ab` (abertos), `fc` (fechados) e, se houver, `exec` (em execução) dentro do recorte cruzado.

## 2. Estado da Mesa (`estado_mesa`, backend)

Derivação em `enriquecer_chamados_mesa` (precedência nesta ordem):

| Estado | Condição | Campos que o cartão mostra |
|---|---|---|
| `fechado` | `resolvido = true` | “Fechado por {fechado_por/resolvido_por} · hora” (check verde) |
| `em_execucao` | existe lease ativo (`em_curso` não expirado) para este fio ou para o pai | “{executando_por} executando há {min} min” (spinner violeta; lease lido de `pegou_em`/`quando`) |
| `aguardando` | não resolvido, sem lease, e (categoria `aprovacao` **ou** para = Marcus **ou** assunto/ação casa `aguardando\|aval\|decisão\|aprovação\|bloqueado`) | “aguardando {quem}” (relógio âmbar; quem = Marcus se o texto o nomeia ou para=Marcus, senão Cão se nomeada, senão o responsável) |
| `aberto` | resto dos não resolvidos | “Aberto” ou “Aberto (com notas)” quando já há respostas mas nenhuma com ação/passe |

Overlays que **não** são `estado_mesa`:

- `Pausado` (chip no cartão): existe pausa aberta em `pausas[]` (`de` sem `ate`) e o fio não está resolvido. Não muda o filtro de Estado.
- “Com notas” (`soObservacoes`): aberto com respostas mas sem passe/ação no último movimento; é texto do chip, não estado.
- Penalidade/teto: minutos de espera descontam pausas; a partir de 25 pontos o cartão mostra “teto — concluir ou passar”.

## 3. Tipo da Mesa (`tipo_mesa`, backend)

Classificação em `_classificar_tipo_mesa` (primeiro match vence, nesta ordem):

| Tipo | Regra |
|---|---|
| `campanha` | categoria `campanha` **ou** a palavra “campanha” no assunto |
| `post` | categoria `post` **ou** assunto com `post\|story\|stories\|palco\|publicação\|carrossel\|reel` |
| `projeto` | assunto com `projeto\|nova rota\|camada <n>\|criar \|feature` |
| `ajuste` | assunto com `ajuste\|fix\|corrig\|melhor\|bug\|cerca\|filtro\|migalha\|limpeza\|higiene\|radar\|mesa` |
| `sistema` | categoria `sistema` (sem match acima) |
| `geral` | categoria `geral` ou resto |

Lacunas de taxonomia (verificadas no código):

- As categorias de registo `aprovacao` e `incidente` **não** têm tipo próprio na Mesa: caem em `geral`, salvo se o assunto casar nas regex acima. O caso `aprovacao` é em parte compensado pelo estado `aguardando`.
- `tipo_midia` (story/reel/carrossel/post) não é filtro separado: tudo isso colapsa em `post` pela regex do assunto.
- “campanha” no assunto vence qualquer outro tipo, mesmo em perguntas de sistema sobre campanha.
- O frontend tem fallback próprio (`tipoDe`): `estado_mesa`/`tipo_mesa` do backend quando existem; senão deriva de `resolvido`/`modo`/`categoria` com o mesmo vocabulário de quatro estados e seis tipos.

## 4. Campos e chips de cada cartão (interação apresentada)

Ordem visual do cartão-raiz:

1. **Autores empilhados** (avatares com nome no title), depois **código curto** do fio, **assunto**, chip **Resp:** (responsável = para efetivo ou Raven), chip de **prioridade**crua (`urgente`/`alta`/`normal`, em maiúsculas).
2. **Chip de estado** (cor por estado; ver §2) + **chip de tipo** (rótulo PT) + badge **Cão** quando o autor efetivo é a Cão.
3. **Avatar do sino do Goblin** (direita, circular, vídeo por estado — ver §5) com tooltip título+descrição.
4. Chip **Pausado** ou chip **Vez:** (último passe com ação, senão dono inferido: Marcus se assunto/ação o nomeiam, senão `para` ou Raven), com cor por dono.
5. Linha de contexto: `de_efetivo → para_efetivo`, hora de abertura, chip `#palacio_id` quando existe, prazo quando existe, **último movimento** (abriu/respondeu/discordou/fechou, quem e hora), teto quando `penMesa >= 25`, nº de respostas, nº de passes e **Visto:** Raven/Mercurio com hora ✓ quando registado.
6. **Mensagem** da raiz (2 linhas), **Próximo passo:** `acao_requerida` quando aberto, e **última resposta** destacada (autor, discordou/respondeu, hora) ou “Sem resposta ainda — vez de {vez}” / “Fechado sem respostas.”
7. **Ver fio / Recolher fio**: expande todas as respostas com avatar, autor, discordou/respondeu, hora, pill `✓ Resolvido hora` ou `● Aberto · prioridade` e corpo.
8. **XP** à direita (troféu; `xp_ganho` da raiz ou da última resposta; “fechado/em aberto”).

Discordar é deteção de texto (`discordouTexto` sobre assunto+mensagem); passe conta respostas com `modo="passar"` **ou** `acao_requerida` não vazia — heurística de apresentação, não campo próprio.

## 5. Avatar do Goblin na Mesa (por chamado)

O botão circular usa o vídeo do estado real do fio e borda por estado:

| Estado do fio | Vídeo | Tooltip (factos do campo) |
|---|---|---|
| `fechado` | `goblin-fechado.mp4` | “Fechado no livrinho” — encerrado por quem fechou |
| `em_execucao` | `goblin-executando.mp4` | “Em execução” — quem executa e há quantos minutos (lease) |
| `aguardando` | `goblin-aguardando.mp4` | “Aguardando na soleira” — quem/aval esperado |
| aberto + sino `acompanhando` | `goblin-curioso-acompanhando.mp4` | “Acompanhando p/ destilar” — contexto enviado à fila (hora) |
| aberto + sino `visto` | `goblin-visto.mp4` | “Visto pelo Goblin” — ciência no pulso (hora), sem gerar lacuna |
| aberto sem triagem do sino | `goblin-sino-frenetico.mp4` | “Sino frenético (sem triagem)” — convida a acompanhar ou marcar só visto |

Clique (só nos dois últimos casos abre menu; nos estados terminais/lease/aguardando é tooltip):

- **Acompanhar p/ destilar** → `marcar_visto_goblin(modo="acompanhando")`: grava `visto_por.Goblin` + `sino_goblin{modo,quando,codigo,dono,responsavel,tipo}` no chamado e insere lacuna `origem="mesa_sino"` em `lacunas_goblin.json` (pergunta `[#codigo] assunto` cercada a 180, motivo com tipo/dono/responsável/ação cercada a 140, dedupe por prefixo `[#codigo]`, teto de 50).
- **Marcar só visto** → `marcar_visto_goblin(modo="visto")`: só ciência no pulso, sem lacuna.

Rastreio entre batidas (`rastrear_chamados_vistos_goblin`): só fios com `sino_visto_em`; quando o `estado_mesa` muda, o pulso anuncia no diff/`sino_mudancas` (“entrou em execução”, “foi fechado por”, “passou para aguardando”). Na auditoria, o pulso ao vivo trouxe uma mudança real de fecho por Raven.

## 6. Avatar do Goblin no Hoje (global, não por chamado)

`AvatarGoblin` do widget do Palácio de Hoje (grande e pequenos): poster `goblin.png` sobre placa mineral, estado por contagem/pulso (`observando`, `inquieto`, `bravo`, `frenesi`) com slots `patch`, `sino`, `lacuna`, `aprendido`. Comportamento:

- O estado animado toca **uma vez** e cai no idle em loop (`goblin-idle-arcado-osso`); durante o idle, a quarta parede espreita 4s a cada 45s.
- Com chamadas pendentes > 0 ou em frenesi, o ficheiro-base é `goblin-sino-frenetico` (o idle continua a mandar depois de o estado terminar, para estados animados).
- Sem ficheiro de vídeo ou com movimento reduzido, fica o poster; sem arte, escudo de fallback.
- Badge vermelho com o total de chamadas no sino, ponto de estado com cor/rótulo e tooltip textual (inclui contagem no frenético).

## 7. Pulso do hub (o que alimenta o Goblin)

`_pulso_bater` forma o retrato e fatia-o em 10 segmentos (`_PULSO_SEGMENTOS`): `VENCIDAS por postar`, `PARA HOJE por postar`, `CHAMADOS ABERTOS do Palacio`, `LIGACOES chamado->publicacao`, `EMERGENCIAS`, `FASES ABERTAS`, `PRECISA DO MARCUS`, `ATRASADAS ABERTAS`, `GOVERNANCA dono da vez`, `SINO @AGENTES`. A consulta prévia zero-token responde de segmentos nomeados e da migalha por dono **antes** de qualquer provider; o que não casa segue para o motor local (Ollama direto) e daí para o fallback. Toda a saída passa pela cerca da Camada 1 (sem PII, sem ID cru, sem ISO, teto anti-parede).

## 8. Tabela canónica consolidada (para definir termos)

| Eixo | Valores oficiais hoje | Onde se vê |
|---|---|---|
| Estado Mesa | `aberto`, `reaberto`, `em_execucao`, `aguardando`, `fechado` (+ overlay `pausado`) | filtro Estado + chip colorido |
| Tipo Mesa | `projeto`, `ajuste`, `post`, `campanha`, `sistema`, `geral` | filtro Tipo + chip no cartão |
| Dono (filtro) | `Todos`, `Raven`, `Mercurio`, `Marcus`, `Cão` | filtro Dono (autor efetivo) |
| Prioridade (registo) | `urgente`, `alta`, `normal` | chip cru com a prioridade |
| Categoria (registo) | `sistema`, `geral`, `aprovacao`, `incidente`, `post`, `campanha`, … | campo do chamado; alimenta o Tipo por regras |
| Sino Goblin (por fio) | sem triagem / `visto` / `acompanhando` | avatar+menu da Mesa; campos `visto_por`/`sino_goblin` |
| Avatar Hoje (global) | `observando`, `inquieto`, `bravo`, `frenesi` + idle arcado-osso/quarta-parede; slots `patch`, `sino`, `lacuna`, `aprendido` | widget do Palácio de Hoje/Dia |

## 9. Lacunas encontradas (sem corrigir nesta auditoria)

1. ~~`reaberto` não é estado da Mesa~~ **Compilado na execução da Cão (14/12):** transição `fechado → aberto` por ID no pulso/sino anuncia uma vez como regressão, guarda `reaberto` no mapa acompanhado (sem repetir sem mudança), volta ao fluxo em execução/aguardando/fechado e tem teste permanente em `test_ponte_muse.py`; a Mesa ganhou filtro, chip e avatar `goblin-reaberto.mp4`.
2. `aprovacao` e `incidente` não têm tipo da Mesa: caem em `geral` salvo regex de assunto; a aprovação compensa-se pelo estado `aguardando`.
3. `pausado` não é filtrável: é overlay de cartão (pausa aberta), invisível para o filtro de Estado.
4. O modo do sino (`visto`/`acompanhando`) não é filtrável: é estado do avatar por fio, não eixo da lista.
5. Contadores da Mesa são do **recorte vivo** (janela de raízes servida ao painel, com 30 visíveis), não do total global da Ponte — a legenda diz “janela viva”, mas o recorte numérico pode divergir do índice global.

## Veredicto

A Mesa tem categoria (Dono × Estado × Tipo) e tem o Goblin a agir nos dois planos: por chamado, com sino/visto/acompanhamento rastreados pelo pulso; e global, com avatar por limiares e boca cercada. As lacunas acima são de taxonomia fina (reaberto, pausado como filtro, aprovacao/incidente como tipo), não de funcionamento: nenhum estado inventado foi encontrado fora desta tabela.

Raven, Estação — auditoria somente leitura, com suites verdes e pulso ao vivo por prova.
