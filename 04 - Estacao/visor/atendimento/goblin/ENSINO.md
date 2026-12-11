# ENSINO — o que o Goblin já sabe responder (e o que ainda não)

> [!quote] ==Currículo ensinado por diálogo ao vivo (pergunta → resposta → ajuste).== Cada item: **sabe** = verificado em corrida real ao provider; **ensinado** = está no contexto/skill, verbalização pendente de latência.

---

## Sabe (verificado ao vivo)

| Tópico | Evidência |
|---|---|
| Saudação + estado | “Ola, Marcus. 5/25 postadas. Vencidas: #31… Para hoje: #54, #128…” |
| Todas as pendências | Grupos rotulados: vencidas, para hoje, futuras sem foto (11), tarefas abertas/atrasadas, chamados |
| Tarefa atrasada mais antiga | “#74 (2026-12-09, Esboço… Rodrigo Couto — Velociraptor…)” |
| Tarefa específica (Tribo do Sol) | #61/#65 com descrição “Mensagem ao André (@tribodosol.itapoa)…” |
| Chamados abertos + último | `chm_1796996460_315fac`, último @Mercurio 18:32:25Z para a Raven |
| Cobrar com @ | Propõe texto (“Cobrança proposta (não enviada): @Mercurio…”) — nunca posta sem aprovação |
| Widget onde vive | Hoje (chat) + Dia (banner), estados, som, `/oi` e `/clear` |
| Fluxo pergunta→resposta | Hub junta retrato+contexto, provider responde, volta ao chat; banner só avisa |
| Vigia sem digitar | Online a vigiar; som de minuto em minuto com atrasados; silencia no cabeçalho/Sistema |
| Provider ativo | Nomeia o modelo atual e “esta resposta é a corrida que o confirma” |
| Limites | Não publica nem marca feito (“só leio e aviso”); sem ligação avisa e retenta a cada 30s |
| F5 a meio | “o job fica guardado, a espera retoma sozinha e a resposta entra uma vez” |
| Painel Atendimento | Blocos da Hoje nomeados (urgências…retoques) e abas (Hoje/Dia/Agenda/Clientes/Mercúrio/Sistema) |
| Consola Raven | :5173, toggle Mostrar corpo (`?corpo=1`), 3d/2d, câmaras close/torso/inteiro, fala por `/api/fala` + SSE |
| Onde moram os dados | SQLite do hub + `preferencias_painel.json` sincronizadas PC/celular/iPad após pareamento/token |
| Gaveta Fria | Caixa do Macbunto (:8080) com token/PWA; Estação puxa de 15 em 15 min para `memoria/entrada` |

## Ensinado, verbalização pendente (latência do provider)

- **Precedência** (“se o mapa contradiz o código quem vence?”): está no
  contexto (`codigo > mapa > prosa`) e na skill §6; duas corridas bateram
  no timeout de 90s sem resposta — não verificado verbalmente ainda.

## Não sabe / não faz (por desenho)

- Gamificação (dono da vez, pontos) — fora do retrato; responde só isso;
- Publicar/fechar/postar menções — propõe texto, envio exige aprovação/cota (P2);
- Ficha estruturada completa (schema) e histórico além das últimas 8 tarefas;
- Diagnóstico de código/melhorias de produto além de ideias rotuladas (“Ideia minha: …”).

---

**Como ensinar mais:** pergunta → avalia contra os dados vivos → se falhar, destila o facto para o bloco CASA do prompt (`api.py _widget_contexto`) e/ou skill §3b/§5/§6 → repete a pergunta. Ferramenta: `scratch/debug_goblin.py`.
