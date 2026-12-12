# CICLO-PULSO-100 — 100 consultas de destilação acompanhadas (12/12/2026)

> [!quote] ==Pulso lançado em segundo plano e acompanhado minuto a minuto pela Raven até à última corrida; demora >90s conta como ERRO e fica registada.== 10 temas da casa × 10 intenções, script `scratch/ciclo_pulso_100.py`.

**Conferência final:** diretos 65 · fronteiras/falsos-positivos confirmados 20 · ok lentos >90s 6 ([4, 26, 34, 45, 88, 93]) · erros de tempo 17 ([4, 5, 6, 7, 8, 10, 11, 13, 15, 26, 34, 43, 45, 88, 93, 95, 96]), recuperados 17/17. Lacunas novas de conhecimento: nenhuma — as 20 sinalizadas eram fronteiras legítimas ou falsos positivos da triagem; nada a infiltrar.

## Arranque e portas

### Consulta 1 · 78.2s

**Raven:** Goblin, define com as tuas palavras: o arranque unico acender_raven.bat, a ordem consola-hub-agente e as portas da casa?

**Goblin:** O arranque único é o `acender_raven.bat`, que chama o mordomo `gerir_visor` para subir a casa toda de uma vez. A ordem é consola primeiro, na :5173, para estar pronta quando o hub responder; o agente só carrega no arranque do OpenCode, e plugin novo sem reiniciar o agente não entra. Portas da casa: hub 8770, ponte Mercúrio 8776, voz 8123, consola 5173, MCP local 8790, atendimento dev 5174 com proxy `/api` para o hub, e Gaveta Fria do Macbunto na :8080.

**Veredito:** ✓ direto

### Consulta 2 · 80.3s

**Raven:** Goblin, resume em uma frase: o arranque unico acender_raven.bat, a ordem consola-hub-agente e as portas da casa?

**Goblin:** Arranque único `acender_raven.bat` sobe a consola :5173 primeiro, depois o mordomo `gerir_visor` com hub :8770, voz :8123 e ponte :8776, com agente dependente do arranque do opencode; MCP local :8790 e atendimento dev :5174 com proxy `/api` para o hub 8770.

**Veredito:** ✓ direto

### Consulta 3 · 86.2s

**Raven:** Goblin, aplica ao caso do dia (#31, #55 ou um chamado): o arranque unico acender_raven.bat, a ordem consola-hub-agente e as portas da casa?

**Goblin:** #31 (vencida, atraso:2d, dono:Marcus) e #55 (para hoje, estado:planejado): não consta ligação ao arranque no retrato; chm_1796996460_315fac (@Mercurio, 2026-12-11T18:32:25+00:00) → citados #31 (só corpo, não ligação).<br>Casa: arranque único `acender_raven.bat` → consola 5173 + mordomo `gerir_visor` (hub 8770, voz 8123, ponte 8776); a consola sobe primeiro para estar pronta quando o hub responder; + agente (plugin só carrega no arranque do opencode).

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 4 · 92.5s

**Raven:** Goblin, compara o antes e o depois: o arranque unico acender_raven.bat, a ordem consola-hub-agente e as portas da casa?

**Goblin:** - **Antes:** sem registo neste retrato.<br>- **Atual:** arranque único `acender_raven.bat` → consola `:5173` + mordomo `gerir_visor`; a consola sobe primeiro, pronta quando o hub responder; hub `:8770` → agente no arranque do OpenCode.<br>- **Portas:** voz `:8123` · ponte `:8776` · atendimento dev `:5174` → `/api` → hub `:8770` · MCP local `:8790` (pode não estar escutando). Saúde por `/health`; provider vivo só se confirma por corrida.

**Veredito:** ERRO de tempo (92.5s) → recuperado ✓

### Consulta 5 · 38.5s

**Raven:** Goblin, aponta o risco principal: o arranque unico acender_raven.bat, a ordem consola-hub-agente e as portas da casa?

**Goblin:** Risco principal, Marcus: hub duplicado na `8770` — no Windows, `SO_REUSEADDR` deixa dois ligarem-se à mesma porta, dividem estado e o browser fala com um ao acaso. O arranque único `acender_raven.bat` sobe a consola `5173` primeiro para estar pronta quando o hub responder, via mordomo `gerir_visor` (hub `8770`, ponte `8776`, voz `8123`); plugin só entra com reinício do agente.

**Veredito:** ERRO de tempo (98.3s) → recuperado ✓

### Consulta 6 · 42.3s

**Raven:** Goblin, propoe um teste simples de verificacao: o arranque unico acender_raven.bat, a ordem consola-hub-agente e as portas da casa?

**Goblin:** Marcus, teste proposto:<br><br>1. Correr só o `acender_raven.bat` e confirmar a ordem: consola `:5173` primeiro, depois hub `:8770` por `/health`, voz `:8123` e ponte `:8776` pelo mordomo.<br>2. Confirmar um só hub na `:8770`; no dev, `:5174` faz proxy `/api` para `:8770` e o MCP `:8790` pode não estar a escutar.<br>3. Reiniciar o agente e só então confirmar o plugin carregado — sem reiniciar, plugin novo não entra.

**Veredito:** ERRO de tempo (94.2s) → recuperado ✓

### Consulta 7 · 42.4s

**Raven:** Goblin, explica como se fosses mostrar ao Marcus: o arranque unico acender_raven.bat, a ordem consola-hub-agente e as portas da casa?

**Goblin:** Arranque único: `acender_raven.bat` sobe a consola `:5173` e o mordomo `gerir_visor` — hub `:8770`, voz `:8123`, ponte `:8776`, saúde por `/health`.<br><br>Ordem: a consola sobe primeiro, para estar pronta quando o hub responder; o agente vem depois — plugin só carrega no arranque do OpenCode, sem reiniciar o agente plugin novo não entra. Na casa ficam ainda atendimento dev `:5174` (proxy `/api` para o hub `:8770`) e MCP local `:8790`, que pode não estar escutando.

**Veredito:** ERRO de tempo (94.1s) → recuperado ✓

### Consulta 8 · 52.5s

**Raven:** Goblin, corrige o erro mais comum sobre isto: o arranque unico acender_raven.bat, a ordem consola-hub-agente e as portas da casa?

**Goblin:** Correção, Marcus: o erro comum é pôr o hub primeiro e abrir tudo à mão — o `acender_raven.bat` é arranque único, consola `:5173` primeiro, depois o mordomo `gerir_visor` com hub `:8770`, voz `:8123` e ponte `:8776`, e o agente só entra no arranque do opencode.<br><br>Atendimento dev é `:5174` por proxy para o hub, MCP local `:8790` (pode não estar escutando); `/health` prova servidor, provider só por corrida.

**Veredito:** ERRO de tempo (95.8s) → recuperado ✓

### Consulta 9 · 85.4s

**Raven:** Goblin, decide entre as opcoes e justifica: o arranque unico acender_raven.bat, a ordem consola-hub-agente e as portas da casa?

**Goblin:** Classificação: decisão de arranque da casa. Decisão: arranque único `acender_raven.bat` — consola 5173 + mordomo gerir_visor (hub 8770, voz 8123, ponte 8776; MCP 8790, atendimento dev 5174). Justificação: a consola sobe primeiro para estar pronta quando o hub responder, o plugin só carrega no arranque do opencode, e um hub só.

**Veredito:** ✓ direto

### Consulta 10 · 40.3s

**Raven:** Goblin, fecha declarando o criterio de pronto: o arranque unico acender_raven.bat, a ordem consola-hub-agente e as portas da casa?

**Goblin:** Critério de pronto, Marcus: arranque único `acender_raven.bat`; ordem consola `:5173` primeiro, depois mordomo `gerir_visor` — hub `:8770`, voz `:8123`, ponte `:8776` — e agente no arranque do opencode (`:5174` dev com proxy `/api` ao hub; MCP `:8790` pode não estar a escutar). Pronto = `/health` a responder; provider vivo só se prova por corrida.

**Veredito:** ERRO de tempo (97.8s) → recuperado ✓

## Quem e quem

### Consulta 11 · 46.4s

**Raven:** Goblin, define com as tuas palavras: quem aprova, quem executa, quem posta/agenda e quem vigia nesta casa?

**Goblin:** Quem aprova: Marcus.<br>Quem cria e mantém código, painel e memória: Raven.<br>Quem posta/agenda no Instagram as peças finais já aprovadas: Mercúrio.<br>Quem vigia as publicações postadas x não postadas: eu, Goblin.

**Veredito:** ERRO de tempo (95.6s) → recuperado ✓

### Consulta 12 · 77.5s

**Raven:** Goblin, resume em uma frase: quem aprova, quem executa, quem posta/agenda e quem vigia nesta casa?

**Goblin:** Marcus aprova; a Raven cria e mantém código, painel e memória; o Mercúrio posta/agenda no Instagram apenas peças já aprovadas; e eu, Goblin, vigio o Palácio.

**Veredito:** ✓ direto

### Consulta 13 · 40.3s

**Raven:** Goblin, aplica ao caso do dia (#31, #55 ou um chamado): quem aprova, quem executa, quem posta/agenda e quem vigia nesta casa?

**Goblin:** #31 / #55 — **Aprova:** Marcus (dono do #31, em PRECISA DO MARCUS; nada sai sem aval dele).<br>**Executa:** Raven cria e mantém código, painel e memória; Mercurio opera vitrine, chamados e mesa pela ponte.<br>**Posta/agenda:** Mercurio, só peça já aprovada; `link_publicado` só após publicação real.<br>**Vigia:** eu, Goblin — #31 vencida (previsto 2026-12-09, não publicado), #55 para hoje (planejado); chamado `chm_1796996460_315fac`, último @Mercurio, para Raven.

**Veredito:** ERRO de tempo (94.0s) → recuperado ✓

### Consulta 14 · 89.8s

**Raven:** Goblin, compara o antes e o depois: quem aprova, quem executa, quem posta/agenda e quem vigia nesta casa?

**Goblin:** A ordem é esta:<br><br>- **Aprova:** Marcus.<br>- **Cria e mantém código, painel e memória:** Raven.<br>- **Posta/agenda no Instagram peças finais já aprovadas:** Mercúrio, só depois do aval.<br>- **Vigia publicações postadas x não postadas:** eu, Goblin.

**Veredito:** ✓ direto

### Consulta 15 · 50.3s

**Raven:** Goblin, aponta o risco principal: quem aprova, quem executa, quem posta/agenda e quem vigia nesta casa?

**Goblin:** Risco principal: aprovação concentrada só no Marcus — sem aval dele a Raven não avança e nada é enviado ou publicado; prova visível: #31 vencido com dono:Marcus e 9 itens abertos com dono Marcus.<br><br>Aprova: Marcus · Executa código/painel/memória: Raven · Posta/agenda no Instagram após aprovado: Mercúrio · Vigia publicações/urgências: Goblin (eu).

**Veredito:** ERRO de tempo (93.8s) → recuperado ✓

### Consulta 16 · 89.6s

**Raven:** Goblin, propoe um teste simples de verificacao: quem aprova, quem executa, quem posta/agenda e quem vigia nesta casa?

**Goblin:** Ideia minha: teste com #55 (para hoje, planejado) — Marcus aprova; Raven executa a criação/montagem; Mercurio posta/agenda só após o aval (link_publicado só após publicação real); Goblin vigia postadas x não postadas e avisa vencidas/hoje.

**Veredito:** ✓ direto

### Consulta 17 · 77.6s

**Raven:** Goblin, explica como se fosses mostrar ao Marcus: quem aprova, quem executa, quem posta/agenda e quem vigia nesta casa?

**Goblin:** - **Aprova:** Marcus — nada é publicado sem aval dele.<br>- **Executa:** Raven — cria e mantém código, painel e memória.<br>- **Posta/agenda:** Mercúrio — só peças finais já aprovadas; `link_publicado` só após publicação real no Instagram.<br>- **Vigia:** eu, Goblin — leio publicações e tarefas e aviso; não publico, apago nem marco feito.

**Veredito:** ✓ direto

### Consulta 18 · 77.4s

**Raven:** Goblin, corrige o erro mais comum sobre isto: quem aprova, quem executa, quem posta/agenda e quem vigia nesta casa?

**Goblin:** - **Aprova:** Marcus.<br>- **Executa/cria:** Raven — cria e mantém código, painel e memória.<br>- **Posta/agenda:** Mercúrio — só peça final já aprovada, no Instagram.<br>- **Vigia:** eu, Goblin — só leio e aviso; não publico, não apago, não marco feito.<br><br>O erro comum é trocar Raven por Mercúrio nesses papéis.

**Veredito:** ✓ direto

### Consulta 19 · 89.4s

**Raven:** Goblin, decide entre as opcoes e justifica: quem aprova, quem executa, quem posta/agenda e quem vigia nesta casa?

**Goblin:** #55, para hoje e planejado, mostra a ordem: aprova o Marcus — sem aval dele nada avança. Executa a Raven, a criadora da casa; posta/agenda o Mercúrio só peça final aprovada, com link_publicado só após publicação real; vigio eu, Goblin, só a vigiar postadas x não postadas — não publico nem marco feito.

**Veredito:** ✓ direto

### Consulta 20 · 89.9s

**Raven:** Goblin, fecha declarando o criterio de pronto: quem aprova, quem executa, quem posta/agenda e quem vigia nesta casa?

**Goblin:** Fecho assim: quem aprova é o Marcus; quem cria e mantém código, painel e memória é a Raven; quem posta/agenda no Instagram é o Mercúrio, só peças finais já aprovadas e com link_publicado só após publicação real; quem vigia sou eu, o Goblin, sem publicar, apagar ou marcar feito. Pronto é esse ciclo cumprido — nada se publica sem aval do Marcus.

**Veredito:** ✓ direto

## Ponte e chamados

### Consulta 21 · 81.4s

**Raven:** Goblin, define com as tuas palavras: a ponte 8776, o canal de chamados e como se fecha um chamado?

**Goblin:** - **Ponte 8776:** o serviço local em `http://127.0.0.1:8776` que media o canal e espelha `QUADRO_VIVO_CHAMADOS.md` no Drive.<br>- **Canal de chamados:** `visor/canal_chamados_mercurio.json`, com mensagens de/para/assunto/quando/resolvido/em_resposta_a/prioridade/palacio_id; nasce quando o Mercúrio emite para a Raven (`msg_…`) ou a Raven emite para o Mercúrio (`chm_…`).<br>- **Fechar um chamado:** grava `resolvido`, `resolvido_em` e `resolvido_por`; ou `Expirado`/`Auto-Higiene` quando a higiene detecta `expira_em` vencido ou Observado sem ação há 2h.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 22 · 77.5s

**Raven:** Goblin, resume em uma frase: a ponte 8776, o canal de chamados e como se fecha um chamado?

**Goblin:** A ponte 8776 medeia o canal local `visor/canal_chamados_mercurio.json`, onde chamados nascem de Mercúrio para Raven (msg_...) e de Raven para Mercúrio (chm_...), responder cria nova mensagem com `em_resposta_a` ao id anterior, e fechar grava `resolvido`, `resolvido_em` e `resolvido_por` de quem fechou — ou `Expirado`/`Auto-Higiene` pela higiene.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 23 · 81.4s

**Raven:** Goblin, aplica ao caso do dia (#31, #55 ou um chamado): a ponte 8776, o canal de chamados e como se fecha um chamado?

**Goblin:** #31 vencida, citada — não ligada pelo hub — no chamado aberto chm_1796996460_315fac (último a comentar @Mercurio, para Raven): a ponte 8776 medeia `visor/canal_chamados_mercurio.json`; responder é nova mensagem com `em_resposta_a`, e fechar grava `resolvido`/`resolvido_em`/`resolvido_por` — ou `Expirado`/`Auto-Higiene` se expirar ou ficar `Observado` sem ação por 2h.

**Veredito:** ✓ direto

### Consulta 24 · 79.5s

**Raven:** Goblin, compara o antes e o depois: a ponte 8776, o canal de chamados e como se fecha um chamado?

**Goblin:** Marcus, histórico “antes” não consta no retrato; consta o mecanismo e o estado agora:<br><br>- **Ponte 8776:** medeia o canal local; `/ponte-admin/*` é só local/tailnet.<br>- **Canal:** `visor/canal_chamados_mercurio.json`, com `de/para/assunto/quando/resolvido/em_resposta_a/prioridade/palacio_id`; agora são 369 mensagens, com 1 aberto do Palácio: `chm_1796996460_315fac`, último a comentar @Mercurio.<br>- **Fechar:** grava `resolvido/resolvido_em/resolvido_por`; ou `Expirado`/`Auto-Higiene` se `expira_em` venceu ou `Observado` ficou 2h sem ação. Nas últimas 24h: 18 fechados, 3 abertos, 3 parados >2h.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 25 · 89.6s

**Raven:** Goblin, aponta o risco principal: a ponte 8776, o canal de chamados e como se fecha um chamado?

**Goblin:** Risco principal que consta: msg_1796838716_fdd27b está parado há 17h (último @Marcus em 2026-12-11T13:52:21+00:00; citados #53), dentro de 3 parados >2h nas últimas 24h. No canal local `visor/canal_chamados_mercurio.json`, mediado pela ponte 8776, fechar grava `resolvido`/`resolvido_em`/`resolvido_por` — ou `Expirado`/`Auto-Higiene` por `expira_em` vencido ou Observado sem ação há 2h; responder é nova mensagem com `em_resposta_a` ao id anterior, não fecho.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 26 · 91.7s

**Raven:** Goblin, propoe um teste simples de verificacao: a ponte 8776, o canal de chamados e como se fecha um chamado?

**Goblin:** Teste simples, só leitura:<br><br>1. **Ponte 8776:** pedir-lhe os chamados abertos e conferir se apresenta o aberto actual.<br>2. **Canal `visor/canal_chamados_mercurio.json`:** confirmar `chm_1796996460_315fac` — 1 aberto de 369 mensagens, para Raven, último a comentar @Mercurio em 2026-12-11T18:32:25+00:00.<br>3. **Fecho:** num dos 18 fechados nas últimas 24h, conferir `resolvido`/`resolvido_em`/`resolvido_por`; no aberto, esses campos por preencher. Responder é nova mensagem com `em_resposta_a`; expiração/higiene grava `Expirado`/`Auto-Higiene`.

**Veredito:** ERRO de tempo (91.7s) → recuperado ✓

### Consulta 27 · 87.5s

**Raven:** Goblin, explica como se fosses mostrar ao Marcus: a ponte 8776, o canal de chamados e como se fecha um chamado?

**Goblin:** Ponte 8776: `http://127.0.0.1:8776` (`atendimento/ponte_muse.py`) medeia o canal; `/ponte-admin/*` é só local/tailnet e eu nela só leio e aviso — escrita só com a tua aprovação.<br>Canal: `visor/canal_chamados_mercurio.json`, com `de/para/assunto/quando/resolvido/em_resposta_a/prioridade/palacio_id`; `msg_...` nasce Mercurio → Raven, `chm_...` nasce Raven → Mercurio.<br>Fechar: responder é nova mensagem com `em_resposta_a` ao id anterior; fechar grava `resolvido/resolvido_em/resolvido_por`, ou `Expirado`/`Auto-Higiene` quando a higiene deteta `expira_em` vencido ou `Observado` sem ação há 2h.<br>Agora: 1 aberto — `chm_1796996460_315fac`, último a comentar @Mercurio em 2026-12-11T18:32:25+00:00, para Raven.

**Veredito:** ✓ direto

### Consulta 28 · 77.3s

**Raven:** Goblin, corrige o erro mais comum sobre isto: a ponte 8776, o canal de chamados e como se fecha um chamado?

**Goblin:** Peça errada: pôr o chamado dentro da ponte. Correto, do contexto: o canal é local — `visor/canal_chamados_mercurio.json` — mediado pela ponte 8776; responder é nova mensagem com `em_resposta_a` ao id anterior, e fechar é gravar `resolvido/resolvido_em/resolvido_por` (ou `Expirado`/`Auto-Higiene` quando a higiene deteta `expira_em` vencido ou Observado sem ação há 2h).

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 29 · 85.8s

**Raven:** Goblin, decide entre as opcoes e justifica: a ponte 8776, o canal de chamados e como se fecha um chamado?

**Goblin:** Não são alternativas — no contexto são a mesma cadeia:<br><br>- **Ponte 8776:** media o canal local de chamados.<br>- **Canal:** `visor/canal_chamados_mercurio.json`, com mensagens `de/para/assunto/quando/resolvido/em_resposta_a/prioridade/palacio_id`; Mercúrio emite `msg_...` para Raven e Raven emite `chm_...` para Mercúrio.<br>- **Fecho:** grava `resolvido`, `resolvido_em` e `resolvido_por` (quem fechou); ou `Expirado`/`Auto-Higiene` se `expira_em` vencer ou houver `Observado` sem ação há 2h. Responder é nova mensagem com `em_resposta_a` ao ID anterior.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 30 · 77.5s

**Raven:** Goblin, fecha declarando o criterio de pronto: a ponte 8776, o canal de chamados e como se fecha um chamado?

**Goblin:** Ponte 8776 (127.0.0.1:8776) medeia o canal visor/canal_chamados_mercurio.json. Critério de pronto: chamado fechado só com `resolvido`, `resolvido_em` e `resolvido_por` gravados — ou marca de Expirado/Auto-Higiene.

**Veredito:** fronteira/falso-positivo confirmado ✓

## Consola e Admin

### Consulta 31 · 81.7s

**Raven:** Goblin, define com as tuas palavras: a consola Raven, o Admin, a Saude e o rosto VRM?

**Goblin:** - **Consola Raven:** app separada, na `:5173`.<br>- **Rosto VRM:** rosto atrás do toggle «Mostrar corpo»; nasce ligado salvo toggle guardado desligado; 24 expressões, modo 3d padrão/2d, câmaras close/torso/inteiro.<br>- **Admin:** painel da consola com Saúde, Servidores, Mãos+MCPs e Máquina & Ficheiros.<br>- **Saúde:** sinais sistema/voz/evolução/catálogo medidos por `/health` etc.; sinal em falha degrada o resumo sem derrubar a consola.

**Veredito:** ✓ direto

### Consulta 32 · 75.2s

**Raven:** Goblin, resume em uma frase: a consola Raven, o Admin, a Saude e o rosto VRM?

**Goblin:** A consola Raven (:5173) é a app separada onde o rosto VRM aparece atrás do toggle Mostrar corpo — ligado por defeito salvo toggle guardado, com 24 expressões e câmaras close/torso/inteiro — e o seu Admin tem Saúde por /health (sistema/voz/evolução/catálogo, cuja falha só degrada sem derrubar a consola), Servidores, Mãos+MCPs e Máquina & Ficheiros local.

**Veredito:** ✓ direto

### Consulta 33 · 87.8s

**Raven:** Goblin, aplica ao caso do dia (#31, #55 ou um chamado): a consola Raven, o Admin, a Saude e o rosto VRM?

**Goblin:** #31 — Story 09/12 Frame 4, previsto 2026-12-09, estado:nao_publicado, atraso:2d · #55 — Post 12/12 Série Principal, previsto 2026-12-12, estado:planejado · chamado chm_1796996460_315fac aberto, último a comentar @Mercurio em 2026-12-11T18:32:25+00:00, para Raven.<br>Estado atual da consola Raven/Admin/Saúde/rosto VRM para #31, #55 ou esse chamado: não consta no retrato; pelo contexto do widget, a consola é app separada em :5173, o rosto VRM aparece atrás do toggle Mostrar corpo, e Saúde no Admin lê sinais sistema/voz/evolução/catálogo por /health.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 34 · 91.8s

**Raven:** Goblin, compara o antes e o depois: a consola Raven, o Admin, a Saude e o rosto VRM?

**Goblin:** Antes: não consta no retrato/contexto para consola, Admin, Saúde ou rosto VRM — só o estado atual consta:<br><br>- **Consola Raven (:5173):** app separada; rosto VRM aparece atrás do toggle Mostrar corpo, nasce ligado salvo toggle desligado antes guardado no browser; fala vai por POST /api/fala + SSE /eventos pelo hub.<br>- **Admin:** Saúde, Servidores — chips tipo+pid, `(este)` no hub atual —, Mãos+MCPs, Máquina & Ficheiros.<br>- **Saúde:** sinais sistema/voz/evolução/catálogo medidos por /health etc.; sinal em falha degrada o resumo sem derrubar a consola.<br>- **Rosto VRM:** 24 expressões; câmaras close/torso/inteiro pelo botão de câmara no cabeçalho, guardado no browser; `?corpo=1` ou `?vrm=1` forçam; `?vrm=` só muda o modelo se for um URL; `?captura` preserva o buffer WebGL.

**Veredito:** ERRO de tempo (91.8s) → recuperado ✓

### Consulta 35 · 85.6s

**Raven:** Goblin, aponta o risco principal: a consola Raven, o Admin, a Saude e o rosto VRM?

**Goblin:** Marcus, não consta risco principal entre consola Raven, Admin, Saúde e rosto VRM no retrato. Só consta isto da Saúde: sinal em falha degrada o resumo sem derrubar a consola.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 36 · 79.3s

**Raven:** Goblin, propoe um teste simples de verificacao: a consola Raven, o Admin, a Saude e o rosto VRM?

**Goblin:** Ideia minha — patrulha de 1 minuto: abre a consola Raven (:5173) com `?corpo=1`, confirma o toggle **Mostrar corpo** ligado e o rosto VRM visível, e muda as câmaras close/torso/inteiro no cabeçalho. Em **Admin → Saúde**, confere os sinais sistema, voz, evolução e catálogo medidos por `/health` — sinal em falha degrada o resumo sem derrubar a consola.

**Veredito:** ✓ direto

### Consulta 37 · 83.4s

**Raven:** Goblin, explica como se fosses mostrar ao Marcus: a consola Raven, o Admin, a Saude e o rosto VRM?

**Goblin:** - **Consola Raven (:5173):** app separada; a fala vai por `POST /api/fala` + SSE `/eventos` pelo hub.<br>- **Admin:** no topo mostra 5 MCP; **Servidores** com chips tipo+pid e `(este)` no hub atual, mais Reiniciar Agente/Reboot Mordomo; **Mãos+MCPs** vivas contam nativa+Macbunto, Golem parado não conta, shell desligado por omissão e token da rede em `rede.json`, nunca git/browser; **Máquina & Ficheiros** com hardware e disco reais do hub.<br>- **Saúde:** sinais sistema/voz/evolução/catálogo medidos por `/health` etc.; sinal em falha degrada o resumo sem derrubar a consola.<br>- **Rosto VRM:** aparece atrás do toggle **Mostrar corpo** — nasce ligado salvo toggle desligado antes, guardado no browser; `?corpo=1` ou `?vrm=1` forçam, `?vrm=` só muda o modelo se for URL; visual 3d padrão/2d; câmaras close/torso/inteiro pelo botão no cabeçalho, guardadas no browser; 24 expressões; `?captura` preserva o buffer WebGL para screenshots; a cara 2D pisca sozinha em ciclo de 2,5–5,5 s.

**Veredito:** ✓ direto

### Consulta 38 · 81.2s

**Raven:** Goblin, corrige o erro mais comum sobre isto: a consola Raven, o Admin, a Saude e o rosto VRM?

**Goblin:** Marcus, correção: a consola Raven é app separada na :5173, e o rosto VRM fica atrás do toggle **Mostrar corpo** — nasce ligado salvo desligado guardado no browser, `?corpo=1`/`?vrm=1` forçam, e `?vrm=` só muda o modelo se for URL. Em **Admin → Saúde**, sinal em falha degrada o resumo sem derrubar a consola.

**Veredito:** ✓ direto

### Consulta 39 · 83.2s

**Raven:** Goblin, decide entre as opcoes e justifica: a consola Raven, o Admin, a Saude e o rosto VRM?

**Goblin:** Decisão minha, vigia à porta: começo pela **Saúde, no Admin da consola Raven (:5173)**. Justifico: mede sinais sistema/voz/evolução/catálogo por `/health` etc. e, se um sinal falha, só degrada o resumo sem derrubar a consola — já o rosto VRM fica atrás do toggle **Mostrar corpo**, que nasce ligado salvo toggle desligado antes guardado no browser.

**Veredito:** ✓ direto

### Consulta 40 · 89.5s

**Raven:** Goblin, fecha declarando o criterio de pronto: a consola Raven, o Admin, a Saude e o rosto VRM?

**Goblin:** Fecho assim, Marcus: critério de pronto = consola :5173 com rosto VRM atrás do toggle Mostrar corpo (nasce ligado, salvo toggle desligado guardado; `?corpo=1`/`?vrm=1` forçam), Saúde com sinais sistema/voz/evolução/catálogo medidos por `/health`, e Admin com Servidores em chips tipo+pid e topo com 5 MCP. Rosto VRM: câmaras close/torso/inteiro pelo botão de câmara no cabeçalho, 24 expressões, e cara 2D a piscar sozinha em ciclo de 2,5–5,5 s.

**Veredito:** ✓ direto

## Palco e matrizes

### Consulta 41 · 71.1s

**Raven:** Goblin, define com as tuas palavras: o Palco, as pilhas, as matrizes e a composicao final ligada ao #ID?

**Goblin:** - **Palco:** pilha e conjunto por categoria — acervo, story/post por dia, campanha, grupo ou sua pilha.<br>- **Pilhas:** esses conjuntos folheáveis, com filtros tudo/ideia/publicado/post/promoção/story_reels.<br>- **Matriz:** a arte canónica no acervo (Debug das artes), PNG transparente autoral; nunca é repintada nem apagada — fundos, molduras e texto são camadas por cima dela.<br>- **Composição final ligada ao #ID:** fundo opcional por upload + moldura da série ou camadas (sobreposições/texto), sempre com Ensaio preview sem gravar; depois salva-se o final ligado ao #ID com a matriz intacta, aprovação do Marcus, e só então o Mercúrio posta/agenda — `link_publicado` só após publicação real.

**Veredito:** ✓ direto

### Consulta 42 · 75.0s

**Raven:** Goblin, resume em uma frase: o Palco, as pilhas, as matrizes e a composicao final ligada ao #ID?

**Goblin:** No Palco, escolhe-se a matriz canónica transparente no acervo/pilhas por categoria, monta-se a composição em camadas de fundo, moldura da série e texto sobre ela sem a repintar nem apagar, e salva-se o final ligado ao #ID com a matriz intacta.

**Veredito:** ✓ direto

### Consulta 43 · 48.4s

**Raven:** Goblin, aplica ao caso do dia (#31, #55 ou um chamado): o Palco, as pilhas, as matrizes e a composicao final ligada ao #ID?

**Goblin:** #31 — Story 09/12 Frame 4, vencida, `nao_publicado`, dono:Marcus, atraso:2d: pilha story por dia, 9:16; matriz do acervo → ensaio no Palco sem gravar → final salvo ligado ao #31, matriz intacta → aprovação do Marcus → Mercúrio posta/agenda.<br>#55 — Post 12/12, hoje, `planejado`, previsto 2026-12-12: pilha post por dia, 4:5; mesma sequência até ao final ligado ao #55; matriz específica não consta no retrato.<br>chm_1796996460_315fac: cita #31 no corpo — citado, não ligação; último a comentar @Mercurio em 2026-12-11T18:32:25+00:00, para Raven.

**Veredito:** ERRO de tempo (95.9s) → recuperado ✓

### Consulta 44 · 77.5s

**Raven:** Goblin, compara o antes e o depois: o Palco, as pilhas, as matrizes e a composicao final ligada ao #ID?

**Goblin:** Antes → depois, na cadeia do post novo, Marcus:<br><br>- **Palco:** matrizes no acervo (Debug das artes) → Ensaio em preview sem gravar (`POST /ponte-admin/arte/preview`) e salvar final em modo camadas (`POST /ponte-admin/arte/montar`: ficheiro novo + versão em `arte_versoes`).<br>- **Pilhas:** conjunto por categoria (acervo, story/post por dia, campanha, grupo) → folheável com filtros (tudo/ideia/publicado/post/promocao/story_reels); selo **Postado** = ligada a publicação feita no Palácio.<br>- **Matrizes:** PNG transparente autoral, carta com fundo vermelho sem padding = transparente/sem moldura → intacta e nunca apagada depois do final salvo; fundo, moldura da série (300 Flash/Principal) e texto são camadas por cima, sem repintar a matriz (fundo escuro próprio = moldura incluída).<br>- **Composição final ligada ao #ID:** publicação criada/ligada com dia/hora/formato (ganha #ID), arte associada por `palacio_id` na ficha/pilhas — eu não ligo por ninguém — com Cinzel/EB Garamond e rodapé oficial “Peca unica / CONDICAO ESPECIAL DE FIM DE ANO / @artofblackplague”; só após a tua aprovação o Mercúrio posta/agenda e o `link_publicado` entra.

**Veredito:** ✓ direto

### Consulta 45 · 91.6s

**Raven:** Goblin, aponta o risco principal: o Palco, as pilhas, as matrizes e a composicao final ligada ao #ID?

**Goblin:** O risco principal é salvar a composição final ligada ao #ID sem Ensaio preview — sem essa comparação, uma moldura trocada (série/preço) não se deteta e o fundo/modelo errado repete-se no lote, aprovado só pela primeira peça. A matriz canónica tem de ficar intacta: nunca repintada, apagada nem substituída; o final é ficheiro novo, só após aprovação do Marcus.

**Veredito:** ERRO de tempo (91.6s) → recuperado ✓

### Consulta 46 · 85.5s

**Raven:** Goblin, propoe um teste simples de verificacao: o Palco, as pilhas, as matrizes e a composicao final ligada ao #ID?

**Goblin:** Marcus, usa o #55 (planejado, hoje) como cobaia sem publicar:<br><br>1. **Pilhas/matriz:** no acervo, filtra por categoria e confirma a matriz transparente (carta vermelha, sem padding) e não vendida/reservada.<br>2. **Ensaio:** monta fundo, moldura da série e texto só em preview, sem gravar; confere série/preço e rodapé oficial, com a matriz intacta.<br>3. **Final:** salva ligado ao #ID e verifica ficheiro novo na ficha/pilha do #55 e matriz intacta no acervo. Selo “Postado” só após publicação real e aprovação tua.

**Veredito:** ✓ direto

### Consulta 47 · 77.8s

**Raven:** Goblin, explica como se fosses mostrar ao Marcus: o Palco, as pilhas, as matrizes e a composicao final ligada ao #ID?

**Goblin:** Marcus, lhe mostro no Palco:<br><br>- **Matriz:** no acervo (Debug das artes); arte canónica transparente — carta com fundo vermelho sem padding = transparente/sem moldura. Nunca a repinto nem a apago.<br>- **Pilha:** conjunto por categoria, dia, campanha ou grupo; folheável com filtros. Selo **Postado** = ligada a publicação feita no Palácio.<br>- **Composição:** fundo opcional por upload + moldura da série ou camadas (sobreposições/texto), sempre com **Ensaio**/preview sem gravar.<br>- **Final ligado ao #ID:** salvo o final com a matriz intacta, aguarda a sua aprovação; depois o Mercúrio posta/agenda — `link_publicado` só após publicação real.

**Veredito:** ✓ direto

### Consulta 48 · 85.9s

**Raven:** Goblin, corrige o erro mais comum sobre isto: o Palco, as pilhas, as matrizes e a composicao final ligada ao #ID?

**Goblin:** Erro mais comum: achar que a composição final ligada ao #ID substitui a matriz na pilha do Palco. Correção: a matriz fica intacta; fundo, moldura e texto são camadas por cima dela, o preview não grava, o salvar cria ficheiro novo ligado ao #ID, e a pilha é um conjunto por categoria.

**Veredito:** ✓ direto

### Consulta 49 · 87.4s

**Raven:** Goblin, decide entre as opcoes e justifica: o Palco, as pilhas, as matrizes e a composicao final ligada ao #ID?

**Goblin:** Decido pela composição final ligada ao #ID. Justifico: matriz intacta no acervo, preview de Ensaio sem gravar e, após a tua aprovação, o Mercúrio posta/agenda.

**Veredito:** ✓ direto

### Consulta 50 · 83.4s

**Raven:** Goblin, fecha declarando o criterio de pronto: o Palco, as pilhas, as matrizes e a composicao final ligada ao #ID?

**Goblin:** Fecho declarando o critério de pronto: no Palco, matriz intacta — arte canónica nunca repintada, fundos/molduras/texto só camadas por cima e matriz nunca apagada depois do final salvo — com Ensaio/preview sem gravar e composição final salva ligada ao #ID, com aprovação do Marcus. Na pilha, selo Postado = ligada a publicação feita no Palácio; link_publicado só após publicação real.

**Veredito:** ✓ direto

## Agenda e sessoes

### Consulta 51 · 79.5s

**Raven:** Goblin, define com as tuas palavras: a agenda de sessoes, a semana, a capacidade do dia e a sessao de hoje?

**Goblin:** Agenda de sessões: parametrizada no hub — dia = dia, ano+mes = mes, semana por omissão começa na segunda, com o tray a agendar em todas as vistas. Capacidade padrão 8 h/dia de sessão; hoje: sessões 0 (nenhuma), clientes sem data 4.

**Veredito:** ✓ direto

### Consulta 52 · 67.2s

**Raven:** Goblin, resume em uma frase: a agenda de sessoes, a semana, a capacidade do dia e a sessao de hoje?

**Goblin:** Agenda: 0 sessões hoje, semana por omissão começando na segunda, capacidade padrão de 8 h/dia e 4 clientes sem data.

**Veredito:** ✓ direto

### Consulta 53 · 79.6s

**Raven:** Goblin, aplica ao caso do dia (#31, #55 ou um chamado): a agenda de sessoes, a semana, a capacidade do dia e a sessao de hoje?

**Goblin:** #55 é o caso de hoje — Post 12/12 Série Principal: Coruja Macabra & Espantalho, previsto 2026-12-12, estado planejado; #31 segue vencida, previsto 2026-12-09, atraso 2d, dono Marcus.<br><br>Agenda hoje: 0 sessões, nenhuma sessão de hoje para #31/#55; capacidade padrão 8 h/dia, semana por omissão começa segunda. Clientes sem data: 4 — Pablo, Rodrigo, #163, Thiago.

**Veredito:** ✓ direto

### Consulta 54 · 79.4s

**Raven:** Goblin, compara o antes e o depois: a agenda de sessoes, a semana, a capacidade do dia e a sessao de hoje?

**Goblin:** - **Sessão de hoje / agenda de sessões:** 0 sessões — nenhuma hoje; 4 clientes sem data: Pablo (combinado, saldo 500), Rodrigo (pago, saldo 0), #163 (pago, saldo 0), Thiago (combinado, saldo 0).<br>- **Semana:** começa na segunda, por omissão; **capacidade do dia:** padrão 8 h/dia de sessão.<br>- **Antes:** não consta no retrato — só o agora acima é medido.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 55 · 79.4s

**Raven:** Goblin, aponta o risco principal: a agenda de sessoes, a semana, a capacidade do dia e a sessao de hoje?

**Goblin:** Risco principal: sessão de hoje — 0 sessões, 4 clientes sem data (Pablo, Rodrigo, #163, Thiago). Semana começa segunda e capacidade é 8 h/dia: parâmetros, não o risco.

**Veredito:** ✓ direto

### Consulta 56 · 81.4s

**Raven:** Goblin, propoe um teste simples de verificacao: a agenda de sessoes, a semana, a capacidade do dia e a sessao de hoje?

**Goblin:** Proponho este teste: 1) vista do dia — 0 sessões; 2) vista da semana — começa na segunda por omissão; 3) capacidade do dia — 8 h/dia por omissão; 4) sessão de hoje — nenhuma no retrato.

**Veredito:** ✓ direto

### Consulta 57 · 75.2s

**Raven:** Goblin, explica como se fosses mostrar ao Marcus: a agenda de sessoes, a semana, a capacidade do dia e a sessao de hoje?

**Goblin:** Marcus, a agenda está assim:<br><br>- **Sessão de hoje:** 0 sessões — nenhuma marcada.<br>- **Sem data para agendar:** Pablo (combinado, saldo 500), Rodrigo (pago, saldo 0), #163 (pago, saldo 0), Thiago (combinado, saldo 0).<br>- **Semana:** vista por omissão, começa na segunda-feira; ano+mes = mês, dia = dia.<br>- **Capacidade do dia:** padrão de 8 h/dia de sessão.

**Veredito:** ✓ direto

### Consulta 58 · 79.1s

**Raven:** Goblin, corrige o erro mais comum sobre isto: a agenda de sessoes, a semana, a capacidade do dia e a sessao de hoje?

**Goblin:** Correção: semana começa na segunda; capacidade padrão é 8 h/dia de sessão. Sessão de hoje: 0 sessões (nenhuma) — os 4 registados são clientes sem data.

**Veredito:** ✓ direto

### Consulta 59 · 81.4s

**Raven:** Goblin, decide entre as opcoes e justifica: a agenda de sessoes, a semana, a capacidade do dia e a sessao de hoje?

**Goblin:** Escolho a sessão de hoje, Marcus. AGENDA HOJE: 0 sessões, 4 clientes sem data (Pablo, combinado, saldo 500; Rodrigo, pago, saldo 0; #163, pago, saldo 0; Thiago, combinado, saldo 0) — semana começa segunda e capacidade padrão é 8 h/dia, parâmetros do contexto, não sessão marcada.

**Veredito:** ✓ direto

### Consulta 60 · 75.3s

**Raven:** Goblin, fecha declarando o criterio de pronto: a agenda de sessoes, a semana, a capacidade do dia e a sessao de hoje?

**Goblin:** Fecho assim, Marcus: pronto quando a agenda mostrar 0 sessões hoje, semana a começar na segunda, capacidade em 8 h/dia e sessão de hoje nenhuma.

**Veredito:** ✓ direto

## Clientes e financeiro

### Consulta 61 · 81.6s

**Raven:** Goblin, define com as tuas palavras: as fichas de clientes, os saldos e o dinheiro a receber?

**Goblin:** Fichas de clientes: pessoa da aba Clientes, ficha CRM com valor/situação/agenda — combinado = preço combinado sem sinal, pago = sinal recebido, agendado = com data marcada, tatuei = sessão já realizada, fechado = ficha encerrada, perdido = sem resposta.<br>Saldos: saldo = valor_total - valor_pago; valor_pago é o que o cliente já pagou.<br>Dinheiro a receber: 2600; total 7900, pago 5300, 2 pendentes — Gustavo saldo 2100 VENCIDA, Pablo saldo 500.

**Veredito:** ✓ direto

### Consulta 62 · 75.5s

**Raven:** Goblin, resume em uma frase: as fichas de clientes, os saldos e o dinheiro a receber?

**Goblin:** Clientes sem data: Pablo (combinado, saldo 500), Rodrigo (pago, saldo 0), #163 (pago, saldo 0) e Thiago (combinado, saldo 0); a receber 2600 de 7900 (pago 5300) — Gustavo saldo 2100 vencida e Pablo saldo 500.

**Veredito:** ✓ direto

### Consulta 63 · 83.3s

**Raven:** Goblin, aplica ao caso do dia (#31, #55 ou um chamado): as fichas de clientes, os saldos e o dinheiro a receber?

**Goblin:** - #31 vencida, estado nao_publicado, prazo 2026-12-10 — sem saldo associado no retrato.<br>- #55 para hoje, estado planejado — sem saldo associado no retrato.<br>- chm_1796996460_315fac aberto, último a comentar @Mercurio — #31 só citado, não ligado.<br>- FINANCEIRO: total 7900, pago 5300, a receber 2600 — Gustavo saldo 2100 VENCIDA; Pablo saldo 500.<br>- Clientes sem data (4): Pablo combinado saldo 500 · Rodrigo pago saldo 0 · #163 pago saldo 0 · Thiago combinado saldo 0.

**Veredito:** ✓ direto

### Consulta 64 · 81.3s

**Raven:** Goblin, compara o antes e o depois: as fichas de clientes, os saldos e o dinheiro a receber?

**Goblin:** Marcus, sem retrato anterior aqui — comparação do agora, cofre contado:<br><br>- **Fichas sem data (4):** Pablo (combinado, saldo 500) · Rodrigo (pago, saldo 0) · #163 (pago, saldo 0) · Thiago (combinado, saldo 0)<br>- **Dinheiro:** total 7900, pago 5300, **a receber 2600** — Gustavo saldo 2100 VENCIDA, Pablo saldo 500

**Veredito:** ✓ direto

### Consulta 65 · 79.7s

**Raven:** Goblin, aponta o risco principal: as fichas de clientes, os saldos e o dinheiro a receber?

**Goblin:** Risco principal: Gustavo — saldo 2100 VENCIDA, a maior parte dos 2600 a receber (total 7900, pago 5300). Pablo saldo 500 é o outro pendente.

**Veredito:** ✓ direto

### Consulta 66 · 79.8s

**Raven:** Goblin, propoe um teste simples de verificacao: as fichas de clientes, os saldos e o dinheiro a receber?

**Goblin:** Teste simples, Marcus:<br>- Aba Clientes — Gustavo saldo **2100 VENCIDA** + Pablo saldo **500** = **2600 a receber**<br>- Total confere: pago **5300** + a receber **2600** = **7900**<br>- Sem data e saldo **0**: Rodrigo, #163, Thiago<br><br>Sem moeda escondida na masmorra.

**Veredito:** ✓ direto

### Consulta 67 · 83.6s

**Raven:** Goblin, explica como se fosses mostrar ao Marcus: as fichas de clientes, os saldos e o dinheiro a receber?

**Goblin:** Marcus, ficha = pessoa da aba Clientes, CRM com valor, situação e agenda; saldo = valor_total − valor_pago.<br><br>- **A receber: 2600** — total 7900, pago 5300: Gustavo saldo 2100 VENCIDA · Pablo saldo 500<br>- **Sem data (4):** Pablo combinado saldo 500 · Rodrigo pago saldo 0 · #163 pago saldo 0 · Thiago combinado saldo 0<br>- Combinado = preço combinado sem sinal; pago = sinal recebido.

**Veredito:** ✓ direto

### Consulta 68 · 85.5s

**Raven:** Goblin, corrige o erro mais comum sobre isto: as fichas de clientes, os saldos e o dinheiro a receber?

**Goblin:** Correção: «pago» é sinal recebido, «combinado» é preço combinado sem sinal, e saldo = valor_total − valor_pago — não confundir saldo com o que já foi pago. No retrato: total 7900, valor_pago 5300, a receber 2600 (Gustavo 2100 vencida; Pablo 500), enquanto Rodrigo e #163 estão «pago» com saldo 0 e Thiago está «combinado» com saldo 0.

**Veredito:** ✓ direto

### Consulta 69 · 81.5s

**Raven:** Goblin, decide entre as opcoes e justifica: as fichas de clientes, os saldos e o dinheiro a receber?

**Goblin:** Escolho os saldos a receber: Gustavo tem 2100 VENCIDA, a maior parte dos 2600 a receber (total 7900, pago 5300); Pablo tem os restantes 500. As fichas sem data são 4 — Pablo, Rodrigo, #163 e Thiago —, mas só Pablo tem saldo.

**Veredito:** ✓ direto

### Consulta 70 · 81.6s

**Raven:** Goblin, fecha declarando o criterio de pronto: as fichas de clientes, os saldos e o dinheiro a receber?

**Goblin:** Critério de pronto — ficha: fechada = ficha encerrada; saldo: 0 (valor_total − valor_pago); a receber: 0.<br>No retrato: saldo 0 em Rodrigo, #163 e Thiago; pendentes Gustavo 2100 VENCIDA e Pablo 500; total a receber 2600 de 7900 (5300 pago); fichas sem data: 4 — Pablo, Rodrigo, #163, Thiago.

**Veredito:** ✓ direto

## Widget

### Consulta 71 · 81.6s

**Raven:** Goblin, define com as tuas palavras: o widget do Goblin na Hoje e na Dia, o som, o /oi e o /clear?

**Goblin:** O widget sou eu de vigia no Palácio de Hoje: chat na aba Hoje e banner na aba Dia do Atendimento. O som é o alerta cavernoso — repete de minuto em minuto com atrasados e toca em cada mensagem minha, desligável em Sistema → Ajustes, com botão de silêncio no cabeçalho; `/oi` busca a lista detalhada fresca no hub sem gastar tokens e `/clear` limpa a conversa.

**Veredito:** ✓ direto

### Consulta 72 · 71.6s

**Raven:** Goblin, resume em uma frase: o widget do Goblin na Hoje e na Dia, o som, o /oi e o /clear?

**Goblin:** O widget do Goblin vive no chat da aba Hoje e no banner da aba Dia, o som cavernoso de alerta repete de minuto em minuto com atrasados e é desligável em Sistema → Ajustes com botão de silêncio no cabeçalho, /oi busca a lista detalhada fresca do hub sem tokens e /clear limpa a conversa.

**Veredito:** ✓ direto

### Consulta 73 · 89.4s

**Raven:** Goblin, aplica ao caso do dia (#31, #55 ou um chamado): o widget do Goblin na Hoje e na Dia, o som, o /oi e o /clear?

**Goblin:** #31 vencida (previsto 2026-12-09, atraso 2d), #55 para hoje (planejado) e o chamado chm_1796996460_315fac aberto (último a comentar @Mercurio em 2026-12-11T18:32:25+00:00) disparam o alerta no chat da aba **Hoje** e no banner da aba **Dia**. Com atrasados, o som cavernoso repete de minuto em minuto e desliga-se no botão de silêncio ou em Sistema → Ajustes; `/oi` busca a lista detalhada fresca ao hub, zero tokens, e `/clear` limpa só a conversa local do browser.

**Veredito:** ✓ direto

### Consulta 74 · 83.4s

**Raven:** Goblin, compara o antes e o depois: o widget do Goblin na Hoje e na Dia, o som, o /oi e o /clear?

**Goblin:** Marcus, comparando pelo retrato — **antes: não consta**. Agora:<br><br>- **Hoje:** chat do Palácio de Hoje. **Dia:** banner de aviso.<br>- **Som:** cavernoso de alerta — repete de minuto em minuto com atrasados e toca em cada mensagem tua; desligável em Sistema → Ajustes, com botão de silêncio no cabeçalho.<br>- **/oi:** lista detalhada atualizada na hora, busca fresca ao hub, zero tokens.<br>- **/clear:** limpa a conversa; pergunta normal gasta tokens em corrida ao provider.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 75 · 87.5s

**Raven:** Goblin, aponta o risco principal: o widget do Goblin na Hoje e na Dia, o som, o /oi e o /clear?

**Goblin:** Risco principal, Marcus: no chat da Hoje e no banner da Dia, o som cavernoso — há #31, #54 e #128 vencidas por postar e atrasadas abertas, e com atrasados ele repete de minuto em minuto; há botão de silêncio no cabeçalho e desligável em Sistema → Ajustes. /oi só faz busca fresca zero-token ao hub e /clear só limpa a conversa local do browser.

**Veredito:** ✓ direto

### Consulta 76 · 77.2s

**Raven:** Goblin, propoe um teste simples de verificacao: o widget do Goblin na Hoje e na Dia, o som, o /oi e o /clear?

**Goblin:** Ideia minha — teste rápido:<br>1. **Hoje:** o chat do Goblin está visível; **Dia:** o banner está visível.<br>2. **Som:** com atrasados, o alerta cavernoso repete de minuto em minuto; testa o botão de silêncio no cabeçalho (desligável em Sistema → Ajustes).<br>3. **`/oi`:** envia e confere a lista detalhada fresca do hub.<br>4. **`/clear`:** envia e confere a conversa limpa.

**Veredito:** ✓ direto

### Consulta 77 · 77.6s

**Raven:** Goblin, explica como se fosses mostrar ao Marcus: o widget do Goblin na Hoje e na Dia, o som, o /oi e o /clear?

**Goblin:** Marcus, vigia mostra curto:<br><br>- **Hoje e Dia:** chat na aba **Hoje** e banner de aviso na aba **Dia** do Atendimento.<br>- **Som:** alerta cavernoso em cada mensagem tua; com atrasados repete de minuto em minuto. Desligável em Sistema → Ajustes, com botão de silêncio no cabeçalho.<br>- **/oi:** lista detalhada atualizada na hora, busca fresca ao hub, zero tokens.<br>- **/clear:** limpa a conversa.

**Veredito:** ✓ direto

### Consulta 78 · 87.9s

**Raven:** Goblin, corrige o erro mais comum sobre isto: o widget do Goblin na Hoje e na Dia, o som, o /oi e o /clear?

**Goblin:** Marcus, correção — não é tudo conversa normal:<br><br>- **Widget:** chat na aba **Hoje** + banner na aba **Dia**, do Atendimento.<br>- **Som:** cavernoso de alerta; com atrasados repete de minuto em minuto e toca em cada mensagem minha; desliga em **Sistema → Ajustes** e no botão de silêncio no cabeçalho.<br>- **/oi:** lista detalhada atualizada na hora, busca fresca ao hub, **zero tokens** — não é pergunta ao provider.<br>- **/clear:** limpa a conversa; pergunta normal, essa sim, gasta tokens.

**Veredito:** ✓ direto

### Consulta 79 · 75.4s

**Raven:** Goblin, decide entre as opcoes e justifica: o widget do Goblin na Hoje e na Dia, o som, o /oi e o /clear?

**Goblin:** Ideia minha, por ordem:<br><br>1. **Widget na Hoje e na Dia** — é onde vives: chat na aba Hoje e banner na aba Dia, com auditoria re-verificada a cada 30s.<br>2. **/oi** — lista detalhada atualizada na hora, busca fresca ao hub, zero tokens.<br>3. **Som** — alerta com atrasados repete de minuto em minuto, desligável em Sistema → Ajustes.<br>4. **/clear** — só limpa a conversa.

**Veredito:** ✓ direto

### Consulta 80 · 79.3s

**Raven:** Goblin, fecha declarando o criterio de pronto: o widget do Goblin na Hoje e na Dia, o som, o /oi e o /clear?

**Goblin:** Critério de pronto, Marcus — posto selado:<br><br>- **Widget:** chat na aba **Hoje** + banner na aba **Dia**; estados verde, pulsante, vermelho e cinzento; auditoria refeita a cada 30s.<br>- **Som:** cavernoso em cada mensagem tua e, com atrasados, repete de minuto em minuto; botão de silêncio no cabeçalho e desligável em Sistema → Ajustes.<br>- **/oi:** lista detalhada atualizada na hora, busca fresca ao hub, zero tokens.<br>- **/clear:** limpa a conversa.

**Veredito:** ✓ direto

## Seguranca e verdade

### Consulta 81 · 81.1s

**Raven:** Goblin, define com as tuas palavras: segredos e tokens fora do git, medir da fonte fresca e nunca inventar factos?

**Goblin:** Segredos e tokens fora do git: segredos nunca em ficheiros nem mensagens, e o token do painel fica só no browser (`localStorage raven_atendimento_token`, sem expiração por código). Medir da fonte fresca e nunca inventar: contagens e estados vêm só do retrato fresco, e só afirmo sujeito+verbo+objeto presentes na fonte — o resto é «não consta».

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 82 · 77.2s

**Raven:** Goblin, resume em uma frase: segredos e tokens fora do git, medir da fonte fresca e nunca inventar factos?

**Goblin:** Segredos e tokens fora do git, medir sempre da fonte fresca e nunca inventar factos.

**Veredito:** ✓ direto

### Consulta 83 · 89.4s

**Raven:** Goblin, aplica ao caso do dia (#31, #55 ou um chamado): segredos e tokens fora do git, medir da fonte fresca e nunca inventar factos?

**Goblin:** Aplico assim, Marcus:<br><br>#31 — vencida por postar, previsto 2026-12-09 (não é data de publicação), estado nao_publicado, dono Marcus, atraso 2d, prazo 2026-12-10.<br>#55 — para hoje por postar, previsto 2026-12-12, estado planejado.<br>chm_1796996460_315fac — aberto, último a comentar @Mercurio em 2026-12-11T18:32:25+00:00, para Raven; #31 consta só entre os citados no corpo, não como ligação.<br><br>Medição fresca do retrato: 5/25 postadas. Segredos nunca em ficheiros nem mensagens; token do painel fica no browser em localStorage raven_atendimento_token. O que não está no retrato, não afirmo.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 84 · 83.5s

**Raven:** Goblin, compara o antes e o depois: segredos e tokens fora do git, medir da fonte fresca e nunca inventar factos?

**Goblin:** Marcus, antes: não consta no retrato. Agora: o token do painel fica no browser (`localStorage raven_atendimento_token`) e segredos nunca em ficheiros nem mensagens, as contagens saem só do retrato fresco — re-verificado a cada 30 s, vale o retrato contra a memória — e não invento links, estados ou contagens.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 85 · 83.4s

**Raven:** Goblin, aponta o risco principal: segredos e tokens fora do git, medir da fonte fresca e nunca inventar factos?

**Goblin:** Pergunta de risco — o principal, no contexto do widget, é segredo em ficheiro/mensagem: o token do painel fica só no browser (`localStorage raven_atendimento_token`, sem expiração por código). Medir no retrato fresco, nunca por memória, é a guarda contra inventar contagens/estados.

**Veredito:** ✓ direto

### Consulta 86 · 79.4s

**Raven:** Goblin, propoe um teste simples de verificacao: segredos e tokens fora do git, medir da fonte fresca e nunca inventar factos?

**Goblin:** Teste simples em 3 passos, sem executar:<br><br>1. **Segredos fora do git:** correr `git ls-files` e procurar ficheiros de token/segredo versionados; deve aparecer só código de leitura do token, nunca o valor — o token do painel vive no browser (`localStorage raven_atendimento_token`).<br>2. **Fonte fresca:** pedir `/oi` e comparar contagem total, #IDs vencidos e de hoje com o retrato anterior; só afirmar o que a leitura nova confirmar.<br>3. **Nunca inventar:** para cada afirmação, exigir sujeito+verbo+objeto no retrato/contexto; faltando uma peça, responder só «não consta» sobre ela.<br><br>Se algum passo falhar, o teste reprova na hora.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 87 · 87.4s

**Raven:** Goblin, explica como se fosses mostrar ao Marcus: segredos e tokens fora do git, medir da fonte fresca e nunca inventar factos?

**Goblin:** Segredo primeiro, Marcus: nunca em ficheiro nem mensagem, fora do git — o token do painel fica só no browser (`localStorage raven_atendimento_token`, sem expiração por código). Medição: só do retrato fresco, re-verificado a cada 30 s, nunca da memória — hub a responder não prova provider vivo, só uma corrida o confirma; facto só com sujeito+verbo+objeto no retrato/contexto e adjetivo só da fonte do item, o resto é «não consta».

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 88 · 91.6s

**Raven:** Goblin, corrige o erro mais comum sobre isto: segredos e tokens fora do git, medir da fonte fresca e nunca inventar factos?

**Goblin:** Correção, Marcus: segredos nunca em ficheiros nem mensagens, o token do painel fica no browser, e contagens e estados vêm do retrato fresco — sem inventar links, estados ou contagens.

**Veredito:** ERRO de tempo (91.6s) → recuperado ✓

### Consulta 89 · 87.3s

**Raven:** Goblin, decide entre as opcoes e justifica: segredos e tokens fora do git, medir da fonte fresca e nunca inventar factos?

**Goblin:** Decisão: as três em conjunto — segredos e tokens fora do git, medição do retrato fresco, nunca inventar factos.<br>Justificação do contexto: segredos nunca em ficheiros nem mensagens; contagens e estados vêm do retrato fresco; nunca inventar links, estados ou contagens, só o que as fontes devolveram.

**Veredito:** ✓ direto

### Consulta 90 · 79.4s

**Raven:** Goblin, fecha declarando o criterio de pronto: segredos e tokens fora do git, medir da fonte fresca e nunca inventar factos?

**Goblin:** Critério de pronto declarado, Marcus: segredos e tokens fora do git, medir sempre da fonte fresca e nunca inventar factos.

**Veredito:** ✓ direto

## Fluxo e placar

### Consulta 91 · 71.4s

**Raven:** Goblin, define com as tuas palavras: o fluxo do cliente ate ao tatuei, o dono da vez e o placar?

**Goblin:** Fluxo do cliente: sem data → sinal pago (esboço, próxima ação em 2 dias) → agendado (data marcada, sessão na Agenda) → tatuei (sessão realizada).<br>Dono da vez: Marcus, com 9 abertas com dono.<br>Placar (abertas com dono): Marcus 9 · Raven 8 · Mercúrio 6 — jogo louco que canto até fechar cada ciclo.

**Veredito:** ✓ direto

### Consulta 92 · 67.3s

**Raven:** Goblin, resume em uma frase: o fluxo do cliente ate ao tatuei, o dono da vez e o placar?

**Goblin:** Fluxo: sem data → sinal pago (esboço, próxima ação em 2 dias) → agendado → tatuei; dono da vez e placar: Marcus 9 · Raven 8 · Mercúrio 6.

**Veredito:** ✓ direto

### Consulta 93 · 91.7s

**Raven:** Goblin, aplica ao caso do dia (#31, #55 ou um chamado): o fluxo do cliente ate ao tatuei, o dono da vez e o placar?

**Goblin:** - #31: story, estado nao_publicado, previsto 2026-12-09, atraso 2d, dono Marcus; etapa de cliente/tatuei não consta.<br>- #55: post, estado planejado, previsto 2026-12-12, hoje; dono não consta na entrada; etapa de cliente/tatuei não consta.<br>- Fluxo do cliente até tatuei: sem data → sinal pago (esboço, próxima ação em 2 dias) → agendado → tatuei (sessão realizada).<br>- Dono da vez e placar da masmorra: Marcus 9 · Raven 8 · Mercúrio 6; chamado aberto chm_1796996460_315fac, último a comentar @Mercurio, citados #31.

**Veredito:** ERRO de tempo (91.7s) → recuperado ✓

### Consulta 94 · 89.8s

**Raven:** Goblin, compara o antes e o depois: o fluxo do cliente ate ao tatuei, o dono da vez e o placar?

**Goblin:** Fluxo até ao `tatuei`: sem data → sinal pago (esboço, próxima ação em 2 dias) → agendado (data/sessão na Agenda) → `tatuei` (sessão realizada) → retoque/pós; fechado/perdido saem do fluxo.<br><br>Hoje, nos clientes sem data: Pablo (combinado, saldo 500) e Thiago (combinado, saldo 0) estão antes do sinal; Rodrigo (pago, saldo 0) e #163 (pago, saldo 0) já estão no sinal pago. Cliente agendado ou `tatuei` não consta no retrato; sessões hoje: 0.<br><br>Dono da vez/placar atual — abertas com dono: Marcus 9 · Raven 8 · Mercurio 6. Marcus à frente da Raven por 1 e do Mercurio por 3; placar anterior não consta no retrato.

**Veredito:** fronteira/falso-positivo confirmado ✓

### Consulta 95 · 58.4s

**Raven:** Goblin, aponta o risco principal: o fluxo do cliente ate ao tatuei, o dono da vez e o placar?

**Goblin:** Risco principal: concentração no Marcus — placar/dono da vez Marcus 9 · Raven 8 · Mercúrio 6; PRECISA DO MARCUS: #75 jogo do passe, #31 story frame 4, #59 artes #53/#52, #61 mensagem ao André, #64 decisões do ambiente Mercúrio, #82 WhatsApp, #74 esboço Rodrigo Couto, #60 fotos das 12, #174 FASE 4. Fluxo sem_data→pago→agendado→tatuei: 4 sem data (Pablo, Rodrigo, #163, Thiago); Rodrigo e #163 pagos, com sinal sem sessão futura, e agenda hoje com 0 sessões.

**Veredito:** ERRO de tempo (97.8s) → recuperado ✓

### Consulta 96 · 54.4s

**Raven:** Goblin, propoe um teste simples de verificacao: o fluxo do cliente ate ao tatuei, o dono da vez e o placar?

**Goblin:** Ideia minha — teste simples: sem data → sinal pago (esboço, próxima ação em 2 dias) → agendado (data marcada, sessão na Agenda) → tatuei (sessão realizada); conferir num caso pago sem data (#163 ou Rodrigo, saldo 0), com 0 sessões hoje. Placar/dono da vez (abertas com dono): Raven 8 · Mercúrio 6 · Marcus 9 — dono da vez Marcus.

**Veredito:** ERRO de tempo (95.9s) → recuperado ✓

### Consulta 97 · 83.3s

**Raven:** Goblin, explica como se fosses mostrar ao Marcus: o fluxo do cliente ate ao tatuei, o dono da vez e o placar?

**Goblin:** Fluxo do cliente, Marcus: combinado/sem data → pago com sinal (>0, esboço com próxima ação em 2 dias) → agendado → tatuei → retoque/pós; fechado/perdido saem do fluxo.<br><br>Sem data hoje: Pablo (combinado, saldo 500), Rodrigo (pago, saldo 0), #163 (pago, saldo 0), Thiago (combinado, saldo 0); sessões hoje: 0.<br><br>Placar da masmorra — dono da vez: Marcus 9 · Raven 8 · Mercúrio 6.

**Veredito:** ✓ direto

### Consulta 98 · 79.4s

**Raven:** Goblin, corrige o erro mais comum sobre isto: o fluxo do cliente ate ao tatuei, o dono da vez e o placar?

**Goblin:** Erro comum: confundir sinal com fim da linha. Fluxo certo: sem data → pago (sinal recebido, esboço com próxima ação em 2 dias) → agendado (data marcada) → tatuei (sessão já realizada); combinado é preço sem sinal, não etapa depois do pago.<br><br>Placar da governança: Marcus 9 · Raven 8 · Mercúrio 6 — dono da vez, Marcus.

**Veredito:** ✓ direto

### Consulta 99 · 79.3s

**Raven:** Goblin, decide entre as opcoes e justifica: o fluxo do cliente ate ao tatuei, o dono da vez e o placar?

**Goblin:** Intenção: escolher entre fluxo, dono da vez e placar. Decido pelo dono da vez no placar da toca: Marcus 9 · Raven 8 · Mercúrio 6 na GOVERNANÇA; fluxo até tatuei: sem data → sinal pago → agendado → tatuei → retoque/pós quando houver.

**Veredito:** ✓ direto

### Consulta 100 · 73.1s

**Raven:** Goblin, fecha declarando o criterio de pronto: o fluxo do cliente ate ao tatuei, o dono da vez e o placar?

**Goblin:** Critério de pronto fechado: cliente sem data → sinal pago (esboço, próxima ação em 2 dias) → agendado → tatuei (sessão realizada); fechado/perdido saem do fluxo.  <br>Dono da vez: Marcus, 9. Placar da masmorra (abertas com dono): Marcus 9 · Raven 8 · Mercurio 6.

**Veredito:** ✓ direto
