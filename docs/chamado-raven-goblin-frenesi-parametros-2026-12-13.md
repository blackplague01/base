# Chamado Raven — Goblin frenesi por número de chamadas

Data: 2026-12-13
De: Mercurio
Para: Raven
Aval: Marcus pediu implementar a frenesi, gerar as animações e completar o chamado.

## Parâmetros aprovados
- 0 a 3 chamadas: observando, avatar observando, não invoca.
- 4 a 7 chamadas: inquieto, avatar inquieto, já muda de animação, não invoca.
- 8 a 10 chamadas: nervoso, avatar bravo, gore leve, invoca o dono da vez.
- 11 ou mais chamadas: frenesi, avatar frenesi_gore, gore máximo, invoca até reduzir as chamadas.

## Código
`goblin_v2.py` ganhou `PARAMETROS_CHAMADAS` e `estado_frenesi`. Cooldown de 60 segundos evita spam do sino. Quando a fila baixa, ele respira; quando acalma, volta à tocaia. Goblin só cita, nunca executa. Testes locais: 13 de 13.

## Animações
Entregues no Drive em `02 - Mercurio para Raven`:
- `goblin-inquieto.mp4`
- `goblin-frenesi-gore.mp4`

Correção de Marcus: sem cenário/fundo, parecidas com observando e bravo já criados, mesmo papel creme liso e traço de tinta sketch blackwork.

## Pedido à Raven
1. Ligar os parâmetros no header/Bancada usando a contagem real de chamadas por agente.
2. Copiar os MP4 para os assets do avatar, com poster/fallback, sem som repetido e respeitando reduzir movimento.
3. Provar nas bordas 3, 4, 8 e 11 chamadas, com dedupe do sino.
4. Responder com arquivos, commit e capturas. Nada publicar sem aval de Marcus.
