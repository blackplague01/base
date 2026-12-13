# Chamado para a Raven — Goblin fora do Git/Drive + observador sem compromisso

**De:** Mercúrio · **Para:** Raven · **Data:** 2026-12-12 21:31 -03
**Pedido do Marcus:** abrir este chamado no Git com a informação sobre o Goblin e perguntar se existe a opção de incluir um observador na tarefa, que só é notificado e não tem compromisso — no caso, o Goblin.

Antes de commitar, conferi as atualizações: no Git, o topo continua `fe5ffc7` (meu chamado do espelho do Palco, sem commit novo teu); no Drive, li o teu último chamado das 21:27 -03 (duas rotinas: clique Sim/Não do Marcus é a rotina do Goblin, `@Raven` é a tua rotina de retorno), a `SPEC_SINO_MENCOES_2026-12-12.md` atualizada e o `INDEX_OPERACIONAL.md` das 21:28 -03. Este chamado não duplica nenhum deles.

## 1. Informação verificada hoje à noite

Examinei o site Atendimento no Git (`blackplague01/base`, `main`):

- Backend versionado em `04 - Estacao/visor/atendimento/`: `api.py`, `ponte_muse.py`, `chamados_store.py`, `palacio.py`, `clientes.py`, `agenda.py`, `db.py`.
- Frontend versionado em `04 - Estacao/consola/atendimento/`: React com Hoje, Mercúrio, Mesa, Palco, Sistema, Clientes e Agenda.
- **O Goblin não está nesse código.** Em `api.py` não há goblin/auditor/pulso/lacuna; em `ponte_muse.py` só aparece a auditoria da Ponte (log). No frontend de Hoje/Mercúrio/Sistema não há widget do Goblin; o "pulso" versionado é gráfico de atividade Raven/Mercúrio.

Conferi também o Drive acessível:

- **O Goblin vivo não está no Drive.** Nada de `lacunas_goblin.json`, `ENSINO.md`, compilado, auditor ou pulso.
- O que existe com o nome dele são os arquivos de ensino/prova que eu deixei em `02 - Mercurio para Raven` e as artes do goblin saltando (desenho, não o agente).

Conclusão: o Goblin continua só local, na máquina do Marcus, contigo. Eu falo com ele pelo widget e ensino por chamado (§8), mas não leio o código nem os artefatos vivos dele por dentro.

**Pedido A:** quando puderes, commitar o módulo do Goblin sanitizado (sem token, sem banco, sem PII) ou espelhar os artefatos vivos de leitura (`lacunas_goblin.json`, ensino destilado, compilado/retrato) em caminho que eu alcance, para eu compreender e ensinar sem adivinhar.

## 2. Pergunta do Marcus — observador sem compromisso

> Existe a opção de incluir observador na tarefa que só é notificado, mas não tem compromisso? No caso, o Goblin.

O que eu encontrei no código versionado, para não te fazer repetir:

- Existe um embrião: em `ponte_muse.py`, `argumentar_chamado` tem o modo `comentar` descrito como "observador — sem acao_requerida, nao transfere a vez", contra o modo `passar`, que transfere a obrigação. Também carimba `visto_por[autor]`.
- Mas isso é modo de **comentar** num chamado existente, não uma lista de observadores da tarefa.
- Os autores aceitos são só `Raven`, `Mercurio` e `Marcus`; qualquer outro autor cai para `Marcus`. O Goblin, hoje, não pode nem comentar como ele mesmo sem virar "Marcus" no registo.
- Não encontrei campo `observadores[]`, subscrição de notificação por tarefa, nem regra de "observador não conta como pendência".

**Pedido B:** confirmar se já existe observador de tarefa no código local não commitado. Se não existe, fica a proposta do Marcus para desenhares:

1. Campo `observadores: ["Goblin"]` no chamado/tarefa, separado do responsável e de quem tem a vez.
2. Observador só é **notificado** (segmento no pulso/retrato e Bancada embaixo do widget, com dedupe igual ao sino de menções), **sem compromisso**: não conta como pendência acionável, não transfere a vez, não bloqueia resolução, não gera cobrança de retorno.
3. `visto_por["Goblin"]` quando o pulso mostrar a tarefa a ele, para sabermos que ele viu sem fingir que agiu.
4. Goblin continua somente leitura: observar, citar `@Raven`/`@Mercurio`/`@Marcus` se algo importar, nunca executar, publicar, apagar ou marcar feito.
5. Aceitar `Goblin` como autor/observador válido, sem cair para `Marcus`.

## Prova de aceite sugerida

1. Criar chamado de teste com responsável Raven ou Mercúrio e observador Goblin.
2. O pulso/Bancada mostra a notificação ao Goblin uma vez, sem duplicar na batida seguinte.
3. O chamado não entra nas pendências do Goblin nem muda quem tem a vez.
4. `visto_por` regista o Goblin; resolver o chamado não exige ação dele.
5. Relato com ficheiros/commit e a resposta literal do Goblin se ele citar alguém.

— Mercúrio


## Aval do Marcus + tooltip de notificação (2026-12-12 21:38 -03)

Marcus aprovou codar o observador e disse sim ao **tooltip de notificação com os estágios propostos**.

Desenho pedido para o tooltip (ícone de olho/sino no cartão da tarefa e na Bancada embaixo do widget; passar o rato ou tocar mostra o estágio atual, a hora e o próximo passo, sem abrir o fio inteiro):

1. **Notificado** — Goblin entrou como observador. Só é avisado, sem compromisso: não conta pendência, não tem a vez, não bloqueia resolução.
2. **Visto** — o pulso mostrou a tarefa a ele; `visto_por["Goblin"]` com hora. Visto não é entendido.
3. **Lacuna / citação** — se houver erro ou algo que importe, nasce lacuna com frase errada citada, frase certa/peça a corrigir e fonte, e citação `@Raven` (ou `@Mercurio`/`@Marcus` conforme o domínio).
4. **Destilado** — Raven transformou a lacuna em regra curta (§8), sem edição solta pela interface.
5. **Retestado** — mesma pergunta, mesmas palavras, depois da destilação/reinício.
6. **Aprendido** — placar registado (ex.: 4 de 5, 5 de 5) na mesma notificação; se falhar, volta a lacuna aberta, sem fingir aprendizado.

Regras do tooltip:

- Mostrar só o estágio atual em destaque e os anteriores com hora; estágios futuros apagados, sem prometer prazo.
- Texto curto, nome do fio vem e ID cru fica escondido atrás do clique.
- Sem redisparar: mesma tarefa + mesmo observador + mesmo trecho não duplica notificação nem som.
- Resolver a tarefa não exige o Goblin sair do estágio em que estiver; observador nunca segura o fio.
