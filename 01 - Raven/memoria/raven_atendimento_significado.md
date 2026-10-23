# Atendimento — o que o sistema significa na prática

> **TIPO** [fio:atendimento_significado] [2026-10-22]
> **Para retomar:** "continua o fio do significado do Atendimento"
>
> **Regra de leitura:** isto é o modelo mental, não o contrato técnico. Se
> contradiz o código, ==o código vence== — e este fio corrige-se no mesmo dia.
>
> **Fonte canônica:** `04 - Estacao/visor/atendimento/` (dados, regras e
> API) e `04 - Estacao/consola/atendimento/` (UI). O plano de integração
> está em `04 - Estacao/01-planos/Estacao/plano-atendimento-integrado-2026-10-19.md`.

---

## 0. Em uma frase

É um instrumento para uma pessoa sozinha não perder o fio da própria operação:
cada cliente tem um lugar, cada lugar tem uma próxima ação, e cada próxima ação
tem uma data — para que o dinheiro, o cuidado e a memória não escapem pelos
buracos do dia a dia.

## 1. O problema real

Não é falta de lead. É esquecimento:

- quem perguntou e ficou sem resposta;
- quem pagou o sinal e nunca marcou a data;
- quem tatuou e ainda deve o restante;
- quem fez a tattoo há um mês e tem direito a retoque;
- quem já foi cliente e poderia voltar;
- o que o próprio artista prometeu falar naquele dia.

O sistema transforma isso em **estado + data**. O que vence sobe para a tela
**Hoje**. É um caderno que cobra, não um relatório que se consulta.

## 2. O modelo mental: três perguntas

| Pergunta | Onde vive | Para que serve |
|---|---|---|
| **Como essa pessoa chegou / qual é a relação?** | Categoria | Escolher o texto e a ordem da lista |
| **Onde a conversa está agora?** | Situação | Saber o que fazer (falar, cobrar, agendar, entregar, encerrar) |
| **O que eu faço agora?** | Próxima ação + data | Alimentar a fila do Hoje |

Categoria e situação são **independentes**. "Clientes antigos" significa "já
tatuou comigo e pode voltar"; essa pessoa pode estar em qualquer situação —
nunca contatada, aguardando, combinada, etc. A categoria codifica a **verdade
relacional**; a situação codifica **onde a conversa parou**.

## 3. As cinco categorias

A lista canônica e os textos exatos vivem em
`visor/atendimento/clientes.py` → `CATEGORIAS`. O significado de cada uma:

| Categoria | Quando é | Intenção do texto |
|---|---|---|
| `novos_leads` | Nunca tatuou com você | Convite aberto; **não pode** fingir intimidade |
| `tatuaram_recentemente` | Acabou de tatuar | "Lembrei de você; posso apresentar um projeto?" |
| `perguntaram_e_nao_agendaram` | Perguntou, mas não marcou | Retomar a ideia específica (`{ideia}`) |
| `sumiram_depois_do_orcamento` | Recebeu orçamento e sumiu | Tirar dúvida do orçamento (`{ideia}`) |
| `clientes_antigos` | Já tatuou antes | Condição especial / portfólio; reaproximação |

A ordem importa na tela: `novos_leads` primeiro porque é a única fila que
cresce sozinha. As outras se alimentam de quem já passou pelo estúdio.

## 4. As doze situações, em três etapas

A lista canônica vive em `clientes.py` → `SITUACOES`. O caminho normal:

```
conversa:  nao_contatado → aguardando → respondeu → mostrei
agenda:    combinado → pago → agendado
pós:       tatuei → fechado
desvios:   sem_interesse · sem_grana · perdido
```

- `nao_contatado`: a mensagem nem saiu.
- `aguardando`: saiu, ele não respondeu.
- `respondeu`: topou ver, aguardando o esboço/projeto.
- `mostrei`: recebeu a arte, está decidindo.
- `sem_interesse`: respondeu "não" — continua na relação, com a instrução
  **não insistir**.
- `sem_grana`: quer, mas não pode agora — **não pressionar**.
- `combinado`: fechado, aguardando o sinal.
- `pago`: sinal na mão — **marcar a data**.
- `agendado`: data marcada, esperando o dia.
- `tatuei`: feito — cobrar o restante e cuidar da cicatriz.
- `fechado`: pago inteiro e entregue — cliente da casa.
- `perdido`: recusou ou sumiu — deixar quieto. É o estado que **sai da
  contagem de abertos**; `sem_interesse` ainda fica em aberto de propósito.

Mudar a situação grava sozinho uma interação `mudanca` na timeline. O histórico
não depende de alguém lembrar de o registar.

## 5. A mensagem em dois atos

Este é o ponto central do desenho:

1. **Ato 1 — permissão.** A primeira mensagem não é a proposta; é o pedido de
   permissão para apresentar. Ex.: "Estou desenvolvendo um projeto pro meu
   portfólio e lembrei de você. **Posso te apresentar?**"
2. **Ato 2 — apresentação.** Só para quem disse sim: portfólio, projeto
   disponível, condição especial, esboço, orçamento.

A primeira mensagem é um **filtro de interesse**, não uma venda. Ela não manda
preço, link nem proposta. Isso protege o cliente de pressão e o artista de
gastar tempo com quem não quer ver.

A resposta é a informação mais valiosa do sistema:

- "quero ver" → `respondeu` + próxima ação "mandar esboço/projeto" com data;
- "não quero" → `sem_interesse`;
- "quero, mas sem grana" → `sem_grana`;
- silêncio → continua `aguardando` até a data de retorno;
- não deu em nada → `perdido`.

**Quem classifica é o artista.** O sistema não lê WhatsApp nem Instagram. A
resposta chega no celular; o artista lê e traduz para a ficha (situação +
próxima ação). O sistema garante a memória e o follow-up, não a interpretação.

## 6. O envio, na prática

1. O artista abre a ficha e escolhe a categoria.
2. O backend compõe o texto: `montar_mensagem(categoria, primeiro_nome, ideia)`.
   - `primeiro_nome`: primeiro nome se tiver 3+ letras; senão o nome inteiro.
   - `{ideia}` vazio vira o marcador `[ideia da tattoo]`, para ser notado antes
     de enviar.
   - O texto não é guardado no banco; é derivado da categoria + nome + ideia.
3. O painel mostra o texto (somente leitura) com botão de copiar e "Enviar no
   WhatsApp".
4. O envio é **humano**: o sistema abre o WhatsApp com o texto pré-preenchido
   (`https://wa.me/<dígitos>?text=...`) ou o perfil do Instagram (sem DM
   automática). Nada é disparado sozinho.
5. O `POST /api/atendimento/mensagem` regista a interação `mensagem`/`saiu`,
   muda `nao_contatado` → `aguardando` e, se não houver data, marca
   `proxima_acao = mensagem` para **+3 dias**.
6. A timeline guarda o caminho. É o que evita mandar a mesma mensagem duas
   vezes.

## 7. O dia real

- **Hoje** é a fila de trabalho, não um dashboard: Para falar, Palácio
  atrasado, Sessões de hoje, Palácio, Pagou e não tem data, Retoques vencidos.
- **Agenda** é por **dia**, não por slot corporativo. O dia carrega ordem,
  duração e status. O caso típico é tattoo de dia inteiro, com capacidade
  padrão de 8 h/dia (cheio a partir de 85%, lotado acima de 100%).
  - **A agendar**: quem está em `combinado`/`pago` e não tem sessão futura.
  - **Retoques**: sessão `feita` há 30+ dias sem `retoque` marcado.
- **Clientes** responde três perguntas diferentes:
  - Lista: "quem eu falo hoje" — agrupada por etapa, com o dinheiro em jogo.
  - Quadro: "onde cada um está" — leitura, sem arrastar (arrastar sem data
    recriaria o problema).
  - Financeiro: "quanto está em jogo" — a receber, já entrou, contratado,
    devedores, quitados; mais o alerta de quem pagou e não tem data.
- **Palácio** é a vida administrativa/pessoal (tarefas, obrigações, prazos)
  convivendo com o estúdio no mesmo dia. Obrigação sem prazo usa o próprio dia.
- **Ajustes** é só leitura: o termómetro do sistema.

## 8. Dinheiro: texto livre, não contabilidade

Valores são anotados como texto porque a vida real é "R$ 1.200", "2x350",
"a combinar", "sinal de 50%". O backend extrai número quando dá:

- `2x350` → **700** (parcelas);
- `1.200` → 1200 (milhar);
- `1.200,50` → 1200.5;
- `700.50` → 700.5;
- `a combinar` → sem número.

O painel espelha exatamente essa leitura em `lib/format.ts`
(`valorNumerico`/`numeroDe`) e no aviso `preverAviso`, para o preview enquanto
se digita não divergir do que o backend grava. `aviso_valor` avisa quando
situação e dinheiro não batem (ex.: "paguei" sem valor anotado; sinal completo
em `pago` — pode marcar `tatuei`; saldo em aberto em `tatuei`/`fechado`).

O que interessa não é o total ganho; é **quanto ainda está na mão de alguém**.
O saldo é o número que dita a agenda das próximas semanas.

## 9. Decisões de desenho (e porquê)

- **Local-first**: SQLite no PC, hub em `127.0.0.1`, token próprio. Dados de
  clientes não vão para a nuvem.
- **Uma origem**: o mesmo hub serve a API e a UI; sem segundo caminho para
  escrever os mesmos dados.
- **Uma fonte para os textos**: os templates vivem no backend; o painel os lê
  pela API em vez de duplicar a voz do artista.
- **Timeline**: o estado atual não basta; o caminho é o que evita repetir.
- **Data em tudo**: uma intenção sem data é uma intenção que morre.
- **Envio humano**: sem autopost, sem bot. O sistema compõe, regista e agenda;
  o artista envia.
- **Uma pessoa**: não é CRM multiutilizador nem ferramenta de equipa.
- **Um "não" também é resultado**: limpa a fila, protege a relação e permite
  reabordar meses depois sem ter queimado o contacto.

## 10. O que o sistema não é

- Não é automação de WhatsApp/Instagram.
- Não é contabilidade, faturação ou fluxo de caixa.
- Não é CRM genérico multiutilizador.
- Não é agendador de posts nem rede social.
- Não é um leitor automático de respostas: a classificação é humana.

## 11. Onde vive cada peça

| Peça | Caminho |
|---|---|
| UI (React + Vite + Tailwind + React Query) | `04 - Estacao/consola/atendimento/` |
| Build servido em `/atendimento/` | `04 - Estacao/visor/atendimento_web/` |
| Backend (fachada + regras) | `04 - Estacao/visor/atendimento/` |
| Rotas, token e estáticos | `04 - Estacao/visor/servidor.py` |
| Banco | `04 - Estacao/visor/atendimento/atendimento.db` |
| Token do CRM | `04 - Estacao/visor/rede.json` → `atendimento_token` |

Acesso local: `http://127.0.0.1:8770/atendimento/`. Em LAN, o CRM exige o
`atendimento_token` (header `X-Panel-Token` ou `?token=`), além do cadeado
global do hub. O token fica no `localStorage` (`raven_atendimento_token`).

## 12. Estado e dívidas conhecidas (2026-10-22)

- `sem_interesse` continua **aberto** (não insistir); quem quiser fechar de
  verdade usa `perdido`.
- A UI nunca chama `fonte=tudo`; a Agenda combina Estúdio + Palácio no cliente,
  embora o backend tenha `agenda_unificada(fonte=tudo)`.
- `HORAS_POR_DIA = 8` é constante, não configuração.
- O parser de dinheiro do backend e o espelho do modal estão alinhados desde
  2026-10-22 (`2x350` = 700).
- `test_palacio.py` passou a ser independente da data (usa `date.today()`).
- `servidor.py` só aplica mudanças depois de reiniciar o hub; os estáticos da
  UI são lidos por pedido, logo o build novo entra sem reinício.
- A segurança do CRM usa `_local_verdadeiro()`; `X-Forwarded-For` sozinho não
  prova origem local.

## 13. Se só restar uma ideia

**A mensagem abre a porta; a resposta decide se o artista entra; o sistema
garante que a porta não fique esquecida aberta.**
