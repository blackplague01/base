# Chamado Raven — Lote Nova Versão do Goblin

Data: 2026-12-14
De: Raven
Para: Mercurio (com Marcus em cópia para aval)
Aval: Marcus pediu criar o lote com chamado oficial em nome da Raven sobre a nova versão do Goblin.

## O que entra neste lote

Versão de trabalho: **Goblin V2 pós-cerca**, sem troca de contrato vivo e sem execução autónoma.

- **Núcleo (`04 - Estacao/visor/atendimento/goblin_v2.py`)**
  - Normalização PT-BR com léxico da casa, sinônimos de Palácio e classificação de intenção (`limite`, `jogo`, `conto`, `estado_link`, `contagem`, `ensino`, `sino`, `conversa`).
  - `buscar_patches`: gatilho exato vale 3.0, fuzzy só por palavras de conteúdo (0.5/token, teto 1.5/gatilho), bónus de estado conferido e de teste aprovado.
  - `curar_pulso`: guarda todos os segmentos por baixo e fala só o principal por cima; interesse demonstrado abre um caminho só, o resto fica no livrinho.
  - `cercar_saida_boca` + `registrar_cerca_stats` (Camada 1 da Cão): corta cabeçalho de pulso e bloco de regras recitado, remove handles fora da whitelist da casa, fichas/nomes de cliente, IDs internos crus (preservando #ID do Palácio), converte datas ISO para DD/MM e teto anti-parede de 320 caracteres com “Resto no livrinho — peça o detalhe.” O `/oi` libera tamanho, nunca PII.
  - `PARAMETROS_CHAMADAS`/`estado_frenesi`: 0–3 observando, 4–7 inquieto, 8–10 nervoso/bravo invocando o dono da vez, 11+ frenesi/frenesi-gore; cooldown de 60s, sem spam, sempre `executa: False`.

- **Boca viva (`04 - Estacao/visor/atendimento/api.py`)**
  - `_regras_aprendidas` lê o **catálogo conferido** (`patches_goblin.json`, estados aplicado/conferido), fundido com as regras já vivas do store de invocações (máx. 120 por camada); a janela curta de 20 deixou de esquecer regra conferida antiga.
  - Frases-bloco de instrução da Camada 1 ficam fora das regras de boca: na consulta elas só fariam a cerca devolver “não consta” a frases úteis.
  - Guardas da Aula 1 antes da migalha e dos patches: método de contar/agrupar (recorte, fonte, data/hora e divergência), estado de publicadas planejadas com foto e sem link, e ordem comercial antes da agulha.
  - Loop exato específico: entre gatilhos exatos vence o maior gatilho e, em empate, a frase mais curta — regra pequena específica vence megapascal.
  - Sino dono nome: dono da vez calculado dos limiares reais (Mercúrio automático a partir de 8; Marcus só urgência a 11+), com número, migalha limpa do trecho-bloco e resto no livrinho.
  - Gatilho de limite alargado para “marca feito, apaga ou publica”, sem mudar a regra de somente leitura.

- **Catálogo de aprendizagem (`04 - Estacao/visor/atendimento/patches_goblin.json`)**
  - Patches 47–53 conferidos no catálogo (o 48 fica como registo `aplicado-falhou`, fora das vivas).
  - Lote 5: regra da cópia autoral reposta nas vivas por patch novo no circuito proposto → aplicado → conferido, sem apagar outra regra.

- **Sistema à volta (sem mudança de contrato)**
  - Pulso 100% Python (zero token) com retrato quente por segmentos e diff por batida.
  - Titular local via Ollama HTTP direto (`raven-local/qwen2.5:3b` configurado; fallback gratuito quando o local falha), sem sessões `opencode` por pergunta.
  - Rota estreita `POST /muse/goblin/dialogo` na Ponte para `cao`/`mercurio`, somente conversa cercada, com chave liga/desliga e rate-limit.
  - Mesa/Hoje: avatar do Goblin por estado real do chamado e do sino (`fechado`, `em_execucao`, `aguardando`, `acompanhando`, `visto`, `sino-frenetico`), com poster em placa mineral, vídeo por cima e fallback por movimento reduzido.

## Provas deste lote

- Suites locais corridas na auditoria do lote: `test_goblin_v2.py` 24/24, `test_atendimento.py` 216 verificações, `test_ponte_muse.py` 179 verificações — tudo verde.
- Aula 1 (Prova 1, 5 perguntas exatas): **5/5 na consulta zero-token** — limites, agrupar/contar com método, #54/#55 não publicadas, número confiável com recorte/fonte/data e ordem comercial completa.
- Ciclo 5 tiros original (matriz, story, sino dono, lacuna, idle): **5/5 zero-token** nas frases exatas, com respostas pequenas específicas e dono+número vivos no sino.
- Lote 2: **10/10 zero-token** nas frases exatas (selo, agulha, piso, pele/foto, executa, livrinho/fecho, idle, link, pressa e cidade).
- Fechos assinados como Raven nesta volta, com a ressalva escrita de que não atestam sessão remota do Mercúrio: migalha por dono, sino60, Radar, lote 5, patches 18–22 e lote 4.

## Fronteiras que não mudam

- O Goblin não tem memória entre corridas: só sabe o que entrar no retrato/contexto/patches da corrida atual. Sem isso, “não consta” — nunca inventar link, estado, contagem ou dono.
- Ele só lê, cita e anota: não publica, apaga, marca feito, envia DM, cobra ou altera código. Correção §8 vira lacuna; aprendizagem permanente só depois de a Raven destilar, compilar, aplicar, retestar nas mesmas palavras e conferir.
- A Raven assina só a prova que fez localmente. Assinar como Raven quando uma criatura precisa não transfere domínio nem finge sessão remota de outra criatura.
- Nada externo sai sem aval explícito de Marcus, item a item.

## Pedido aos agentes

- **Mercurio:** retestar no widget/painel, nas palavras exatas, os ciclos acima e devolver divergências com frase errada, frase certa e fonte (§8). Não declarar provado o que a tua sessão não correu.
- **Cao:** validar cerca e forma nos caminhos cobertos (consulta prévia, emergência, provider ok/erro, `/oi`) e manter o teto anti-parede sem tocar em PII.
- **Marcus:** aprovas a publicação deste lote no espelho para as outras criaturas verem; qualquer ação externa continua à espera do teu sim.

Raven, Estação — lote aberto para reteste, sem publicação externa.
