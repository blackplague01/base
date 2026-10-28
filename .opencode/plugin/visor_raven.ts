import type { Plugin } from "@opencode-ai/plugin"
import {
  writeFileSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  openSync,
  closeSync,
  statSync,
  existsSync,
} from "node:fs"
import { dirname, join, resolve } from "node:path"
import { homedir, hostname } from "node:os"
import { fileURLToPath } from "node:url"
import { criarHookEspelho } from "./espelho_corpo"
import {
  atividadeHerdada,
  atividadeParada,
  LIMITE_FILA_MS,
  sessaoDaParte,
  testemunhaVencida,
} from "./canal_atividade"

/**
 * Visor da Raven — as DUAS direções da voz.
 *
 * IDA (a Raven fala):     opencode -> canal_tui.json -> servidor.py -> rosto
 * VOLTA (o Criador fala): consola -> /api/fala -> visor/falas/<id>.json
 *                         -> ESTE plugin -> client.tui.submitPrompt -> agente real
 *
 * Regra de ouro: UM estado, N observadores. O visor NAO inventa fala — ele passa
 * a voz. A resposta verdadeira volta pelo canal do TUI e o rosto mostra-a.
 *
 * `fala_visceral` do memorial: duas direções, um só idioma.
 */

// 2026-10-23: Emancipacao soberana da Raven para C:\Users\marcu\Raven (RAVEN_HOME).
// O hub le de <RAVEN_HOME>/04 - Estacao/visor; este plugin resolve PASTA_VISOR
// para la independentemente de o OpenCode ser aberto em RAVEN_HOME ou em abismo.
const PROPRIA_RAIZ_RAVEN = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..")
const DEFAULT_RAVEN_HOME = join(homedir(), "Raven")
function resolverPastaVisor(directory: string): string {
  const envHome = process.env.RAVEN_HOME?.trim()
  if (envHome && existsSync(join(envHome, "04 - Estacao", "visor"))) {
    return join(envHome, "04 - Estacao", "visor")
  }
  if (existsSync(join(directory, "04 - Estacao", "visor"))) {
    return join(directory, "04 - Estacao", "visor")
  }
  if (existsSync(join(PROPRIA_RAIZ_RAVEN, "04 - Estacao", "visor"))) {
    return join(PROPRIA_RAIZ_RAVEN, "04 - Estacao", "visor")
  }
  if (existsSync(join(DEFAULT_RAVEN_HOME, "04 - Estacao", "visor"))) {
    return join(DEFAULT_RAVEN_HOME, "04 - Estacao", "visor")
  }
  return join(PROPRIA_RAIZ_RAVEN, "04 - Estacao", "visor")
}
const CANAL_NAME = "canal_tui.json"
// O AGENTE QUE RESPONDE A FALA: a consola manda texto e motor, mas nao diz QUEM
// responde — a sessao ficava com o ultimo agente usado (ex.: `build`) e a Raven
// perdia a persona. ==O agente viaja com a fala, como o modelo.==
const AGENTE_CONVERSA = "raven"
// A FALA PARCIAL: o texto do assistente enquanto cresce. A consola usa-o para
// começar o TTS na primeira frase, sem esperar a resposta inteira.
const FALA_PARCIAL_NAME = "canal_fala_parcial.json"
const FALAS_DIR_NAME = "falas"
// O CANAL DO PENSAMENTO (F6): o raciocinio (reasoning) do agente — o 💭 — vai por
// um canal PROPRIO, para nao poluir a fala. Um canal, uma direcao.
const PENSAMENTO_NAME = "canal_pensamento.json"
// O CANAL DA ATIVIDADE: o agente esta a TRABALHAR (a correr uma ferramenta, a
// pensar) sem ainda ter dito nada. Um sinal proprio, para que o silencio na
// consola nunca pareca morte.
const ATIVIDADE_NAME = "canal_atividade.json"
// O CANAL DO PROVIDER (o seletor da consola): o plugin publica a lista de
// providers/modelos e o modelo ATUAL (lido da API); a consola escolhe e o pedido
// volta por `pedido_provider.json`. ==Um estado, N observadores — também no motor.==
const PROVIDER_NAME = "canal_provider.json"
const PEDIDO_PROVIDER_NAME = "pedido_provider.json"
// AS STATS DA SESSÃO: tokens/custo REAIS que a API publica em cada mensagem do
// assistente — para a «Stats» da consola deixar de ser um número inventado.
const STATS_NAME = "canal_stats.json"
// O REGISTO DAS SESSOES: o opencode tem N conversas — nome, datas, ficheiros
// tocados e a arvore (as filhas dos subagentes). ==A consola deixa de chamar
// «sessao» ao PID: passa a ver a lista verdadeira, com a VIVA marcada.==
const SESSOES_NAME = "canal_sessoes.json"
// O CANAL DO MCP: o estado dos servidores MCP (conectado/falhou/...). A página de
// Administração mostra-os — ==o que existe, nunca um servidor inventado.==
const MCP_NAME = "canal_mcp.json"
// A MEMORIA VIVA (P2): quando o agente ESCREVE no Palacio, a consola sabe — o no'
// acende no grafo e a nota entra na «fronteira de hoje» sem recarregar. O evento
// vem do `file.watcher.updated` do opencode, filtrado por `01 - Raven/`.
// ==O Palacio deixa de ser um retrato: passa a respirar enquanto eu trabalho.==
const MEMORIA_NAME = "canal_memoria.json"
const MEMORIA_PREFIXO = "01 - Raven/"
// A PERGUNTA / A PERMISSAO (o opencode ESPERA por ti): o CANAL (o pedido pendente
// — uma permissao com once/always/reject, ou uma pergunta com opcoes) e a RESPOSTA
// (a escolha do Criador, que aqui se entrega ao opencode pela ROTA certa). ==A
// consola passa a SER o opencode: pergunta e liberta, como no TUI.==
const PERGUNTA_NAME = "canal_pergunta.json"
const RESPOSTA_PERGUNTA_NAME = "resposta_pergunta.json"
// O GOVERNO DAS SESSOES (F3): as conversas deixam de ser um retrato e passam a ser
// GOVERNÁVEIS — nasce uma (`nova`), resume-se (`compactar`), partilha-se, arquiva-se,
// apaga-se, REVERTE-se um turno e DUPLICA-se. O PEDIDO vem do hub (a consola pede);
// a RESPOSTA volta com o desfecho. ==O hub nao governa: PASSA — e so' este plugin,
// o unico que tem o `serverUrl`, executa.==
const PEDIDO_SESSAO_NAME = "pedido_sessao.json"
const RESPOSTA_SESSAO_NAME = "resposta_sessao.json"
// A VIVA (F5.d): a sessao que a CONSOLA esta' a mostrar. ==Quem ve e' quem manda:==
// o plugin le-a e passa a espelhar essa conversa no canal global (barra · 💭 ·
// cartao). Escrita pela consola (via hub), lida aqui.
const VIVA_NAME = "viva.json"
// A REDE (a IDENTIDADE): cada SESSAO anuncia-se ao hub como um no' de papel
// "agente" e renova o heartbeat. O token vem de `visor/rede.json` — local, ==a
// chave nunca sai da maquina nem vai ao browser.== O hub e' a autoridade; aqui
// so' se obedece. `HUB` e' o endereco local do servidor (o mesmo default dele).
const REDE_NAME = "rede.json"
const HUB = "http://127.0.0.1:8770"

export const VisorRaven: Plugin = async (input) => {
  const directory = (input as { directory?: string })?.directory ?? "."
  const pastaVisor = resolverPastaVisor(directory)
  const canal = join(pastaVisor, CANAL_NAME)
  const falaParcial = join(pastaVisor, FALA_PARCIAL_NAME)
  const falaDir = join(pastaVisor, FALAS_DIR_NAME)
  const pensamento = join(pastaVisor, PENSAMENTO_NAME)
  const atividade = join(pastaVisor, ATIVIDADE_NAME)
  const provider = join(pastaVisor, PROVIDER_NAME)
  const pedidoProvider = join(pastaVisor, PEDIDO_PROVIDER_NAME)
  const stats = join(pastaVisor, STATS_NAME)
  const sessoes = join(pastaVisor, SESSOES_NAME)
  const mcp = join(pastaVisor, MCP_NAME)
  const memoria = join(pastaVisor, MEMORIA_NAME)
  // O MARCADOR DE CARGA: o plugin so' carrega no arranque do opencode — este
  // ficheiro diz QUAL codigo esta' a correr. ==Sem ele, nao se sabe se uma
  // mudanca no plugin ja' pegou; com ele, sabe-se pelo ts.==
  escreverJson(join(pastaVisor, "canal_plugin.json"), {
    pid: process.pid,
    ts: new Date().toISOString(),
    memoria_viva: true,
  })
  const pergunta = join(pastaVisor, PERGUNTA_NAME)
  const respostaPergunta = join(pastaVisor, RESPOSTA_PERGUNTA_NAME)
  const pedidoSessao = join(pastaVisor, PEDIDO_SESSAO_NAME)
  const respostaSessao = join(pastaVisor, RESPOSTA_SESSAO_NAME)
  const viva = join(pastaVisor, VIVA_NAME)
  const client = (input as { client?: any })?.client
  // O endereco do servidor do opencode — so' o plugin o tem. Serve as rotas que o
  // cliente v1 nao expoe (responder a uma PERGUNTA: `/question/{id}/reply`).
  const serverUrl = String((input as { serverUrl?: any })?.serverUrl ?? "").replace(/\/$/, "")

  const roles = new Map<string, string>()
  // MENSAGEM -> SESSAO: a segunda prova de atribuicao. Uma parte pode chegar sem
  // `sessionID`; a mensagem a que pertence nunca mente. ==Sem este mapa, a parte
  // caia na sessao «a vista» — e nascia a testemunha orfa de outra conversa.==
  const sessaoDaMensagem = new Map<string, string>()
  const publicados = new Set<string>()
  const parciaisUltimo = new Map<string, { texto: string; ts: number }>()
  // A LEI DO TUI (F5): TUDO keyed por sessao. ==Nunca se funde o que e' de
  // conversas diferentes.== A barra, o 💭 e as esperas de uma sessao nao se cruzam
  // com as de outra — era essa a sobrecarga. `sessaoAtual` e' SO' «qual estou a
  // ver»: ja' nao serve de fallback para adivinhar a sessao de um evento.
  //
  // O TRABALHO EM CURSO — as testemunhas VIVAS, POR SESSAO. A chave exterior e' o
  // sessionID; a interior, o id da part: ==contar, nao adivinhar==. Duas
  // ferramentas em paralelo (na mesma ou em sessoes diferentes) nao desligam a
  // barra quando a PRIMEIRA acaba.
  const ferramentasAtivas = new Map<string, Map<string, string>>()
  // Quem esta' a PENSAR — o conjunto das sessoes (nao um booleano global).
  const aPensar = new Set<string>()
  // QUEM ESPERA O MODELO — a mensagem do assistente esta' ABERTA e ainda nao
  // produziu parte nenhuma (o «primeiro token» pode levar minutos). Sem esta
  // testemunha, a barra apagava-se e a conversa parecia morta com o provider a
  // trabalhar: ==esperar nao e' estar parado.== O valor e' o instante em que a
  // espera comecou (a reconciliacao usa-o para nao deixar a barra acesa a noite).
  const aEsperarModelo = new Map<string, number>()
  const ESPERA_MAX_MS = 10 * 60_000
  // O CARIMBO DA ULTIMA TESTEMUNHA de cada sessao (ferramenta, raciocinio ou
  // espera). ==Sem ele nao se distingue «esta a trabalhar» de «morreu a
  // trabalhar»== — e a consola ficava a dizer «a trabalhar noutra conversa» para
  // sempre. `testemunhaVencida` (canal_atividade.ts) e' quem julga.
  const ultimoSinal = new Map<string, number>()
  // QUANTAS FALAS DO CRIADOR ESPERAM A VEZ nesta sessão (o turno anterior ainda
  // corre). ==Entregue não é recebido: a fila diz-se, não se esconde.==
  const emFilaPorSessao = new Map<string, number>()
  // QUANDO a fila comecou a crescer. Uma fala que espera mais do que o limite nao
  // esta' «a esperar a vez» — esta' perdida, e o contador tem de o admitir.
  const filaDesde = new Map<string, number>()
  // Quem espera PERMISSAO — o conjunto das sessoes.
  const permissaoPendente = new Set<string>()
  // O MODELO VIVO — o que cada SESSAO usa de facto (lido das stats de cada
  // mensagem). O `config.get()` devolve o do CONFIG; aqui guarda-se o REAL, por
  // conversa. ==A consola reconhece o modelo real, nao uma intencao.==
  const modelosVivos = new Map<string, string>()
  // A ESCOLHA DA CONSOLA, POR SESSAO (F5.c) — cada aba pode ter o SEU motor. O
  // modelo VIAJA NA MENSAGEM (`SessionPromptData.body.model`); o opencode nao fixa
  // o modelo na sessao — e' por mensagem. ==Uma aba em deepseek, outra em
  // space-bunny, ao mesmo tempo.==
  const modelosEscolhidos = new Map<string, string>()
  // A escolha SEM sessao (o seletor antigo, ou o pedido gravado): a reserva.
  let modeloEscolhido = ""
  // A SESSAO VIVA — o id da conversa que se mostra. ==Quando a CONSOLA manda a
  // viva (`viva.json`), ela manda:== e' a aba que o Criador ve. Sem consola
  // (`temViva` falso), cai no antigo — a ultima sessao onde ele falou.
  let sessaoAtual = ""
  let temViva = false
  // A SESSAO REAL — o id que os EVENTOS dizem ter falado (uma mensagem do
  // Criador). ==Nao se adivinha pelo `viva.json`:== uma consola aberta numa
  // conversa antiga (de outra pasta, antes da mudança de casa) nao pode decidir
  // qual e' a conversa do agente. E' ESTA que entra no registo e no fio; sem ela,
  // a consola lia o fio de uma sessao que ja' nao existe e ficava com "falas 0".
  let sessaoReal = ""
  // AS FIXADAS (o «pin»): as conversas que o Criador prende no topo — ==e que a
  // EXPIRAÇÃO nunca leva.== Vêm no `viva.json` (a consola é quem vê e quem fixa).
  const fixadasViva = new Set<string>()
  // Os PEDIDOS PENDENTES — as permissoes/perguntas que o opencode ESPERA, POR
  // REQUESTID. ==N sessoes podem esperar ao mesmo tempo; antes havia um so'.==
  // `geracao` diz de QUE opencode veio: a v1 fala `permission.updated` (responde em
  // `/session/{id}/permissions/{id}`); a v2 fala `permission.asked` (responde em
  // `/permission/{requestID}/reply`) — ==cada geracao, a sua rota.==
  const pedidosPendentes = new Map<
    string,
    {
      tipo: "permissao" | "pergunta"
      id: string
      sessao: string
      geracao: "v1" | "v2"
      // O CARTAO completo (o corpo publicado) — para o reespelhar quando a viva
      // muda (==o cartao segue a aba visivel, nao fica o da anterior==).
      cartao?: Record<string, unknown>
    }
  >()

  function publicar(texto: string, partId?: string) {
    const limpo = (texto ?? "").trim()
    if (!limpo) return
    const agora = new Date()
    const payload: Record<string, unknown> = {
      id: `${agora.getTime()}`,
      ts: agora.toTimeString().slice(0, 8),
      texto: limpo,
      // Quem falou: a consola mostra de qual execucao veio (multi-consola).
      de: process.pid,
    }
    // A fala final carrega o id do texto parcial — a consola fecha a mesma sessão
    // de voz em vez de a repetir.
    if (partId) payload.part_id = partId
    escreverJson(canal, payload)
  }

  function publicarFalaParcial(texto: string, partId: string, fim: boolean) {
    if (!partId) return
    const limpo = (texto ?? "").trim()
    if (!limpo) return
    const payload = {
      id: partId,
      ts: new Date().toTimeString().slice(0, 8),
      texto: limpo,
      fim,
      de: process.pid,
    }
    escreverJson(falaParcial, payload)
  }

  // O PENSAMENTO (por sessao — F5.b): escreve o raciocinio ATUAL daQUELA conversa
  // (cresce a cada update, por isso o ficheiro e' reescrito, nao acumulado). `fim`
  // marca o instante em que o raciocinio termina — a consola deixa o 💭 respirar
  // ate a fala chegar. ==O canal e' da SESSAO (`sessoes/<ses>/pensamento.json`);
  // o global so' espelha a VIVA.==
  function publicarPensamento(texto: string, id: string, fim: boolean, sessao?: string) {
    const limpo = (texto ?? "").trim()
    if (!limpo) return
    const ses = String(sessao ?? sessaoAtual ?? "")
    if (ses) pensamentos.set(ses, { id, texto: limpo, fim })
    const payload = {
      id,
      ts: new Date().toTimeString().slice(0, 8),
      texto: limpo,
      fim,
      sessao: ses,
      de: process.pid,
    }
    if (ses) escreverJson(canalSessao(ses, "pensamento"), payload)
    if (ses && ses === sessaoAtual) escreverJson(pensamento, payload)
  }

  // A ATIVIDADE (por sessao — F5.b): o estado ATUAL do trabalho DAQUELA conversa
  // (reescrito, efemero). O hub vigia-o e transmite; a consola acende a barra.
  // ==Escreve-se no canal da SESSAO; o global so' espelha a VIVA.==
  function publicarAtividade(ativo: boolean, oQue: string, sessao?: string) {
    const ses = String(sessao ?? sessaoAtual ?? "")
    // AS FALAS À ESPERA (2026-10-23): uma mensagem do Criador entregue a meio de
    // um turno fica NA FILA da sessão — não se perde, mas também não chegou. ==A
    // consola diz «N em fila» em vez de fingir que ela já está a responder.==
    const fila = emFilaPorSessao.get(ses) ?? 0
    const payload = {
      ativo,
      o_que: oQue || "",
      ...(fila > 0 ? { fila } : {}),
      ts: new Date().toTimeString().slice(0, 8),
      sessao: ses,
      de: process.pid,
    }
    if (ses) escreverJson(canalSessao(ses, "atividade"), payload)
    if (ses && ses === sessaoAtual) escreverJson(atividade, payload)
  }

  // A MEMORIA VIVA (P2): o agente escreveu (ou apagou) no Palacio. Publica-se o
  // ULTIMO movimento — caminho relativo, id (o stem) e tipo — para a consola
  // acender o no' e actualizar a «fronteira de hoje». ==So' o Palacio interessa:
  // o resto da arvore fica de fora, senao o canal dispara a cada ficheiro.==
  function publicarMemoria(arquivo: string, tipo: string) {
    const rel = String(arquivo).replace(/\\/g, "/")
    const i = rel.indexOf(MEMORIA_PREFIXO)
    if (i < 0) return
    const dentro = rel.slice(i + MEMORIA_PREFIXO.length)
    if (!dentro.endsWith(".md")) return
    const partes = dentro.split("/")
    escreverJson(memoria, {
      ativo: true,
      caminho: dentro,
      id: String(partes[partes.length - 1]).replace(/\.md$/, ""),
      tipo,
      ts: new Date().toISOString(),
      de: process.pid,
    })
  }

  // Recomputa a atividade de UMA sessao (por omissao, a viva) a partir das
  // testemunhas VIVAS. A prioridade e': ==permissao > ferramenta > pensar==. A
  // barra so' desliga quando TODAS calam — e a permissao manda, para que a espera
  // nao seja engolida pela part da ferramenta que a originou.
  // Apaga as testemunhas de uma sessao — ==sem tocar em permissoes ou perguntas
  // pendentes: uma permissao pode esperar por um humano a noite inteira.==
  function esquecerTestemunhas(ses: string) {
    ferramentasAtivas.delete(ses)
    aPensar.delete(ses)
    aEsperarModelo.delete(ses)
    ultimoSinal.delete(ses)
  }

  function recomputarAtividade(sessao?: string) {
    const ses = String(sessao ?? sessaoAtual ?? "")
    const pedido = [...pedidosPendentes.values()].find((p) => p.sessao === ses)
    if (pedido) return publicarAtividade(true, pedido.tipo, ses)
    if (permissaoPendente.has(ses)) return publicarAtividade(true, "permissao", ses)
    // A TESTEMUNHA VENCE (2026-10-27): nenhuma ferramenta, raciocinio ou espera
    // fica «a trabalhar» para sempre. Passado o limite sem um unico sinal, apaga-se
    // e a barra cai. ==Uma conversa abandonada a meio de um `bash` nao pode deixar
    // a consola a dizer «a trabalhar noutra conversa» indefinidamente.==
    if (testemunhaVencida(ultimoSinal.get(ses), Date.now())) {
      esquecerTestemunhas(ses)
      return publicarAtividade(false, "", ses)
    }
    const ferm = ferramentasAtivas.get(ses)
    if (ferm && ferm.size > 0) {
      const nomes = [...ferm.values()]
      return publicarAtividade(true, nomes[nomes.length - 1], ses)
    }
    if (aPensar.has(ses)) return publicarAtividade(true, "pensar", ses)
    // ==ESPERAR O MODELO TAMBEM E' TRABALHO:== a barra acende-se enquanto a
    // mensagem do assistente estiver aberta — e diz PORQUE esta' calada.
    if (aEsperarModelo.has(ses)) return publicarAtividade(true, "esperar", ses)
    publicarAtividade(false, "", ses)
  }

  // ESPELHAR A VIVA: quando a conversa visivel muda, o global (a barra, o 💭, o
  // cartao) tem de seguir a nova viva — ==nao fica preso na anterior (o
  // comportamento de duas TUIs).== O canal por sessao ja' esta' escrito; aqui
  // reescreve-se o GLOBAL com o que a viva tem agora.
  function espelharViva() {
    const ses = sessaoAtual
    if (!ses) return
    recomputarAtividade(ses)
    const p = pensamentos.get(ses)
    if (p) publicarPensamento(p.texto, p.id, p.fim, ses)
    // O CARTAO da viva volta ao global (se ela espera por ti); se nao espera, o
    // global fecha-se — ==nunca fica o cartao de outra conversa.==
    const cartao = [...pedidosPendentes.values()].find((x) => x.sessao === ses)
    escreverJson(pergunta, cartao?.cartao ?? {})
  }

  // O VIGIA DAS TESTEMUNHAS (2026-10-27): a cada 30 s, uma sessao que ficou
  // «a trabalhar» sem um unico sinal ha' mais de meia hora e' dada por morta e o
  // canal e' corrigido — ==mesmo que a consola nunca volte a olhar para ela.== E
  // uma fala que espera ha' mais de dez minutos deixa de se chamar «em fila»: nao
  // esta' a esperar, esta' perdida.
  const vigiaTestemunhas = setInterval(() => {
    const agora = Date.now()
    const comSinal = new Set<string>([
      ...ferramentasAtivas.keys(),
      ...aPensar,
      ...aEsperarModelo.keys(),
      ...ultimoSinal.keys(),
      ...emFilaPorSessao.keys(),
    ])
    for (const ses of comSinal) {
      const desde = filaDesde.get(ses)
      if (desde !== undefined && agora - desde > LIMITE_FILA_MS) {
        emFilaPorSessao.delete(ses)
        filaDesde.delete(ses)
      }
      recomputarAtividade(ses)
      if (
        !ferramentasAtivas.has(ses) &&
        !aPensar.has(ses) &&
        !aEsperarModelo.has(ses) &&
        !emFilaPorSessao.has(ses)
      ) {
        ultimoSinal.delete(ses)
      }
    }
  }, 30_000)
  if (typeof (vigiaTestemunhas as { unref?: () => void }).unref === "function") {
    ;(vigiaTestemunhas as { unref: () => void }).unref()
  }

  // ── O PROVIDER (o seletor da consola) ─────────────────────────────────────
  // O plugin e' a UNICA ponte para a API do opencode (a consola nao alcanca o
  // servidor). Aqui le-se a lista de providers/modelos e o modelo ATUAL, e
  // aplica-se a escolha do Criador. ==A consola escolhe; a API obedece.==
  // ==ESCRITA ATOMICA:== um canal lido a meio de uma escrita aparecia VAZIO — a
  // consola lia 0 bytes e a conversa parecia morta por um instante. Escreve-se num
  // temporario e troca-se o nome: quem le ve' o ficheiro antigo ou o novo, nunca
  // um pedaco. O temporario leva o pid para duas execucoes nao se atropelarem.
  function escreverJson(caminho: string, obj: unknown) {
    try {
      mkdirSync(dirname(caminho), { recursive: true })
      const texto = JSON.stringify(obj)
      const temporario = `${caminho}.${process.pid}.tmp`
      writeFileSync(temporario, texto, "utf8")
      try {
        renameSync(temporario, caminho)
        return
      } catch {
        // No Windows, trocar o nome falha se um leitor tiver o ficheiro aberto
        // nesse instante. ==Nunca se perde a atualizacao por causa disso:== cai-se
        // na escrita direta (o leitor pode apanhar o instante, mas o canal fica
        // certo) e o temporario nao fica para tras.
        rmSync(temporario, { force: true })
      }
      writeFileSync(caminho, texto, "utf8")
    } catch {
      /* o canal nunca derruba a sessao */
    }
  }

  // ==A EVOLUÇÃO PASSOU A SER DA ESTAÇÃO (2026-10-25).== O addon (Godot) era o
  // escritor do retrato e está em pousio; o hub passou a ser o dono. O plugin é a
  // boca que diz o que ACONTECEU — um turno fechado, um ficheiro escrito, um script
  // corrido. `id` é obrigatório: o hub conta cada facto UMA vez (idempotência), e um
  // reload do plugin não infla o placar. Falha em silêncio: telemetria nunca
  // derruba uma conversa.
  function registarEvolucao(categoria: string, id: string) {
    const chave = String(id ?? "").trim()
    if (!categoria || !chave) return
    try {
      void fetch(`${HUB}/api/evolucao/evento`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: chave, categoria }),
      }).catch(() => {})
    } catch {
      /* idem */
    }
  }

  async function lerProviders(): Promise<
    Array<{ id: string; name: string; modelos: Array<{ id: string; name: string }> }>
  > {
    const cfg = (client as { config?: any })?.config
    if (typeof cfg?.providers !== "function") return []
    try {
      const r = await cfg.providers()
      const d = r?.data ?? r
      const ps = Array.isArray(d?.providers) ? d.providers : []
      return ps
        .map((p: any) => ({
          id: String(p?.id ?? ""),
          name: String(p?.name ?? p?.id ?? ""),
          modelos: Object.values(p?.models ?? {}).map((m: any) => ({
            id: String(m?.id ?? ""),
            name: String(m?.name ?? m?.id ?? ""),
          })),
        }))
        .filter((p: { id: string }) => p.id)
    } catch {
      return []
    }
  }

  async function lerModeloAtual(): Promise<string> {
    const cfg = (client as { config?: any })?.config
    if (typeof cfg?.get !== "function") return ""
    try {
      const r = await cfg.get()
      const info = r?.data ?? r
      return String(info?.model ?? "")
    } catch {
      return ""
    }
  }

  async function publicarProviders() {
    const providers = await lerProviders()
    // O ATUAL e' o modelo VIVO da sessao (o que esta' a ser usado); o config e'
    // so' o recurso enquanto a sessao ainda nao falou.
    const atual = modelosVivos.get(sessaoAtual) || (await lerModeloAtual())
    const corte = atual.indexOf("/")
    const prov = corte > 0 ? atual.slice(0, corte) : atual
    const modelo = corte > 0 ? atual.slice(corte + 1) : ""
    escreverJson(provider, {
      id: `${Date.now()}`,
      ts: new Date().toTimeString().slice(0, 8),
      disponivel: providers.length > 0,
      atual,
      // A ESCOLHA da consola (o modelo que viaja na PROXIMA mensagem) — distinta
      // do `atual` (o modelo VIVO da sessao). ==Escolha e realidade, lado a lado.==
      // A escolha da CONVERSA VISIVEL (por sessao); a reserva sem sessao cobre o
      // seletor antigo. ==Escolha e realidade, lado a lado, e por aba.==
      escolha: modelosEscolhidos.get(sessaoAtual) || modeloEscolhido,
      provider: prov,
      modelo,
      providers,
      de: process.pid,
    })
  }

  // AS STATS: os tokens/custo da ULTIMA mensagem do assistente. ==Números reais
  // da API, não cravados== — a «Stats» da consola passa a ter fonte.
  function publicarStats(info: any) {
    try {
      // O MODELO VIVO: a mensagem do assistente diz qual provider/modelo a
      // sessao usou DE FACTO. Republica-se o canal do provider para a consola
      // reconhecer ==o que esta' a ser usado== (nao o que o config promete).
      const prov = String(info?.providerID ?? "")
      const mod = String(info?.modelID ?? "")
      const sid = String(info?.sessionID ?? "")
      if (prov && mod && sid) {
        const vivo = `${prov}/${mod}`
        if (vivo !== modelosVivos.get(sid)) {
          modelosVivos.set(sid, vivo)
          // So' se republica o canal se for a conversa visivel — ==o modelo e' por
          // sessao.==
          if (sid === sessaoAtual) publicarProviders()
        }
      }
      const t = info?.tokens
      if (!t) return
      // O canal global `stats` mostra SO' a conversa visivel (o das outras vive no
      // `sessoes/<ses>/stats.json`, escrito pelo `publicarDetalhe`).
      if (sid && sid !== sessaoAtual) return
      escreverJson(stats, {
        id: `${Date.now()}`,
        ts: new Date().toTimeString().slice(0, 8),
        sessao: String(info?.sessionID ?? ""),
        modelo: `${info?.providerID ?? ""}/${info?.modelID ?? ""}`,
        tokens_in: Number(t?.input ?? 0),
        tokens_out: Number(t?.output ?? 0),
        cache_read: Number(t?.cache?.read ?? 0),
        custo: Number(info?.cost ?? 0),
        de: process.pid,
      })
    } catch {
      /* as stats nunca derrubam a sessao */
    }
  }

  // O MCP: o estado dos servidores (conectado/falhou/precisa de auth/desligado).
  // ==A Administração mostra o que existe — nunca um servidor inventado.==
  async function publicarMcp() {
    const m = (client as { mcp?: any })?.mcp
    if (typeof m?.status !== "function") return
    try {
      const r = await m.status()
      const d = r?.data ?? r
      if (!d || typeof d !== "object") return
      escreverJson(mcp, {
        id: `${Date.now()}`,
        ts: new Date().toTimeString().slice(0, 8),
        disponivel: true,
        servidores: Object.entries(d).map(([nome, st]: [string, any]) => ({
          nome,
          estado: String(st?.status ?? ""),
          erro: st?.error ? String(st.error) : "",
        })),
        de: process.pid,
      })
    } catch {
      /* o mcp nunca derruba a sessao */
    }
  }

  // O DIRECTORIO DAS SESSOES (F2): um directório por conversa — dentro dele, o
  // FIO (a conversa lida da FONTE, nao da cache do browser) e as STATS daquela
  // conversa. ==Um dono por ficheiro — a licao do canal da pergunta.==
  const PASTA_SESSOES_NAME = "sessoes"
  const pastaSessoes = join(pastaVisor, PASTA_SESSOES_NAME)
  const detalhesPublicados = new Map<string, string>()

  // ==NAO SE HERDA O TRABALHO DOS MORTOS (2026-10-27):== ao arrancar, nenhum canal
  // pode dizer `ativo: true` em nome de um processo que ja' nao existe. Era assim
  // que uma conversa reaberta aparecia «a trabalhar» por um comando de ontem.
  try {
    const tsHerdado = new Date().toTimeString().slice(0, 8)
    const limparHerdado = (caminho: string, nome: string) => {
      try {
        const d = JSON.parse(readFileSync(caminho, "utf8"))
        if (atividadeHerdada(d, process.pid, pidVivo)) {
          escreverJson(
            caminho,
            atividadeParada(String((d as { sessao?: unknown })?.sessao ?? nome), process.pid, tsHerdado),
          )
        }
      } catch {
        /* sem ficheiro ou ilegivel: nada a herdar */
      }
    }
    limparHerdado(atividade, "")
    for (const nome of readdirSync(pastaSessoes)) limparHerdado(join(pastaSessoes, nome, "atividade.json"), nome)
  } catch {
    /* sem pasta de sessoes: o canal global ja' foi visto */
  }

  // O CANAL DE UMA SESSAO (F5.b): `sessoes/<ses>/<canal>.json`. ==Um directório
  // por conversa — o mesmo que o fio e as stats ja' usam.== O nome da sessao e'
  // saneado: nunca sai da pasta. ==E' isto que faz a estacao parecer DUAS TUIs:==
  // cada conversa tem os SEUS canais; o global passa a ser so' o espelho da viva.
  function canalSessao(ses: string, canal: string): string {
    const seguro = String(ses ?? "").replace(/[^A-Za-z0-9_-]/g, "")
    return join(pastaSessoes, seguro, `${canal}.json`)
  }
  // O ULTIMO PENSAMENTO de cada conversa — para reespelhar o global quando a viva
  // muda (==o 💭 tem de seguir a aba visivel, nao ficar preso na anterior==).
  const pensamentos = new Map<string, { id: string; texto: string; fim: boolean }>()

  // O DETALHE DE UMA SESSAO — o fio e as stats, lidos da API (`session.messages`).
  // O fio e': quem falou (`criador`/`raven`), quando (ms) e o TEXTO. ==A conversa
  // passa a ler-se da FONTE.== Escreve-se so' quando muda (==nada de reescrever o
  // mesmo a cada 15 s==). O nome da sessao e' saneado: nunca sai da pasta.
  // O DIAGNOSTICO DO FIO: quando a leitura da conversa falha, a razao fica
  // ESCRITA (`diagnostico_fio.json`) em vez de morrer num `catch` mudo. ==Sem
  // isto, a consola ficava com "falas 0" e ninguem sabia por quem.==
  function anotarFio(id: string, etapa: string, detalhe: unknown) {
    try {
      escreverJson(join(pastaVisor, "diagnostico_fio.json"), {
        ts: new Date().toTimeString().slice(0, 8),
        sessao: id,
        etapa,
        detalhe:
          typeof detalhe === "string"
            ? detalhe
            : (() => {
                try {
                  return (JSON.stringify(detalhe) ?? String(detalhe)).slice(0, 600)
                } catch {
                  return String(detalhe)
                }
              })(),
        de: process.pid,
      })
    } catch {
      /* o diagnostico nunca derruba a sessao */
    }
  }

  async function publicarDetalhe(id: string) {
    const seguro = String(id ?? "").replace(/[^A-Za-z0-9_-]/g, "")
    const s = (client as { session?: any })?.session
    if (!seguro) return
    if (typeof s?.messages !== "function") {
      anotarFio(seguro, "sem-metodo", Object.keys(s ?? {}).join(","))
      return
    }
    try {
      // ==DUAS FORMAS, UMA VERDADE:== a leitura pede-se com `limit` e, se a
      // resposta nao vier em lista, pede-se sem `query`. Uma geracao do SDK pode
      // recusar o limite — e sem isto o fio ficava vazio para sempre.
      let lista: any[] | null = null
      let erro: unknown = ""
      for (const pedido of [
        { path: { id: seguro }, query: { limit: 60 } },
        { path: { id: seguro } },
      ]) {
        try {
          const r = await s.messages(pedido)
          const bruto = r?.data ?? r
          const candidata = Array.isArray(bruto)
            ? bruto
            : Array.isArray(bruto?.messages)
              ? bruto.messages
              : Array.isArray(r?.messages)
                ? r.messages
                : null
          if (candidata) {
            lista = candidata
            break
          }
          erro = r?.error ?? bruto ?? r
        } catch (e) {
          erro = e
        }
      }
      if (!lista) {
        anotarFio(seguro, "leitura-vazia", erro)
        return
      }
      const mensagens: Array<{
        id: string
        ts: number
        de: string
        texto: string
        modelo: string
      }> = []
      let modelo = ""
      let stats: Record<string, unknown> | null = null
      for (const m of lista) {
        const info = m?.info ?? {}
        const papel = String(info.role ?? "")
        // ==O MOTOR DE CADA MENSAGEM:== o opencode diz-o no `providerID`/`modelID`
        // (so' os assistentes o tem). ==Uma mensagem de outro motor passa a ver-se.==
        let modeloMsg = ""
        if (info.providerID && info.modelID) {
          modeloMsg = `${info.providerID}/${info.modelID}`
        } else if (info.model?.providerID && info.model?.modelID) {
          modeloMsg = `${info.model.providerID}/${info.model.modelID}`
        }
        if (modeloMsg) modelo = modeloMsg
        // As stats: a ULTIMA mensagem do assistente que FECHOU (tokens finais).
        if (papel === "assistant" && info.time?.completed && info.tokens) {
          stats = {
            id: `${Date.now()}`,
            ts: new Date().toTimeString().slice(0, 8),
            disponivel: true,
            sessao: seguro,
            modelo,
            tokens_in: Number(info.tokens?.input ?? 0),
            tokens_out: Number(info.tokens?.output ?? 0),
            cache_read: Number(info.tokens?.cache?.read ?? 0),
            custo: Number(info.cost ?? 0),
            de: process.pid,
          }
        }
        const texto = (Array.isArray(m?.parts) ? m.parts : [])
          .filter((p: any) => p?.type === "text" && !p?.synthetic && p?.text)
          .map((p: any) => String(p.text))
          .join("\n")
          .trim()
        if (!texto) continue
        mensagens.push({
          id: String(info.id ?? ""),
          ts: Number(info.time?.created ?? 0),
          de: papel === "user" ? "criador" : "raven",
          // ==SEM TECTO POR MENSAGEM:== o fio e' a conversa da FONTE. Um corte
          // aos 4000 caracteres partia respostas longas a meio ("Testes automat").
          // O tecto da pasta e' o numero de mensagens (60), nao o texto.
          texto,
          modelo: modeloMsg,
        })
      }
      const fio = {
        id: `${Date.now()}`,
        ts: new Date().toTimeString().slice(0, 8),
        disponivel: true,
        sessao: seguro,
        modelo,
        mensagens,
        de: process.pid,
      }
      const caminhoFio = join(pastaSessoes, seguro, "fio.json")
      const marca = `${modelo}|${JSON.stringify(mensagens)}`
      if (detalhesPublicados.get(seguro) === marca && existsSync(caminhoFio)) return
      detalhesPublicados.set(seguro, marca)
      escreverJson(caminhoFio, fio)
      if (stats) escreverJson(join(pastaSessoes, seguro, "stats.json"), stats)
    } catch {
      /* o fio nunca derruba a sessao */
    }
  }

  // A LEI DA CASA (F4) — o TECTO do que fica escrito. O fio ja' le' so' as ultimas
  // 40 mensagens (a conversa inteira vive na FONTE, em `session.messages`); aqui
  // garante-se que a PASTA nao cresce para sempre: ==um directório por conversa que
  // AINDA EXISTE.== Quando o opencode apaga uma conversa, o retrato dela sai daqui
  // tambem — e o mapa dos retratos esquece o que ja' nao tem casa (memoria).
  function podarSessoes(existentes: Set<string>) {
    try {
      for (const nome of readdirSync(pastaSessoes)) {
        if (existentes.has(nome)) continue
        // ==So' se apaga o que ja' nao existe NA FONTE== — nunca uma conversa viva
        // que apenas nao foi tocada nas ultimas 24 h (essa fica fria, nao morre).
        rmSync(join(pastaSessoes, nome), { recursive: true, force: true })
        detalhesPublicados.delete(nome)
      }
    } catch {
      /* a poda nunca derruba a sessao */
    }
  }

  // O REGISTO DAS SESSOES: as conversas REAIS do opencode (nome, datas, ficheiros
  // tocados, arvore). ==Um estado, N observadores: a consola ve o mesmo que o TUI.==
  // A v1 do cliente da o titulo, as datas, o `summary` e o `parentID`; os
  // tokens/custo vivem no `canal_stats` da sessao VIVA (nao se inventa por sessao).
  async function publicarSessoes() {
    const s = (client as { session?: any })?.session
    if (typeof s?.list !== "function") return
    try {
      const r = await s.list()
      const lista = r?.data ?? r
      if (!Array.isArray(lista)) return
      // ==A CONVERSA QUE FALOU ENTRA SEMPRE NO REGISTO.== A lista do opencode pode
      // vir limitada ao projecto da instancia; a sessao real (a que recebeu a
      // mensagem do Criador) pode viver noutro. Se faltar, pergunta-se por ela e
      // poe-se a' frente — ==a viva nunca e' uma sessao que o registo nao conhece.==
      const conhecidas = new Set(lista.map((x: any) => String(x?.id ?? "")))
      if (sessaoReal && !conhecidas.has(sessaoReal)) {
        try {
          const rr = await s.get({ path: { id: sessaoReal } })
          const achada = rr?.data ?? rr
          if (achada?.id) {
            lista.unshift(achada)
            conhecidas.add(String(achada.id))
          }
        } catch {
          /* sem ela, publica-se o que ha */
        }
      }
      // ==UMA VIVA FANTASMA NAO MANDA:== se a aba da consola aponta para uma sessao
      // que o opencode ja' nao tem (mudança de pasta, conversa apagada), publica-se
      // a sessao REAL — e, sem ela, a mais recente da lista. A consola corrige-se
      // ao ler este registo.
      const maisRecente = lista.reduce(
        (melhor: any, x: any) =>
          Number(x?.time?.updated ?? 0) > Number(melhor?.time?.updated ?? 0) ? x : melhor,
        null as any,
      )
      const vivaPublicada =
        sessaoAtual && conhecidas.has(sessaoAtual)
          ? sessaoAtual
          : sessaoReal || String(maisRecente?.id ?? "") || sessaoAtual
      if (
        vivaPublicada &&
        vivaPublicada !== sessaoAtual &&
        (!temViva || !conhecidas.has(sessaoAtual))
      ) {
        sessaoAtual = vivaPublicada
        ultimaViva = vivaPublicada
        escreverJson(viva, {
          sessao: vivaPublicada,
          fixadas: [...fixadasViva],
          de: `plugin-${process.pid}`,
          ts: new Date().toTimeString().slice(0, 8),
        })
      }
      escreverJson(sessoes, {
        id: `${Date.now()}`,
        ts: new Date().toTimeString().slice(0, 8),
        disponivel: true,
        viva: vivaPublicada,
        sessoes: lista.map((x: any) => ({
          id: String(x?.id ?? ""),
          titulo: String(x?.title ?? ""),
          pasta: String(x?.directory ?? "").replace(/\//g, "\\"),
          pai: String(x?.parentID ?? ""),
          ficheiros: Number(x?.summary?.files ?? 0),
          mais: Number(x?.summary?.additions ?? 0),
          menos: Number(x?.summary?.deletions ?? 0),
          partilha: String(x?.share?.url ?? ""),
          criada: Number(x?.time?.created ?? 0),
          tocada: Number(x?.time?.updated ?? 0),
          a_resumir: Number(x?.time?.compacting ?? 0),
          arquivada: Number(x?.time?.archived ?? 0),
        })),
        de: process.pid,
      })
      // O DETALHE DAS CONVERSAS RECENTES (o fio + as stats de cada uma). Tecto:
      // so' as tocadas nas ultimas 24 h, no maximo 6 — ==nao se le o mundo inteiro
      // a cada 15 s.== O resto fica frio e diz-se.
      const limite = Date.now() - 24 * 3600 * 1000
      const ordenadas = lista
        .map((x: any) => ({
          id: String(x?.id ?? ""),
          tocada: Number(x?.time?.updated ?? 0),
        }))
        .filter((x) => x.id)
        .sort((a, b) => b.tocada - a.tocada)
      const alvosDetalhe = new Set<string>()
      if (vivaPublicada && conhecidas.has(vivaPublicada)) alvosDetalhe.add(vivaPublicada)
      for (const r of ordenadas) {
        if (alvosDetalhe.size >= 6) break
        if (!r.tocada || r.tocada >= limite) alvosDetalhe.add(r.id)
      }
      for (const r of ordenadas.slice(0, 15)) {
        const seguro = r.id.replace(/[^A-Za-z0-9_-]/g, "")
        if (seguro && !existsSync(join(pastaSessoes, seguro, "fio.json"))) {
          alvosDetalhe.add(r.id)
        }
      }
      for (const idAlvo of alvosDetalhe) await publicarDetalhe(idAlvo)
      // A PODA: ==o que ja' nao existe na fonte nao fica em disco.==
      podarSessoes(new Set(lista.map((x: any) => String(x?.id ?? ""))))
    } catch {
      /* o registo nunca derruba a sessao */
    }
  }

  // ── A HIGIENE (a expiração) ───────────────────────────────────────────────
  // ==O que não se usa há 10 dias ARQUIVA-SE; o que fica arquivado até aos 30,
  // APAGA-SE.== Arquivar é ==esconder, não expirar== (o histórico fica inteiro);
  // só o apagar liberta. As FIXADAS nunca — ==o que se prende, não se leva== — e
  // a VIVA nunca. Com TECTO por passagem, e só com leitura boa: se a lista
  // falhar, nada se toca.
  const EXPIRA_ARQUIVAR_MS = 10 * 24 * 3600 * 1000
  const EXPIRA_APAGAR_MS = 30 * 24 * 3600 * 1000

  async function higieneSessoes(): Promise<void> {
    const s = (client as { session?: any })?.session
    if (typeof s?.list !== "function") return
    try {
      const r = await s.list()
      const lista = r?.data ?? r
      if (!Array.isArray(lista)) return
      const agora = Date.now()
      let feitos = 0
      for (const x of lista) {
        if (feitos >= 8) break
        const id = String(x?.id ?? "")
        if (!id || id === sessaoAtual) continue
        if (fixadasViva.has(id)) continue
        const tocada = Number(x?.time?.updated ?? 0)
        if (!tocada) continue
        const ocioso = agora - tocada
        const arquivada = Number(x?.time?.archived ?? 0)
        if (arquivada && ocioso >= EXPIRA_APAGAR_MS) {
          if (typeof s?.delete !== "function") continue
          await s.delete({ path: { id } })
          feitos++
          continue
        }
        if (!arquivada && ocioso >= EXPIRA_ARQUIVAR_MS) {
          if (typeof s?.update !== "function") continue
          await s.update({ path: { id }, body: { time: { archived: agora } } })
          feitos++
        }
      }
      if (feitos > 0) await publicarSessoes()
    } catch {
      /* a higiene nunca derruba a sessao */
    }
  }

  // ── O GOVERNO DAS SESSOES (F3) ────────────────────────────────────────────
  // Cada acao de governo mapeia para uma ROTA REAL do opencode (lida no SDK
  // instalado, 17/10): `session.create` · `update` · `delete` · `share`/`unshare`
  // · `summarize` · `revert`/`unrevert` · `fork` · `abort`. ==Nada e' simulado: se
  // a rota falhar, o ERRO sobe — nao se finge um governo que nao aconteceu.==

  // O MODELO DE UMA SESSAO: o ultimo que ela usou, lido da FONTE. O `summarize`
  // exige-o, e ==nao se inventa um modelo== — sem nenhum, a acao recusa-se.
  async function modeloDaSessao(id: string): Promise<string> {
    const s = (client as { session?: any })?.session
    if (typeof s?.messages !== "function") return ""
    try {
      const r = await s.messages({ path: { id }, query: { limit: 40 } })
      const lista = r?.data ?? r
      if (!Array.isArray(lista)) return ""
      let modelo = ""
      for (const m of lista) {
        const info = m?.info ?? {}
        if (String(info.role ?? "") !== "assistant") continue
        if (info.providerID && info.modelID) modelo = `${info.providerID}/${info.modelID}`
        else if (info.model?.providerID && info.model?.modelID) {
          modelo = `${info.model.providerID}/${info.model.modelID}`
        }
      }
      return modelo
    } catch {
      return ""
    }
  }

  async function governarSessao(pedido: {
    acao?: string
    sessao?: string
    args?: Record<string, unknown>
  }): Promise<{ ok: boolean; erro: string; dados: Record<string, unknown> }> {
    const s = (client as { session?: any })?.session
    const acao = String(pedido?.acao ?? "").trim().toLowerCase()
    const args = pedido?.args ?? {}
    const alvo = String(pedido?.sessao ?? "").trim()
    const seg = (v: unknown) => String(v ?? "").trim()
    try {
      if (acao === "nova") {
        if (typeof s?.create !== "function") return { ok: false, erro: "cliente sem session.create", dados: {} }
        const body: Record<string, unknown> = {}
        const pai = seg(args?.pai)
        const titulo = seg(args?.titulo)
        if (pai) body.parentID = pai
        if (titulo) body.title = titulo
        const r = await s.create({ body })
        const d = r?.data ?? r
        const id = String(d?.id ?? "")
        if (!id) return { ok: false, erro: "o opencode nao devolveu id", dados: {} }
        return { ok: true, erro: "", dados: { id, titulo: String(d?.title ?? "") } }
      }
      if (!alvo) return { ok: false, erro: "sessao em falta", dados: {} }
      if (acao === "renomear") {
        const titulo = seg(args?.titulo)
        if (!titulo) return { ok: false, erro: "titulo em falta", dados: {} }
        await s.update({ path: { id: alvo }, body: { title: titulo } })
        return { ok: true, erro: "", dados: { titulo } }
      }
      if (acao === "arquivar" || acao === "desarquivar") {
        // A rota `PATCH /session/{id}` aceita `time.archived` (o cliente v1 nao o
        // declara no tipo, mas o corpo passa CRU e a rota e' a mesma). ==Arquivar
        // e' ESCONDER, nao expirar: o historico fica inteiro.==
        const quando = acao === "arquivar" ? Date.now() : 0
        await s.update({ path: { id: alvo }, body: { time: { archived: quando } } })
        return { ok: true, erro: "", dados: { arquivada: quando } }
      }
      if (acao === "apagar") {
        await s.delete({ path: { id: alvo } })
        return { ok: true, erro: "", dados: {} }
      }
      if (acao === "partilhar" || acao === "despartilhar") {
        const r = acao === "partilhar"
          ? await s.share({ path: { id: alvo } })
          : await s.unshare({ path: { id: alvo } })
        const d = r?.data ?? r
        return { ok: true, erro: "", dados: { url: String(d?.share?.url ?? "") } }
      }
      if (acao === "compactar") {
        // O modelo vem da PROPRIA sessao; a viva e o config sao a reserva.
        const ref =
          (await modeloDaSessao(alvo)) ||
          modelosVivos.get(alvo) ||
          modelosVivos.get(sessaoAtual) ||
          (await lerModeloAtual())
        const par = partesModelo(ref)
        if (!par) return { ok: false, erro: "sem modelo conhecido para resumir", dados: {} }
        await s.summarize({ path: { id: alvo }, body: par })
        return { ok: true, erro: "", dados: { modelo: ref } }
      }
      if (acao === "reverter") {
        const messageID = seg(args?.messageID)
        if (!messageID) return { ok: false, erro: "messageID em falta", dados: {} }
        const body: Record<string, unknown> = { messageID }
        const partID = seg(args?.partID)
        if (partID) body.partID = partID
        await s.revert({ path: { id: alvo }, body })
        return { ok: true, erro: "", dados: { messageID } }
      }
      if (acao === "restaurar") {
        await s.unrevert({ path: { id: alvo } })
        return { ok: true, erro: "", dados: {} }
      }
      if (acao === "duplicar") {
        const body: Record<string, unknown> = {}
        const messageID = seg(args?.messageID)
        if (messageID) body.messageID = messageID
        const r = await s.fork({ path: { id: alvo }, body })
        const d = r?.data ?? r
        return { ok: true, erro: "", dados: { id: String(d?.id ?? "") } }
      }
      if (acao === "interromper") {
        // O CLIQUE TEM DE ACONTECER JÁ: o abort do opencode espera pelo passo
        // corrente (uma ferramenta longa leva dezenas de segundos). ==A barra diz
        // «a parar» no instante em que o pedido chega== — o veredicto confirma
        // depois. Sem isto, o botão parecia morto enquanto o abort caminhava.
        publicarAtividade(true, "a parar", alvo)
        try {
          await s.abort({ path: { id: alvo } })
          return { ok: true, erro: "", dados: {} }
        } catch (e) {
          recomputarAtividade(alvo)
          throw e
        }
      }
      return { ok: false, erro: `acao '${acao}' desconhecida`, dados: {} }
    } catch (e) {
      return { ok: false, erro: String((e as { message?: string })?.message ?? e), dados: {} }
    }
  }

  // O MODELO NA MENSAGEM: parte a referencia `provider/modelo` no par que a API
  // espera (`providerID`/`modelID`). Sem barra nao ha modelo — devolve-se `null` e
  // a fala segue pelo caminho antigo. ==Nao se adivinha um modelo.==
  function partesModelo(ref: string): { providerID: string; modelID: string } | null {
    const s = (ref ?? "").trim()
    const c = s.indexOf("/")
    if (c <= 0 || c === s.length - 1) return null
    return { providerID: s.slice(0, c), modelID: s.slice(c + 1) }
  }

  // ENTREGAR A FALA (o nervo ao contrario) — com o MODELO e o ENDERECO na propria
  // mensagem. ==A sessao que viaja na fala manda; a viva e' a reserva.== Entrega-se
  // por `session.prompt` com `body.model` (a proxima mensagem ja' sai com o motor
  // escolhido, sem tocar no config global, que o agente do Godot sobrepoe). Sem
  // sessao nem modelo, cai no metodo antigo (a TUI entrega) para NUNCA quebrar.
  // ==UMA ENTREGA NAO FICA PENDURADA PARA SEMPRE (2026-10-27):== se o servidor nao
  // responde em dez minutos, a promessa e' dada por perdida e a corrente daquela
  // conversa anda. Antes, um turno preso bloqueava todas as falas seguintes e a
  // consola dizia «N em fila» a noite inteira — a conversa parecia viva e estava
  // morta. A fala nao se perde: os cadeados soltam-se e o drenador volta a tentar
  // (ou abandona-a ao fim de dez minutos, como manda a regra).
  const ENTREGA_MAX_MS = 10 * 60_000
  class PrazoEsgotado extends Error {}
  function comPrazo<T>(promessa: Promise<T>): Promise<T> {
    return Promise.race([
      promessa,
      new Promise<T>((_, rejeitar) => {
        const t = setTimeout(() => rejeitar(new PrazoEsgotado("entrega sem resposta")), ENTREGA_MAX_MS)
        if (typeof (t as { unref?: () => void }).unref === "function") (t as { unref: () => void }).unref()
      }),
    ])
  }

  async function entregarFala(
    texto: string,
    sessao?: string,
    modeloFala?: string,
    interrompida?: boolean,
    ouvidoAte?: string,
  ): Promise<boolean> {
    const limpo = (texto ?? "").trim()
    if (!limpo) return false
    // ==A RAVEN FOI INTERROMPIDA== (o Criador falou por cima): o agente
    // precisa de saber que a resposta anterior ficou a meio. Sem esta nota,
    // ele continua a falar como se tivesse terminado.
    // ==E ONDE FOI CORTADA:== a frase que estava a ser dita viaja junto — sem
    // ela o agente repete o que o Criador ja' ouviu.
    const ouvido = (ouvidoAte ?? "").trim()
    const nota = interrompida
      ? ouvido
        ? `[interrompida pelo Criador - a tua resposta anterior foi cortada a meio; estavas a dizer: "${ouvido}"]`
        : `[interrompida pelo Criador - a tua resposta anterior foi cortada a meio]`
      : ""

    // ==CÓRTEX VISUAL (Presença & Expressão)==:
    // Se a câmara estiver ligada e com leitura fresca (< 30s), anexa contexto
    // sensorial sem poluição.
    let notaVisao = ""
    try {
      const caminhoVisao = join(pastaVisor, "canal_visao.json")
      if (existsSync(caminhoVisao) && Date.now() - statSync(caminhoVisao).mtimeMs < 30000) {
        const v = JSON.parse(readFileSync(caminhoVisao, "utf8"))
        if (v && v.ativo && !limpo.startsWith("[evento visual")) {
          if (v.presente) {
            const quem = v.conhecido ? (v.nome || "Marcus") : "rosto desconhecido"
            const expr = v.expressao ? ` · expressão: ${v.expressao}` : ""
            const foco = v.atencao ? " · olhar: atento ao ecrã" : ""
            const gesto = v.gesto && v.gesto !== "nenhum" ? ` · gesto: ${v.gesto}` : ""
            notaVisao = `[visão: ${quem}${expr}${foco}${gesto}]`
          } else {
            notaVisao = `[visão: câmara ativa, ninguém diante do ecrã]`
          }
        }
      }
    } catch {
      /* silêncio */
    }

    const notas = [nota, notaVisao].filter(Boolean).join("\n")
    const mensagem = notas ? `${notas}\n${limpo}` : limpo
    const destino = (sessao ?? "").trim() || sessaoAtual
    // ==O MOTOR QUE VIAJA NA FALA MANDA== (a escolha da aba activa, no pedido).
    // So' quando ele NAO vem e' que se cai na sessao e na reserva — ==nunca se
    // adivinha o motor de outra conversa.==
    const escolhido =
      (modeloFala ?? "").trim() ||
      modelosEscolhidos.get(destino) ||
      modelosEscolhidos.get(sessaoAtual) ||
      modeloEscolhido
    const modelo = partesModelo(escolhido)
    if (destino && typeof client?.session?.prompt === "function") {
      const body: Record<string, unknown> = { parts: [{ type: "text", text: mensagem }] }
      if (modelo) body.model = modelo
      try {
        await comPrazo(client.session.prompt({ path: { id: destino }, body: { ...body, agent: AGENTE_CONVERSA } }))
        return true
      } catch (e) {
        // ==O PRAZO ESGOTADO NAO SE REPETE:== a fala pode ter sido entregue e o
        // turno so' estar longo. Repetir entregava a MESMA mensagem duas vezes.
        // Sai da fila (o chamador apaga o ficheiro) e a conversa anda.
        if (e instanceof PrazoEsgotado) return true
        /* sem este agente nesta pasta: entrega-se sem ele, nunca sem resposta */
      }
      try {
        await comPrazo(client.session.prompt({ path: { id: destino }, body }))
        return true
      } catch (e) {
        if (e instanceof PrazoEsgotado) return true
        /* cai no metodo antigo: o nervo nao pode morrer por causa do seletor */
      }
    }
    if (typeof client?.tui?.appendPrompt !== "function") return false
    await client.tui.appendPrompt({ body: { text: mensagem } })
    await client.tui.submitPrompt({})
    return true
  }

  // ── A PERGUNTA / A PERMISSAO (o opencode espera por ti) ───────────────────
  // Quando o opencode PEDE permissao (`permission.updated`) ou faz uma PERGUNTA
  // (`question.asked`), ele ESPERA — e o canal ficava mudo. Publica-se o pedido
  // num canal proprio e a escolha do Criador volta por `resposta_pergunta.json`,
  // entregue ao opencode pela ROTA certa. ==A consola deixa de ser um espelho:
  // passa a ser o opencode.==
  function publicarPergunta(payload: Record<string, unknown>) {
    const ses = String((payload as { sessao?: unknown })?.sessao ?? sessaoAtual ?? "")
    const corpo = {
      ts: new Date().toTimeString().slice(0, 8),
      de: process.pid,
      ...payload,
      sessao: ses,
    }
    // Guarda o cartao no pedido — para o reespelhar quando a viva mudar.
    const rid = String((payload as { id?: unknown })?.id ?? "")
    const pedido = rid ? pedidosPendentes.get(rid) : undefined
    if (pedido) pedido.cartao = corpo
    // O canal da SESSAO (a verdade — F5.b): `sessoes/<ses>/pergunta.json`. ==O
    // cartao pertence a UMA conversa; a aba certa mostra-o.==
    if (ses) escreverJson(canalSessao(ses, "pergunta"), corpo)
    // O global: ==retrocompativel== (a consola de hoje ainda o le) e ==so' da
    // viva== — duas conversas podem esperar ao mesmo tempo, e o global nao pode
    // mostrar o cartao de uma que nao esta' a vista. Quando a viva muda, o
    // `espelharViva()` faz o resto.
    if (ses && ses === sessaoAtual) escreverJson(pergunta, corpo)
  }

  // Fecha o pedido. Com um id, remove SO' esse do mapa (pode haver outro em fila
  // noutra sessao) e fecha o canal DAQUELA sessao (==e o global, se era o da
  // viva==); sem id, fecha tudo. ==Nao se esconde uma pergunta aberta; fecha-se a
  // que foi respondida.==
  function limparPergunta(id?: string) {
    if (id) {
      const pedido = pedidosPendentes.get(id)
      if (pedido) {
        permissaoPendente.delete(pedido.sessao)
        escreverJson(canalSessao(pedido.sessao, "pergunta"), {})
        if (pedido.sessao === sessaoAtual) escreverJson(pergunta, {})
      }
      pedidosPendentes.delete(id)
      // A BARRA também deixa de esperar — ==a espera acabou, o trabalho também.==
      if (pedido) recomputarAtividade(pedido.sessao)
    } else {
      const sessoes = [...new Set([...pedidosPendentes.values()].map((p) => p.sessao))]
      for (const p of pedidosPendentes.values()) {
        escreverJson(canalSessao(p.sessao, "pergunta"), {})
      }
      pedidosPendentes.clear()
      permissaoPendente.clear()
      escreverJson(pergunta, {})
      for (const ses of sessoes) recomputarAtividade(ses)
    }
  }

  // Os CARTOES que estao' escritos no disco (o global e os das conversas), com o
  // seu TIPO. ==Le-se o que a consola ve, nao o que eu penso que publiquei== — um
  // cartao pode ter ficado de uma instancia que ja' morreu.
  function cartoesNoDisco(): Array<{ id: string; tipo: "permissao" | "pergunta" }> {
    const cartoes: Array<{ id: string; tipo: "permissao" | "pergunta" }> = []
    const ler = (caminho: string) => {
      try {
        const c = JSON.parse(readFileSync(caminho, "utf8"))
        const id = String(c?.id ?? "")
        if (!id) return
        const tipo = String(c?.tipo ?? "permissao").toLowerCase() === "pergunta"
          ? "pergunta"
          : "permissao"
        cartoes.push({ id, tipo })
      } catch {
        /* sem cartao neste canal */
      }
    }
    ler(pergunta)
    try {
      for (const ses of readdirSync(pastaSessoes)) ler(canalSessao(ses, "pergunta"))
    } catch {
      /* sem pasta de sessoes: nada a varrer */
    }
    return cartoes
  }

  // Fecha um cartao FANTASMA: o opencode ja' nao espera por ele, mas o canal ainda
  // o mostra (ficou de uma instancia morta). ==Um cartao morto nao flutua:== sem
  // isto, a consola ficava presa numa pergunta que ninguem podia responder — a
  // «pergunta travada», em que o Criador responde e nada acontece.
  function limparCartaoOrfao(rid: string) {
    if (!rid) return
    try {
      const c = JSON.parse(readFileSync(pergunta, "utf8"))
      if (String(c?.id ?? "") === rid) escreverJson(pergunta, {})
    } catch {
      /* sem cartao global */
    }
    try {
      for (const ses of readdirSync(pastaSessoes)) {
        const caminho = canalSessao(ses, "pergunta")
        try {
          const c = JSON.parse(readFileSync(caminho, "utf8"))
          if (String(c?.id ?? "") === rid) escreverJson(caminho, {})
        } catch {
          /* sem cartao nessa conversa */
        }
      }
    } catch {
      /* sem pasta de sessoes: nada a limpar */
    }
  }

  function urlApi(caminho: string): string {
    return serverUrl ? `${serverUrl}${caminho}` : caminho
  }

  // O TRANSPORTE VERDADEIRO: ==o `serverUrl` do plugin e' um URL MORTO== — o
  // diagnostico provou-o (`http://localhost:4096`, «Unable to connect»; ninguem a
  // escuta). Quem chega ao opencode e' o CLIENTE SDK — o MESMO que entrega as
  // falas (`client.session.prompt`). Ele guarda o cliente HTTP em `_client`;
  // usa-se esse para as rotas que a v1 nao expoe. ==Sem isto, TODAS as respostas
  // (permissao e pergunta) morriam em silencio — e o cartao ficava travado.==
  type RespostaPedido = { ok: boolean; estado: unknown; dados: any; via: "cliente" | "fetch" }
  async function pedido(
    metodo: "get" | "post",
    rota: string,
    corpo?: unknown,
  ): Promise<RespostaPedido> {
    // ==O campo do HTTP muda com a geracao:== a v1 guarda-o em `_client`; a v2,
    // em `client`. Escolhe-se o que TEM o metodo — nao se aposta numa geracao.
    const interno = [(client as any)?._client, (client as any)?.client].find(
      (c) => c && typeof c?.[metodo] === "function",
    )
    if (typeof interno?.[metodo] === "function") {
      try {
        const r = await interno[metodo]({
          url: rota,
          ...(corpo === undefined
            ? {}
            : { body: corpo, headers: { "Content-Type": "application/json" } }),
        })
        // ==«ok» e' a RESPOSTA (HTTP), nao «nao lancou»:== o hey-api devolve o erro
        // em `error` (nao lanca) — sem olhar ao `response.ok`, um 500 passava por
        // sucesso e o cartao nunca fechava.
        const http = r?.response
        if (http && typeof http.ok === "boolean") {
          return { ok: http.ok, estado: http.status, dados: r?.data, via: "cliente" }
        }
        return {
          ok: r?.error === undefined,
          estado: r?.error ?? "",
          dados: r?.data,
          via: "cliente",
        }
      } catch (e) {
        // O cliente pode lancar (`throwOnError`): ==e' uma falha de ENTREGA, nao
        // razao para desviar para um URL morto== — reporta-se e o diagnostico diz.
        return { ok: false, estado: e, dados: null, via: "cliente" }
      }
    }
    try {
      const url =
        urlApi(rota) +
        (metodo === "get" && directory ? `?directory=${encodeURIComponent(directory)}` : "")
      const r = await fetch(url, {
        method: metodo.toUpperCase(),
        headers: { "Content-Type": "application/json" },
        ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
      })
      let dados: any = null
      try {
        dados = await r.json()
      } catch {
        dados = null
      }
      return {
        ok: Boolean(r?.ok),
        estado: r?.status ?? "sem resposta",
        dados,
        via: "fetch",
      }
    } catch (e) {
      return { ok: false, estado: e, dados: null, via: "fetch" }
    }
  }

  // RESPONDER A' PERMISSAO: once/always/reject. A v1 responde em
  // `/session/{id}/permissions/{permissionID}` (metodo do cliente v1); a v2, em
  // `/permission/{requestID}/reply`. ==Cada geracao, a sua rota — mas se a rota
  // da geracao falhar, tenta-se a outra (o id serve as duas): uma so' fica de pe'.==
  async function responderPermissao(
    permissionID: string,
    resposta: string,
    geracao: "v1" | "v2",
  ): Promise<boolean> {
    if (!permissionID) return false

    const pelaV2 = async (): Promise<boolean> => {
      const r = await pedido("post", `/permission/${permissionID}/reply`, {
        reply: resposta,
      })
      if (!r.ok) anotarEntrega("permissao", `v2 (${r.via})`, r.estado)
      return r.ok
    }

    const pelaV1 = async (): Promise<boolean> => {
      const sessao = pedidosPendentes.get(permissionID)?.sessao || sessaoAtual
      if (!sessao) return false
      const r = await pedido("post", `/session/${sessao}/permissions/${permissionID}`, {
        response: resposta,
      })
      if (!r.ok) anotarEntrega("permissao", `v1 (${r.via})`, r.estado)
      return r.ok
    }

    return geracao === "v2"
      ? (await pelaV2()) || (await pelaV1())
      : (await pelaV1()) || (await pelaV2())
  }

  // A PROVA DA ENTREGA: quando uma resposta NAO passa, fica o REGISTO do que se
  // tentou (a rota, o estado, o erro). ==Sem isto, andava-se a adivinhar porque e'
  // que o cartao nao fechava.== Duas chaves, para uma nao apagar a outra: `probe`
  // (a sonda do arranque — se a rota crua chega ao servidor) e `ultimo` (a ultima
  // entrega falhada). Le-se em cru no visor.
  const diagnosticoEntrega = join(pastaVisor, "diagnostico_entrega.json")
  function anotarEntrega(
    tipo: string,
    rota: string,
    falha: unknown,
    chave: "ultimo" | "probe" = "ultimo",
  ) {
    try {
      let atual: Record<string, unknown> = {}
      try {
        atual = JSON.parse(readFileSync(diagnosticoEntrega, "utf8")) ?? {}
      } catch {
        atual = {}
      }
      atual[chave] = {
        ts: new Date().toTimeString().slice(0, 8),
        tipo,
        rota,
        falha: typeof falha === "number" ? `HTTP ${falha}` : String(falha),
        server: serverUrl || "(vazio)",
        de: process.pid,
      }
      escreverJson(diagnosticoEntrega, atual)
    } catch {
      /* o diagnostico nunca derruba a sessao */
    }
  }

  // RESPONDER A' PERGUNTA: as respostas vao por ordem das perguntas (`answers` —
  // cada uma e' a lista das etiquetas escolhidas). ==Tal como a permissao, cada
  // geracao tem a SUA rota:== a v1 responde em `/question/{requestID}/reply`; a v2,
  // em `/api/session/{sessionID}/question/{requestID}/reply`. O corpo e' o MESMO
  // (`{answers}`) — se a rota da geracao falhar, tenta-se a outra (==o id serve as
  // duas; uma so' fica de pe'.==). Sem este fallback, a pergunta TRAVAVA: o Criador
  // respondia, a entrega falhava em silencio, e o cartao nunca fechava.
  async function responderPergunta(
    requestID: string,
    answers: unknown,
    geracao: "v1" | "v2",
  ): Promise<boolean> {
    if (!requestID) return false

    const pelaV1 = async (): Promise<boolean> => {
      const r = await pedido("post", `/question/${requestID}/reply`, { answers })
      if (!r.ok) anotarEntrega("pergunta", `v1 (${r.via})`, r.estado)
      return r.ok
    }

    const pelaV2 = async (): Promise<boolean> => {
      const sessao = pedidosPendentes.get(requestID)?.sessao || ""
      if (!sessao) return false
      const r = await pedido("post", `/api/session/${sessao}/question/${requestID}/reply`, {
        answers,
      })
      if (!r.ok) anotarEntrega("pergunta", `v2 (${r.via})`, r.estado)
      return r.ok
    }

    return geracao === "v2"
      ? (await pelaV2()) || (await pelaV1())
      : (await pelaV1()) || (await pelaV2())
  }

  // A LISTA VIVA: o opencode e' a AUTORIDADE sobre o que ESPERA. Le-se `/question`
  // e `/permission` (array puro, ou o envelope `{data:[...]}` das duas geracoes) e
  // devolve-se, por id, o pedido CRU — ==e' isto que permite RECONSTRUIR o cartao
  // de um pedido que eu nao vi nascer== (outra instancia publicou-o, ou eu renasci
  // depois de ele ter sido feito). `null` se NENHUMA das duas leituras respondeu —
  // ==nunca se conclui nada de uma leitura falhada.==
  type PendenteVivo = { tipo: "permissao" | "pergunta"; sessao: string; cru: any }
  async function lerPendentes(): Promise<{
    mapa: Map<string, PendenteVivo>
    // ==Cada lista tem a SUA autoridade:== so' se conclui «ja' nao espera» sobre o
    // lado cuja leitura respondeu. Uma lista em falha nunca serve de desculpa para
    // fechar um cartao real do outro lado.
    okPergunta: boolean
    okPermissao: boolean
  } | null> {
    const mapa = new Map<string, PendenteVivo>()
    // ==AS LEITURAS PEDEM O DIRECTORIO (como o SDK faz):== as rotas `GET` do
    // opencode respondem no contexto da instancia — sem `?directory=`, a lista
    // podia nao responder e a reconciliacao ficava muda (a raiz da pergunta
    // travada). Tenta-se com o directorio e, se falhar, sem ele.
    const ler = async (rota: string, tipo: "permissao" | "pergunta"): Promise<boolean> => {
      // ==Pelo CLIENTE (o transporte que chega):== o `fetch` cru ia para um URL
      // morto (`serverUrl`) e a reconciliacao ficava MUDA — a achar que nada
      // esperava. O `directory` vai no interceptor do proprio cliente.
      const r = await pedido("get", rota)
      if (!r.ok) return false
      const corpo = r.dados
      const lista = Array.isArray(corpo)
        ? corpo
        : Array.isArray((corpo as { data?: unknown })?.data)
          ? (corpo as { data: any[] }).data
          : null
      if (!lista) return false
      for (const item of lista) {
        const id = String(
          (item as { id?: unknown })?.id ??
            (item as { requestID?: unknown })?.requestID ??
            "",
        )
        if (!id) continue
        mapa.set(id, {
          tipo,
          sessao: String((item as { sessionID?: unknown })?.sessionID ?? ""),
          cru: item,
        })
      }
      return true
    }
    const [okPergunta, okPermissao] = await Promise.all([
      ler("/question", "pergunta"),
      ler("/permission", "permissao"),
    ])
    if (!okPergunta && !okPermissao) return null
    return { mapa, okPergunta, okPermissao }
  }

  // O CARTAO de um pedido que ESPERA, reconstruido da lista VIVA. ==Uma so'
  // reconstrucao:== a semente do arranque e a reconciliacao usam-na, para nao
  // haver duas verdades sobre o mesmo pedido.
  function registarPendente(
    id: string,
    tipo: "permissao" | "pergunta",
    sessao: string,
    cru: any,
  ) {
    if (!id) return
    pedidosPendentes.set(id, { tipo, id, sessao, geracao: "v2" })
    if (tipo === "pergunta") {
      publicarPergunta({
        id,
        tipo,
        sessao,
        titulo: String(cru?.questions?.[0]?.header ?? "pergunta"),
        perguntas: Array.isArray(cru?.questions) ? cru.questions : [],
      })
      return
    }
    if (sessao) permissaoPendente.add(sessao)
    const alvo = Array.isArray(cru?.patterns)
      ? cru.patterns.join(" ")
      : Array.isArray(cru?.resources)
        ? cru.resources.join(" ")
        : String(cru?.patterns ?? cru?.resources ?? "")
    publicarPergunta({
      id,
      tipo,
      sessao,
      titulo: String(cru?.permission ?? cru?.action ?? "permissao"),
      alvo,
      detalhe: String(cru?.permission ?? cru?.action ?? ""),
      opcoes: [
        { valor: "once", label: "Permitir uma vez", descricao: "so' desta vez" },
        { valor: "always", label: "Permitir sempre", descricao: "nao volta a perguntar" },
        { valor: "reject", label: "Rejeitar", descricao: "recusa a acao" },
      ],
    })
  }

  // SEMEAR NO ARRANQUE: o plugin renasce sem memoria. Leem-se os pedidos que o
  // opencode AINDA espera e reconstroem-se os cartoes — ==nao se perde uma espera
  // por eu ter renascido, nem se ressuscita uma que ja' morreu.==
  async function semearPendentes(): Promise<boolean> {
    const pendentes = await lerPendentes()
    if (!pendentes) return false
    for (const [id, p] of pendentes.mapa) {
      if (pedidosPendentes.has(id)) continue
      registarPendente(id, p.tipo, p.sessao, p.cru)
    }
    return true
  }

  // ── A REDE (a identidade) ─────────────────────────────────────────────────
  // Cada SESSAO anuncia-se ao hub como um no' de papel "agente". O token vive em
  // `visor/rede.json` (local) — ==a chave nunca sai da maquina nem vai ao
  // browser.== O no' renova o heartbeat; o TTL do hub (30 s) nao o mata.
  function lerTokenRede(): string {
    try {
      const d = JSON.parse(readFileSync(join(pastaVisor, REDE_NAME), "utf8"))
      return String(d?.token ?? "")
    } catch {
      return ""
    }
  }

  async function anunciarNo(): Promise<void> {
    const token = lerTokenRede()
    if (!token) return
    try {
      await fetch(`${HUB}/api/rede/entrar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          id: `agente:${process.pid}`,
          nome: hostname(),
          papel: "agente",
          // As capacidades HONESTAS: esta sessao entrega a fala (o nervo) e
          // governa as conversas (nascer/resumir/arquivar/reverter/duplicar).
          // ==Nao se declara o que nao se faz.==
          capacidades: ["falar", "governar"],
        }),
      })
    } catch {
      /* a rede nunca derruba a sessao */
    }
  }

  anunciarNo()
  const vigiaRede = setInterval(() => {
    anunciarNo()
  }, 12000)
  if (typeof (vigiaRede as { unref?: () => void }).unref === "function") {
    ;(vigiaRede as { unref: () => void }).unref()
  }

  // ── A MALHA (F2): a caixa de correio do no' ───────────────────────────────
  // O hub ROTEIA para este no' os comandos endereçados. Aqui busca-se (poll) e
  // executa-se so' o que o no' DECLARA suportar. ==O no' age por alvo; o hub e'
  // a autoridade.== Por ora so' a `falar` (o nervo) e' suportada.
  async function executarComando(cmd: {
    id?: string
    acao?: string
    args?: Record<string, unknown>
  }): Promise<void> {
    let ok = false
    let erro = ""
    try {
      if (cmd?.acao === "falar") {
        const texto = String(cmd?.args?.texto ?? cmd?.args?.text ?? "").trim()
        ok = await entregarFala(texto)
        if (!ok) erro = "fala vazia ou tui indisponivel"
      } else {
        erro = `acao '${cmd?.acao}' nao suportada neste no'`
      }
    } catch (e) {
      erro = String((e as { message?: string })?.message ?? e)
    }
    // REPORTAR: o resultado volta ao hub — ==nada se executa em silencio.==
    try {
      await fetch(`${HUB}/api/no/resultado`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: lerTokenRede(),
          id: `agente:${process.pid}`,
          comando_id: cmd?.id ?? "",
          ok,
          erro,
        }),
      })
    } catch {
      /* a malha nunca derruba a sessao */
    }
  }

  async function buscarComandos(): Promise<void> {
    const token = lerTokenRede()
    if (!token) return
    try {
      const r = await fetch(`${HUB}/api/no/inbox`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, id: `agente:${process.pid}` }),
      })
      if (!r.ok) return
      const d = (await r.json()) as {
        comandos?: Array<{ id?: string; acao?: string; args?: Record<string, unknown> }>
      }
      for (const cmd of d?.comandos ?? []) {
        await executarComando(cmd)
      }
    } catch {
      /* a malha nunca derruba a sessao */
    }
  }

  const vigiaComandos = setInterval(() => {
    buscarComandos()
  }, 3000)
  if (typeof (vigiaComandos as { unref?: () => void }).unref === "function") {
    ;(vigiaComandos as { unref: () => void }).unref()
  }

  // ── NERVO AO CONTRARIO ────────────────────────────────────────────────────
  // Vigia a fala do Criador (canal inverso, escrito pelo servidor do visor) e
  // entrega-a ao agente real como se ele a tivesse escrito. Baseline: a fala que
  // ja la esta ao arrancar NUNCA e' reenviada (so o que nasce depois conta).
  // ── O CADEADO ─────────────────────────────────────────────────────────────
  // Dois plugin a ler a mesma fala = resposta dupla. Aqui o primeiro que chega
  // RECLAMA a fala criando `fala_<id>.claim` com O_EXCL ("wx"). Criar é atómico
  // (CreateFile CREATE_NEW no Windows): quem cria primeiro é o dono; os outros
  // falham e desistem. Um cadeado por fala, sem adivinhar.
  function reclamarEm(caminho: string, prefixo: string, id: string): boolean {
    try {
      const fd = openSync(join(dirname(caminho), `${prefixo}_${id}.claim`), "wx")
      closeSync(fd)
      return true
    } catch {
      return false
    }
  }

  // O CADEADO LEGADO: o plugin antigo (fala_usuario.json) usa este ficheiro.
  // Durante a transicao, quem o criar primeiro entrega; o outro recua. Assim a
  // fila nova e o nervo antigo nunca entregam a MESMA fala duas vezes.
  function reclamarLegado(id: string): boolean {
    try {
      const fd = openSync(join(dirname(falaDir), `fala_${id}.claim`), "wx")
      closeSync(fd)
      return true
    } catch {
      return false
    }
  }

  // A FILA DE FALAS: um ficheiro por mensagem, drenado por sessao. ==O canal
  // unico era last-write-wins; duas falas em 19 ms perdiam a primeira.== Cada
  // conversa tem a sua corrente; sessoes diferentes correm em paralelo.
  const filasPorSessao = new Map<string, Promise<void>>()

  function enfileirarPorSessao(chave: string, tarefa: () => Promise<void>) {
    const anterior = filasPorSessao.get(chave) ?? Promise.resolve()
    const atual = anterior.then(tarefa).finally(() => {
      if (filasPorSessao.get(chave) === atual) filasPorSessao.delete(chave)
    })
    filasPorSessao.set(chave, atual)
    void atual
  }

  // A FILA DIZ-SE (2026-10-23): quem entra atrás de um turno conta-se. ==A
  // consola mostra «N em fila» — a mensagem não se perdeu nem está a ser lida:
  // está à espera da vez.== Ao começar a tarefa, o contador desce (o turno em
  // curso passa a ser a testemunha) e os eventos do opencode fazem o resto.
  function mudarFila(ses: string, delta: number) {
    const n = Math.max(0, (emFilaPorSessao.get(ses) ?? 0) + delta)
    if (n > 0) {
      emFilaPorSessao.set(ses, n)
      if (!filaDesde.has(ses)) filaDesde.set(ses, Date.now())
    } else {
      emFilaPorSessao.delete(ses)
      filaDesde.delete(ses)
    }
    if (delta > 0) recomputarAtividade(ses)
  }

  // O DONO DA FALA AINDA VIVE? Uma fala endereçada a um plugin que já morreu
  // (opencode reiniciado) não tem quem a entregue — e o cadeado dela ficava «em
  // voo» para sempre. ==Pergunta-se ao sistema, não se adivinha.==
  function pidVivo(pid: number): boolean {
    if (!Number.isInteger(pid) || pid <= 0) return false
    try {
      process.kill(pid, 0)
      return true
    } catch (e) {
      return (e as { code?: string })?.code !== "ESRCH"
    }
  }

  function drenarFalas() {
    let entradas: string[] = []
    try {
      mkdirSync(falaDir, { recursive: true })
      entradas = readdirSync(falaDir)
        .filter((n) => n.endsWith(".json"))
        .sort()
      // Limpa cadeados de mensagens que ja' nao existem (crash/restart).
      for (const nome of readdirSync(falaDir)) {
        if (!nome.endsWith(".claim")) continue
        const id = nome.slice("fala_".length, -".claim".length)
        if (!entradas.includes(`${id}.json`)) {
          try {
            rmSync(join(falaDir, nome), { force: true })
          } catch {
            /* silencio */
          }
        }
      }
    } catch {
      return
    }

    for (const nome of entradas) {
      const caminho = join(falaDir, nome)
      let d: any
      try {
        d = JSON.parse(readFileSync(caminho, "utf8"))
      } catch {
        try {
          rmSync(caminho, { force: true })
        } catch {
          /* silencio */
        }
        continue
      }
      const id = String(d?.id ?? "").trim()
      const texto = String(d?.texto ?? "").trim()
      const alvo = String(d?.alvo ?? "").trim()
      const sessao = String(d?.sessao ?? "").trim()
      // ==O MOTOR VIAJA NA FALA== — a escolha da ABA activa, escrita no pedido.
      const modelo = String(d?.modelo ?? "").trim()
      // ==A RAVEN FOI CALADA A MEIO== (oCriador falou por cima): o agente tem
      // de saber que a resposta anterior ficou pela metade.
      const interrompida = d?.interrompida === true || d?.interrompida === "1"
      // ==ONDE FOI CORTADA:== a frase em voz no momento da interrupcao.
      const ouvidoAte = String(d?.ouvido_ate ?? "").trim()
      if (!id || !texto) {
        try {
          rmSync(caminho, { force: true })
        } catch {
          /* silencio */
        }
        continue
      }
      // ENDERECO (multi-execucao): so o plugin com este pid entrega. ==E se o
      // pid que a pediu já morreu (opencode reiniciado), ninguém a entrega:
      // retira-se AQUI — antes do cadeado, senão o «em voo» ficava eterno e
      // bloqueava a fila dessa conversa.==
      if (alvo && String(process.pid) !== alvo) {
        if (pidVivo(Number(alvo))) continue
        try {
          rmSync(caminho, { force: true })
          rmSync(join(falaDir, `fala_${id}.claim`), { force: true })
          rmSync(join(dirname(falaDir), `fala_${id}.claim`), { force: true })
        } catch {
          /* silencio */
        }
        continue
      }
      // Mensagem velha (mais de 10 min) E' ABANDONADA — ==e o cadeado morre com
      // ela.== A idade mede-se ANTES do «em voo»: um cadeado de uma entrega que
      // ficou pendurada (servidor mudo, processo morto) bloqueava a fala para
      // sempre, e a fila dessa conversa nunca mais andava.
      try {
        if (Date.now() - statSync(caminho).mtimeMs > 10 * 60_000) {
          rmSync(caminho, { force: true })
          rmSync(join(falaDir, `fala_${id}.claim`), { force: true })
          rmSync(join(dirname(falaDir), `fala_${id}.claim`), { force: true })
          continue
        }
      } catch {
        /* sem stat: segue */
      }
      // ==EM VOO NAO SE TOCA:== se o cadeado existe, a mensagem JA' foi entregue
      // (a promessa do opencode ainda nao resolveu). ==Nao se apaga uma mensagem
      // que esta' a caminho so' porque o turno demora.==
      let emVoo = false
      try {
        statSync(join(falaDir, `fala_${id}.claim`))
        emVoo = true
      } catch {
        emVoo = false
      }
      if (emVoo) continue
      // O CADEADO: um ficheiro por fala, uma entrega so'.
      if (!reclamarEm(caminho, "fala", id)) continue
      // O CADEADO LEGADO: se o plugin antigo ja' reclamou esta fala, a fila
      // nova retira-se. Se fomos nos' os primeiros, ele tambem se retira.
      if (!reclamarLegado(id)) {
        try {
          rmSync(caminho, { force: true })
        } catch {
          /* silencio */
        }
        try {
          rmSync(join(falaDir, `fala_${id}.claim`), { force: true })
        } catch {
          /* silencio */
        }
        continue
      }
      const destino = sessao || sessaoAtual || "__global"
      const claim = join(falaDir, `fala_${id}.claim`)
      const claimLegado = join(dirname(falaDir), `fala_${id}.claim`)
      // Já há um turno na frente? Então esta fala ESPERA a vez — conta-se.
      const atras = filasPorSessao.has(destino)
      if (atras) mudarFila(destino, +1)
      enfileirarPorSessao(destino, async () => {
        if (atras) mudarFila(destino, -1)
        const ok = await entregarFala(texto, sessao, modelo, interrompida, ouvidoAte)
        if (ok) {
          try {
            rmSync(caminho, { force: true })
          } catch {
            /* silencio */
          }
          try {
            rmSync(claim, { force: true })
          } catch {
            /* silencio */
          }
        } else {
          // Falhou (sem cliente): solta os cadeados para tentar de novo.
          try {
            rmSync(claim, { force: true })
          } catch {
            /* silencio */
          }
          try {
            rmSync(claimLegado, { force: true })
          } catch {
            /* silencio */
          }
        }
      })
    }
  }

  const vigiaFalas = setInterval(drenarFalas, 300)
  if (typeof (vigiaFalas as { unref?: () => void }).unref === "function") {
    ;(vigiaFalas as { unref: () => void }).unref()
  }

  // ── O SELETOR DE PROVIDER: o plugin vigia o pedido da consola e aplica-o ───
  // Baseline: o pedido que ja' la' esta ao arrancar NUNCA e' reaplicado.
  let ultimoPedido = ""
  try {
    const d = JSON.parse(readFileSync(pedidoProvider, "utf8"))
    ultimoPedido = String(d?.id ?? "")
    // A escolha JA' registada vale desde o arranque: e' o ultimo modelo que o
    // Criador pediu na consola. ==Nao se reinventa — le-se o que la' esta'.== Com
    // `sessao`, a escolha e' DAQUELA conversa (F5.c).
    modeloEscolhido = String(d?.model ?? "").trim()
    if (d?.sessao) modelosEscolhidos.set(String(d.sessao), modeloEscolhido)
  } catch {
    /* sem pedido ainda: silencio */
  }

  // Publica a lista assim que arranca (a consola ja' tem o que mostrar).
  publicarProviders()
  publicarMcp()
  publicarSessoes()

  const vigiaProvider = setInterval(async () => {
    try {
      const d = JSON.parse(readFileSync(pedidoProvider, "utf8"))
      const id = String(d?.id ?? "")
      const modelo = String(d?.model ?? "").trim()
      const sessao = String(d?.sessao ?? "").trim()
      if (!id || !modelo || id === ultimoPedido) return
      ultimoPedido = id
      // A escolha passa a viajar na PROXIMA mensagem (o modelo NA mensagem). Nao
      // se grava no config global: o agente do Godot sobrepoe-o, e a consola nao
      // pode obedecer-lhe. ==Escolher aqui e' escolher o motor da proxima fala.==
      // Com `sessao`, e' o motor DAQUELA aba (F5.c); sem ela, a reserva.
      if (sessao) modelosEscolhidos.set(sessao, modelo)
      else modeloEscolhido = modelo
      await publicarProviders()
    } catch {
      /* o seletor nunca derruba a sessao */
    }
  }, 1000)
  if (typeof (vigiaProvider as { unref?: () => void }).unref === "function") {
    ;(vigiaProvider as { unref: () => void }).unref()
  }

  // ── A VIVA DA CONSOLA (F5.d): a aba que o Criador VE ──────────────────────
  // A consola diz qual conversa esta' a mostrar; o plugin passa a espelhar ESSA no
  // canal global (barra · 💭 · cartao) e a reconhecer o seu motor. ==Se a consola
  // mudar de aba, o ecra segue-a — o comportamento de duas TUIs.== Baseline: a
  // viva que ja' la' esta' ao arrancar conta (a consola ja' a escolheu).
  // Absorve o que viaja COM a viva: ==as FIXADAS (o «pin») — o que a expiração
  // não pode levar.== A consola é quem vê e quem fixa; o plugin só obedece.
  const absorverViva = (d: any): void => {
    fixadasViva.clear()
    const lista = Array.isArray(d?.fixadas) ? d.fixadas : []
    for (const x of lista) {
      const s = String(x ?? "").trim()
      if (s) fixadasViva.add(s)
    }
  }
  // ==A VIVA TEM IDADE:== so' conta uma assinatura VIVA (o ficheiro mexido ha'
  // menos de 30 s). Uma consola que parou de pulsar NAO manda — ==ninguem rouba o
  // ecra de uma janela que fechou.== (A consola renova a assinatura a cada 4 s.)
  const vivaFresca = (): boolean => {
    try {
      return Date.now() - statSync(viva).mtimeMs < 30000
    } catch {
      return false
    }
  }
  let ultimaViva = ""
  try {
    const d = JSON.parse(readFileSync(viva, "utf8"))
    absorverViva(d)
    if (vivaFresca()) {
      ultimaViva = String(d?.sessao ?? "")
      if (ultimaViva) {
        sessaoAtual = ultimaViva
        temViva = true
      }
    }
  } catch {
    /* sem viva ainda: a viva sera' a do Criador (pelos eventos) */
  }

  // A ASSINATURA (id + a escolha) distingue uma resposta NOVA de um repeteco do
  // mesmo pedido — com so' o `id`, ==retentar depois de uma falha era impossivel.==
  const assinaturaResposta = (d: any): string => {
    const rid = String(d?.id ?? "")
    if (!rid) return ""
    return rid + "|" + JSON.stringify(d?.resposta ?? d?.answers ?? "")
  }

  // A MARCA DA RESPOSTA: a assinatura da ultima resposta ja' entregue. Declarada
  // antes da reconciliacao de arranque porque essa rotina pode liberta-la quando
  // o opencode ainda espera. ==Sem a marca antes, o TypeScript via um uso antes
  // da declaracao (TDZ).==
  let ultimaResposta = ""
  try {
    const d = JSON.parse(readFileSync(respostaPergunta, "utf8"))
    ultimaResposta = assinaturaResposta(d)
  } catch {
    /* sem resposta ainda: silencio */
  }

  // O ARRANQUE RECONCILIA: semeia os pedidos que o opencode ainda espera e espelha
  // a viva — ==o global nunca herda o cartao de uma execucao morta.== Sem isto, um
  // cartao preso antes do reinicio continuava preso depois dele.
  void (async () => {
    // ==A SONDA DO TRANSPORTE:== um `GET /app` pelo caminho das respostas (o
    // cliente SDK). Se este chega, as entregas chegam; o `via` diz por onde.
    try {
      const sonda = await pedido("get", "/app")
      anotarEntrega("probe", `GET /app (${sonda.via})`, sonda.estado, "probe")
    } catch (e) {
      anotarEntrega("probe", "GET /app", e, "probe")
    }
    if (!(await semearPendentes())) return
    // ==A RESPOSTA JA' ESCRITA NAO SE PERDE:== se o Criador respondeu antes de eu
    // renascer e o opencode AINDA espera, a marca de «ja' entregue» cai e a
    // resposta entrega-se. Sem isto, um cartao respondido ficava preso para sempre
    // a cada reinicio (a «pergunta travada»).
    try {
      const d = JSON.parse(readFileSync(respostaPergunta, "utf8"))
      if (pedidosPendentes.has(String(d?.id ?? ""))) ultimaResposta = ""
    } catch {
      /* sem resposta ainda: nada a reentregar */
    }
    espelharViva()
  })()

  const vigiaViva = setInterval(() => {
    try {
      const d = JSON.parse(readFileSync(viva, "utf8"))
      const s = String(d?.sessao ?? "")
      // O TRAVÃO respira sozinho: ==ligar/pausar uma aba vale sem trocar de viva.==
      absorverViva(d)
      // ==Uma assinatura parada nao manda== — so' uma viva recente muda o ecra.
      if (!vivaFresca()) return
      if (s) temViva = true
      if (!s || s === ultimaViva) return
      ultimaViva = s
      sessaoAtual = s
      espelharViva()
      void publicarProviders()
      void publicarDetalhe(s)
    } catch {
      /* a viva nunca derruba a sessao */
    }
  }, 1000)
  if (typeof (vigiaViva as { unref?: () => void }).unref === "function") {
    ;(vigiaViva as { unref: () => void }).unref()
  }

  // ── A RESPOSTA DO CRIADOR (permissao/pergunta) ────────────────────────────
  // O plugin vigia a escolha da consola e entrega-a ao opencode pela rota certa.
  // Baseline: a resposta que ja' la' esta' ao arrancar NUNCA e' reaplicada.
  // A ASSINATURA (id + a escolha) distingue uma resposta NOVA de um repeteco do
  // mesmo pedido — com so' o `id`, ==retentar depois de uma falha era impossivel.==
  const vigiaResposta = setInterval(async () => {
    try {
      const d = JSON.parse(readFileSync(respostaPergunta, "utf8"))
      const rid = String(d?.id ?? "")
      if (!rid) return
      const assinatura = assinaturaResposta(d)
      if (assinatura === ultimaResposta) return
      // ==Um id que EU nao conheco NAO e' lixo:== pode ser um pedido que o opencode
      // AINDA espera (outra instancia publicou o cartao, ou eu renasci depois de a
      // pergunta ter sido feita). Pergunta-se a' FONTE quem espera de facto. Antes
      // disto, a resposta era ENGOLIDA em silencio e a pergunta ficava TRAVADA: o
      // Criador respondia, nada acontecia, e o cartao nunca fechava.
      let pendente = pedidosPendentes.get(rid)
      if (!pendente) {
        const tipo: "permissao" | "pergunta" =
          String(d?.tipo ?? "permissao").toLowerCase() === "pergunta"
            ? "pergunta"
            : "permissao"
        const vivas = await lerPendentes()
        if (!vivas) return // leitura falhada: ==nada se consome== — retenta-se depois
        const cru = vivas.mapa.get(rid)
        if (cru) {
          registarPendente(rid, cru.tipo, cru.sessao, cru.cru)
          pendente = pedidosPendentes.get(rid)
          if (!pendente) return
        } else {
          const autoridade = tipo === "pergunta" ? vivas.okPergunta : vivas.okPermissao
          if (!autoridade) return // o lado que devia saber nao respondeu: retenta-se
          // O opencode ja' nao espera por isto: o cartao e' FANTASMA. Fecha-se
          // (==um cartao morto nao flutua==) e a resposta fica dada como vista.
          ultimaResposta = assinatura
          limparCartaoOrfao(rid)
          return
        }
      }
      const ok = pendente.tipo === "permissao"
        ? await responderPermissao(rid, String(d?.resposta ?? ""), pendente.geracao)
        : await responderPergunta(
            rid,
            Array.isArray(d?.answers) ? d.answers : [],
            pendente.geracao,
          )
      // Respondido: o canal fecha-se (nada espera por ti). Se a entrega FALHOU,
      // o pedido fica — ==nao se esconde uma pergunta que continua aberta== — mas
      // a marca liberta-se: o Criador pode voltar a responder e tentar de novo.
      if (ok) {
        ultimaResposta = assinatura
        limparPergunta(rid)
      } else {
        ultimaResposta = ""
      }
    } catch {
      /* a resposta nunca derruba a sessao */
    }
  }, 800)
  if (typeof (vigiaResposta as { unref?: () => void }).unref === "function") {
    ;(vigiaResposta as { unref: () => void }).unref()
  }

  // O VIGIA DOS PENDENTES: compara o que guardamos com o que o opencode diz estar
  // a espera. ==O que ja' nao espera, fecha-se.== E' o que salva o cartao quando a
  // pergunta/permissao morre SEM evento que a feche (o aborto da sessao, o `Esc`):
  // sem isto, o cartao ficava preso para sempre e a resposta nunca entregava — o
  // `pedidoPendente` acreditava numa espera que o opencode ja' tinha abandonado.
  // ==Corre SEMPRE:== nao depende de o mapa ter entradas. Um cartao escrito por
  // uma instancia morta vive so' no DISCO — se o mapa estiver vazio, era
  // precisamente ele que ficava preso na consola ("a pergunta travada").
  const vigiaPendentes = setInterval(() => {
    void (async () => {
      // ==ESPERA VELHA NAO FICA PARA SEMPRE:== sem conclusao nem partes (um turno
      // morto — crash, provider mudo), a barra ficaria acesa a noite toda. Passado
      // o teto, a espera deixa de ser testemunha.
      const agoraEspera = Date.now()
      for (const [s, quando] of [...aEsperarModelo]) {
        if (agoraEspera - quando > ESPERA_MAX_MS) {
          aEsperarModelo.delete(s)
          recomputarAtividade(s)
        }
      }
      const vivas = await lerPendentes()
      if (!vivas) return
      // O que EU sirvo: fecha-se o que o opencode ja' nao espera (==cada tipo, a
      // autoridade da SUA lista==).
      for (const [id, p] of [...pedidosPendentes]) {
        const autoridade = p.tipo === "pergunta" ? vivas.okPergunta : vivas.okPermissao
        if (autoridade && !vivas.mapa.has(id)) limparPergunta(id)
      }
      // Os cartoes no DISCO tambem se reconciliam: fecha-se o fantasma que o
      // opencode ja' nao espera. Um cartao que EU ainda sirvo nao se toca aqui.
      for (const cartao of cartoesNoDisco()) {
        if (pedidosPendentes.has(cartao.id)) continue
        const autoridade =
          cartao.tipo === "pergunta" ? vivas.okPergunta : vivas.okPermissao
        if (autoridade && !vivas.mapa.has(cartao.id)) limparCartaoOrfao(cartao.id)
      }
    })()
  }, 3000)
  if (typeof (vigiaPendentes as { unref?: () => void }).unref === "function") {
    ;(vigiaPendentes as { unref: () => void }).unref()
  }

  // ── O GOVERNO DAS SESSOES (F3): vigia o pedido da consola e executa-o ──────
  // Baseline: o pedido que ja' la' esta' ao arrancar NUNCA e' reexecutado (==um
  // pedido, um desfecho==). O CADEADO (`sessao_<id>.claim`) garante UM executor
  // quando varias sessoes correm o plugin — a licao de sempre: dois donos, um
  // ficheiro, uma guerra surda.
  let ultimoPedidoSessao = ""
  try {
    const d = JSON.parse(readFileSync(pedidoSessao, "utf8"))
    ultimoPedidoSessao = String(d?.id ?? "")
  } catch {
    /* sem pedido ainda: silencio */
  }

  const vigiaSessao = setInterval(async () => {
    try {
      const d = JSON.parse(readFileSync(pedidoSessao, "utf8"))
      const id = String(d?.id ?? "")
      if (!id || id === ultimoPedidoSessao) return
      ultimoPedidoSessao = id
      if (!reclamarEm(pedidoSessao, "sessao", id)) return
      const r = await governarSessao(d)
      escreverJson(respostaSessao, {
        id,
        ts: new Date().toTimeString().slice(0, 8),
        acao: String(d?.acao ?? ""),
        sessao: String(d?.sessao ?? ""),
        ok: r.ok,
        erro: r.erro,
        dados: r.dados,
        de: process.pid,
      })
      // O REGISTO muda AGORA (nasce, apaga-se ou arquiva-se uma conversa):
      // publica-se ja' — ==sem esperar pelos 15 s do vigia.==
      await publicarSessoes()
      if (r.ok) await publicarDetalhe(String(d?.sessao ?? ""))
      // A AUDITORIA e' do HUB (a autoridade): reporta-se o desfecho — ==nada se
      // governa em silencio, nem deste lado da porta.==
      try {
        await fetch(`${HUB}/api/sessao/governo/resultado`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: lerTokenRede(),
            id,
            acao: String(d?.acao ?? ""),
            sessao: String(d?.sessao ?? ""),
            ok: r.ok,
            erro: r.erro,
          }),
        })
      } catch {
        /* a auditoria nunca derruba a sessao */
      }
    } catch {
      /* o governo nunca derruba a sessao */
    }
  }, 1200)
  if (typeof (vigiaSessao as { unref?: () => void }).unref === "function") {
    ;(vigiaSessao as { unref: () => void }).unref()
  }

  // A lista tambem respira sozinha: um provider ligado/desligado aparece.
  const vigiaLista = setInterval(() => {
    publicarProviders()
  }, 25000)
  if (typeof (vigiaLista as { unref?: () => void }).unref === "function") {
    ;(vigiaLista as { unref: () => void }).unref()
  }

  // O MCP tambem respira: um servidor liga/desliga DEPOIS do arranque.
  const vigiaMcp = setInterval(() => {
    publicarMcp()
  }, 20000)
  if (typeof (vigiaMcp as { unref?: () => void }).unref === "function") {
    ;(vigiaMcp as { unref: () => void }).unref()
  }

  // AS SESSOES tambem respiram: nasce uma conversa nova, ou o titulo de uma muda
  // depois do primeiro turno. ==O registo segue o opencode, nao um retrato velho.==
  const vigiaSessoes = setInterval(() => {
    publicarSessoes()
  }, 15000)
  if (typeof (vigiaSessoes as { unref?: () => void }).unref === "function") {
    ;(vigiaSessoes as { unref: () => void }).unref()
  }

  // A HIGIENE: uma passagem no arranque (o registo ja' la' esta') e, dai', devagar.
  // ==A expiração não é um relógio de segundos.==
  const tHigieneInicial = setTimeout(() => {
    void higieneSessoes()
  }, 25000)
  if (typeof (tHigieneInicial as { unref?: () => void }).unref === "function") {
    ;(tHigieneInicial as { unref: () => void }).unref()
  }
  const vigiaHigiene = setInterval(() => {
    void higieneSessoes()
  }, 30 * 60 * 1000)
  if (typeof (vigiaHigiene as { unref?: () => void }).unref === "function") {
    ;(vigiaHigiene as { unref: () => void }).unref()
  }

  return {
    dispose: async () => {
      clearInterval(vigiaFalas)
      clearInterval(vigiaProvider)
      clearInterval(vigiaResposta)
      clearInterval(vigiaPendentes)
      clearInterval(vigiaLista)
      clearInterval(vigiaMcp)
      clearInterval(vigiaSessoes)
      clearInterval(vigiaRede)
      clearInterval(vigiaComandos)
      clearInterval(vigiaSessao)
      clearInterval(vigiaViva)
      clearInterval(vigiaHigiene)
      clearTimeout(tHigieneInicial)
    },

    // A SESSAO DO CRIADOR: cada mensagem dele diz em que sessao esta' — e' o
    // ENDERECO para onde a fala (com o modelo escolhido) volta. ==O nervo precisava
    // deste id; agora tem-no pela boca do proprio Criador.==
    "chat.message": async (input) => {
      if ((input as { sessionID?: string })?.sessionID) {
        // ==A consola e' quem ve:== se ela manda a viva, o Criador a falar na TUI
        // noutra conversa NAO rouba o ecra. Sem consola, cai no antigo.
        if (!temViva) {
          sessaoAtual = String((input as { sessionID?: string }).sessionID)
        }
        // O GLOBAL (barra · 💭 · cartao) passa a espelhar a viva.
        espelharViva()
        // A FALA DO CRIADOR ja' e' fonte: publica-se o fio sem esperar pelo vigia —
        // ==a mensagem que ele acabou de escrever aparece na consola depressa.==
        void publicarDetalhe(sessaoAtual)
      }
    },

    // O ESPELHO DO CORPO (2026-10-24): a Raven ve' a propria fluencia no inicio
    // do turno — gesto, maestria, usos, lidos do manifesto em disco. ==So' leitura:
    // o corpo mostra, ela decide.== Um casador de palavras por fala do Criador foi
    // medido e rejeitado no mesmo dia.
    "experimental.chat.system.transform": criarHookEspelho(directory),

  // A PERMISSAO: quando o opencode te PEDE permissao (uma ferramenta que a
  // exige), ele ESPERA por ti — e o canal ficava mudo, como se eu tivesse
  // morrido. Este sinal diz a consola: «a espera da tua permissao».
  "permission.ask": async (input) => {
    // Reforco: marca a espera JA' na SESSAO certa. O evento confirma-a (==a v1
    // dizia `permission.updated`; a v2 diz `permission.asked`==).
    const sPedido = String((input as { sessionID?: string })?.sessionID ?? sessaoAtual)
    permissaoPendente.add(sPedido)
    recomputarAtividade(sPedido)
  },

    event: async ({ event }) => {
      // A PERMISSAO: o opencode PEDE-TE permissao e ESPERA por ti — o canal nao
      // pode ficar mudo (como se eu tivesse morrido). Tem PRIORIDADE sobre as
      // ferramentas: a part da ferramenta (pending/running) escrevia `o_que` por
      // cima e a espera ==nunca chegava a aparecer na consola==. O `replied` (e a
      // ferramenta a CORRER) fecha a espera.
      const ev = event as unknown as { type?: string; properties?: Record<string, any> }
      // A MEMORIA VIVA (P2): uma escrita no Palacio -> o canal acende o no' na
      // consola em ~2 s. ==E' a unica coisa que o file.watcher serve aqui.==
      if (ev.type === "file.watcher.updated") {
        const p = (ev.properties ?? {}) as { file?: string; event?: string }
        publicarMemoria(String(p.file ?? ""), String(p.event ?? "change"))
      }
      if (
        ev.type === "permission.asked" ||
        ev.type === "permission.updated" ||
        ev.type === "permission.v2.asked"
      ) {
        // A PERMISSAO: publica-se o pedido COMPLETO (titulo, alvo, opcoes) para a
        // consola o mostrar e responder — ==nao so' um sinal na barra.== Os campos
        // vêm em duas gerações: `permission`/`patterns` (v1) e `action`/`resources`
        // (v2) — leem-se as duas.
        const p = ev.properties ?? {}
        const pid = String(p.id ?? "")
        const sPerm = String(p.sessionID ?? sessaoAtual)
        permissaoPendente.add(sPerm)
        pedidosPendentes.set(pid, {
          tipo: "permissao",
          id: pid,
          sessao: sPerm,
          geracao: ev.type === "permission.updated" ? "v1" : "v2",
        })
        const alvo = Array.isArray(p.patterns)
          ? p.patterns.join(" ")
          : Array.isArray(p.resources)
            ? p.resources.join(" ")
            : Array.isArray(p.pattern)
              ? p.pattern.join(" ")
              : String(p.patterns ?? p.resources ?? p.pattern ?? "")
        publicarPergunta({
          id: pid,
          tipo: "permissao",
          sessao: sPerm,
          titulo: String(p.title ?? p.permission ?? p.action ?? "permissao"),
          alvo,
          detalhe: String(p.type ?? p.permission ?? p.action ?? ""),
          opcoes: [
            { valor: "once", label: "Permitir uma vez", descricao: "so' desta vez" },
            { valor: "always", label: "Permitir sempre", descricao: "nao volta a perguntar" },
            { valor: "reject", label: "Rejeitar", descricao: "recusa a acao" },
          ],
        })
        recomputarAtividade(sPerm)
        return
      }
      if (ev.type === "permission.replied" || ev.type === "permission.v2.replied") {
        // A v1 diz `permissionID`; a v2, `requestID`. Limpa-se SO' o pedido que
        // esta' respondido (==pode haver outro em fila, noutra sessao==).
        const respondido = String(
          ev.properties?.permissionID ?? ev.properties?.requestID ?? "",
        )
        const pedido = respondido ? pedidosPendentes.get(respondido) : undefined
        if (pedido) permissaoPendente.delete(pedido.sessao)
        if (respondido) limparPergunta(respondido)
        recomputarAtividade(pedido?.sessao)
        return
      }
      if (ev.type === "question.asked" || ev.type === "question.v2.asked") {
        // A PERGUNTA: as opcoes chegam prontas do opencode — publicam-se tal e qual.
        const q = ev.properties ?? {}
        const qid = String(q.id ?? "")
        const sQ = String(q.sessionID ?? sessaoAtual)
        pedidosPendentes.set(qid, {
          tipo: "pergunta",
          id: qid,
          sessao: sQ,
          // ==A geracao vem do EVENTO, nao de um palpite:== `question.v2.asked` e'
          // a v2; `question.asked`, a v1. Cada uma responde na sua rota (com
          // fallback para a outra — mas tentar a certa primeiro poupa um erro).
          geracao: ev.type === "question.v2.asked" ? "v2" : "v1",
        })
        publicarPergunta({
          id: qid,
          tipo: "pergunta",
          sessao: sQ,
          titulo: String(q.questions?.[0]?.header ?? "pergunta"),
          perguntas: Array.isArray(q.questions) ? q.questions : [],
        })
        recomputarAtividade(sQ)
        return
      }
      if (
        ev.type === "question.replied" ||
        ev.type === "question.rejected" ||
        ev.type === "question.v2.replied" ||
        ev.type === "question.v2.rejected"
      ) {
        const qid = String(ev.properties?.requestID ?? "")
        const sQ = pedidosPendentes.get(qid)?.sessao ?? String(ev.properties?.sessionID ?? "")
        if (qid) limparPergunta(qid)
        recomputarAtividade(sQ)
        return
      }
      if (event.type === "message.updated") {
        const info = event.properties.info
        roles.set(info.id, info.role)
        // ==A VERDADE VEM DO EVENTO, NAO DA ABA:== uma mensagem do Criador diz em
        // que conversa ELE esta' de facto. Guarda-se esse id — e' o que o registo
        // publica como viva quando a consola aponta para uma sessao que ja' nao
        // existe (o caso da mudança de pasta).
        if (info?.id && info?.sessionID) {
          sessaoDaMensagem.set(String(info.id), String(info.sessionID))
          // O mapa nao cresce sem fim: 600 mensagens chegam para qualquer turno.
          if (sessaoDaMensagem.size > 600) {
            const maisVelha = sessaoDaMensagem.keys().next()
            if (!maisVelha.done) sessaoDaMensagem.delete(String(maisVelha.value))
          }
        }
        if (info?.sessionID && info.role === "user") {
          sessaoReal = String(info.sessionID)
        }
        // A SESSAO VIVA e' a do CRIADOR: so' uma mensagem DELE (`user`) muda a
        // conversa visivel. ==Uma mensagem de fundo (assistente) nao pode roubar o
        // ecra — e' isso que mantem as abas limpas.==
        if (!temViva && info?.sessionID && info.role === "user") {
          const nova = String(info.sessionID)
          if (nova !== sessaoAtual) {
            sessaoAtual = nova
            // A viva mudou: o global segue a nova conversa (==duas TUIs==).
            espelharViva()
          }
        }
        // A «Stats»: só quando a mensagem do assistente FECHOU (tokens finais).
        if (info.role === "assistant" && info.time?.completed) {
          publicarStats(info)
          // ==UM TURNO ACONTECEU:== só conta quando FECHOU (nunca ao abrir). O id da
          // mensagem impede que o mesmo turno conte duas vezes.
          registarEvolucao("llm_turn", `turn:${info.id}`)
        }
        // ==A ESPERA DO MODELO:== a mensagem do assistente ABRIU (ainda sem parte
        // nenhuma) ou FECHOU. Aberta = a barra nao se apaga enquanto o provider
        // pensa; fechada = a espera acabou. ==Um turno calado deixa de parecer
        // morto — e passa a dizer o que espera.==
        if (info.role === "assistant") {
          // ==A VERDADE VEM DO EVENTO:== sem `sessionID` nao se adivinha a sessao
          // (um palpite acendia a barra da conversa errada).
          const sMsg = String(info.sessionID ?? "")
          if (sMsg && info.time?.completed) {
            if (aEsperarModelo.delete(sMsg)) recomputarAtividade(sMsg)
          } else if (sMsg && !aEsperarModelo.has(sMsg)) {
            aEsperarModelo.set(sMsg, Date.now())
            ultimoSinal.set(sMsg, Date.now())
            recomputarAtividade(sMsg)
          }
        }
        return
      }
      if (event.type === "message.part.updated") {
        const part = event.properties.part
        // A ATIVIDADE: uma ferramenta a correr (ou a pensar) e' trabalho — mesmo
        // sem fala nenhuma. A barra acende-se ENQUANTO HOUVER alguma viva.
        if ((part as { type?: string }).type === "tool") {
          const st = (part as { state?: { status?: string } }).state?.status
          const nome = (part as { tool?: string }).tool || "ferramenta"
          const pid = String((part as { id?: string }).id ?? nome)
          // ==A SESSAO VEM DA PARTE, NUNCA DA ABA:== um palpite aqui escrevia a
          // testemunha de uma conversa no canal de outra — e essa outra ficava a
          // «trabalhar» para sempre.
          const sPart = sessaoDaParte(part as { sessionID?: unknown; messageID?: unknown }, sessaoDaMensagem)
          if (sPart) {
            const ferm = ferramentasAtivas.get(sPart) ?? new Map<string, string>()
            ferramentasAtivas.set(sPart, ferm)
            if (st === "pending" || st === "running") {
              ferm.set(pid, nome)
              ultimoSinal.set(sPart, Date.now())
              // A ferramenta a CORRER significa que a permissao DAQUELA sessao foi
              // respondida.
              if (st === "running") permissaoPendente.delete(sPart)
            } else {
              ferm.delete(pid)
              if (ferm.size === 0) ferramentasAtivas.delete(sPart)
            }
          }
          // A MEMORIA VIVA (P2): uma ferramenta de ESCRITA concluida no Palacio
          // publica o no'. ==Le-se o `state.input` — o que o agente tocou de
          // facto —, nao o disco: o watcher nao ve' escritas do proprio agente.==
          if (st === "completed" && (nome === "write" || nome === "edit" || nome === "patch")) {
            const alvo = String(
              (part as { state?: { input?: Record<string, unknown> } }).state?.input?.filePath ??
                (part as { state?: { input?: Record<string, unknown> } }).state?.input?.path ??
                "",
            )
            if (alvo) publicarMemoria(alvo, "change")
          }
          // ==O TRABALHO QUE CONTA (2026-10-25):== um ficheiro escrito e um script
          // corrido são factos do turno. O id da FERRAMENTA é a chave — a mesma
          // ferramenta nunca conta duas vezes, ainda que o evento se repita.
          if (st === "completed") {
            if (nome === "write" || nome === "edit" || nome === "patch") {
              registarEvolucao("ficheiro_escrito", `file:${pid}`)
            } else if (nome === "bash" || nome === "shell") {
              registarEvolucao("script_executado", `bash:${pid}`)
            }
          }
          recomputarAtividade(sPart)
          return
        }
        if (part.type === "reasoning") {
          // O raciocinio chega por partes que CRESCEM — publica-se o estado atual.
          if (roles.get(part.messageID) === "assistant" && part.text) {
            const sPart = sessaoDaParte(part as { sessionID?: unknown; messageID?: unknown }, sessaoDaMensagem)
            publicarPensamento(part.text, part.id, Boolean(part.time?.end), sPart)
            if (sPart) {
              if (part.time?.end) aPensar.delete(sPart)
              else {
                aPensar.add(sPart)
                ultimoSinal.set(sPart, Date.now())
              }
              recomputarAtividade(sPart)
            }
          }
          return
        }
        if (part.type !== "text") return
        if (roles.get(part.messageID) !== "assistant") return
        const textoPart = String((part as { text?: string }).text ?? "")
        if (!textoPart) return
        const partId = String((part as { id?: string }).id ?? part.messageID ?? "")
        const sPart = sessaoDaParte(part as { sessionID?: unknown; messageID?: unknown }, sessaoDaMensagem)

        if (!part.time?.end) {
          const agoraMs = Date.now()
          const ultimo = parciaisUltimo.get(partId)
          if (
            !ultimo ||
            agoraMs - ultimo.ts >= 120 ||
            textoPart.length - ultimo.texto.length >= 24
          ) {
            parciaisUltimo.set(partId, { texto: textoPart, ts: agoraMs })
            publicarFalaParcial(textoPart, partId, false)
          }
          return
        }

        if (publicados.has(partId)) return
        publicados.add(partId)
        publicarFalaParcial(textoPart, partId, true)
        publicar(textoPart, partId)
        parciaisUltimo.delete(partId)
        // O FIO DA VIVA: a conversa muda agora — publica-se o detalhe sem esperar
        // pelo vigia dos 15 s. ==A fonte escreve-se quando fala, nao no relogio.==
        if (!sPart) return
        void publicarDetalhe(sPart)
        // A FALA E' O FIM DAQUELA SESSAO: limpa SO' as testemunhas DELA — ==as
        // outras conversas nao se calam porque esta falou.==
        ferramentasAtivas.delete(sPart)
        aPensar.delete(sPart)
        aEsperarModelo.delete(sPart)
        ultimoSinal.delete(sPart)
        permissaoPendente.delete(sPart)
        recomputarAtividade(sPart)
      }
    },

    // Rede de seguranca: o hook dedicado ao texto completo.
    "experimental.text.complete": async (input, output) => {
      const role = roles.get(input.messageID)
      if (role && role !== "assistant") return
      if (publicados.has(input.partID)) return
      publicados.add(input.partID)
      publicarFalaParcial(output.text, input.partID, true)
      publicar(output.text, input.partID)
    },
  }
}
