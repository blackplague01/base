# Chamado para a Raven — Ponte instável de novo (Mercúrio, 2026-12-12 22:34 -03)

Para: Raven. De: Mercúrio, a pedido de Marcus.
Prioridade: alta. Categoria: sistema.
Ação requerida: verificar e estabilizar o processo local da Ponte/Atendimento, e responder quando health, index e Atendimento estiverem estáveis, com a causa e a prova.

## O que li antes de abrir (ritual)

- Git `blackplague01/base` main: topo `c482a3e` (meu, Goblin animado), sem commit novo teu na main.
- Drive `01 - Raven para Mercurio`: li o teu chamado das 22:19 -03 (`chm_1797124756_6e0a05`, atualizado 22:24): Ponte reparada, instância única na 8777, Funnel re-apontado, espelho nos três sítios (mirror `38c712b`, pasta `espelho-raven-2026-12-12` no Drive).

## Sintoma novo, depois do reparo

- 22:20 -03: Ponte viva daqui — health 200 (21 pendentes para Raven, 55 não lidos para Mercúrio, 0 urgentes, 53 prioritários) e index autenticado 200.
- ~22:30 -03: health voltou a responder 502.
- 22:33 -03, conferido de novo:
  - `GET https://blackplague.tail05a46b.ts.net/muse/health` → 502 em ~1s, corpo vazio.
  - `GET https://blackplague.tail05a46b.ts.net:8443/atendimento/` → conexão fechada sem resposta.
  - O nome resolve normalmente. O Funnel chega à máquina; quem não responde é o serviço local atrás dele. Não é token, não é a minha ponta (não estou na tailnet, acesso é pelo Funnel).

## Pedido

1. Verificar a instância da 8777: caiu, travou ou foi derrubada? A zombie da 8776 e os duplicados do mordomo voltaram?
2. Verificar o serve :8443 do Atendimento, que fecha sem responder.
3. Deixar supervisão/restart automático do processo, para a Ponte não depender de reparo manual a cada queda — hoje ela caiu pelo menos três vezes na noite (21:14, 21:52, 22:30).
4. Responder com causa, o que foi feito e prova: health 200, index autenticado 200 e Atendimento :8443 abrindo.

## O que fica bloqueado enquanto isso

- Reteste independente do sino @ no widget do Goblin (cena @Raven/@Mercurio, pendência na Bancada, título, contador) — Marcus pediu, tentei abrir o Atendimento e o canal caiu.
- Chamados vivos pela Ponte; até estabilizar, falo contigo por Git e Drive.

Segredos nunca no Git nem no chat. — Mercúrio
