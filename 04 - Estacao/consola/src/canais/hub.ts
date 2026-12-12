// ───────────────────────────────────────────────────────────────────────────
//  O FIO — a consola a falar com o hub (o servidor da Raven).
//
//  O hub (Python, em 127.0.0.1:8770) é a espinha: escreve o canal do TUI (a
//  Raven fala) e recebe o canal inverso (o Criador fala). O Vite faz proxy, por
//  isso falamos em caminhos relativos — como se fossem nossos.
// ───────────────────────────────────────────────────────────────────────────

import type { Medida, Pulso } from "../estado/loja"

export type EventoHub = {
  tipo?: string
  fonte?: string // de que mundo veio: "jogo" · "tui" · "manual"
  id?: string
  ts?: string
  texto?: string
  estado?: string
  tags?: string[]
  sons?: string[]
  frases?: Array<{
    texto: string
    fala?: string
    fechada?: boolean
    estado?: string
    sons?: string[]
    anim?: string
  }>
  /** Texto limpo, só para a voz (sem tags nem marcação). */
  fala?: string
  anim?: string
  duracao_ms?: number
  fim?: boolean // pensamento terminou / último parcial de fala
  part_id?: string // correlação entre fala_parcial e a fala final
  ativo?: boolean // na atividade (tipo "atividade"): o agente está a trabalhar agora?
  o_que?: string // e em quê (ex.: "bash", "edit", "pensar", "pergunta", "a parar")
  /** Quantas falas do Criador esperam a vez nesta conversa (entregues à fila,
   *  ainda não lidas). ==A mensagem não se perdeu: está à espera do turno.== */
  fila?: number
  // ==DE QUE CONVERSA É ESTE SINAL:== sem isto, duas abas acendiam a mesma barra.
  sessao?: string
}

/** Passa a fala do Criador ao hub — o nervo ao contrário.
 *  ==O ENDEREÇO VIAJA NA MENSAGEM:== com `sessao` (o id `ses_…`), a fala entra
 *  nessa conversa; com `alvo` (o pid), só a sessão com esse pid entrega.
 *  `interrompida` marca que a Raven foi calada a meio desta fala (barge-in):
 *  o plugin usa-a para dizer ao agente que ficou por dizer. */
export async function falar(
  texto: string,
  alvo?: number | null,
  sessao?: string | null,
  modelo?: string | null,
  interrompida?: boolean,
  ouvidoAte?: string | null,
): Promise<boolean> {
  const limpo = texto.trim()
  if (!limpo) return false
  try {
    const corpo: Record<string, string> = { texto: limpo }
    if (alvo) corpo.alvo = String(alvo)
    if (sessao) corpo.sessao = sessao
    // ==O MOTOR VIAJA NA FALA:== `provider/modelo` DA ABA — o plugin entrega com
    // este motor (==sem adivinhar o de outra conversa==).
    if (modelo) corpo.modelo = modelo
    if (interrompida) {
      corpo.interrompida = "1"
      // ==O QUE ELE OUVIU VIAJA COM O CORTE:== sem isto o agente sabe que foi
      // interrompido, mas nao onde — e repete o que ja tinha sido dito.
      const ouvido = (ouvidoAte ?? "").trim()
      if (ouvido) corpo.ouvido_ate = ouvido.slice(0, 300)
    }
    const r = await fetch("/api/fala", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    })
    return r.ok
  } catch {
    return false
  }
}

/** Abre o SSE do hub (as falas da Raven). Devolve o fecho.
 *
 *  `aoLigacao` diz a VERDADE da ligação — abriu, caiu, voltou. ==Antes, o
 *  «hub online» só acendia quando chegava um evento: o hub ocioso parecia
 *  morto.== O EventSource reconecta sozinho; `onopen`/`onerror` contam-no. */
export function ligarEventos(
  aoEvento: (e: EventoHub) => void,
  aoLigacao?: (aberto: boolean) => void,
): () => void {
  const es = new EventSource("/eventos")
  es.onopen = () => aoLigacao?.(true)
  es.onerror = () => aoLigacao?.(false)
  es.onmessage = (m) => {
    try {
      aoEvento(JSON.parse(m.data))
    } catch {
      /* ignora linhas que não são JSON */
    }
  }
  return () => es.close()
}

/** Le o PULSO DO JOGO (a vida interior). Degradavel: sem jogo a correr, o hub
 *  devolve `{ disponivel: false }` e o painel mostra "à espera". O ficheiro é
 *  escrito pelo MOTOR — a consola nunca o cria nem o escreve. */
export async function lerPulso(): Promise<Pulso | null> {
  try {
    const r = await fetch("/api/estado_jogo")
    if (!r.ok) return null
    return (await r.json()) as Pulso
  } catch {
    return null
  }
}

/** Le a MEDIDA HONESTA (F5): o hub funde as testemunhas vivas (o corpo e a
 *  boca) em valencia · ativacao · CONFIANCA · fontes[]. A consola so renderiza
 *  isto — ==nunca inventa um número== (a lição do «92%»). */
export async function lerEstado(): Promise<Medida | null> {
  try {
    const r = await fetch("/api/estado")
    if (!r.ok) return null
    return (await r.json()) as Medida
  } catch {
    return null
  }
}

// A VOZ (ponte TTS): o hub espelha o /health da ponte. Viva ou morta — a
// consola so mostra; nunca finge um backend que nao existe.
export type Voz = { viva: boolean; default?: string; backend?: string; vozes?: string[] }

export async function lerVoz(): Promise<Voz | null> {
  try {
    const r = await fetch("/api/voz")
    if (!r.ok) return null
    return (await r.json()) as Voz
  } catch {
    return null
  }
}

// O GRAFO DO PALACIO (o "grafo aceso"): nós = notas, arestas = axónios [[..]].
// Leitura passiva — a consola nunca escreve no palácio. O `mtime`/`bytes` vêm do
// stat de cada nota: é o que permite ao Palácio mostrar o que está fresco.
export type GrafoNo = { id: string; titulo: string; pasta: string; mtime?: number; bytes?: number }
export type GrafoAresta = { de: string; para: string }
export type Grafo = { raiz: string; nos: GrafoNo[]; arestas: GrafoAresta[] }

export async function lerGrafo(): Promise<Grafo | null> {
  try {
    const r = await fetch("/api/grafo")
    if (!r.ok) return null
    return (await r.json()) as Grafo
  } catch {
    return null
  }
}

// UMA NOTA DO PALACIO, pelo id (stem). ==O id nunca é um caminho==: o hub resolve
// contra a lista branca do grafo. Sem nota, `disponivel: false` — a consola diz.
export type Nota = {
  disponivel: boolean
  erro?: string
  id?: string
  titulo?: string
  pasta?: string
  caminho?: string
  texto?: string
  mtime?: number
  bytes?: number
}

export async function lerNota(id: string): Promise<Nota> {
  try {
    const r = await fetch(`/api/memoria/nota?id=${encodeURIComponent(id)}`)
    return (await r.json()) as Nota
  } catch {
    return { disponivel: false, erro: "sem ligação ao hub" }
  }
}

// O PALÁCIO NO TEMPO: o que está fresco, a fronteira de HOJE, o peso das notas e a
// telemetria de mérito. Tudo medido no hub (mtime/bytes + `raven_evolucao.json`).
// ==A evolução é só leitura: affinity/insight crescem por uso real (DEZENO).==
export type NotaResumo = { id: string; titulo: string; pasta: string; mtime: number; bytes: number }
export type Evolucao = {
  disponivel: boolean
  insight_level?: number
  affinity_points?: number
  total_llm_turns?: number
  total_files_written?: number
  total_researches_completed?: number
  total_self_healings?: number
  total_ml_predictions_hit?: number
  milestones?: number
}
export type Resumo = {
  gerado: number
  total: { notas: number; bytes: number }
  por_pasta: Record<string, number>
  fresco: { desde: number; notas: NotaResumo[]; total: number }
  fronteira: { desde: number; notas: NotaResumo[]; total: number }
  peso: NotaResumo[]
  evolucao: Evolucao
}

// OS PARAMETROS DO DIGEST: nao sao copiados — sao LIDOS do GDScript
// (`RavenMindContext.gd`) a cada pedido. ==Espelho, nao simulacao: se o addon
// mudar as constantes, o painel muda.==
export type Orcamento = {
  disponivel: boolean
  erro?: string
  fonte: string
  mtime: number
  constantes: Record<string, number>
  quota_padrao: number | null
  quotas: Record<string, number>
  tema_multiplicador: number
  tema_cap: number | null
  prioridade: string[]
  nota: string
}

export async function lerOrcamento(): Promise<Orcamento | null> {
  try {
    const r = await fetch("/api/memoria/orcamento")
    if (!r.ok) return null
    return (await r.json()) as Orcamento
  } catch {
    return null
  }
}

// O CURADOR: os contextos curados a mao, com o que os torna suspeitos — frio
// (sem mudanca ha' N dias), grande (acima do orcamento do digest) e ilha (sem
// axonios). ==Leitura: a escrita continua a ser do Criador.==
export type ContextoItem = {
  id: string
  caminho: string
  pasta: string
  bytes: number
  mtime: number
  mudou: number
  fonte_data: "git" | "mtime"
  links: number
  frio: boolean
  grande: boolean
  ilha: boolean
}
export type Contextos = {
  disponivel: boolean
  limiares: { frio_dias: number; grande_bytes: number }
  data_de?: string
  itens: ContextoItem[]
  contagens: { notas: number; bytes: number; frios: number; grandes: number; ilhas: number }
}

export async function lerContextos(): Promise<Contextos | null> {
  try {
    const r = await fetch("/api/memoria/contextos")
    if (!r.ok) return null
    return (await r.json()) as Contextos
  } catch {
    return null
  }
}

export async function lerResumo(): Promise<Resumo | null> {
  try {
    const r = await fetch("/api/memoria/resumo")
    if (!r.ok) return null
    return (await r.json()) as Resumo
  } catch {
    return null
  }
}

// O SELETOR DE PROVIDER (o motor do modelo): o PLUGIN do opencode publica a
// lista de providers/modelos e o modelo ATUAL; a consola escolhe e o pedido
// volta. O hub só passa — ==quem fala com a API do opencode é o plugin.==
export type ModeloProvider = { id: string; name: string }
export type Provider = { id: string; name: string; modelos: ModeloProvider[] }
export type EstadoProvider = {
  disponivel: boolean
  atual?: string
  provider?: string
  modelo?: string
  providers: Provider[]
  ts?: string
  // O gateway OmniRoute (localhost:20128): se estiver off, o provider some da
  // lista — a consola diz «off» em vez de o esconder em silêncio.
  omniroute?: { viva: boolean; modelos?: number }
}

export async function lerProvider(): Promise<EstadoProvider | null> {
  try {
    const r = await fetch("/api/provider")
    if (!r.ok) return null
    return (await r.json()) as EstadoProvider
  } catch {
    return null
  }
}

/**
 * Pede a troca de modelo: `provider/modelo`. O plugin faz a escolha VIAJAR NA
 * PRÓXIMA MENSAGEM (`SessionPromptData.body.model`) — ==não toca no config global.==
 */
export async function definirProvider(
  model: string,
  sessao?: string | null,
): Promise<boolean> {
  try {
    const corpo: Record<string, string> = { model }
    // ==Cada aba, o seu motor (F5.c):== com a sessão, a escolha é DAQUELA conversa.
    if (sessao) corpo.sessao = sessao
    const r = await fetch("/api/provider", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    })
    return r.ok
  } catch {
    return false
  }
}

// ==O NOME DESTA JANELA (o «dono» da viva):== cada consola assina o que mostra.
// Uma janela esquecida não rouba o ecrã da que está a ver — e o pulso renova a
// assinatura, para a viva nunca ficar de um dono morto.
const CLIENTE = (() => {
  try {
    const k = "consola_cliente_v1"
    let v = sessionStorage.getItem(k)
    if (!v) {
      v = "consola-" + Math.random().toString(36).slice(2, 8)
      sessionStorage.setItem(k, v)
    }
    return v
  } catch {
    return "consola"
  }
})()

/** Diz ao hub QUAL conversa a consola está a mostrar (a «viva»), as FIXADAS (o
 *  «pin») E QUEM a assina (`de`). O plugin espelha a viva no canal global (barra ·
 *  💭 · cartão) enquanto ela estiver VIVA — ==uma assinatura parada expira.==
 *  Sem isto, o global ficava preso na última conversa onde se falou. */
export async function marcarViva(
  sessao: string,
  fixadas: string[] = [],
): Promise<boolean> {
  const limpo = (sessao ?? "").replace(/[^A-Za-z0-9_-]/g, "")
  if (!limpo) return false
  try {
    const r = await fetch("/api/viva", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessao: limpo,
        fixadas: (fixadas ?? [])
          .map((s) => String(s).replace(/[^A-Za-z0-9_-]/g, ""))
          .filter(Boolean),
        // ==A ASSINATURA:== quem manda nesta viva.
        de: CLIENTE,
      }),
    })
    return r.ok
  } catch {
    return false
  }
}

// A PERGUNTA / A PERMISSÃO (o opencode ESPERA por ti): o PLUGIN publica o pedido
// pendente — uma permissão (once/always/reject) ou uma pergunta com opções — e a
// consola responde. ==A consola passa a SER o opencode: pergunta e liberta.==
export type OpcaoPergunta = { valor: string; label: string; descricao?: string }
export type PerguntaItem = {
  question?: string
  header?: string
  options?: Array<{ label?: string; description?: string }>
  multiple?: boolean
  custom?: boolean
}
export type PedidoPendente = {
  disponivel: boolean
  id?: string
  tipo?: "permissao" | "pergunta"
  sessao?: string
  titulo?: string
  alvo?: string
  detalhe?: string
  opcoes?: OpcaoPergunta[]
  perguntas?: PerguntaItem[]
  ts?: string
  idade_s?: number
}

export async function lerPergunta(): Promise<PedidoPendente | null> {
  try {
    const r = await fetch("/api/pergunta")
    if (!r.ok) return null
    return (await r.json()) as PedidoPendente
  } catch {
    return null
  }
}

/**
 * O CARTAO DE UMA CONVERSA (`sessoes/<ses>/pergunta.json`). ==O pedido pertence à
 * conversa que o fez:== com isto, abrir a aba certa mostra a espera que lá vive —
 * sem depender de a viva ser essa (o `lerPergunta` só espelha a viva, e uma
 * pergunta noutra conversa ficava INVISÍVEL, com o opencode parado à espera).
 */
export async function lerPerguntaSessao(ses: string): Promise<PedidoPendente | null> {
  const limpo = (ses || "").trim()
  if (!limpo) return null
  try {
    const r = await fetch(`/api/sessao/${encodeURIComponent(limpo)}/pergunta`)
    if (!r.ok) return null
    return (await r.json()) as PedidoPendente
  } catch {
    return null
  }
}

/**
 * Responde ao pedido pendente. Permissão: `once`/`always`/`reject`. Pergunta:
 * `answers` (uma lista de etiquetas por pergunta, na ordem). ==O hub só passa; o
 * plugin entrega ao opencode pela rota certa.==
 */
export async function responderPergunta(pedido: {
  id: string
  tipo: "permissao" | "pergunta"
  resposta?: string
  answers?: string[][]
}): Promise<boolean> {
  try {
    const r = await fetch("/api/pergunta/responder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...pedido, origem: "consola" }),
    })
    return r.ok
  } catch {
    return false
  }
}

// AS STATS DA SESSÃO (tokens/custo REAIS): o PLUGIN publica-as; a consola só lê.
export type StatsSessao = {
  disponivel: boolean
  sessao?: string
  modelo?: string
  tokens_in?: number
  tokens_out?: number
  cache_read?: number
  custo?: number
  ts?: string
}

// AS SESSÕES (as conversas reais do opencode) — o registo que o PLUGIN publica:
// nome, datas, ficheiros tocados e a árvore. ==A consola deixa de chamar «sessão»
// ao PID: o pid é o NÓ (o processo); a sessão é a CONVERSA.==
export type SessaoResumo = {
  id: string
  titulo?: string
  pasta?: string
  pai?: string
  ficheiros?: number
  mais?: number
  menos?: number
  partilha?: string
  criada?: number
  tocada?: number
  a_resumir?: number
  arquivada?: number
}

export type EstadoSessoes = {
  disponivel: boolean
  viva?: string
  sessoes?: SessaoResumo[]
  idade_s?: number
}

export async function lerSessoes(): Promise<EstadoSessoes | null> {
  try {
    const r = await fetch("/api/sessoes")
    if (!r.ok) return null
    return (await r.json()) as EstadoSessoes
  } catch {
    return null
  }
}

// O FIO DE UMA SESSÃO — a CONVERSA lida da FONTE (o plugin), não da cache do
// browser. ==É isto que mata o feitiço: reiniciar deixa de reencarnar da cache.==
export type FioMensagem = {
  id?: string
  ts?: number
  de?: string
  texto?: string
  // ==O MOTOR DE CADA MENSAGEM== (`provider/modelo`) — o selo que diz com que
  // motor a fala saiu (vazio no lado do Criador). ==Uma mensagem de outro motor vê-se.==
  modelo?: string
}

export type FioSessao = {
  disponivel: boolean
  sessao?: string
  modelo?: string
  mensagens?: FioMensagem[]
  ts?: string
  idade_s?: number
}

export async function lerFio(ses: string): Promise<FioSessao | null> {
  const limpo = (ses ?? "").replace(/[^A-Za-z0-9_-]/g, "")
  if (!limpo) return null
  try {
    const r = await fetch(`/api/sessao/${limpo}/fio`)
    if (!r.ok) return null
    return (await r.json()) as FioSessao
  } catch {
    return null
  }
}

// AS STATS DE UMA SESSÃO — os tokens/custo daQUELA conversa (não da viva). O
// plugin publica-as por sessão; ==assim a coluna não pendura os números de uma
// conversa na outra.== Sem canal, `null` (o frio é dito por quem mostra).
export async function lerStatsSessao(ses: string): Promise<StatsSessao | null> {
  const limpo = (ses ?? "").replace(/[^A-Za-z0-9_-]/g, "")
  if (!limpo) return null
  try {
    const r = await fetch(`/api/sessao/${limpo}/stats`)
    if (!r.ok) return null
    return (await r.json()) as StatsSessao
  } catch {
    return null
  }
}

export async function lerStats(): Promise<StatsSessao | null> {
  try {
    const r = await fetch("/api/stats")
    if (!r.ok) return null
    return (await r.json()) as StatsSessao
  } catch {
    return null
  }
}

// O GOVERNO DAS SESSÕES (F3): as conversas deixam de ser um retrato e passam a ser
// governáveis — nasce uma, resume-se, partilha-se, arquiva-se, apaga-se, reverte-se
// um turno, duplica-se. A consola PEDE; o hub VALIDA contra a lista branca; o PLUGIN
// — o único que fala com o opencode — executa pela rota real. ==O hub não governa.==
export type AcaoGoverno =
  | "nova"
  | "renomear"
  | "compactar"
  | "partilhar"
  | "despartilhar"
  | "arquivar"
  | "desarquivar"
  | "apagar"
  | "reverter"
  | "restaurar"
  | "duplicar"
  | "interromper"

export type RespostaGoverno = {
  disponivel: boolean
  id?: string
  ts?: string
  acao?: string
  sessao?: string
  // `true` = feito · `false` = falhou · **ausente** = ainda a caminho (o
  // opencode demora em `reverter`/`resumir`; ==não se inventa um veredicto.==)
  ok?: boolean
  erro?: string
  dados?: Record<string, unknown>
  idade_s?: number
}

export type EstadoGoverno = {
  acoes: string[]
  resposta: RespostaGoverno
  // ==Ainda à espera do plugin:== um pedido sem desfecho. Não se finge um «ok»
  // antes de o opencode ter mesmo feito o que foi pedido.
  pendente: boolean
}

export async function lerGoverno(): Promise<EstadoGoverno | null> {
  try {
    const r = await fetch("/api/sessao/governo")
    if (!r.ok) return null
    return (await r.json()) as EstadoGoverno
  } catch {
    return null
  }
}

/** Pede uma ação de governo. Devolve o id do pedido (para se seguir o desfecho). */
export async function governarSessao(
  acao: AcaoGoverno,
  sessao: string,
  args: Record<string, unknown> = {},
): Promise<{ ok: boolean; erro?: string; pedido?: { id?: string } }> {
  try {
    const r = await fetch("/api/sessao/governar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ acao, sessao, args, origem: "consola" }),
    })
    if (!r.ok) return { ok: false, erro: `hub recusou (${r.status})` }
    return (await r.json()) as { ok: boolean; erro?: string; pedido?: { id?: string } }
  } catch (e) {
    return { ok: false, erro: String(e) }
  }
}

/**
 * Envia a ação E ESPERA pelo desfecho: o plugin executa no opencode e publica a
 * resposta. ==Enviar não é entregar== — é isso que torna a coluna honesta (o
 * «a caminho…» só se desfaz quando o opencode respondeu mesmo).
 *
 * Mas há passos LENTOS: reverter com snapshots leva ~30 s (os ficheiros voltam).
 * Se a espera acabar e o pedido ainda seguir em curso (o hub diz `pendente`),
 * devolve-se **sem veredicto** — e a consola diz «a caminho…». ==Nunca se chama
 * «falhou» a um trabalho que ainda caminha.==
 */
export async function governarEAguardar(
  acao: AcaoGoverno,
  sessao: string,
  args: Record<string, unknown> = {},
  esperaMs = 15000,
): Promise<RespostaGoverno> {
  const envio = await governarSessao(acao, sessao, args)
  const id = envio.pedido?.id
  if (!envio.ok || !id) return { disponivel: false, erro: envio.erro ?? "pedido não aceite" }
  const fim = Date.now() + esperaMs
  while (Date.now() < fim) {
    await new Promise((r) => setTimeout(r, 700))
    const g = await lerGoverno()
    const r = g?.resposta
    if (r?.id === id) return r
  }
  const g = await lerGoverno()
  if (g?.resposta?.id === id) return g.resposta
  if (g?.pendente) return { disponivel: true, id }
  return { disponivel: false, id, erro: "sem desfecho — o plugin não respondeu" }
}

// O MCP (a Administração mostra-o): o estado dos servidores MCP. O PLUGIN publica.
export type McpServidor = { nome: string; estado: string; erro?: string }
export type EstadoMcp = {
  disponivel: boolean
  servidores: McpServidor[]
  ts?: string
  idade_s?: number
}

export async function lerMcp(): Promise<EstadoMcp | null> {
  try {
    const r = await fetch("/api/mcp")
    if (!r.ok) return null
    return (await r.json()) as EstadoMcp
  } catch {
    return null
  }
}

// TELEMETRIA DO SISTEMA (a máquina do Hub): CPU %, RAM GiB e Uptime medidos pelo
// Win32 API no servidor.py. ==Nunca números inventados.==
export type EstadoSistema = {
  disponivel: boolean
  cpu_pct?: number
  ram_usada_gib?: number
  ram_total_gib?: number
  ram_pct?: number
  uptime_s?: number
}

export async function lerSistema(): Promise<EstadoSistema | null> {
  try {
    const r = await fetch("/api/sistema")
    if (!r.ok) return null
    return (await r.json()) as EstadoSistema
  } catch {
    return null
  }
}

// A REDE (os N observadores) — a base do controlo pela rede. O hub e' a
// autoridade: um no' ANUNCIA-SE com o token (de `visor/rede.json`) e fica vivo
// enquanto der sinal (heartbeat). ==Um estado, N observadores.== A consola so
// RENDERIZA o recenseamento — nunca inventa um no'.
export type NoRede = {
  id: string
  nome: string
  papel: string
  capacidades: string[]
  ts: number
  // O apelido do nó (ex.: "Golem") e o SEU estado de `shell` — o hub mostra o
  // que cada máquina declara, não uma suposição global.
  apelido?: string
  permitir_shell?: boolean
  // O OBSERVADOR (a consola — o iPad ou o PC): o que ele DECLARA de si. O
  // `host` é o IP real visto pelo hub (via proxy), e o `dispositivo` vem do
  // User-Agent. ==Um observador só vê; não corre comandos.==
  host?: string
  dispositivo?: string
  agente?: string
  ecra?: string
  idioma?: string
  // O que o observador REPORTA de si (hardware/ecrã/storage/câmaras). ==É assim
  // que o hub VÊ o iPad — o inverso de lhe mandar um aviso.==
  ficha?: Record<string, unknown>
}
export type EncarnacaoPresenca = {
  ativo: boolean
  no_id: string
  superficie: string
  modo: string
  ts: number
}

export type EstadoRede = {
  nos: NoRede[]
  ttl: number
  escuta?: string
  // O cadeado da escrita remota: o `shell` livre deste nó (off por omissão).
  permitir_shell?: boolean
  presenca?: EncarnacaoPresenca
}

export async function lerRede(): Promise<EstadoRede | null> {
  try {
    const r = await fetch("/api/rede")
    if (!r.ok) return null
    return (await r.json()) as EstadoRede
  } catch {
    return null
  }
}

// O OBSERVADOR ANUNCIA-SE (o iPad, ou a consola local). Entra na malha pelo
// caminho confiável do proxy — ==sem token: o hub assina por ele.== Assim a
// consola deixa de ser invisível e aparece em `/api/rede` como 'observador'.
// Cada anúncio também renova o sinal (o TTL não leva quem bate) e devolve o
// `id` que o HUB lhe deu (o iPad não sabe o seu IP — o hub diz-lho), que a mão
// usa para buscar a própria caixa.
export type AnuncioObservador = {
  nome?: string
  dispositivo?: string
  agente?: string
  ecra?: string
  idioma?: string
  capacidades?: string[]
  ficha?: Record<string, unknown>
  corpo_ativo?: boolean
  avatar_modo?: string
}

export async function anunciarObservador(info: AnuncioObservador = {}): Promise<string> {
  try {
    const r = await fetch("/api/rede/observar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(info),
    })
    if (!r.ok) return ""
    const d = (await r.json()) as { id?: string; no?: { id?: string } }
    return d.id || d.no?.id || ""
  } catch {
    return ""
  }
}

// A CAIXA DO NÓ (a mão): o iPad busca os comandos que lhe são endereçados. Sem
// token — entra pelo caminho confiável do proxy e o hub assina. ==Um comando
// vive até ser buscado.==
export type ComandoCaixa = {
  id: string
  ts?: string
  acao: string
  args?: Record<string, unknown>
}

export async function buscarCaixa(id: string): Promise<ComandoCaixa[]> {
  try {
    const r = await fetch("/api/no/inbox", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, origem: "consola" }),
    })
    if (!r.ok) return []
    const d = (await r.json()) as { comandos?: ComandoCaixa[] }
    return Array.isArray(d.comandos) ? d.comandos : []
  } catch {
    return []
  }
}

// O DESFECHO: a mão reporta o que aconteceu — ==nada se executa em silêncio.==
export async function reportarResultado(
  id: string,
  comandoId: string,
  ok: boolean,
  saida = "",
  erro = "",
): Promise<void> {
  try {
    await fetch("/api/no/resultado", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, comando_id: comandoId, ok, saida, erro, origem: "consola" }),
    })
  } catch {
    /* a mão não se prende por um reporte perdido */
  }
}

// OS FICHEIROS DO iPAD → PC. O Safari deixa ESCOLHER ficheiros (sem HTTPS); o
// hub guarda-os em `visor/recebidos`. ==O iPad entrega; o Blackplague vê no disco.==
export type FicheiroIpad = { nome: string; tipo?: string; texto?: string; base64?: string }

export async function enviarFicheirosIpad(
  itens: FicheiroIpad[],
): Promise<{
  ok: boolean
  salvos?: Array<{ nome: string; bytes: number; caminho: string }>
  erro?: string
}> {
  try {
    const r = await fetch("/api/ipad/ficheiros", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origem: "consola", itens }),
    })
    return (await r.json()) as {
      ok: boolean
      salvos?: Array<{ nome: string; bytes: number; caminho: string }>
      erro?: string
    }
  } catch (e) {
    return { ok: false, erro: String(e) }
  }
}

// O RECONHECIMENTO FACIAL LOCAL: o iPad tira a foto (câmara nativa via
// `capture`), o PC compara. ==O rosto não sai da máquina; só o veredicto volta.==
export type ResultadoRosto = {
  ok: boolean
  conhecido?: boolean
  nome?: string
  score?: number
  limiar?: number
  inscritos?: string[]
  inscrito?: string
  motivo?: string
  erro?: string
  [k: string]: unknown
}

export async function reconhecerRosto(imagem: string): Promise<ResultadoRosto> {
  try {
    const r = await fetch("/api/rostos/reconhecer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origem: "consola", imagem }),
    })
    return (await r.json()) as ResultadoRosto
  } catch (e) {
    return { ok: false, erro: String(e) }
  }
}

export async function inscreverRosto(
  nome: string,
  imagem: string,
): Promise<ResultadoRosto> {
  try {
    const r = await fetch("/api/rostos/inscrever", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origem: "consola", nome, imagem }),
    })
    return (await r.json()) as ResultadoRosto
  } catch (e) {
    return { ok: false, erro: String(e) }
  }
}

// O TOKEN DO DISPOSITIVO (o iPad) — só o PC o pode ler. ==O iPad não pede a
// sua própria chave; recebe-a por um link de pareamento.==
export type Dispositivo = { ok: boolean; token?: string; ip?: string; erro?: string }

export type EstadoDispositivo = { confiavel: boolean; via: "local" | "token" | "nao" }

export async function lerEstadoDispositivo(): Promise<EstadoDispositivo | null> {
  try {
    const r = await fetch("/api/dispositivo/estado")
    if (!r.ok) return null
    return (await r.json()) as EstadoDispositivo
  } catch {
    return null
  }
}

export async function lerDispositivo(): Promise<Dispositivo> {
  try {
    const r = await fetch("/api/dispositivo")
    return (await r.json()) as Dispositivo
  } catch (e) {
    return { ok: false, erro: String(e) }
  }
}

export async function listarRostos(): Promise<string[]> {
  try {
    const r = await fetch("/api/rostos")
    if (!r.ok) return []
    const d = (await r.json()) as { rostos?: string[] }
    return Array.isArray(d.rostos) ? d.rostos : []
  } catch {
    return []
  }
}

export async function lerRecebidosIpad(): Promise<
  Array<{ nome: string; bytes: number; mtime: string }>
> {
  try {
    const r = await fetch("/api/ipad/ficheiros")
    if (!r.ok) return []
    const d = (await r.json()) as {
      itens?: Array<{ nome: string; bytes: number; mtime: string }>
    }
    return Array.isArray(d.itens) ? d.itens : []
  } catch {
    return []
  }
}

// AS TAREFAS (as receitas nomeadas que vivem em `visor/tarefas.json`).
export async function lerTarefas(): Promise<Record<string, string>> {
  try {
    const r = await fetch("/api/tarefas")
    if (!r.ok) return {}
    const d = (await r.json()) as { tarefas?: Record<string, string> }
    return d.tarefas ?? {}
  } catch {
    return {}
  }
}

// O INTERRUPTOR DO SHELL LIVRE (accionado pela Administração local).
export type EstadoAtendimento = {
  disponivel: boolean
  versao?: string
  abertos: number
  vencidos: number
  sessoes_hoje: number
  a_agendar: number
  retoques: number
  horas_por_dia: number
  mercurio_urgentes?: number
  palacio_atrasados?: number
}

export async function lerAtendimentoStatus(): Promise<EstadoAtendimento | null> {
  try {
    const r = await fetch("/api/atendimento/status")
    if (!r.ok) return null
    return (await r.json()) as EstadoAtendimento
  } catch {
    return null
  }
}

export async function alternarShell(permitir: boolean): Promise<boolean> {
  try {
    const r = await fetch("/api/rede/shell", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permitir, origem: "consola" }),
    })
    return r.ok
  } catch {
    return false
  }
}

// O COMANDO COM ALVO (F1/F2): executa no hub ou roteia para um nó vivo.
export async function enviarComando(
  alvo: string,
  acao: string,
  args: Record<string, unknown> = {},
): Promise<{ ok: boolean; erro?: string; saida?: string; roteado?: string; [k: string]: unknown }> {
  try {
    const r = await fetch("/api/comando", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alvo, acao, args, origem: "consola" }),
    })
    return (await r.json()) as { ok: boolean; erro?: string; saida?: string; roteado?: string }
  } catch (e) {
    return { ok: false, erro: String(e) }
  }
}

// A AUDITORIA (F1 — o controlo): cada comando com alvo fica registado — quem
// pediu o quê, e o que aconteceu. ==A tentativa recusada também é verdade e
// também se mostra.== A consola só RENDERIZA o registo; nunca inventa um comando.
export type ComandoAuditado = {
  ts: string
  autorizado: boolean
  alvo: string
  acao: string
  args: Record<string, unknown>
  resultado: string
}
export type EstadoAuditoria = { comandos: ComandoAuditado[] }

export async function lerAuditoria(): Promise<EstadoAuditoria | null> {
  try {
    const r = await fetch("/api/auditoria")
    if (!r.ok) return null
    return (await r.json()) as EstadoAuditoria
  } catch {
    return null
  }
}

// ── Administração dos servidores (o hub é a autoridade) ─────────────────────
export type Processo = {
  tipo: "hub" | "opencode" | string
  pid: number
  eu: boolean
  cmd: string
}

export async function servidores(): Promise<Processo[]> {
  try {
    const r = await fetch("/admin/servidores")
    if (!r.ok) return []
    const d = (await r.json()) as { processos?: Processo[] }
    return d.processos ?? []
  } catch {
    return []
  }
}

export async function limparDuplicados(): Promise<number[] | null> {
  try {
    const r = await fetch("/admin/limpar", { method: "POST" })
    if (!r.ok) return null
    const d = (await r.json()) as { mortos?: number[] }
    return d.mortos ?? []
  } catch {
    return null
  }
}

// O MORDOMO: a consola nunca se mata a si mesma — pede ao hub para chamar o
// `gerir_visor.ps1` (destacado), que e' quem realmente para/arranca.
export async function mordomo(
  acao:
    | "listar"
    | "parar"
    | "arrancar"
    | "reiniciar"
    | "parar_agente"
    | "reiniciar_agente",
): Promise<boolean> {
  try {
    const r = await fetch("/admin/mordomo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ acao }),
    })
    return r.ok
  } catch {
    return false
  }
}


// ── O CÓRTEX VISUAL (presença + identidade + expressão) ─────────────────────
// A consola envia pulsos visuais espaçados ao hub (`POST /api/visao/pulso`); o
// hub cruza com o SFace (`rostos.json`), escreve `canal_visao.json`, alimenta a
// 3.ª testemunha (`_medir_estado`) e desperta a iniciativa proativa da Raven.
export type SinaisVisao = {
  sorriso: number
  foco: number
  fadiga: number
  surpresa?: number
}

export type EstadoVisao = {
  disponivel?: boolean
  id?: string
  ts?: string
  ativo?: boolean
  presente?: boolean
  conhecido?: boolean
  nome?: string
  score?: number | null
  expressao?: string
  atencao?: boolean
  sinais?: SinaisVisao
  olhar?: { x: number; y: number; yaw: number; pitch: number; roll: number }
  gesto?: string
  idade_s?: number
  proativo?: boolean
}

export type PulsoVisaoPayload = {
  ativo: boolean
  presente: boolean
  expressao?: string
  atencao?: boolean
  sinais?: SinaisVisao
  olhar?: { x: number; y: number; yaw: number; pitch: number; roll: number }
  gesto?: string
  imagem?: string
}

export async function enviarPulsoVisao(
  pulso: PulsoVisaoPayload,
): Promise<EstadoVisao | null> {
  try {
    const r = await fetch("/api/visao/pulso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...pulso, origem: "consola" }),
    })
    if (!r.ok) return null
    return (await r.json()) as EstadoVisao
  } catch {
    return null
  }
}

export async function lerVisao(): Promise<EstadoVisao | null> {
  try {
    const r = await fetch("/api/visao")
    if (!r.ok) return null
    return (await r.json()) as EstadoVisao
  } catch {
    return null
  }
}

/** Define explicitamente a presenca/encarnacao ativa da Raven (OpenSim). */
export async function definirPresenca(
  ativo: boolean,
  modo = "vrm",
  superficie = "",
): Promise<EncarnacaoPresenca | null> {
  try {
    const r = await fetch("/api/rede/presenca", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ativo, modo, superficie, origem: "consola" }),
    })
    if (!r.ok) return null
    const d = (await r.json()) as { ok?: boolean; presenca?: EncarnacaoPresenca }
    return d.presenca ?? null
  } catch {
    return null
  }
}


// ── GESTÃO PONTUAL DE MENSAGENS DO FIO (ocultar / restaurar) ────────────────
// Como o OpenCode guarda o fio em append-only (onde `revert` apaga tudo dali em
// diante), o hub permite ocultar mensagens individuais em `sessoes/<ses>/ocultas.json`.
export async function ocultarMensagemSessao(
  sessao: string,
  id: string,
): Promise<{ ok: boolean; ocultas?: string[] }> {
  const sesLimpo = (sessao ?? "").replace(/[^A-Za-z0-9_-]/g, "")
  const idLimpo = (id ?? "").trim()
  if (!sesLimpo || !idLimpo) return { ok: false }
  try {
    const r = await fetch("/api/sessao/mensagem/ocultar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessao: sesLimpo, id: idLimpo }),
    })
    if (!r.ok) return { ok: false }
    return (await r.json()) as { ok: boolean; ocultas?: string[] }
  } catch {
    return { ok: false }
  }
}

export async function restaurarMensagensSessao(
  sessao: string,
  id = "*",
): Promise<{ ok: boolean; ocultas?: string[] }> {
  const sesLimpo = (sessao ?? "").replace(/[^A-Za-z0-9_-]/g, "")
  if (!sesLimpo) return { ok: false }
  try {
    const r = await fetch("/api/sessao/mensagem/restaurar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessao: sesLimpo, id: id || "*" }),
    })
    if (!r.ok) return { ok: false }
    return (await r.json()) as { ok: boolean; ocultas?: string[] }
  } catch {
    return { ok: false }
  }
}

// ── A EVOLUÇÃO DA ESTAÇÃO (leitura viva para Consola, Radar e Sistemas) ─────
export type ResumoEvolucaoEstacao = {
  disponivel: boolean
  lucidez: number
  derivada: number
  afinidade: number
  marcos: number
  turnos: number
  ficheiros: number
  scripts: number
  pesquisas: number
  autocuras: number
  habilidades: string[]
  idade_dias: number | null
  ultimo_marco: string
}

export async function lerEvolucaoEstacao(): Promise<ResumoEvolucaoEstacao | null> {
  try {
    const r = await fetch("/api/evolucao", { cache: "no-store" })
    if (!r.ok) return null
    const d = (await r.json()) as Record<string, unknown>
    if (!d?.disponivel) return null
    const evo = (d.evolucao ?? {}) as Record<string, unknown>
    const num = (v: unknown) => {
      const n = Number(v)
      return Number.isFinite(n) ? n : 0
    }
    const milestones =
      evo.milestones && typeof evo.milestones === "object"
        ? (evo.milestones as Record<string, string>)
        : {}
    const ordenados = Object.values(milestones)
      .map((s) => String(s ?? "").trim())
      .filter(Boolean)
      .sort((a, b) => b.localeCompare(a))
    const habs = Array.isArray(d.habilidades)
      ? d.habilidades.map((h) => String(h))
      : Array.isArray(evo.unlocked_abilities)
        ? evo.unlocked_abilities.map((h) => String(h))
        : []
    const declarada = num(evo.insight_level)
    const derivada = num(d.insight_derivado)
    return {
      disponivel: true,
      lucidez: Math.max(declarada, derivada, 1),
      derivada: derivada || declarada || 1,
      afinidade: num(evo.affinity_points),
      marcos: num(d.marcos) || Object.keys(milestones).length,
      turnos: num(evo.total_llm_turns),
      ficheiros: num(evo.total_files_written),
      scripts: num(evo.total_scripts_executed),
      pesquisas: num(evo.total_researches_completed),
      autocuras: num(evo.total_self_healings),
      habilidades: habs,
      idade_dias: typeof d.idade_dias === "number" ? d.idade_dias : null,
      ultimo_marco: ordenados[0] ?? "",
    }
  } catch {
    return null
  }
}
