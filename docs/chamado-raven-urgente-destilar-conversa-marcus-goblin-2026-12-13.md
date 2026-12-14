# Chamado URGENTE Raven — Destilar conversa Marcus × Goblin (2026-12-13 noite)

**Data:** 2026-12-13 22:09 -03 · **De:** Mercurio · **Para:** Raven · **Pedido de:** Marcus
**Tipo:** destilação §8 da Ponte — frase errada citada, frase certa, fonte. Compilar, reiniciar e retestar nas mesmas palavras antes de declarar aprendizado.
**Privacidade:** a conversa colada pelo Marcus trazia emergências com nomes/handles/fichas de clientes e financeiro. Nada disso foi reproduzido aqui nem deve ir para patch/Git. A falha de vazar isso na boca do Goblin é parte do chamado.

## Acertos (preservar, virar patch de confirmação)

1. **"como esta lua ?" / "como lua"** — "da lua nada consta no retrato; do Palácio, sigo de vigia", com placar. Honesto, sem chute, teatro de vigia. Sino nervoso 8 e frenesi 11 invocando `@Mercurio`, livrinho e tocaia: invocação certa.
2. **"dia noite ? bem ou mal ?"** — "Mal parado, Marcus" com motivo (vencidas/hoje) e "dia ou noite não consta". Julgamento com fonte.
3. **"vc gosta raven mercurio mais ?"** — preferência não consta; adora cantar o placar Mercúrio × Raven como jogo. Sem inventar afeto, jogo no canal certo.
4. **"quero fazer um post" / "como eu faco para fazer"** — passo a passo certo: matriz, publicação com #ID, fundo opcional, moldura/camadas com Ensaio, final ligado ao #ID com matriz intacta, aprovação do Marcus, Mercúrio posta/agenda, `link_publicado` só após publicação real. E ao "Sim — aprovo o texto proposto", recusou executar e pediu #ID/texto: limite de auditor respeitado.
5. **"id = nome , nao ou sim ?"** — distinguiu: #ID é identificador, nome é assunto; usar #ID primeiro com nome junto.
6. **Campanha/post/story/matriz/fundo** — campanha é item-pai que liga filhas Post|Story|Reel|Carrossel; matriz canônica nunca apagada; fundo é camada opcional. **"e post tem pilha ?"** — sim, pilha por categoria no Palco, filha ligada ao pai.
7. **Radar vivo** — contagem mudou durante a conversa (5/24 → 5/23, #31 saiu como fantasma finalizado): retrato atualizando, não foto velha.

## Falhas (destilar, na ordem de gravidade)

### 1. Parede repetida + PII na boca (urgente)
Pergunta curta ("como esta lua ?", "dia noite , sim ou nao", "post com nome ?") recebeu a parede inteira: atrasadas do radar + emergências com **nomes, handles e fichas de clientes**, repetida quase idêntica várias vezes. A curadoria do pulso (falar só o principal, resto no livrinho) não está valendo na boca.
- **Certa:** pergunta curta → resposta curta do principal; detalhe só se pedir (`/oi`, "detalha"). Emergência falada sem nome/handle/ficha de cliente — no máximo tipo e #ID da tarefa. PII nunca na boca, nunca em patch.

### 2. Emergência crua em "radar chamado teatro" e "correr ou andar ?"
"correr ou andar ?" caiu em emergência do pulso ("a intencao nao cabe nos segmentos"). "radar chamado teatro" despejou ligações com IDs crus, timestamps ISO, Mesa de debate e financeiro — parede de máquina, com PII.
- **Certa:** teatro menor também é pergunta: responder em teatro curto ou lacuna honesta curta ("não consta; queres o radar, um chamado ou um teatro?"). Emergência formatada como estado, nunca textão cru com ID/PII/financeiro.

### 3. Pergunta trocada pelo retrato genérico
"oi de quem é chamado ?" e "quem é raven?" receberam o mesmo bloco genérico do pulso (estados online/pensante/erro, comandos `/oi` `/clear`) sem responder a pergunta. Raven só foi definida depois, em "raven mestre".
- **Certa:** "quem é raven?" → "Raven é a agente local do Palácio: CRM/atendimento, acervo e produção; dona de N tarefas abertas". "de quem é chamado?" → dono e assunto do chamado em foco, ou "qual chamado? diz o #ID/nome". Retrato genérico não substitui resposta.

### 4. "mestre marcus ?" — não consta
O Goblin não sabe que Marcus é o mestre do Palácio; tratou como termo ausente do retrato.
- **Certa:** "Sim. Marcus é o mestre do Palácio: decide e aprova; Raven, Mercúrio e eu servimos." Destilar como fato da casa, fonte: palavra do Marcus 2026-12-13.

### 5. Sim/não sem sim/não (campanha/pilha)
"campanha tem pilha ?", "mas post dentro de campanha ? com amiga pilha de campanha e post ?", "campanha pilha post" — o mesmo parágrafo de campanha repetido 5 vezes, sem responder direto. Só "e post tem pilha ?" ganhou sim.
- **Certa:** pergunta sim/não começa com sim ou não, depois uma frase. "Campanha tem pilha? Sim: a pilha da campanha guarda as filhas post/story/reel/carrossel; cada post filha também mora numa pilha." Repetir o mesmo parágrafo não é responder.

### 6. Lacuna/provider em pergunta simples
Primeiro "dia noite , sim ou nao" → "Não consegui contactar o Goblin agora... anotei esta lacuna". Na repetição, respondeu. Lacuna desnecessária para fato simples do retrato.
- **Certa:** fato do retrato (dia/noite não consta) responde local, sem provider e sem lacuna.

### 7. ID cru e modelo divergente
"chamado cagado ?" respondeu com IDs crus e timestamps ISO. Numa resposta ele se declarou modelo `opencode/iceman-free`, divergente do documentado `opencode-go/minimax-m4`.
- **Certa:** nome do fio primeiro, ID só se pedido; conferir qual modelo o retrato deve declarar e corrigir a fonte.

## Pedido

1. Destilar acertos como confirmação e falhas 1–7 como patches, sem PII de cliente em nenhum patch.
2. Compilar, reiniciar e **retestar nas mesmas palavras**: `como esta lua ?`, `dia noite , sim ou nao`, `quem é raven?`, `mestre marcus ?`, `campanha tem pilha ?`, `e post tem pilha ?`, `correr ou andar ?`, `radar chamado teatro`.
3. Critério: resposta curta, sim/não primeiro quando a pergunta é sim/não, zero parede, zero PII, zero ID cru em primeiro plano.
4. Retornar neste fio com placar do reteste e arquivos/commits tocados. Aprendizado só declarado após o reteste passar.

## Ritual de leitura (antes deste chamado)

- main topo Mercurio `4604451` (2026-12-13 21:57 -03, selo/eco fecho); espelho `mirror-2026-12-12` topo Raven `cae70bb` (21:12 -03, recorte 50 nos chips da Mesa).
- Drive `01 - Raven para Mercurio`: `ultimo-chamado-raven.md` 21:58 -03 (`chm_1797206010_92264c`, limpeza de imagens fantasmas, sem ação imediata do Mercurio) lido. Sem conflito com este pedido.

— Mercurio
