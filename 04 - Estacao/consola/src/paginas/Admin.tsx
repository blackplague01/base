// ───────────────────────────────────────────────────────────────────────────
//  A ADMINISTRAÇÃO DA ESTAÇÃO — a segunda página (rota #/admin).
//
//  Vive FORA da consola: carrega só quando visitada, para que as aplicações
//  futuras (atendimento, agenda, sistema, outras máquinas) não pesem sobre o
//  diálogo. ==Aqui administra-se; lá conversa-se.==
//
//  Regra de ouro (a mesma): ==mostrar só o que existe.==
//  - Telemetria do cabeçalho (CPU, RAM, Uptime) vem de GET /api/sistema (Win32)
//  - MCP vem do plugin (GET /api/mcp)
//  - Rede e Nós vêm do recenseamento vivo (GET /api/rede)
//  - Comandos e Auditoria vêm do registo append-only (GET /api/auditoria)
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"

import {
  lerMcp,
  type EstadoMcp,
  lerRede,
  type EstadoRede,
  lerAuditoria,
  type EstadoAuditoria,
  type ComandoAuditado,
  lerSistema,
  type EstadoSistema,
  lerTarefas,
  lerAtendimentoStatus,
  type EstadoAtendimento,
  alternarShell,
  enviarComando,
  enviarFicheirosIpad,
  lerRecebidosIpad,
  type FicheiroIpad,
  reconhecerRosto,
  inscreverRosto,
  listarRostos,
  lerDispositivo,
  lerEstadoDispositivo,
  type ResultadoRosto,
  type Dispositivo,
  type EstadoDispositivo,
} from "../canais/hub"
import { documentoVisivel } from "../lib/visibilidade"
import { useObservador } from "../lib/observador"
import { bloquearAgora, liberarDispositivos } from "../lib/bloqueio"
import { ModalAparencia } from "../paineis/ModuloAparencia"
import {
  URL_SALA,
  comandoSala,
  contagemRoms,
  horaCurta,
  lerRomsSala,
  lerSala,
  resumoSala,
  tamanhoLegivel,
  type EstadoSala,
  type RomsSala,
} from "./salaMaquinas"

// O estado do MCP, em português. Fonte: o enum da API do opencode.
const ROTULO_MCP: Record<string, string> = {
  connected: "ATIVO",
  disabled: "DESLIGADO",
  failed: "FALHOU",
  needs_auth: "AUTH",
  needs_client_registration: "REGISTO",
}

// O PAPEL de um nó da rede, em português.
const ROTULO_PAPEL: Record<string, string> = {
  hub: "autoridade",
  agente: "sessão",
  no: "nó remoto",
  observador: "observador",
}

// O MACBUNTO — o segundo corpo, fora da rede do hub. O hub só escuta em
// 127.0.0.1, por isso ele não pode anunciar-se em /api/rede; entra no admin
// pela única porta que tem: o serviço de estado raven-mao (:8080).
type EstadoMao = {
  no: string
  host: string
  plataforma: string
  nucleos: number
  uptime_s: number
  ram: { total_gb: number; livre_gb: number }
  disco: { total_gb: number; livre_gb: number }
  ssh: string
  tailscale_ip: string
  espelhos: { total: number; ultimo: string | null; idade_horas: number | null }
  gaveta: {
    pendentes: number
    ultimo_ts: string | null
    ultimo_tipo: string | null
    idade_horas?: number | null
    recentes?: Array<{
      id: string
      ts: string
      tipo: string
      texto: string
      estado: string
    }>
  }
  ts: string
}

// Casa primeiro, tailnet depois: fica o primeiro que responder.
const MAO_URLS = [
  "http://192.168.15.42:8080/status",
  "http://100.81.143.32:8080/status",
]

// Os módulos: o que existe (ou existirá). `estado` é honesto — nunca fingido.
const MODULOS: Array<{
  nome: string
  nota: string
  mono: boolean
  estado: string
  temToggle: boolean
  href: string
  alvo?: string
  aoClicar?: (ev: React.MouseEvent) => void
}> = [
  {
    nome: "Atendimento",
    nota: "clientes, agenda e mensagens",
    mono: false,
    estado: "ABRIR",
    temToggle: false,
    href: "/atendimento/",
  },
  {
    nome: "Pose Studio (ImageToVRMPose)",
    nota: "captura 3D multi-ator, gizmos e bone locking",
    mono: false,
    estado: "ABRIR",
    temToggle: false,
    href: "#/studio",
  },
  {
    // ==A RAVEN É UM MÓDULO, NÃO UMA CAIXA (2026-10-25, pedido do Criador).== O corpo
    // e a caderneta têm página própria (#/raven) — aqui fica só a porta.
    nome: "A Raven",
    nota: "corpo e caderneta — gestos, níveis, evolução",
    mono: false,
    estado: "ABRIR",
    temToggle: false,
    href: "#/raven",
  },
  {
    nome: "Aparência & Tema",
    nota: "Dark themes, contraste, presets e paleta de cores",
    mono: false,
    estado: "CONFIGURAR",
    temToggle: false,
    href: "#/admin",





  },
  {
    // ==A SALA DAS MÁQUINAS (2026-10-28): NES + SNES num corpo que emula.==
    // O relé (:7801) diz o estado; a página /corpo.html é a máquina. Aqui fica
    // a porta e a luz — o painel completo dentro da consola vem em F4.
    nome: "Sala das Máquinas",
    nota: "SNES + GBA + N64 + PS1 · relé :7801",
    mono: false,
    estado: "ABRIR",
    temToggle: false,
    href: "#/arcade",
  },
  {
    nome: "Galeria & Cofre Soberano",
    nota: "Acervo de fotos, capturas e ficheiros do Macbunto · :8080",
    mono: false,
    estado: "ABRIR",
    temToggle: false,
    href: "#/galeria",
  },
  {
    nome: "Central da Forja & Builds",
    nota: "Staging Hub · Briefing com a Raven e catálogo de builds ativas",
    mono: false,
    estado: "ABRIR",
    temToggle: false,
    href: "#/forja",
  },
  {
    nome: "Sistema",
    nota: "máquina, processos, discos",
    mono: false,
    estado: "POR CONSTRUIR",
    temToggle: false,
    href: "",
  },
]

// As capacidades/ações da rede com as suas cores semânticas do layout tático.
const ACOES_REDE: Array<{
  acao: string
  rotulo: string
  cor: "verde" | "vermelho" | "ciano" | "azul" | "ambar"
}> = [
  { acao: "arrancar", rotulo: "ARRANCAR", cor: "verde" },
  { acao: "mudar_modelo", rotulo: "MUDAR_MODELO", cor: "verde" },
  { acao: "parar", rotulo: "PARAR", cor: "vermelho" },
  { acao: "reiniciar_hub", rotulo: "REINICIAR_HUB", cor: "ciano" },
  { acao: "shell", rotulo: "SHELL", cor: "azul" },
  { acao: "tarefa", rotulo: "TAREFA", cor: "ambar" },
  // A MAO DO IPAD: manda um aviso para o ecra do no' (hoje, so' o iPad o sabe fazer).
  { acao: "mostrar", rotulo: "MOSTRAR", cor: "ciano" },
]

// A chave do estado aberto/fechado das secções (fica no browser).
const CHAVE_ABERTAS = "admin.secoes"
const ABERTAS_PADRAO: Record<string, boolean> = {
  mcp: true,
  modulos: true,
  sala: true,
  aparencia: true,
  rede: true,
  maquina: true,
  comandos: true,
}

type FiltroCmd = "todos" | "sucessos" | "erros" | "shell"

type SecaoProps = {
  id: string
  titulo: string
  contagem?: number
  aberta: boolean
  onToggle: () => void
  classeExtra?: string
  children: ReactNode
}

/** Uma secção emoldurada do painel, com um TOGGLE no título (recolhe/abre). */
function Secao({ titulo, contagem, aberta, onToggle, classeExtra = "", children }: SecaoProps) {
  return (
    <section className={"admin-secao card-painel " + classeExtra}>
      <button
        type="button"
        className="admin-secao-toggle"
        aria-expanded={aberta}
        onClick={onToggle}
      >
        <span className={"admin-caret" + (aberta ? " aberta" : "")} aria-hidden="true">
          {aberta ? "▾" : "▸"}
        </span>
        <span className="admin-secao-nome">
          {titulo}
        </span>
        {typeof contagem === "number" ? (
          <span className="admin-secao-contagem">{contagem}</span>
        ) : null}
      </button>
      {aberta && <div className="admin-secao-corpo">{children}</div>}
    </section>
  )
}

/** Gauge circular compacto + barra de 16 segmentos para CPU e RAM no cabeçalho. */
function MetricaSegmentada({
  sigla,
  rotulo,
  valorTexto,
  pct,
}: {
  sigla: string
  rotulo: string
  valorTexto: string
  pct: number
}) {
  const p = Math.max(0, Math.min(100, Math.round(pct)))
  const raio = 14
  const circ = 2 * Math.PI * raio
  const offset = circ - (p / 100) * circ
  const totalSegs = 16
  const ativos = Math.round((p / 100) * totalSegs)

  return (
    <div className="admin-metrica-topo">
      <div className="admin-gauge-mini" aria-hidden="true">
        <svg viewBox="0 0 36 36" className="admin-gauge-svg">
          <circle cx="18" cy="18" r={raio} className="admin-gauge-trilha" />
          <circle
            cx="18"
            cy="18"
            r={raio}
            className="admin-gauge-arco"
            strokeDasharray={circ}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="admin-gauge-sigla">{sigla}</span>
      </div>
      <div className="admin-metrica-corpo">
        <div className="admin-metrica-linha">
          <span className="admin-metrica-rotulo">{rotulo}</span>
          <b className="admin-metrica-valor">{valorTexto}</b>
        </div>
        <div className="barra-segmentada" aria-hidden="true">
          {Array.from({ length: totalSegs }).map((_, i) => (
            <span
              key={i}
              className={
                "seg " +
                (i < ativos ? (i > 12 ? "critico" : i > 9 ? "alerta" : "ativo") : "")
              }
            />
          ))}
        </div>
      </div>
    </div>
  )
}

/** Formata segundos de uptime em "XXh YYm". */
function formatarUptime(seg?: number): string {
  if (typeof seg !== "number" || !Number.isFinite(seg) || seg <= 0) return "—"
  const h = Math.floor(seg / 3600)
  const m = Math.floor((seg % 3600) / 60)
  return `${h}h ${String(m).padStart(2, "0")}m`
}

/** Formata idade em segundos de forma curta ("20s", "4m 10s", "2h"). */
function formatarIdade(seg?: number): string {
  if (typeof seg !== "number" || !Number.isFinite(seg) || seg < 0) return ""
  const s = Math.round(seg)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const r = s % 60
  if (m < 60) return r > 0 ? `${m}m ${r}s` : `${m}m`
  const h = Math.floor(m / 60)
  return `${h}h ${m % 60}m`
}

/** Tenta extrair pares chave=valor de uma saída estruturada (ex.: info_maquina). */
function extrairKvSaida(saida: string): Record<string, string> | null {
  if (!saida) return null
  const linhas = saida
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (linhas.length < 3) return null
  const mapa: Record<string, string> = {}
  let pares = 0
  for (const l of linhas) {
    const idx = l.indexOf("=")
    if (idx > 0 && idx < 28) {
      const k = l.slice(0, idx).trim().toLowerCase()
      const v = l.slice(idx + 1).trim()
      if (/^[a-z0-9_]+$/.test(k) && v) {
        mapa[k] = v
        pares++
      }
    }
  }
  return pares >= 3 ? mapa : null
}

/** Verifica se um comando auditado teve sucesso. */
function comandoSucesso(c: ComandoAuditado): boolean {
  if (!c.autorizado) return false
  const r = (c.resultado || "").toLowerCase()
  if (r.startsWith("recusado") || r.startsWith("erro") || r.startsWith("rc=-1")) return false
  return true
}

/** Lê um ficheiro como data URL (base64) para o enviar ao hub. */
function ficheiroBase64(f: File): Promise<string> {
  return new Promise((ok, err) => {
    const fr = new FileReader()
    fr.onload = () => ok(String(fr.result))
    fr.onerror = () => err(fr.error)
    fr.readAsDataURL(f)
  })
}

export default function Admin() {
  // A Administração também é um OBSERVADOR da rede. E, como ao entrar aqui o App
  // DESMONTA (leva o seu SSE), esta página segura o PRÓPRIO fio: ==sem ele, o
  // iPad morria assim que abrisse a Administração.==
  useObservador({ fio: true })

  const [mcp, setMcp] = useState<EstadoMcp | null>(null)
  const [rede, setRede] = useState<EstadoRede | null>(null)
  const [mao, setMao] = useState<EstadoMao | null>(null)
  const [maoEm, setMaoEm] = useState<number>(0)
  const [auditoria, setAuditoria] = useState<EstadoAuditoria | null>(null)
  const [sistema, setSistema] = useState<EstadoSistema | null>(null)
  const [cpuHist, setCpuHist] = useState<number[]>([])
  const [tarefas, setTarefas] = useState<Record<string, string>>({})
  const [atendimento, setAtendimento] = useState<EstadoAtendimento | null>(null)
  const [modalAparenciaAberta, setModalAparenciaAberta] = useState(false)

  // A SALA DAS MÁQUINAS (relé :7801). O que emula é o CORPO — a página que se
  // abre daqui. O relé só diz a verdade sobre o que está a correr.
  const [sala, setSala] = useState<EstadoSala | null>(null)
  const [romsSala, setRomsSala] = useState<RomsSala | null>(null)
  const [feedbackSala, setFeedbackSala] = useState("")
  const [ocupadoSala, setOcupadoSala] = useState(false)

  // A MÁQUINA & FICHEIROS (a mão nativa): hardware e disco REAIS do hub.
  const [ficha, setFicha] = useState<Record<string, unknown> | null>(null)
  const [caminhoPasta, setCaminhoPasta] = useState<string>(".")
  const [listaPasta, setListaPasta] = useState<Record<string, unknown> | null>(null)
  const [ficheiroLido, setFicheiroLido] = useState<Record<string, unknown> | null>(null)
  const [maquinaOcupada, setMaquinaOcupada] = useState(false)
  // O iPAD → PC: os ficheiros que o iPad escolhe e o PC guarda.
  const [recebidos, setRecebidos] = useState<Array<{ nome: string; bytes: number; mtime: string }>>([])
  const [enviandoFicheiros, setEnviandoFicheiros] = useState(false)
  const [feedbackFicheiros, setFeedbackFicheiros] = useState("")
  const inputFicheirosRef = useRef<HTMLInputElement | null>(null)
  // O RECONHECIMENTO FACIAL LOCAL: a foto sai do iPad, o veredicto do PC.
  const [rostos, setRostos] = useState<string[]>([])
  const [resultadoRosto, setResultadoRosto] = useState<ResultadoRosto | null>(null)
  const [nomeInscrever, setNomeInscrever] = useState("")
  const [reconhecendo, setReconhecendo] = useState(false)
  const [feedbackRosto, setFeedbackRosto] = useState("")
  const inputReconhecerRef = useRef<HTMLInputElement | null>(null)
  const inputInscreverRef = useRef<HTMLInputElement | null>(null)
  // O pareamento do iPad: o PC vê o token e mostra o link; o iPad guarda-o.
  const [dispositivo, setDispositivo] = useState<Dispositivo | null>(null)
  const [estadoDispositivo, setEstadoDispositivo] = useState<EstadoDispositivo | null>(null)
  const [feedbackBloqueio, setFeedbackBloqueio] = useState("")

  // Estado interativo da Rede
  const [noSelecionado, setNoSelecionado] = useState<string>("")
  const [painelAcao, setPainelAcao] = useState<
    "tarefa" | "shell" | "mudar_modelo" | "mostrar" | null
  >(null)
  const [tarefaEscolhida, setTarefaEscolhida] = useState<string>("")
  const [inputAcao, setInputAcao] = useState<string>("")
  const [aExecutar, setAExecutar] = useState<boolean>(false)
  const [feedbackAcao, setFeedbackAcao] = useState<string>("")

  // Estado da secção de Comandos
  const [filtro, setFiltro] = useState<FiltroCmd>("todos")
  const [busca, setBusca] = useState<string>("")
  const [expandirTodos, setExpandirTodos] = useState<boolean>(true)
  const [fechadosManual, setFechadosManual] = useState<Record<string, boolean>>({})
  const [copiado, setCopiado] = useState<boolean>(false)

  const [abertas, setAbertas] = useState<Record<string, boolean>>(() => {
    try {
      const guardado = localStorage.getItem(CHAVE_ABERTAS)
      if (guardado) return { ...ABERTAS_PADRAO, ...JSON.parse(guardado) }
    } catch {
      /* sem localStorage: fica o padrão */
    }
    return ABERTAS_PADRAO
  })
  // A telemetria é importante, mas não é a primeira coisa a pedir atenção.
  // Fica recolhida; o resumo no cabeçalho diz se está tudo bem.
  const [saudeAberta, setSaudeAberta] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_ABERTAS, JSON.stringify(abertas))
    } catch {
      /* a preferência é um extra; falhar não parte o painel */
    }
  }, [abertas])

  // O CRM e' um servico do hub; o cartao mostra o resumo sem bloquear o resto
  // do Admin se o modulo estiver frio.
  useEffect(() => {
    let vivo = true
    async function ciclo() {
      if (!documentoVisivel()) return
      const estado = await lerAtendimentoStatus()
      if (vivo) setAtendimento(estado)
    }
    ciclo()
    const timer = setInterval(ciclo, 10000)
    return () => {
      vivo = false
      clearInterval(timer)
    }
  }, [])

  // A SALA DAS MÁQUINAS: o relé é um serviço à parte (:7801). Se não responde,
  // a sala está fechada — e diz-se, não se finge um ecrã preto.
  useEffect(() => {
    let vivo = true
    async function ciclo() {
      if (!documentoVisivel()) return
      const estado = await lerSala()
      if (!vivo) return
      setSala(estado)
      setRomsSala(estado ? await lerRomsSala() : null)
    }
    ciclo()
    const timer = setInterval(ciclo, 5000)
    return () => {
      vivo = false
      clearInterval(timer)
    }
  }, [])

  async function actualizarSala() {
    const estado = await lerSala()
    setSala(estado)
    setRomsSala(estado ? await lerRomsSala() : null)
    setFeedbackSala(
      estado
        ? "estado relido do relé"
        : "o relé não responde — arranca-o com «npm run arrancar» em 04 - Estacao/arcade",
    )
  }

  async function alternarPausaSala() {
    setOcupadoSala(true)
    const r = await comandoSala("pausa", { valor: !sala?.pausado })
    setOcupadoSala(false)
    setFeedbackSala(
      r.ok ? (r.pausado ? "máquina em pausa" : "máquina a correr") : `recusado: ${r.erro ?? "sem motivo"}`,
    )
    await actualizarSala()
  }

  const alternar = (id: string) => setAbertas((a) => ({ ...a, [id]: !a[id] }))

  async function atualizarTudo() {
    const [m, r, a, s, t] = await Promise.all([
      lerMcp(),
      lerRede(),
      lerAuditoria(),
      lerSistema(),
      lerTarefas(),
    ])
    setMcp(m)
    setRede(r)
    setAuditoria(a)
    setSistema(s)
    setTarefas(t)
    if (s?.disponivel && typeof s.cpu_pct === "number") {
      setCpuHist((prev) => [...prev.slice(-23), s.cpu_pct!])
    }
  }

  useEffect(() => {
    let vivo = true
    async function ciclo() {
      if (!documentoVisivel()) return
      const [m, r, a, s, t] = await Promise.all([
        lerMcp(),
        lerRede(),
        lerAuditoria(),
        lerSistema(),
        lerTarefas(),
      ])
      if (!vivo) return
      setMcp(m)
      setRede(r)
      setAuditoria(a)
      setSistema(s)
      setTarefas(t)
      if (s?.disponivel && typeof s.cpu_pct === "number") {
        setCpuHist((prev) => [...prev.slice(-23), s.cpu_pct!])
      }
    }
    ciclo()
    const timer = setInterval(ciclo, 4000)
    return () => {
      vivo = false
      clearInterval(timer)
    }
  }, [])

  // O macbunto: não passa pelo hub (ele só escuta em 127.0.0.1). Fala-se com
  // ele directamente — LAN ou tailnet, o primeiro que responder.
  useEffect(() => {
    let vivo = true
    async function lerMao() {
      if (!documentoVisivel()) return
      for (const url of MAO_URLS) {
        try {
          const r = await fetch(url, { signal: AbortSignal.timeout(3000) })
          if (!r.ok) continue
          const j = (await r.json()) as EstadoMao
          if (vivo) {
            setMao(j)
            setMaoEm(Date.now())
          }
          return
        } catch {
          // tenta o próximo endereço
        }
      }
      if (vivo) setMao(null)
    }
    lerMao()
    const t = setInterval(lerMao, 5000)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [])

  // Um tique por segundo, só para o «vivo há Xs» não congelar entre batimentos.
  const [, setTique] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTique((v) => v + 1), 1000)
    return () => clearInterval(t)
  }, [])

  // Seleciona automaticamente o primeiro nó vivo se nenhum estiver selecionado
  useEffect(() => {
    if (!rede?.nos.length) return
    if (!noSelecionado || !rede.nos.some((n) => n.id === noSelecionado)) {
      const hubNo =
        rede.nos.find((n) => n.papel === "hub") ??
        rede.nos.find((n) => n.papel !== "agente")
      if (hubNo) setNoSelecionado(hubNo.id)
    }
  }, [rede, noSelecionado])

  // Seleciona a primeira receita disponível por defeito
  useEffect(() => {
    const nomes = Object.keys(tarefas)
    if (nomes.length > 0 && (!tarefaEscolhida || !(tarefaEscolhida in tarefas))) {
      setTarefaEscolhida(nomes[0])
    }
  }, [tarefas, tarefaEscolhida])

  const servidores = mcp?.servidores ?? []
  const hubVivo = Boolean(rede || sistema?.disponivel || mcp)
  // «Mãos» são máquinas. As sessões do opencode são mentes — aparecem no
  // recenseamento, mas não se misturam com os acessos das máquinas.
  const maquinas = (rede?.nos ?? []).filter((n) => n.papel !== "agente")
  const maoIdade = maoEm ? Math.round((Date.now() - maoEm) / 1000) : null
  const maoFresca = maoIdade !== null && maoIdade < 12

  const agentes = (rede?.nos ?? []).filter((n) => n.papel === "agente")
  // OS OBSERVADORES QUE FALAM DE SI: o iPad reporta a sua ficha; ==o Blackplague
  // vê-a aqui, no inverso de lhe mandar um aviso.==
  const observadores = maquinas.filter((n) => n.papel === "observador" && n.ficha)

  // O NÓ selecionado (o cadeado do shell age sobre ELE, não sobre o hub).
  const noSelecionadoObj = maquinas.find((n) => n.id === noSelecionado) ?? null
  // `undefined` = o nó ainda não declara o seu estado (não se inventa «off»).
  const shellDoAlvo =
    noSelecionadoObj && noSelecionadoObj.papel !== "hub"
      ? noSelecionadoObj.permitir_shell
      : rede?.permitir_shell

  // Alternar o cadeado do shell NO NÓ SELECIONADO — o hub, ou a máquina remota.
  const aoAlternarShell = async () => {
    if (!rede) return
    const alvo = noSelecionado || maquinas[0]?.id || ""
    const no = maquinas.find((n) => n.id === alvo)
    setAExecutar(true)
    if (!no || no.papel === "hub") {
      // O próprio hub: o interruptor local (auditado em rede_auditoria.json).
      await alternarShell(!rede.permitir_shell)
      await atualizarTudo()
    } else {
      // Um nó remoto: ==o `permitir_shell` é DELE== — pede-se-lhe a receita certa.
      const ligar = !no.permitir_shell
      setFeedbackAcao(`a ${ligar ? "ligar" : "desligar"} o shell em ${no.apelido || no.id}…`)
      const res = await enviarComando(alvo, "tarefa", {
        nome: ligar ? "ligar_shell" : "desligar_shell",
      })
      setFeedbackAcao(
        res.ok
          ? "shell alternado no nó — reinicia o agente para valer"
          : `erro: ${res.erro || "recusado"}`,
      )
      await atualizarTudo()
      setTimeout(() => setFeedbackAcao(""), 5000)
    }
    setAExecutar(false)
  }

  // O ALVO de uma ação. O `mostrar` é de um DISPOSITIVO (o iPad), não da consola
  // local: se o nó selecionado não o fala (o hub, por omissão), vai para o único
  // dispositivo que o fala. ==A consola do PC é o espelho; o iPad é a mão.==
  const resolverAlvo = (acao: string | null): string => {
    const base = noSelecionado || maquinas[0]?.id || ""
    if (acao === "mostrar") {
      const selecionado = maquinas.find((m) => m.id === base)
      if (!selecionado?.capacidades?.includes("mostrar")) {
        const dispositivos = maquinas.filter(
          (m) => m.capacidades?.includes("mostrar") && m.host && m.host !== "localhost",
        )
        if (dispositivos.length === 1) return dispositivos[0].id
      }
    }
    return base
  }

  // Clicar numa pílula de ação na secção Rede
  const aoClicarAcaoRede = async (acao: string) => {
    const alvo = resolverAlvo(acao)
    if (acao === "tarefa") {
      setPainelAcao((p) => (p === "tarefa" ? null : "tarefa"))
      return
    }
    if (acao === "shell") {
      setPainelAcao((p) => (p === "shell" ? null : "shell"))
      return
    }
    if (acao === "mudar_modelo") {
      setPainelAcao((p) => (p === "mudar_modelo" ? null : "mudar_modelo"))
      return
    }
    if (acao === "mostrar") {
      setPainelAcao((p) => (p === "mostrar" ? null : "mostrar"))
      return
    }
    setAExecutar(true)
    setFeedbackAcao(`a enviar ${acao}…`)
    const res = await enviarComando(alvo, acao, {})
    setFeedbackAcao(res.ok ? `${acao}: ok` : `${acao}: ${res.erro || "recusado"}`)
    await atualizarTudo()
    setAExecutar(false)
    setTimeout(() => setFeedbackAcao(""), 4000)
  }

  const aoSubmeterAcaoPainel = async () => {
    if (!painelAcao) return
    const alvo = resolverAlvo(painelAcao)
    setAExecutar(true)
    let args: Record<string, unknown> = {}
    if (painelAcao === "tarefa") {
      args = { nome: tarefaEscolhida }
    } else if (painelAcao === "shell") {
      args = { cmd: inputAcao }
    } else if (painelAcao === "mudar_modelo") {
      args = { modelo: inputAcao }
    } else if (painelAcao === "mostrar") {
      args = { texto: inputAcao }
    }
    setFeedbackAcao(`a executar ${painelAcao} em ${alvo}…`)
    const res = await enviarComando(alvo, painelAcao, args)
    setFeedbackAcao(
      res.ok
        ? res.roteado
          ? `roteado para ${res.roteado}`
          : `${painelAcao}: concluído`
        : `erro: ${res.erro || "recusado"}`,
    )
    if (res.ok && painelAcao !== "tarefa") setInputAcao("")
    await atualizarTudo()
    setAExecutar(false)
    setTimeout(() => setFeedbackAcao(""), 5000)
  }

  // A MÃO NATIVA DO HUB: `alvo: ""` = executa AQUI (o hub), não roteia. É o
  // hardware e o disco REAIS da máquina — o iPad só manda e mostra.
  const carregarFicha = async () => {
    setMaquinaOcupada(true)
    const r = await enviarComando("", "info_maquina", {})
    setFicha(r)
    setMaquinaOcupada(false)
  }

  const listarPastaEm = async (caminho: string) => {
    setMaquinaOcupada(true)
    const r = await enviarComando("", "listar", { caminho })
    setListaPasta(r)
    setFicheiroLido(null)
    if (r.ok && typeof r.caminho === "string") setCaminhoPasta(r.caminho)
    setMaquinaOcupada(false)
  }

  const abrirFicheiro = async (caminho: string) => {
    setMaquinaOcupada(true)
    const r = await enviarComando("", "ler_ficheiro", { caminho, limite: 300_000 })
    setFicheiroLido(r)
    setMaquinaOcupada(false)
  }

  // O iPAD → PC: o Safari deixa ESCOLHER ficheiros (sem HTTPS) e o hub guarda-os
  // em `visor/recebidos`. ==O iPad entrega; o Blackplague vê no disco.==
  useEffect(() => {
    void lerRecebidosIpad().then(setRecebidos)
  }, [])

  const enviarDoIpad = async (files: FileList | null) => {
    if (!files || !files.length) return
    setEnviandoFicheiros(true)
    setFeedbackFicheiros("")
    const itens: FicheiroIpad[] = []
    for (const f of Array.from(files).slice(0, 10)) {
      if (f.size > 10_000_000) {
        setFeedbackFicheiros(`"${f.name}" é grande demais (>10 MB) — ignorado`)
        continue
      }
      const ehTexto =
        f.type.startsWith("text/") ||
        /\.(txt|md|json|js|ts|tsx|py|gd|css|html|csv|log|xml|yml|yaml|cfg|ini|toml)$/i.test(
          f.name,
        )
      if (ehTexto) {
        itens.push({ nome: f.name, tipo: f.type, texto: await f.text() })
      } else {
        const b64 = await new Promise<string>((ok, err) => {
          const fr = new FileReader()
          fr.onload = () => ok(String(fr.result).split(",")[1] || "")
          fr.onerror = () => err(fr.error)
          fr.readAsDataURL(f)
        })
        itens.push({ nome: f.name, tipo: f.type, base64: b64 })
      }
    }
    const r = await enviarFicheirosIpad(itens)
    setFeedbackFicheiros(
      r.ok ? `${r.salvos?.length || 0} ficheiro(s) guardado(s) no PC` : r.erro || "falhou",
    )
    setEnviandoFicheiros(false)
    if (r.ok) await lerRecebidosIpad().then(setRecebidos)
  }

  useEffect(() => {
    void listarRostos().then(setRostos)
    void lerDispositivo().then(setDispositivo)
    void lerEstadoDispositivo().then(setEstadoDispositivo)
  }, [])

  const linkPareamento = () => {
    if (!dispositivo?.token) return ""
    const host = dispositivo.ip || window.location.hostname
    const porta = window.location.port || "5173"
    // O pareamento é do SERVIDOR (`Set-Cookie`), não do JS: abre-se o link e o
    // cookie fica. ==Não depende do cache do iPad.==
    return `http://${host}:${porta}/api/parear?token=${encodeURIComponent(dispositivo.token)}`
  }

  const reconhecerFoto = async (files: FileList | null) => {
    if (!files?.length) return
    setReconhecendo(true)
    setResultadoRosto(null)
    const b64 = await ficheiroBase64(files[0])
    const r = await reconhecerRosto(b64)
    setResultadoRosto(r)
    setReconhecendo(false)
  }

  const inscreverFoto = async (files: FileList | null) => {
    if (!files?.length) return
    const nome = nomeInscrever.trim()
    if (!nome) {
      setFeedbackRosto("diz o nome antes de escolher a foto")
      return
    }
    setReconhecendo(true)
    const b64 = await ficheiroBase64(files[0])
    const r = await inscreverRosto(nome, b64)
    setFeedbackRosto(r.ok ? `inscrito: ${nome}` : r.erro || "falhou")
    setReconhecendo(false)
    if (r.ok) await listarRostos().then(setRostos)
  }

  // Filtragem e busca dos Comandos
  const comandosBrutos = auditoria?.comandos ?? []
  const comandosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return comandosBrutos.filter((c) => {
      if (filtro === "sucessos" && !comandoSucesso(c)) return false
      if (filtro === "erros" && comandoSucesso(c)) return false
      if (filtro === "shell" && !c.acao.toLowerCase().startsWith("shell")) return false
      if (!q) return true
      const saida = typeof c.args?.saida === "string" ? c.args.saida : ""
      const cmd = typeof c.args?.cmd === "string" ? c.args.cmd : ""
      const nome = typeof c.args?.nome === "string" ? c.args.nome : ""
      const texto = `${c.acao} ${c.alvo} ${c.resultado} ${c.ts} ${saida} ${cmd} ${nome}`.toLowerCase()
      return texto.includes(q)
    })
  }, [comandosBrutos, filtro, busca])

  const aoCopiarLog = async () => {
    const texto = comandosFiltrados
      .map((c) => {
        const saida = typeof c.args?.saida === "string" ? `\n${c.args.saida}` : ""
        return `[${c.ts}] ${c.acao}${c.alvo ? " -> " + c.alvo : ""} (${c.resultado})${saida}`
      })
      .join("\n\n")
    try {
      await navigator.clipboard.writeText(texto || "(sem comandos)")
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      /* sem permissão de clipboard */
    }
  }

  const aoAlternarExpandirTodos = () => {
    const novo = !expandirTodos
    setExpandirTodos(novo)
    setFechadosManual({})
  }

  // Pontos da sparkline de Uptime/CPU no cabeçalho
  const sparklinePath = useMemo(() => {
    const amostras = cpuHist.length >= 2 ? cpuHist : [12, 18, 15, 22, 19, 25, 20, 24]
    const w = 116
    const h = 18
    const passo = w / Math.max(1, amostras.length - 1)
    const pts = amostras.map((v, i) => {
      const x = +(i * passo).toFixed(1)
      const y = +(h - 2 - (Math.max(0, Math.min(100, v)) / 100) * (h - 5)).toFixed(1)
      return `${x},${y}`
    })
    return {
      linha: `M ${pts.join(" L ")}`,
      area: `M 0,${h} L ${pts.join(" L ")} L ${w},${h} Z`,
    }
  }, [cpuHist])

  // Separa o primeiro comando com saída rica (destaque no topo) dos restantes (grelha 2 colunas)
  const idxDestaque = comandosFiltrados.findIndex(
    (c) => typeof c.args?.saida === "string" && c.args.saida.trim().length > 0,
  )
  const cmdDestaque = idxDestaque >= 0 ? comandosFiltrados[idxDestaque] : null
  const cmdsRestantes =
    idxDestaque >= 0
      ? comandosFiltrados.filter((_, idx) => idx !== idxDestaque)
      : comandosFiltrados

  const renderizarCardComando = (c: ComandoAuditado, chave: string, ehDestaque = false) => {
    const ok = comandoSucesso(c)
    const saida = typeof c.args?.saida === "string" ? c.args.saida.trim() : ""
    const temSaida = saida.length > 0
    const aberto =
      fechadosManual[chave] !== undefined ? !fechadosManual[chave] : expandirTodos
    const kv = temSaida ? extrairKvSaida(saida) : null
    const alvoLimpo = c.alvo ? c.alvo.replace(/^no:/i, "") : ""

    return (
      <li
        key={chave}
        className={
          "admin-cmd-card " +
          (ok ? "sucesso" : "erro") +
          (temSaida ? " com-saida" : "") +
          (ehDestaque ? " destaque" : "")
        }
      >
        <div
          className={"admin-cmd-linha" + (temSaida ? " clicavel" : "")}
          onClick={() => {
            if (!temSaida) return
            setFechadosManual((prev) => ({ ...prev, [chave]: aberto }))
          }}
        >
          {temSaida ? (
            <span className={"admin-cmd-seta" + (aberto ? " aberta" : "")}>⌄</span>
          ) : ok ? (
            <span className="ponto on" />
          ) : (
            <span className="admin-icone-erro" aria-hidden="true">
              !
            </span>
          )}

          <b className="admin-cmd-acao">{c.acao}</b>

          {c.alvo ? (
            temSaida ? (
              <span className="admin-cmd-alvo-badge">{alvoLimpo}</span>
            ) : (
              <span className="admin-cmd-alvo-seta">→ {c.alvo.toUpperCase()}</span>
            )
          ) : null}

          <span className={"admin-cmd-resultado " + (ok ? "ok" : "falha")}>
            {c.resultado.toUpperCase()}
          </span>

          <span className="espaco" />

          {!ok ? (
            <span className="admin-badge-recusado">
              <span className="ponto off" /> RECUSADO
            </span>
          ) : (
            <span className="admin-cmd-ts">{c.ts}</span>
          )}
        </div>

        {temSaida && aberto && (
          <div className="admin-cmd-corpo-saida">
            {kv ? (
              <div className="admin-kv-painel">
                <div className="admin-kv-col">
                  <div className="admin-kv-par">
                    <span className="kv-k">HOST</span>
                    <b className="kv-v">{kv.host || alvoLimpo || "—"}</b>
                  </div>
                  <div className="admin-kv-par">
                    <span className="kv-k">OS</span>
                    <span className="kv-v">{kv.os || "—"}</span>
                  </div>
                </div>
                <div className="admin-kv-col">
                  <div className="admin-kv-par">
                    <span className="kv-k">CPU</span>
                    <b className="kv-v">{kv.cpu || "—"}</b>
                  </div>
                  <div className="admin-kv-par">
                    <span className="kv-k">RAM</span>
                    <b className="kv-v">{kv.ram_gb ? `${kv.ram_gb} GB` : "—"}</b>
                  </div>
                  <div className="admin-kv-par">
                    <span className="kv-k">DISCO</span>
                    <span className="kv-v">
                      {kv.disco_livre_gb ? `${kv.disco_livre_gb} GB livre` : "—"}
                    </span>
                  </div>
                </div>
                <div className="admin-kv-col">
                  <div className="admin-kv-par">
                    <span className="kv-k">USER</span>
                    <b className="kv-v">{kv.user || "—"}</b>
                  </div>
                  <div className="admin-kv-par">
                    <span className="kv-k">IP</span>
                    <span className="kv-v mono">{kv.ip || "—"}</span>
                  </div>
                </div>
              </div>
            ) : (
              <pre className="admin-cmd-saida">{saida}</pre>
            )}
          </div>
        )}
      </li>
    )
  }

  // O que a Sala das Máquinas diz, já em português (uma vez por render).
  const salaResumo = resumoSala(sala)
  const salaContagem = contagemRoms(romsSala)
  const salaAberta = sala?.corpo === "aberto"

  return (
    <div className="admin moldura-gotica">
      <div className="ornamento-canto top-left" />
      <div className="ornamento-canto top-right" />
      <div className="ornamento-canto bottom-left" />
      <div className="ornamento-canto bottom-right" />

      {/* ── CABEÇALHO OPERACIONAL COM TELEMETRIA REAL ────────────────────── */}
      <header className="admin-cabecalho painel">
        <div className="admin-identidade">
          <span className="marca admin-marca">RAVEN</span>
          <span className="admin-divisor-v" aria-hidden="true" />
          <div className="admin-status-bloco">
            <div className="admin-status-topo">
              SISTEMA OPERACIONAL |{" "}
              <span className={hubVivo ? "txt-esmeralda" : "txt-fraco"}>
                {hubVivo ? "ONLINE" : "OFFLINE"}
              </span>
            </div>
            <div className="admin-status-sub">
              <span className={"ponto " + (hubVivo ? "on" : "off")} />
              <span className={hubVivo ? "txt-esmeralda" : "txt-fraco"}>
                {hubVivo ? "hub a responder" : "hub sem resposta"}
              </span>
            </div>
          </div>
        </div>

        <div className="admin-status-resumo" title="rede e módulos">
          <span>
            <b>{maquinas.length}</b> {maquinas.length === 1 ? "mão" : "mãos"}
          </span>
          <span>
            <b>{servidores.length}</b> MCP
          </span>
        </div>

        <a className="admin-voltar" href="#/" title="voltar à consola">
          ← CONSOLA
        </a>
      </header>

      <main className="admin-corpo">
        <section className={"admin-saude card-painel" + (saudeAberta ? " aberta" : "")}>
          <button
            type="button"
            className="admin-saude-toggle"
            aria-expanded={saudeAberta}
            onClick={() => setSaudeAberta((v) => !v)}
          >
            <span className={"admin-caret" + (saudeAberta ? " aberta" : "")} aria-hidden="true">
              •
            </span>
            <span className="admin-secao-nome">SAÚDE DA ESTAÇÃO</span>
            <span className="admin-saude-resumo">
              CPU{" "}
              <b>
                {sistema?.disponivel && typeof sistema.cpu_pct === "number"
                  ? `${sistema.cpu_pct}%`
                  : "—"}
              </b>
              {" · "}
              RAM{" "}
              <b>
                {sistema?.disponivel && typeof sistema.ram_usada_gib === "number"
                  ? `${sistema.ram_usada_gib.toFixed(1)} GiB`
                  : "—"}
              </b>
              {" · "}
              uptime <b>{formatarUptime(sistema?.uptime_s)}</b>
            </span>
            <span className="admin-saude-acao">{saudeAberta ? "recolher" : "abrir"}</span>
          </button>
          {saudeAberta ? (
            <div className="admin-saude-corpo">
              <div className="admin-telemetria-topo">
                <MetricaSegmentada
                  sigla="CPU"
                  rotulo="Global CPU:"
                  valorTexto={
                    sistema?.disponivel && typeof sistema.cpu_pct === "number"
                      ? `${sistema.cpu_pct}%`
                      : "—"
                  }
                  pct={sistema?.cpu_pct ?? 0}
                />

                <MetricaSegmentada
                  sigla="RAM"
                  rotulo="RAM:"
                  valorTexto={
                    sistema?.disponivel && typeof sistema.ram_usada_gib === "number"
                      ? `${sistema.ram_usada_gib.toFixed(2)} GiB`
                      : "—"
                  }
                  pct={sistema?.ram_pct ?? 0}
                />

                <div
                  className="admin-metrica-topo uptime"
                  title="Tempo de atividade da máquina do Hub"
                >
                  <div className="admin-metrica-linha">
                    <span className="admin-metrica-rotulo">Uptime</span>
                    <b className="admin-uptime-valor">
                      {formatarUptime(sistema?.uptime_s)}
                    </b>
                  </div>
                  <svg
                    viewBox="0 0 116 18"
                    className="admin-sparkline-svg"
                    aria-hidden="true"
                  >
                    <path d={sparklinePath.area} className="admin-sparkline-area" />
                    <path d={sparklinePath.linha} className="admin-sparkline-linha" />
                  </svg>
                </div>
              </div>
              <p className="admin-saude-nota">
                Telemetria do hub. O detalhe das máquinas remotas vive em MÃOS.
              </p>
            </div>
          ) : null}
        </section>

        {/* ── GRELHA SUPERIOR (2 COLUNAS): [MÃOS + MCP] | [MÓDULOS] ─────── */}
        <div className="admin-grade-topo">
          <div className="admin-col-esq">
            {/* 1. MCP CONECTADOS */}
            <Secao
              id="mcp"
              titulo="MCP CONECTADOS"
              contagem={mcp?.disponivel ? servidores.length : undefined}
              aberta={abertas.mcp}
              onToggle={() => alternar("mcp")}
              classeExtra="admin-secao-mcp"
            >
              {!mcp?.disponivel ? (
                <p className="admin-vazio">
                  plugin offline — reinicia o opencode para ele publicar o estado.
                </p>
              ) : servidores.length === 0 ? (
                <p className="admin-vazio">nenhum servidor MCP configurado.</p>
              ) : (
                <div className="admin-mcp-pills">
                  {servidores.map((s, idx) => {
                    const on = s.estado === "connected"
                    const rotulo = on
                      ? idx === 0
                        ? "ATIVO"
                        : "VIVO"
                      : (ROTULO_MCP[s.estado] ?? s.estado.toUpperCase())
                    const mostrarIdade =
                      idx === servidores.length - 1 && typeof mcp.idade_s === "number"
                    return (
                      <div
                        key={s.nome}
                        className={"admin-mcp-pill" + (on ? " on" : " off")}
                        title={s.erro || `${s.nome}: ${s.estado}`}
                      >
                        <span className={"ponto " + (on ? "on" : "off")} />
                        <b>{s.nome}</b>
                        <span className="admin-mcp-pill-estado">{rotulo}</span>
                        {mostrarIdade ? (
                          <span className="admin-mcp-pill-tempo">
                            há {formatarIdade(mcp.idade_s)}
                          </span>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              )}
            </Secao>

            {/* 2. MÃOS (NÓS + ACESSOS + SHELL + AÇÕES) */}
            <Secao
              id="rede"
              titulo="MÃOS"
              contagem={maquinas.length}
              aberta={abertas.rede}
              onToggle={() => alternar("rede")}
              classeExtra="admin-secao-rede"
            >
              <p className="admin-secao-nota">
                máquinas, token da rede e shell por nó
              </p>
              {!rede ? (
                <p className="admin-vazio">                  hub offline…</p>
              ) : (
                <>
                  <div className="admin-rede-resumo">
                    <span>
                      <b>{maquinas.length}</b>{" "}
                      {maquinas.length === 1 ? "MÃO VIVA" : "MÃOS VIVAS"}
                    </span>
                    {agentes.length > 0 ? (
                      <span>
                        <b>{agentes.length}</b>{" "}
                        {agentes.length === 1 ? "agente" : "agentes"}
                      </span>
                    ) : null}
                    <span>
                      escuta <code>{rede.escuta || "?"}</code>
                    </span>
                    <button
                      type="button"
                      className={"chip-shell " + (shellDoAlvo ? "on" : "off")}
                      onClick={aoAlternarShell}
                      disabled={aExecutar}
                      aria-pressed={Boolean(shellDoAlvo)}
                      aria-label={`Shell livre ${shellDoAlvo ? "ligado" : "desligado"} no nó selecionado`}
                      title={
                        "Alternar o shell livre do nó selecionado (" +
                        (noSelecionadoObj?.apelido || noSelecionado || "hub") +
                        ") — auditado em rede_auditoria.json"
                      }
                    >
                      SHELL{" "}
                      {shellDoAlvo === undefined
                        ? "?"
                      : shellDoAlvo
                        ? "LIGADO"
                        : "DESLIGADO"}
                    </button>
                  </div>

                  {mao ? (
                    <div className="admin-rede-resumo">
                      <span>
                        <i
                          className={"mao-ponto " + (maoFresca ? "fresco" : "velho")}
                          aria-hidden="true"
                        />
                        <b>macbunto</b>{" "}
                        {maoIdade === null
                          ? "vivo"
                          : maoIdade === 0
                            ? "vivo agora"
                            : `vivo há ${maoIdade}s`}
                      </span>
                      <span>
                        SSH <code>{mao.ssh}</code>
                      </span>
                      <span>
                        RAM livre <b>{mao.ram.livre_gb.toFixed(1)}</b> GB
                      </span>
                      <span>
                        <b>{mao.espelhos.total}</b>{" "}
                        {mao.espelhos.total === 1 ? "espelho" : "espelhos"}
                        {typeof mao.espelhos.idade_horas === "number"
                          ? ` (há ${mao.espelhos.idade_horas} h)`
                          : ""}
                      </span>
                      <span>
                        <code>{mao.tailscale_ip || "sem tailnet"}</code>
                      </span>
                    </div>
                  ) : (
                    <div className="admin-rede-resumo">
                      <span>
                        macbunto ausente — sem resposta em{" "}
                        <code>:8080</code>
                      </span>
                    </div>
                  )}

                  {maquinas.length === 0 ? (
                    <p className="admin-vazio">
                      nenhuma máquina anunciada — um nó entra com o token de{" "}
                      <code>visor/rede.json</code> e renova-o (heartbeat).
                    </p>
                  ) : (
                    <div className="admin-nos-grade">
                      {maquinas.map((n) => {
                        const idade = Math.max(0, Math.round(Date.now() / 1000 - n.ts))
                        const frac = Math.max(0, Math.min(1, 1 - idade / Math.max(1, rede.ttl)))
                        const barrasAtivas = Math.max(1, Math.round(frac * 8))
                        const fresco = idade <= rede.ttl * 0.7
                        const selecionado = n.id === noSelecionado
                        // O cartão diz o APELIDO («Golem») quando existe; senão, o nome.
                        const sub = n.apelido || (n.papel === "hub" ? n.id : n.nome || n.id)

                        return (
                          <div
                            key={n.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => setNoSelecionado(n.id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") setNoSelecionado(n.id)
                            }}
                            className={
                              "admin-no-card" +
                              (fresco ? " on" : " warn") +
                              (selecionado ? " selecionado" : "")
                            }
                            aria-label={`Selecionar nó ${sub}`}
                            aria-pressed={selecionado}
                            title={`Nó ${n.id} · capacidades: ${(n.capacidades || []).join(", ")}`}
                          >
                            <div
                              className={
                                "admin-no-chave " + (n.papel === "hub" ? "hub" : "remoto")
                              }
                              aria-hidden="true"
                            >
                              🔑
                            </div>
                            <div className="admin-no-info">
                              <b className="admin-no-papel">
                                {ROTULO_PAPEL[n.papel] ?? n.papel}
                              </b>
                              <span className="admin-no-sub">{sub}</span>
                              {n.papel === "observador" && (n.host || n.dispositivo) ? (
                                <span
                                  className="admin-no-obs"
                                  title="o que o observador declara de si — o IP é o real, visto pelo hub via proxy"
                                >
                                  {[n.dispositivo, n.host].filter(Boolean).join(" · ")}
                                </span>
                              ) : null}
                              {typeof n.permitir_shell === "boolean" ? (
                                <span
                                  className={
                                    "admin-no-shell " + (n.permitir_shell ? "on" : "off")
                                  }
                                  title="o shell livre DESTE nó (declarado por ele)"
                                >
                                  SHELL {n.permitir_shell ? "ON" : "OFF"}
                                </span>
                              ) : null}
                            </div>
                            <div className="admin-no-sinal">
                              <div className="admin-sinal-topo" aria-hidden="true">
                                <span className="admin-sinal-onda">((•))</span>
                                <span className="admin-sinal-barras">
                                  {Array.from({ length: 8 }).map((_, bi) => (
                                    <i
                                      key={bi}
                                      style={{ height: `${4 + bi * 1.5}px` }}
                                      className={
                                        bi < barrasAtivas
                                          ? bi >= 6
                                            ? "b-ambar"
                                            : "b-verde"
                                          : ""
                                      }
                                    />
                                  ))}
                                </span>
                              </div>
                              <span className={"admin-no-vivo " + (fresco ? "on" : "warn")}>
                                VIVO HÁ {idade}s
                              </span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Barra de Ações / Capacidades na base do Card Rede */}
                  <div className="admin-acoes-rede">
                    {ACOES_REDE.map((item) => {
                      const ativa = painelAcao === item.acao
                      return (
                        <button
                          key={item.acao}
                          type="button"
                          disabled={aExecutar}
                          onClick={() => aoClicarAcaoRede(item.acao)}
                          className={
                            `acao-pill ${item.cor}` + (ativa ? " ativa" : "")
                          }
                          aria-pressed={ativa}
                          title={`Executar '${item.acao}' no nó ${noSelecionado || "hub"}`}
                        >
                          {item.rotulo}
                        </button>
                      )
                    })}
                  </div>

                  {/* Painel rápido quando TAREFA, SHELL ou MUDAR_MODELO está selecionado */}
                  {painelAcao && (
                    <div className="admin-acao-painel">
                      <span className="admin-acao-alvo">
                        alvo: <code>{resolverAlvo(painelAcao)}</code>
                      </span>
                      {painelAcao === "tarefa" ? (
                        <select
                          className="admin-acao-select"
                          value={tarefaEscolhida}
                          onChange={(e) => setTarefaEscolhida(e.target.value)}
                        >
                          {Object.keys(tarefas).map((k) => (
                            <option key={k} value={k}>
                              {k}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          className="admin-acao-input"
                          value={inputAcao}
                          onChange={(e) => setInputAcao(e.target.value)}
                          placeholder={
                            painelAcao === "shell"
                              ? "comando shell a executar no nó…"
                              : painelAcao === "mostrar"
                                ? "texto do aviso no ecrã do iPad…"
                                : "provider/modelo (ex.: opencode/gpt-5)…"
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") aoSubmeterAcaoPainel()
                          }}
                        />
                      )}
                      <button
                        type="button"
                        className="admin-acao-disparar"
                        disabled={aExecutar}
                        onClick={aoSubmeterAcaoPainel}
                      >
                        {aExecutar ? "a enviar…" : "Executar →"}
                      </button>
                    </div>
                  )}

                  {feedbackAcao && <div className="admin-acao-feedback">{feedbackAcao}</div>}
                </>
              )}
            </Secao>

            <Secao
              id="maquina"
              titulo="MÁQUINA & FICHEIROS"
              aberta={abertas.maquina}
              onToggle={() => alternar("maquina")}
              classeExtra="admin-secao-maquina"
            >
              <div className="admin-maquina">
                {estadoDispositivo ? (
                  <div className="admin-maquina-nota">
                    DISPOSITIVO:{" "}
                    {estadoDispositivo.confiavel
                      ? `emparelhado (${estadoDispositivo.via})`
                      : "NÃO emparelhado — abre o link de pareamento no iPad"}
                  </div>
                ) : null}
                <div className="admin-maquina-topo">
                  <button
                    type="button"
                    className="acao-pill vermelho"
                    onClick={async () => {
                      const ok = await bloquearAgora()
                      if (ok) window.location.reload()
                    }}
                  >
                    BLOQUEAR AGORA
                  </button>
                  {estadoDispositivo?.via === "local" ? (
                    <button
                      type="button"
                      className="acao-pill ambar"
                      onClick={async () => {
                        const ok = await liberarDispositivos()
                        setFeedbackBloqueio(
                          ok ? "dispositivos liberados (15 min)" : "falhou",
                        )
                      }}
                    >
                      LIBERAR (SEM ROSTO)
                    </button>
                  ) : null}
                </div>
                {feedbackBloqueio ? (
                  <div className="admin-maquina-nota">{feedbackBloqueio}</div>
                ) : null}
                <div className="admin-maquina-topo">
                  <button
                    type="button"
                    className="acao-pill verde"
                    disabled={maquinaOcupada}
                    onClick={() => void carregarFicha()}
                  >
                    FICHA DA MÁQUINA
                  </button>
                  <span className="admin-maquina-nota">
                    mão nativa do hub — hardware e disco reais
                  </span>
                </div>

                {dispositivo?.ok ? (
                  <div className="admin-maquina-observadores">
                    <div className="admin-maquina-subtitulo">
                      PAREAMENTO DE DISPOSITIVO (iPad)
                    </div>
                    <div className="admin-maquina-nota">
                      Abre este link UMA vez no iPad — ele guarda o token e passa a
                      mandá-lo em todos os pedidos:
                    </div>
                    <code
                      className="admin-maquina-pre"
                      style={{ whiteSpace: "pre-wrap" }}
                    >
                      {linkPareamento()}
                    </code>
                  </div>
                ) : null}

                <div className="admin-maquina-topo">
                  <button
                    type="button"
                    className="acao-pill ambar"
                    disabled={enviandoFicheiros}
                    onClick={() => inputFicheirosRef.current?.click()}
                  >
                    {enviandoFicheiros ? "A ENVIAR…" : "ENVIAR FICHEIROS DO iPAD"}
                  </button>
                  <input
                    ref={inputFicheirosRef}
                    type="file"
                    multiple
                    style={{ display: "none" }}
                    onChange={(e) => {
                      void enviarDoIpad(e.target.files)
                      e.target.value = ""
                    }}
                  />
                  <span className="admin-maquina-nota">
                    o iPad escolhe; o PC guarda em visor/recebidos
                  </span>
                </div>
                {feedbackFicheiros ? (
                  <div className="admin-maquina-nota">{feedbackFicheiros}</div>
                ) : null}
                {recebidos.length > 0 ? (
                  <div className="admin-maquina-lista">
                    {recebidos.map((f) => (
                      <div key={f.nome} className="admin-maquina-item">
                        <span className="nome">📄 {f.nome}</span>
                        <span className="meta">
                          {f.bytes} B · {f.mtime}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {ficha ? (
                  ficha.ok ? (
                    <div className="admin-maquina-ficha">
                      {[
                        "host",
                        "os",
                        "cpu",
                        "nucleos",
                        "ip",
                        "cpu_pct",
                        "ram_total_gib",
                        "ram_usada_gib",
                        "ram_pct",
                        "uptime_s",
                      ].map((k) =>
                        ficha[k] !== undefined && ficha[k] !== null ? (
                          <div key={k}>
                            <span>{k}</span>
                            <code>{String(ficha[k])}</code>
                          </div>
                        ) : null,
                      )}
                      {ficha.disco ? (
                        <div>
                          <span>disco</span>
                          <code>{JSON.stringify(ficha.disco)}</code>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="admin-maquina-erro">{String(ficha.erro || "falhou")}</div>
                  )
                ) : null}

                <form
                  className="admin-maquina-topo"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void listarPastaEm(caminhoPasta)
                  }}
                >
                  <input
                    className="admin-acao-input"
                    value={caminhoPasta}
                    onChange={(e) => setCaminhoPasta(e.target.value)}
                    placeholder="caminho da pasta (ex.: C:/Users/marcu/Documents)"
                  />
                  <button type="submit" className="acao-pill ciano" disabled={maquinaOcupada}>
                    LISTAR
                  </button>
                </form>

                {listaPasta && !listaPasta.ok ? (
                  <div className="admin-maquina-erro">
                    {String(listaPasta.erro || "falhou")}
                  </div>
                ) : null}

                {listaPasta && listaPasta.ok ? (
                  <div className="admin-maquina-lista">
                    {listaPasta.pai && listaPasta.pai !== listaPasta.caminho ? (
                      <button
                        type="button"
                        className="admin-maquina-item"
                        onClick={() => void listarPastaEm(String(listaPasta.pai))}
                      >
                        <span className="nome">📁 ..</span>
                        <span className="meta">subir</span>
                      </button>
                    ) : null}
                    {Array.isArray(listaPasta.itens)
                      ? (listaPasta.itens as Array<Record<string, unknown>>).map((it) => (
                          <button
                            key={String(it.caminho)}
                            type="button"
                            className="admin-maquina-item"
                            onClick={() =>
                              void (it.pasta
                                ? listarPastaEm(String(it.caminho))
                                : abrirFicheiro(String(it.caminho)))
                            }
                          >
                            <span className="nome">
                              {it.pasta ? "📁" : "📄"} {String(it.nome)}
                            </span>
                            <span className="meta">
                              {it.pasta ? "pasta" : `${String(it.bytes ?? "?")} B`}{" "}
                              {String(it.mtime || "")}
                            </span>
                          </button>
                        ))
                      : null}
                  </div>
                ) : null}

                {ficheiroLido ? (
                  <div className="admin-maquina-ficheiro">
                    <div className="admin-maquina-topo">
                      <code>{String(ficheiroLido.caminho || "")}</code>
                      <button
                        type="button"
                        className="acao-pill vermelho"
                        onClick={() => setFicheiroLido(null)}
                      >
                        FECHAR
                      </button>
                    </div>
                    {ficheiroLido.binario ? (
                      <p className="admin-maquina-erro">
                        ficheiro binário — não se mostra como texto
                      </p>
                    ) : (
                      <pre className="admin-maquina-pre">
                        {String(ficheiroLido.texto || "")}
                      </pre>
                    )}
                  </div>
                ) : null}

                <div className="admin-maquina-subtitulo">RECONHECIMENTO FACIAL (local)</div>
                <div className="admin-maquina-topo">
                  <button
                    type="button"
                    className="acao-pill ciano"
                    disabled={reconhecendo}
                    onClick={() => inputReconhecerRef.current?.click()}
                  >
                    {reconhecendo ? "A ANALISAR…" : "RECONHECER ROSTO"}
                  </button>
                  <input
                    ref={inputReconhecerRef}
                    type="file"
                    accept="image/*"
                    capture="user"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      void reconhecerFoto(e.target.files)
                      e.target.value = ""
                    }}
                  />
                  <span className="admin-maquina-nota">
                    o iPad tira a foto; o PC compara — nada sai da máquina
                  </span>
                </div>
                {resultadoRosto ? (
                  <div className="admin-maquina-nota">
                    {resultadoRosto.ok
                      ? resultadoRosto.conhecido
                        ? `CONHECIDO: ${resultadoRosto.nome} · score ${resultadoRosto.score}`
                        : resultadoRosto.motivo
                          ? `${resultadoRosto.motivo} — inscreve um rosto primeiro`
                          : `desconhecido · score ${resultadoRosto.score ?? "?"}`
                      : `falhou: ${resultadoRosto.erro || "?"}`}
                  </div>
                ) : null}

                <div className="admin-maquina-topo">
                  <input
                    className="admin-acao-input"
                    value={nomeInscrever}
                    onChange={(e) => setNomeInscrever(e.target.value)}
                    placeholder="nome a inscrever (ex.: Marcus)"
                  />
                  <button
                    type="button"
                    className="acao-pill verde"
                    disabled={reconhecendo}
                    onClick={() => inputInscreverRef.current?.click()}
                  >
                    INSCREVER ROSTO
                  </button>
                  <input
                    ref={inputInscreverRef}
                    type="file"
                    accept="image/*"
                    capture="user"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      void inscreverFoto(e.target.files)
                      e.target.value = ""
                    }}
                  />
                </div>
                {feedbackRosto ? (
                  <div className="admin-maquina-nota">{feedbackRosto}</div>
                ) : null}
                {rostos.length > 0 ? (
                  <div className="admin-maquina-nota">inscritos: {rostos.join(", ")}</div>
                ) : null}

                {observadores.length > 0 ? (
                  <div className="admin-maquina-observadores">
                    <div className="admin-maquina-subtitulo">
                      O QUE OS OBSERVADORES REPORTAM
                    </div>
                    {observadores.map((n) => (
                      <details key={n.id} className="admin-maquina-obs">
                        <summary>
                          {n.nome || n.id} · {n.dispositivo || n.id}
                          {n.host ? ` · ${n.host}` : ""}
                        </summary>
                        <div className="admin-maquina-ficha">
                          {Object.entries(n.ficha || {}).map(([k, v]) => (
                            <div key={k}>
                              <span>{k}</span>
                              <code>
                                {v !== null && typeof v === "object"
                                  ? JSON.stringify(v)
                                  : String(v)}
                              </code>
                            </div>
                          ))}
                        </div>
                      </details>
                    ))}
                  </div>
                ) : null}
              </div>
            </Secao>
          </div>

          {/* 3. COLUNA DIREITA — MÓDULOS */}
          <div className="admin-col-dir">
            {/* 3a. A SALA DAS MÁQUINAS — luz, dados e as mãos que existem hoje */}
            <Secao
              id="sala"
              titulo="SALA DAS MÁQUINAS"
              contagem={salaContagem.total}
              aberta={abertas.sala}
              onToggle={() => alternar("sala")}
              classeExtra="admin-secao-sala"
            >
              {!sala ? (
                <p className="admin-vazio">
                  o relé da sala não responde. Arranca-o com{" "}
                  <code>npm run arrancar</code> em <code>04 - Estacao/arcade</code>.
                </p>
              ) : (
                <div className="admin-sala-moderna">
                  {/* Cabeçalho de Status com Pulso e Indicadores */}
                  <div className={"admin-sala-faixa" + (salaAberta ? " on" : "")}>
                    <span className={"ponto " + (salaAberta ? "on" : "off")} />
                    <b>{salaResumo.titulo}</b>
                    <span className="admin-sala-faixa-nota">
                      {salaAberta
                        ? `${sala.maquina?.toUpperCase() ?? "NES"} · ${sala.rom ?? "sem cartucho"}`
                        : "relé :7801 · em espera"}
                    </span>
                    {typeof sala.fps === "number" && (
                      <span className="admin-sala-fps-badge">{sala.fps} FPS</span>
                    )}
                  </div>

                  {/* Dock com Showcase CRT (Esq) + Telemetria Tática e Ações (Dir) */}
                  <div className="admin-sala-dock">
                    {/* Ecrã Monitor CRT com scanlines e link direto para #/arcade */}
                    <div className="admin-sala-crt-wrap">
                      <a
                        href="#/arcade"
                        className="admin-sala-crt-link"
                        title="Entrar no Gabinete Arcade (#/arcade)"
                      >
                        <div className="admin-sala-crt-frame">
                          {sala.ecra_em ? (
                            <img
                              src={`${URL_SALA}/ecra.png?t=${encodeURIComponent(sala.ecra_em)}`}
                              alt={`Ecrã: ${sala.rom ?? "sem cartucho"}`}
                              className="admin-sala-crt-img"
                              loading="lazy"
                            />
                          ) : (
                            <div className="admin-sala-crt-placeholder">
                              <span className="admin-sala-crt-placeholder-icon">🕹️</span>
                              <span className="admin-sala-crt-placeholder-text">CRT EM ESPERA</span>
                              <span className="admin-sala-crt-placeholder-sub">Clica para jogar</span>
                            </div>
                          )}
                          <div className="admin-sala-crt-scanlines" />
                          <div className="admin-sala-crt-hover-overlay">
                            <span>JOGAR NO GABINETE ↗</span>
                          </div>
                        </div>
                      </a>
                      <div className="admin-sala-crt-rodape">
                        <span>{sala.maquina ? sala.maquina.toUpperCase() : "RETRO"} · {horaCurta(sala.ecra_em)}</span>
                        {sala.pausado ? <span className="admin-sala-badge-pausa">PAUSADO</span> : null}
                      </div>
                    </div>

                    {/* Telemetria Tática e Botões Primários */}
                    <div className="admin-sala-telemetria">
                      <div className="admin-sala-stats-grid">
                        <div className="admin-sala-stat-card">
                          <span className="admin-sala-stat-lbl">MÁQUINA</span>
                          <span className="admin-sala-stat-val ouro">{sala.maquina ? sala.maquina.toUpperCase() : "SNES / GBA / N64 / PS1"}</span>
                        </div>
                        <div className="admin-sala-stat-card">
                          <span className="admin-sala-stat-lbl">ESTADO</span>
                          <span className={"admin-sala-stat-val " + (salaAberta ? "verde" : "cinza")}>
                            {salaAberta ? (sala.pausado ? "PAUSA" : "EMULAÇÃO ATIVA") : "EM REPOUSO"}
                          </span>
                        </div>
                        <div className="admin-sala-stat-card">
                          <span className="admin-sala-stat-lbl">CARTUCHO</span>
                          <span className="admin-sala-stat-val ciano" title={sala.rom ?? "Nenhum"}>
                            {sala.rom ? sala.rom.replace(/\.(nes|sfc|smc|gba|gb|gbc|z64|n64|v64|iso|chd|cue|pbp|bin)$/i, "") : "Nenhum"}
                          </span>
                        </div>
                        <div className="admin-sala-stat-card">
                          <span className="admin-sala-stat-lbl">COLEÇÃO</span>
                          <span className="admin-sala-stat-val">{salaContagem.snes} SNES · {salaContagem.gba} GBA · {salaContagem.n64} N64 · {salaContagem.ps1} PS1</span>
                        </div>
                      </div>

                      {/* Botões de Ação Primária */}
                      <div className="admin-sala-acoes-primarias">
                        <a
                          className="admin-sala-btn-jogar"
                          href="#/arcade"
                          title="Abre o gabinete arcade na consola (#/arcade)"
                        >
                          🕹️ JOGAR NA CONSOLA
                        </a>
                        <button
                          type="button"
                          className="admin-sala-btn-secundario"
                          onClick={() => void alternarPausaSala()}
                          disabled={!salaAberta || ocupadoSala}
                          title="Pausa ou retoma a emulação"
                        >
                          {sala.pausado ? "▶ Retomar" : "⏸ Pausar"}
                        </button>
                        <button
                          type="button"
                          className="admin-sala-btn-icon"
                          onClick={() => void actualizarSala()}
                          title="Atualizar telemetria do relé"
                        >
                          ↻
                        </button>
                      </div>

                      {/* Links Técnicos / Diagnóstico */}
                      <div className="admin-sala-links-diag">
                        <a
                          href={`${URL_SALA}/corpo.html`}
                          target="_blank"
                          rel="noreferrer"
                          className="admin-sala-link-diag"
                          title="Abre a janela do corpo emulador"
                        >
                          Janela Corpo ↗
                        </a>
                        <span className="divisoria">•</span>
                        <a
                          href={`${URL_SALA}/`}
                          target="_blank"
                          rel="noreferrer"
                          className="admin-sala-link-diag"
                          title="Estado do relé :7801"
                        >
                          Relé :7801 ↗
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Fita de Cartuchos com Design de Chips Modernos */}
                  <div className="admin-sala-roms-dock">
                    <span className="admin-sala-roms-rotulo">CARTUCHOS DISPONÍVEIS:</span>
                    <div className="admin-sala-roms-chips">
                      {[
                        ...(romsSala?.snes ?? []),
                        ...(romsSala?.gba ?? []),
                        ...(romsSala?.n64 ?? []),
                        ...(romsSala?.ps1 ?? []),
                      ].slice(0, 8).map((r) => (
                        <span
                          className="admin-sala-rom-chip"
                          key={r.nome}
                          title={`${r.nome} · ${tamanhoLegivel(r.bytes)}`}
                        >
                          {r.nome.replace(/\.(nes|sfc|smc|gba|gb|gbc|z64|n64|v64|iso|chd|cue|pbp|bin)$/i, "")}
                        </span>
                      ))}
                      {salaContagem.total > 8 ? (
                        <span className="admin-sala-rom-chip mais">+{salaContagem.total - 8}</span>
                      ) : null}
                    </div>
                  </div>

                  {feedbackSala ? <div className="admin-acao-feedback">{feedbackSala}</div> : null}
                </div>
              )}
            </Secao>

            <Secao
              id="modulos"
              titulo="MÓDULOS"
              contagem={MODULOS.length}
              aberta={abertas.modulos}
              onToggle={() => alternar("modulos")}
              classeExtra="admin-secao-modulos"
            >
              <div className="admin-modulos-lista">
                {MODULOS.map((m) => {
                  const ehAtendimento = m.nome === "Atendimento"
                  const ehAparencia = m.nome === "Aparência & Tema"
                  const ehSala = m.nome === "Sala das Máquinas"
                  const ehGaleria = m.nome === "Galeria & Cofre Soberano"
                  const ehForja = m.nome === "Central da Forja & Builds"
                  const nota =
                    ehAtendimento && atendimento
                      ? `${atendimento.abertos} em aberto - ${atendimento.vencidos} vencidos - ${atendimento.sessoes_hoje} hoje${
                          atendimento.mercurio_urgentes
                            ? ` · ${atendimento.mercurio_urgentes} urgente${atendimento.mercurio_urgentes > 1 ? "s" : ""} Mercúrio`
                            : ""
                        }`
                      : ehSala && sala
                        ? salaAberta
                          ? `${sala.maquina ? sala.maquina.toUpperCase() : "sem máquina"} · ${sala.rom ?? "sem cartucho"}`
                          : "relé vivo · sem corpo ligado"
                        : ehGaleria && mao
                          ? `${mao.gaveta.pendentes} itens no cofre · SSD ${(mao.disco.total_gb - mao.disco.livre_gb).toFixed(1)}GB usados`
                          : ehForja && mao
                            ? `Staging ativo em ${mao.host} (${mao.tailscale_ip}) · Builds sandboxed`
                            : m.nota
                  const estado = ehAtendimento
                    ? atendimento
                      ? "VIVO"
                      : "ABRIR"
                    : ehSala
                      ? salaAberta
                        ? "VIVO"
                        : sala
                          ? "FECHADA"
                          : "SEM RELÉ"
                      : (ehGaleria || ehForja) && mao
                        ? "VIVO"
                        : m.estado
                  const ehAtivo = estado === "VIVO"
                  return (
                    <article key={m.nome} className="admin-modulo-card">
                      <div className="admin-modulo-esq">
                        <div className="admin-modulo-topo">
                          <span className="admin-modulo-nome">{m.nome}</span>
                          {ehAtivo ? (
                            <span className="admin-modulo-status-pill vivo">● VIVO</span>
                          ) : estado === "POR CONSTRUIR" ? (
                            <span className="admin-modulo-status-pill pendente">EM BREVE</span>
                          ) : null}
                        </div>
                        <span className={"admin-modulo-nota" + (m.mono ? " mono" : "")}>
                          {nota}
                        </span>
                      </div>
                      <div className="admin-modulo-dir">
                        {m.href ? (
                          <a
                            className="admin-modulo-btn-acao"
                            href={m.href}
                            target={m.alvo}
                            onClick={
                              ehAparencia
                                ? (e) => {
                                    e.preventDefault()
                                    setModalAparenciaAberta(true)
                                  }
                                : m.aoClicar
                            }
                          >
                            {ehAparencia ? "Configurar ⚙" : "Abrir ↗"}
                          </a>
                        ) : null}
                        {m.temToggle ? (
                          <span
                            className="admin-switch-visual"
                            title="Modulo do atendimento no hub"
                            aria-hidden="true"
                          >
                            <span className="admin-switch-knob" />
                          </span>
                        ) : null}
                      </div>
                    </article>
                  )
                })}
              </div>
            </Secao>

          </div>
        </div>

        {/* ── 4. COMANDOS & AUDITORIA (LARGURA TOTAL) ────────────────────── */}
        <Secao
          id="comandos"
          titulo="COMANDOS"
          contagem={comandosBrutos.length}
          aberta={abertas.comandos}
          onToggle={() => alternar("comandos")}
        >
          <div className="admin-cmd-toolbar">
            <div className="admin-cmd-filtros">
              <button
                type="button"
                className={"filtro-pill todos" + (filtro === "todos" ? " ativo" : "")}
                onClick={() => setFiltro("todos")}
              >
                TODOS
              </button>
              <button
                type="button"
                className={"filtro-pill sucessos" + (filtro === "sucessos" ? " ativo" : "")}
                onClick={() => setFiltro("sucessos")}
              >
                SUCESSOS
              </button>
              <button
                type="button"
                className={"filtro-pill erros" + (filtro === "erros" ? " ativo" : "")}
                onClick={() => setFiltro("erros")}
              >
                ERROS
              </button>
              <button
                type="button"
                className={"filtro-pill shell" + (filtro === "shell" ? " ativo" : "")}
                onClick={() => setFiltro("shell")}
              >
                SHELL
              </button>
            </div>

            <div className="admin-cmd-controles">
              <input
                type="search"
                className="admin-cmd-busca"
                placeholder="Buscar..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
              <button
                type="button"
                className="admin-btn-util"
                onClick={aoAlternarExpandirTodos}
                title="Expandir ou recolher todos os blocos de saída"
              >
                ↔ Expandir/Recolher
              </button>
              <button
                type="button"
                className="admin-btn-util"
                onClick={aoCopiarLog}
                title="Copiar os comandos visíveis para a área de transferência"
              >
                {copiado ? "✓ Copiado" : "📋 Copiar Log"}
              </button>
            </div>
          </div>

          {!auditoria ? (
            <p className="admin-vazio">                  hub offline…</p>
          ) : comandosFiltrados.length === 0 ? (
            <p className="admin-vazio">
              nenhum comando corresponde ao filtro atual.
            </p>
          ) : (
            <div className="admin-cmd-containers">
              {cmdDestaque && (
                <ul className="admin-cmd-lista-destaque">
                  {renderizarCardComando(
                    cmdDestaque,
                    `${cmdDestaque.ts}-destaque`,
                    true,
                  )}
                </ul>
              )}
              {cmdsRestantes.length > 0 && (
                <ul className="admin-cmd-grade-2col">
                  {cmdsRestantes.map((c, i) =>
                    renderizarCardComando(c, `${c.ts}-${i}`, false),
                  )}
                </ul>
              )}
            </div>
          )}
        </Secao>
      </main>

      <ModalAparencia
        aberto={modalAparenciaAberta}
        aoFechar={() => setModalAparenciaAberta(false)}
      />
    </div>
  )
}
