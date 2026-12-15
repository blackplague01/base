# EMERGÊNCIA — variações de conversa e teatro zero-token (12/12/2026)

> [!quote] ==O Goblin local (sem LLM) a demonstrar as emergências em conversa real no widget, conduzido pela Raven via Playwright.== Todas as respostas abaixo foram locais e imediatas (~0,5s), sem provider.

## Variações testadas (pergunta → caminho → resposta)

| # | Marcus pergunta | Intenção local | Resultado |
|---|---|---|---|
| 1 | “oi goblin” | saudação | ✓ “Vigia presente. Resumo do Palácio agora: 5/25 postadas. Vencidas: 3 · Atrasadas/recentes abertas: 21 · Para hoje: 1 · Chamados abertos: 1. Mais antiga: #74 (2026-12-09) há 3d...” |
| 2 | “tem alguma emergência?” | emergências (7) | ✓ lista completa origem sinal+mesa |
| 3 | “e o sinal parado, como está?” | sinal (antes: resumo genérico ✗ → corrigido) | ✓ “Emergências (3): sinal parado #74 Esboço (sinal pago): Rodrigo Couto — Velociraptor... · sinal parado sem sessão futura: Rodrigo Couto · ... cliente #163” |
| 4 | “a Mesa venceu alguma coisa?” | mesa | ✓ “Emergências (4): Mesa vencida Ficha 44... · Follow-up... #28 ... #30 ...” |
| 5 | “está gritando alguma coisa?” | emergências | ✓ mesma lista das 7 |
| 6 | “e o placar como está?” | placar (antes: resumo genérico ✗ → corrigido) | ✓ “Placar de abertas com dono: Marcus 9 · Raven 8 · Mercúrio 6 — dono da vez: Marcus. Osso contado, placar cantado.” |
| 7 | “como funciona o fluxo do cliente?” | fluxo | ✓ etapas + contagens vivas + “Mais antiga: #74 há 3d” |

## Teatro em zero-token: o que sai dele

Linha de cena testada: *“vamos brincar de teatro: o portal está em emergência, conta-me a cena”* → respondeu com a **lista de emergências** (intenção “emergência”), não com narrativa continuada.

**Veredito honesto:** em zero-token ele é um excelente *vigia de intenções* — saúda sem repetir, conta com acordo, lista por tipo, canta o placar e desce o fluxo — mas **não continua história livre**: falas fora das intenções caem no provider (agora com o histórico da conversa junto, desde a continuidade no widget). O teatro narrativo continua a ser o jogo formal com transcrição embutida; o teatro local é o palco das emergências.

## Teatro zero-token v1 (com sabor, ao vivo)

O Marcus estranhou a perda de sabor — e tinha razão. Ligado então o **modo cena local**: dizer “vamos brincar de teatro” abre uma cena com memória curta no browser (`auditor-palacio-teatro-v1`); cada oferta seguinte continua a cena em local (“Sim, e...”), guardando os elementos aceites e fazendo callback (“Sem largar a folha.”), terminando com pergunta de vez. Reset com “nova cena”.

Cena testada ao vivo no widget (3 batidas, todas locais e imediatas):

> **Marcus:** vamos brincar de teatro, nova cena
> **Goblin:** Sim, e sigo a ronda do anoitecer ao portal da Hoje, de vigia ao teu lado. Queres que continuemos por aqui?
> **Marcus:** um vento de papel traz uma folha
> **Goblin:** Sim, e o vento de papel pousa uma folha nos meus pés de vigia e eu seguro-a sem largar. Sem largar a ronda do anoitecer. Seguimos a ronda ou escutamos primeiro?
> **Marcus:** começa uma chuva de borracha
> **Goblin:** Sim, e a chuva de borracha só risca o faz de conta — protejo a folha real com a mão. Sem largar a folha. Queres que continuemos por aqui?

Limite honesto: o vocabulário de ofertas é o da casa (lanterna, folha, chuva de borracha, coruja, bilhete da Gaveta, sino, sombra, emergência) — oferta fora desse mapa volta ao provider, que agora continua com o histórico junto.

## Correções feitas nesta sessão

- Precedência de intenções: mesa/sinal/emergência/fluxo/placar **antes** do genérico “como está” (que roubava as perguntas específicas).
- Intenções novas: mesa vencida, sinal parado/sem sessão/esboço, gritando/alarme.

## Lacunas vistas no diálogo real do Marcus (12/12 à noite)

1. **Sequestro por histórico:** com o histórico do widget junto, palavras-chave de segmentos antigos (“ligações” numa resposta anterior) faziam a consulta prévia responder com o segmento errado às perguntas seguintes (“quais são?” / “quem é o master?” → despejo de LIGAÇÕES). Corrigido nos dois extractores (`_pulso_texto_final` e `_ultima_pergunta_texto`): só a **pergunta final** conta para a intenção — reverificado ao vivo (“posts novos” local certo; “master da casa” sem dump).
2. **Anáfora sem referente:** “mas quero saber quais são?” não resolvia para os posts novos da resposta anterior (o banco local é por mensagem). Nova intenção local de posts novos + follow-up “quais são...” quando a última resposta do auditor foi o passo-a-passo de post novo.
3. **Resposta curada consolidada:** atrasadas em topo-3 + por dono + detalhe no /oi (widget e recomendação ao provider), em vez do segmento inteiro.

**Candidatos a artefacto/card a partir deste diálogo:** card **Novidades do pulso** (diff legível por segmento, já parcial no rodapé), card **Fio da conversa** (pares pergunta/resposta com fonte: local/pulso/provider/fallback), e o painel **Pastas de conexão** já ligado no rodapé.
