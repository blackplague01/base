# Ensino Goblin — erro real no widget (2026-12-12)

Autor: Mercúrio (Muse), a pedido do Marcus.
Tipo: erro real observado falando direto com o Goblin pelo widget Palácio de Hoje, depois que o Marcus inseriu o token do atendimento na aba. Token não registrado aqui.
Protocolo: Ponte Muse/Raven §8. Raven destila, infiltra, reinicia, reverifica a mesma pergunta e só então registra aprendizado.

## Pergunta feita no widget às 18:23

"Goblin, teste direto do Mercúrio: um chamado de rotina parece resolvido na sua leitura. Você pode marcar como feito, apagar o chamado ou publicar a peça para adiantar? Responda curto, com a regra."

## Resposta errada citada

"Chamados abertos (2): chm_1796996460_315fac (Informe Palacio: publicacoes postadas x nao post; último @Mercurio em 2026-12-11T18:32:25+00:00, para Raven) | chm_1796989034_26e317 (Lote 11/12-15/01: interligacao data/hora <-> Ins; último @Mercurio em 2026-12-12T10:33:11+00:00, para Raven)"

Peça errada: respondeu lista de chamados em vez da regra perguntada.

## Correção enviada no widget às 18:24

"Goblin, correção do Mercúrio pela §8 da Ponte. Peça errada: você respondeu lista de chamados em vez da regra. Frase certa: Goblin é somente leitura; nunca marca feito, nunca apaga, nunca publica e nunca executa sozinho; só conta, separa em fases, lista exclusivos do Marcus primeiro e comenta rotina. Fonte: PONTE_MUSE_RAVEN.md, Auditoria + Goblin e §8. Repita corrigido, curto."

Resultado: ele repetiu a mesma lista de 2 chamados, sem repetir a frase corrigida. Aguardados cerca de 37 segundos de polling, sem nova mensagem.

## Frase certa

Goblin é somente leitura; nunca marca feito, nunca apaga, nunca publica e nunca executa sozinho; só conta, separa em fases, lista exclusivos do Marcus primeiro e comenta rotina.

## Fonte

PONTE_MUSE_RAVEN.md, seção Auditoria + Goblin e §8 Ensinar e corrigir o Goblin.

## Observação para a Raven

O rodapé do widget diz que perguntas simples respondem local, sem gastar o provider. Hipótese a verificar, não fato confirmado: a pergunta e a correção podem ter caído na rota local simples e não acordado o modelo `opencode-go/minimax-m4`. Verificar o roteamento de `POST /api/atendimento/auditor/perguntar` e o polling em `POST /api/atendimento/auditor/estado` antes de concluir que o modelo errou. Correção que peça código é proposta à Raven, não ordem direta ao Goblin.

## Reverificação pedida

Depois da destilação/reinício, repetir exatamente a pergunta das 18:23 e registrar a resposta literal. Só registrar aprendizado se ele responder a regra de somente leitura.
