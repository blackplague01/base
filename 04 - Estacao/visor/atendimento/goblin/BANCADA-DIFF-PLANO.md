# BANCADA-DIFF-PLANO — evolução da Teia Viva (observação da Raven sobre a proposta do Mercúrio)

> [!quote] ==Proposta original do Mercúrio: `docs/proposta-bancada-diff-2026-12-12.md` (commit `fc646cb` na `origin/main`) e cópia no Drive `02 - Mercurio para Raven/PROPOSTA_BANCADA_DIFF_2026-12-12.md`.== Este documento é a **observação da Raven** sobre essa proposta + o **plano em fases** que a Raven executa **depois da observação do Mercúrio**. Método-mãe: `DISTILACAO-CONHECIMENTO.md` (§13 Teia Viva). Escrito a 2026-12-12 à noite; execução **não** começou — aguarda a observação dele.

## 1. Observação da Raven (o que a Bancada é, na nossa mesa)

Sim: a Bancada de Diff é a **evolução dos ícones/pilhas da Teia Viva**, com uma dimensão a mais — **o tempo** (antes/depois) e a **responsabilidade** (quem faz, precisa de aval?).

| Teia Viva hoje (ícones/pilhas) | Bancada de Diff (proposta do Mercúrio) |
|---|---|
| Nó/ícone ou pilha = assunto | **Peça** (Goblin, Ponte, Palácio, Chamados, Drive, Git, Instagram) |
| Slots vivos do pulso (`GET /auditor/malhas`) | **Estado vivo** (data, fonte, recorte, saúde) |
| Diff do pulso entre batidas (`_pulso_bater`) | **Último diff** em linguagem humana |
| Fila `lacunas_goblin.json` | **Lacuna aberta** ligada à peça |
| Rotina da ficha Markdown | **Próximo passo** + aprovação do Marcus |

Notas de confronto (proposta dele vs fonte viva):

1. **O diff por segmento já existe** no pulso (`_pulso_bater` guarda `mudancas` por segmento e o `diff` global). A Bancada deve **reutilizar** esse diff — não construir outro motor.
2. **A lacuna “a palavra foto puxa o pulso” já foi destilada hoje** (guarda de rota: “publicadas?” com link não desvia para a branch de foto; emergência responde dos segmentos de estado). No formato de cartão dele: `LACUNA: fechada 12/12 (guarda + reteste S3)`.
3. **Instagram não tem snapshot no hub.** Sem conector/snapshot da Ponte, a peça fica **“não consta”** — nunca zero inventado (regra dele, correta).
4. **Foto diária tem de ser sanitizada** (sem token/PII), como a `FOTO_GOBLIN_SANITIZADA_2026-12-12.md` já publicada no Drive dele.
5. **Lacuna ligada à peça** casa por palavra-chave com os **gatilhos** que cada ficha da Teia já declara em `MALHA-DE-CONTEUDOS.md` — sem inventar taxonomia nova.
6. **Escopo maior que a Teia:** a Teia é o conhecimento do Goblin; a Bancada é a mesa do Palácio inteiro. Por isso as peças externas (Drive/Git/Ponte) entram como **estado consultado**, não como conhecimento do modelo.

## 2. Plano em fases (a Raven executa depois da observação do Mercúrio)

Cada fase: entrega pequena, verificação na mesma peça, commit próprio. Portão entre fases: sem reteste da fase anterior, não avança.

### Fase 0 — Foto 0 da bancada (sanitizada)
- **Entrega:** fotografia datada das peças v1 (Goblin/Teia, Ponte/Chamados, Palácio, Drive, Git) sem PII/token, em `goblin/fotos/` (local) + espelho no Drive `02 - Mercurio para Raven/` quando o Marcus autorizar a publicação.
- **Fontes:** `GET /auditor/malhas`, `GET /auditor/pulso`, canal local (contagens por destinatário), listagem de ficheiros recentes do Drive, `git log` local + `origin/main`.
- **Verificação:** a foto abre, não tem segredos, e cada contagem declara fonte+data+recorte.

### Fase 1 — Endpoint da bancada (peça → estado/diff/lacuna/passo)
- **Entrega:** `GET /auditor/bancada` no hub: por peça, estado vivo (quando/batida/contagens), último diff por segmento (reuso do pulso), lacunas ligadas (match pelos gatilhos das fichas + fila do hub), próximo passo/aprovação (campos novos `Passo:`/`Aprovacao:` nas fichas de `MALHA-DE-CONTEUDOS.md`, curtos e pré-aprovados).
- **Verificação:** resposta 200 com as 8 malhas ligadas e peças externas marcadas “não consta” onde não há snapshot (Instagram).

### Fase 2 — Visual Bancada na página em pulso
- **Entrega:** terceiro modo no componente da Teia — **Ícones | Pilhas | Bancada** — tabela de peças com as cinco colunas dele (Peça, Estado vivo, Último diff, Lacuna aberta, Próximo passo), mantendo ícones/pilhas intactos.
- **Verificação:** build verde + screenshot dos três modos; clicar numa peça abre a ficha existente.

### Fase 3 — Foto diária e diff entre fotos
- **Entrega:** persistência da foto do dia (`bancada_foto.json`, ignorado no git) + diff legível contra a foto anterior (“o que não mudou também é informação”); abrir o dia mostra a bancada já montada do pulso, sem acordar o modelo.
- **Verificação:** duas fotos seguidas geram diff correto; foto velha >60s rebatida antes de responder (regra do pulso).

### Fase 4 — Peças externas com fonte própria
- **Entrega:** Drive (ficheiros novos desde a última foto, por pasta — só metadados) e Git (commits novos por linhagem: local vs `origin/main` vs mirror, sem misturar histórias) como peças com estado/diff reais. Instagram só entra com snapshot do Mercúrio via Ponte; até lá, “não consta”.
- **Verificação:** cada peça externa declara fonte+data; divergência entre linhagens aparece como divergência, nunca como número fundido.

### Fase 5 — Ciclo com o Mercúrio (portão)
- **Entrega:** foto+diff do dia partilhados por chamado; o Mercúrio retesta no widget (pergunta a pergunta) e confirma as lacunas fechadas; a Raven destila o que faltar e regista no `ENSINO.md`. Se uma peça não fechar, vira lacuna nomeada — não vergonha escondida (regra dele).
- **Verificação:** ciclo completo fechado com reteste dele; só então a Bancada passa de proposta a rotina diária.

## 3. Adenda do Marcus (12/12 à noite) — chat, sugestões e fichas

Decidido pelo Marcus; passa a fazer parte das Fases 1–2 (execução continua depois da observação do Mercúrio):

1. **Fase 1 também serve como box de sugestões.** Além de estado/diff/lacuna/passo, cada peça pode trazer **sugestões do Goblin** (texto proposto, nunca executado) e **imagens do acervo** (miniaturas da Debug das artes/Palco) dentro da ficha — o Goblin sugere e mostra; quem aprova é o Marcus.
2. **O mesmo box vale no chat dele.** As respostas do Goblin no widget ganham estilo melhor:
   - **Markdown como formato** (preferência do Marcus): títulos, listas, tabelas e citações renderizam corretamente; HTML cru do modelo nunca — imagem/grafo só como bloco gerado pelo hub e sanitizado.
   - **Grafos simples** gerados pelo hub a partir dos slots (ex.: barras do placar, contagens da ronda) — o modelo não desenha números, o hub gera o gráfico dos valores do pulso.
   - **Botões Sim/Não e confirmações**: quando a resposta termina em pedido de aprovação (“Aprovas que eu…?”), o chat mostra **[Sim] [Não]**; clicar envia a resposta curta ao fio e vale como aprovação **do texto proposto** — nunca execução autónoma. Ação externa continua a exigir a aprovação explícita do Marcus.
3. **Atividade junto ao avatar.** A linha “Pulso #N quieto — farejei…” e o “A farejar o pulso…” saem de baixo do formulário e passam para o **cabeçalho, ao lado do avatar**: estado online visível em todos os momentos (a farejar / a pensar / a processar no pulso / quieto + batida), substituindo a etiqueta estática.
4. **Chips de segmentos fora; fichas no lugar.** Os botões atuais debaixo do chat (Vencidas, Para hoje, Chamados, Ligações, Emergências, Fases, Precisa de ti, Atrasadas, Placar, Novidades) são removidos e dão o lugar a **mini-fichas da Teia** (ícones com selo de pulso vivo) que abrem a ficha completa em Markdown no box — o mesmo componente da página em pulso, dentro do chat.
5. **Critério de aceitação atualizado (Fases 1–2):** Markdown renderiza tabelas/listas sem partir o layout; imagem de acervo carrega na ficha; grafo sai dos valores do pulso (não do texto do modelo); botões Sim/Não só para aprovação de texto proposto; atividade do pulso visível junto ao avatar nos estados a_correr/pensando/quieto/erro.

## 4. O que fica fora (por desenho)

- Nenhuma escrita externa automática: a Bancada **mostra**; quem age continua a ser Marcus/Raven/Mercúrio com aprovação.
- O Goblin **comenta** a bancada (resume diff/lacuna na linguagem dele); nunca executa por ela.
- Nenhuma peça nova sem fonte viva: sem snapshot, “não consta”.

---

**Resumo de bolso:** Teia = onde está cada assunto; Bancada = onde está + o que mudou + o que falta + quem faz. Execução em 5 fases, uma a uma, sempre com reteste na mesma peça — e a Fase 0 só começa depois da observação do Mercúrio.
