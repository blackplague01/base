// ───────────────────────────────────────────────────────────────────────────
//  PAINEL DE DIÁLOGO DA CONSOLA (SubBarraChat · Chat · PillsAcoes · Vivo · Input)
//
//  Extraído de App.tsx na Frente 5 e evoluído com:
//  - Frente 1: Cache por aba (`fiosPorAba`), fila otimista (`pendentesPorAba`),
//    Skeleton Loading Cyber-Gótico, chaves estáveis `f.id` e `statsPorAba`.
//  - Frente 2: Menu de ações por mensagem (`📋 copiar`, `🗑 apagar`, `↩ reverter`),
//    barra de restauração de mensagens ocultas e cabeçalho de código Markdown.
//  - Frente 3: Streaming visual token-a-token (`falaParcial`) com cursor `▋`,
//    Smart Auto-Scroll com pílula `"↓ Ir para o fim"` e porta `🐦 raven` (`#/raven`).
// ───────────────────────────────────────────────────────────────────────────

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import remarkBreaks from "remark-breaks"
import { usarLoja, hora, type FioItem } from "../estado/loja"
import {
  falar,
  marcarViva,
  lerPergunta,
  lerPerguntaSessao,
  responderPergunta,
  governarEAguardar,
  ocultarMensagemSessao,
  restaurarMensagensSessao,
  type PedidoPendente,
} from "../canais/hub"
import { AudioRaven } from "../canais/audio"
import { documentoVisivel } from "../lib/visibilidade"
import { confirmar as confirmarDialogo } from "../lib/dialogo"
import {
  usarAbaAtiva,
  useFio,
  atualizarFioSessao,
  compacto,
  resolverModeloAba,
} from "./hooksSessao"

export const SubBarraChat = memo(function SubBarraChat() {
  const estado = usarLoja((s) => s.estado)
  const fonteEstado = usarLoja((s) => s.fonteEstado)
  const medida = usarLoja((s) => s.medida)
  const alvo = usarLoja((s) => s.alvo)
  const statsViva = usarLoja((s) => s.stats)
  const statsAba = usarLoja((s) => s.statsAba)
  const statsPorAba = usarLoja((s) => s.statsPorAba)
  const painelSessaoVisivel = usarLoja((s) => s.painelSessaoVisivel)
  const alternarPainelSessao = usarLoja((s) => s.alternarPainelSessaoVisivel)
  const aba = usarAbaAtiva()

  const statsCache = aba.id ? statsPorAba[aba.id] : undefined
  const stats =
    statsCache && statsCache.sessao === aba.id
      ? statsCache
      : statsAba && statsAba.sessao === aba.id
        ? statsAba
        : aba.viva
          ? statsViva
          : null

  const confianca = medida.confianca
  const fontes = medida.fontes.length ? medida.fontes.map((f) => f.fonte).join("+") : ""
  const temMedida = medida.fontes.length > 0
  const temTokens = Boolean(stats?.disponivel && (stats.tokens_in || stats.tokens_out))
  const sessaoCurta = aba.curto
  const mostraTokens = temTokens

  return (
    <div className="sub-barra-chat">
      <div className="sentiment-badge">
        Sentiment: <span className="sentiment-tag">{estado}</span>
        <span className="sentiment-fonte" title="de que mundo veio este estado">
          {fonteEstado}
        </span>
      </div>

      <div
        className="systematas-container"
        title={
          temMedida
            ? `confiança da medida · fontes: ${fontes}`
            : "sem medida — a barra só acende quando houver testemunhas"
        }
      >
        <span className="systematas-label">confiança</span>
        <div className="systematas-track">
          <div className="systematas-glow-bar" style={{ width: confianca + "%" }} />
        </div>
        <span className="stats-dim">{temMedida ? confianca + "%" : "sem medida"}</span>
      </div>

      <div className="chat-stats-badge">
        {sessaoCurta ? (
          <>
            sessão <span className="stats-dim">{sessaoCurta}</span>
          </>
        ) : null}
        {alvo ? (
          <>
            {sessaoCurta ? " | " : null}
            nó <span className="stats-dim">{alvo}</span>
          </>
        ) : null}
        {mostraTokens ? (
          <>
            {sessaoCurta || alvo ? " | " : null}
            tokens <b>{compacto(stats?.tokens_in)}</b>
            <span className="stats-dim">→</span>
            <b>{compacto(stats?.tokens_out)}</b>
          </>
        ) : null}
        <button
          type="button"
          className={"btn-toggle-sessao-subbarra" + (painelSessaoVisivel ? " ativo" : "")}
          onClick={alternarPainelSessao}
          title={painelSessaoVisivel ? "Ocultar detalhes da sessão" : "Exibir detalhes da sessão"}
        >
          <span style={{ fontSize: "11px", lineHeight: 1 }}>◫</span>
          <span>{painelSessaoVisivel ? "Ocultar Sessão" : "Sessão"}</span>
        </button>
      </div>
    </div>
  )
})

function limparTagsPalco(texto: string): string {
  return (texto ?? "")
    .replace(/\[\s*(?:STATE|ESTADO|ANIM|POSTURA|POSE|SOUND|SOM|GESTO|OLHAR)\s*:[^\]]*\]/gi, "")
    .trim()
}

function processarFalaItem(texto: string, quem: string) {
  if (quem !== "voce") {
    return {
      textoExibicao: limparTagsPalco(texto),
      badgeVisao: null,
      ehProativo: false,
      rotuloProativo: "",
    }
  }

  if (texto.startsWith("[evento visual proativo:")) {
    const match = texto.match(/\[evento visual proativo:\s*([^\]\.]+)/)
    const rotulo = match ? match[1].trim() : "Presença diante da Estação"
    return {
      textoExibicao: "",
      badgeVisao: null,
      ehProativo: true,
      rotuloProativo: rotulo,
    }
  }

  const matchVisao = texto.match(/^\[visão:\s*([^\]]+)\]\n?/)
  if (matchVisao) {
    const rawTag = matchVisao[1]
    const textoLimpo = texto.replace(/^\[visão:\s*([^\]]+)\]\n?/, "")
    const limpoTag = rawTag.replace(/\(score\s*[\d\.]+\)/gi, "").trim()
    const partes = limpoTag.split("·").map((p) => p.trim())
    const badgeCurto = partes.filter((p) => !p.startsWith("olhar:")).join(" · ")
    return {
      textoExibicao: textoLimpo,
      badgeVisao: badgeCurto,
      ehProativo: false,
      rotuloProativo: "",
    }
  }

  return { textoExibicao: texto, badgeVisao: null, ehProativo: false, rotuloProativo: "" }
}

function BlocoCodigoMarkdown(props: ComponentPropsWithoutRef<"code"> & { inline?: boolean }) {
  const { className, children, ...rest } = props
  const [copiado, setCopiado] = useState(false)
  const match = /language-([\w-]+)/.exec(className || "")
  const textoCodigo = String(children ?? "").replace(/\n$/, "")
  const ehBloco = Boolean(match) || textoCodigo.includes("\n")

  if (!ehBloco) {
    return (
      <code className={className} {...rest}>
        {children}
      </code>
    )
  }

  const linguagem = match?.[1] || "código"

  const copiarCodigo = () => {
    try {
      void navigator.clipboard.writeText(textoCodigo)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 1800)
    } catch {
      /* ambiente sem clipboard */
    }
  }

  return (
    <span className="codigo-bloco-wrap">
      <span className="codigo-bloco-header">
        <span className="codigo-bloco-lang">{linguagem}</span>
        <button
          type="button"
          className={"codigo-bloco-copiar" + (copiado ? " copiado" : "")}
          onClick={copiarCodigo}
          title="Copiar bloco de código"
        >
          {copiado ? "✓ copiado" : "📋 copiar"}
        </button>
      </span>
      <code className={className} {...rest}>
        {children}
      </code>
    </span>
  )
}

const COMPONENTES_MARKDOWN = {
  code: BlocoCodigoMarkdown,
}

type MensagemCardProps = {
  fala: FioItem
  chaveItem: string
  copiado: boolean
  podeApagar: boolean
  podeReverter: boolean
  revertendo: boolean
  onCopiar: (chave: string, texto: string) => void
  onApagar: (id: string) => void
  onReverter: (id: string) => void
}

const MensagemCard = memo(function MensagemCard({
  fala,
  chaveItem,
  copiado,
  podeApagar,
  podeReverter,
  revertendo,
  onCopiar,
  onApagar,
  onReverter,
}: MensagemCardProps) {
  const { textoExibicao, badgeVisao, ehProativo, rotuloProativo } = useMemo(
    () => processarFalaItem(fala.texto, fala.quem),
    [fala.texto, fala.quem],
  )

  if (ehProativo) {
    return (
      <div className="evento-presenca-divider">
        <span>⚡ {rotuloProativo}</span>
      </div>
    )
  }

  return (
    <div className={"fala " + fala.quem}>
      <div className="quem">
        <span className="quem-identidade">
          <span className="quem-autor">{fala.quem === "raven" ? "Raven" : "Você"}</span>
          {fala.estado ? <span className="fala-estado-chip">{fala.estado}</span> : null}
          <span className="fala-hora">{fala.hora}</span>
          {badgeVisao ? (
            <span
              className="fala-visao-tag"
              title="Percepção visual da Raven no momento da mensagem"
            >
              👁 {badgeVisao}
            </span>
          ) : null}
          {fala.modelo ? (
            <span className="fala-modelo" title={fala.modelo}>
              {fala.modelo.split("/").slice(-1)[0]}
            </span>
          ) : null}
        </span>

        <span className="fala-acoes">
          <button
            type="button"
            className={"fala-btn-acao" + (copiado ? " copiado" : "")}
            title="Copiar texto da mensagem"
            onClick={() => onCopiar(chaveItem, textoExibicao)}
          >
            {copiado ? "✓ copiado" : "📋 copiar"}
          </button>
          {podeApagar && fala.id ? (
            <button
              type="button"
              className="fala-btn-acao perigo"
              title="Apagar esta mensagem da vista da conversa"
              onClick={() => onApagar(fala.id!)}
            >
              🗑 apagar
            </button>
          ) : null}
          {podeReverter && fala.id ? (
            <button
              type="button"
              className="fala-reverter"
              title="reverter a conversa até aqui (o opencode volta a este turno)"
              disabled={revertendo}
              onClick={() => onReverter(fala.id!)}
            >
              {revertendo ? "a reverter…" : "↩ reverter"}
            </button>
          ) : null}
        </span>
      </div>
      <div className="texto-markdown">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkBreaks]}
          components={COMPONENTES_MARKDOWN}
        >
          {textoExibicao}
        </ReactMarkdown>
      </div>
    </div>
  )
})

export const Chat = memo(function Chat() {
  const locaisBrutos = usarLoja((s) => s.falas)
  const definirFioContagem = usarLoja((s) => s.definirFioContagem)
  const reg = usarLoja((s) => s.sessoes)
  const aba = usarAbaAtiva()
  // ==CADA CONVERSA VÊ A SUA GAVETA (28/10):== a cache do browser guardava todas
  // as falas numa só lista; ao continuar uma conversa, aparecia o que lá estava
  // de outras. Agora filtra-se pela marca `sessao` — e o que não tem marca fica
  // de fora, porque não se sabe de quem é. ==Melhor um vazio honesto do que uma
  // conversa emprestada.==
  const locais = useMemo(
    () => locaisBrutos.filter((f) => (f.sessao ?? "") === (aba.id ?? "")),
    [locaisBrutos, aba.id],
  )
  const fonte = useFio(aba.id)
  const carregandoFio = usarLoja((s) => (aba.id ? Boolean(s.carregandoFioPorAba[aba.id]) : false))
  const ocultasTotal = usarLoja((s) => (aba.id ? s.ocultasPorAba[aba.id] ?? 0 : 0))
  const removerMensagemFioAba = usarLoja((s) => s.removerMensagemFioAba)
  const falaParcial = usarLoja((s) => s.falaParcial)

  const fonteViva = Boolean(reg?.disponivel)
  const falas: FioItem[] = fonte.length > 0 || fonteViva ? fonte : locais

  useEffect(() => {
    definirFioContagem(falas.length)
  }, [falas.length, definirFioContagem])

  const [aReverter, setAReverter] = useState("")
  const [copiadoId, setCopiadoId] = useState("")
  const [aRestaurar, setARestaurar] = useState(false)
  const [longeDoFundo, setLongeDoFundo] = useState(false)
  const fim = useRef<HTMLDivElement>(null)
  const caixa = useRef<HTMLDivElement>(null)
  const pertoDoFundoRef = useRef(true)
  const abaAnteriorRef = useRef(aba.id)

  const verificarPosicaoScroll = useCallback(() => {
    const el = caixa.current
    if (!el) return
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight
    const perto = dist <= 140
    pertoDoFundoRef.current = perto
    setLongeDoFundo(!perto)
  }, [])

  const rolarParaOFim = useCallback((suave = true) => {
    const el = caixa.current
    if (!el) return
    const ultima = el.querySelector<HTMLElement>(".fala:last-of-type")
    if (ultima && ultima.offsetHeight > el.clientHeight - 24) {
      const topo =
        ultima.getBoundingClientRect().top -
        el.getBoundingClientRect().top +
        el.scrollTop -
        8
      el.scrollTo({ top: Math.max(0, topo), behavior: suave ? "smooth" : "auto" })
    } else if ( typeof fim.current?.scrollIntoView === "function") {
      fim.current.scrollIntoView({ behavior: suave ? "smooth" : "auto" })
    }
    pertoDoFundoRef.current = true
    setLongeDoFundo(false)
  }, [])

  // Smart Auto-Scroll: ao trocar de aba rola direto; em novas mensagens/streaming
  // só rola se o utilizador já estava perto do fundo.
  useEffect(() => {
    const trocouAba = abaAnteriorRef.current !== aba.id
    abaAnteriorRef.current = aba.id
    if (trocouAba) {
      rolarParaOFim(false)
      return
    }
    if (pertoDoFundoRef.current) {
      rolarParaOFim(true)
    }
  }, [aba.id, falas.length, falaParcial?.texto, rolarParaOFim])

  const reverter = useCallback(
    async (id?: string) => {
      if (!id || !aba.id) return
      const ok = await confirmarDialogo({
        titulo: "Reverter conversa",
        mensagem:
          "A conversa volta a este turno. As mensagens seguintes saem do fio (o histórico no opencode é que manda).",
        confirmar: "Reverter",
        perigo: true,
      })
      if (!ok) return
      setAReverter(id)
      await governarEAguardar("reverter", aba.id, { messageID: id })
      setAReverter("")
      await atualizarFioSessao(aba.id)
    },
    [aba.id],
  )

  const apagarMensagem = useCallback(
    async (id?: string) => {
      if (!id || !aba.id) return
      removerMensagemFioAba(aba.id, id)
      await ocultarMensagemSessao(aba.id, id)
    },
    [aba.id, removerMensagemFioAba],
  )

  async function restaurarOcultas() {
    if (!aba.id) return
    setARestaurar(true)
    await restaurarMensagensSessao(aba.id, "*")
    await atualizarFioSessao(aba.id)
    setARestaurar(false)
  }

  const copiarMensagem = useCallback((chave: string, texto: string) => {
    try {
      void navigator.clipboard.writeText(texto)
      setCopiadoId(chave)
      window.setTimeout(() => setCopiadoId((atual) => (atual === chave ? "" : atual)), 1800)
    } catch {
      /* ambiente sem clipboard */
    }
  }, [])

  // Verifica se há streaming parcial ativo para esta conversa e que ainda não
  // entrou como última fala oficial do fio.
  const ativo = usarLoja((s) => s.ativo)
  const processando = usarLoja((s) => s.processando)
  const ultimaFala = falas[falas.length - 1]
  const textoParcialLimpo = falaParcial?.texto ? limparTagsPalco(falaParcial.texto) : ""
  const textoUltimaLimpo =
    ultimaFala?.quem === "raven" ? limparTagsPalco(ultimaFala.texto) : ""
  const jaEstaNoFio =
    Boolean(textoParcialLimpo && textoUltimaLimpo) &&
    (textoUltimaLimpo === textoParcialLimpo ||
      textoUltimaLimpo.startsWith(textoParcialLimpo) ||
      textoParcialLimpo.startsWith(textoUltimaLimpo))
  const mostrarParcial = Boolean(
    textoParcialLimpo &&
      (ativo || processando) &&
      (!falaParcial?.sessao || falaParcial.sessao === aba.id || aba.viva) &&
      !jaEstaNoFio,
  )

  return (
    <div className="chat" ref={caixa} onScroll={verificarPosicaoScroll}>
      {ocultasTotal > 0 && aba.id ? (
        <div className="barra-ocultas">
          <span>
            {ocultasTotal} {ocultasTotal === 1 ? "mensagem oculta" : "mensagens ocultas"} nesta
            conversa
          </span>
          <button
            type="button"
            className="btn-restaurar-ocultas"
            disabled={aRestaurar}
            onClick={restaurarOcultas}
          >
            {aRestaurar ? "a restaurar…" : "restaurar"}
          </button>
        </div>
      ) : null}

      {falas.length === 0 && !mostrarParcial ? (
        carregandoFio ? (
          <div className="chat-skeleton" role="status" aria-label="A sincronizar fio da conversa">
            <div className="skeleton-balao voce" />
            <div className="skeleton-balao raven" />
            <div className="skeleton-balao raven curto" />
          </div>
        ) : (
          <div className="vazio">
            a conversa aparece aqui.
            <br />
            escreve abaixo — e a Raven responde de verdade.
          </div>
        )
      ) : (
        falas.map((f, i) => {
          const chaveItem = f.id || `${f.quem}-${f.hora}-${i}`
          return (
            <MensagemCard
              key={chaveItem}
              fala={f}
              chaveItem={chaveItem}
              copiado={copiadoId === chaveItem}
              podeApagar={Boolean(f.id && aba.id)}
              podeReverter={Boolean(f.id && fonte.length)}
              revertendo={aReverter === f.id}
              onCopiar={copiarMensagem}
              onApagar={apagarMensagem}
              onReverter={reverter}
            />
          )
        })
      )}

      {mostrarParcial && falaParcial ? (
        <div className="fala raven fala-streaming" aria-live="polite">
          <div className="quem">
            <span className="quem-identidade">
              <span className="quem-autor">Raven</span>
              {falaParcial.estado ? (
                <span className="fala-estado-chip">{falaParcial.estado}</span>
              ) : null}
              <span className="fala-hora">{falaParcial.hora}</span>
              <span className="fala-streaming-tag">a tecer…</span>
            </span>
          </div>
          <div className="texto-markdown">
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkBreaks]}
              components={COMPONENTES_MARKDOWN}
            >
              {falaParcial.texto}
            </ReactMarkdown>
            <span className="cursor-streaming" aria-hidden="true">
              ▋
            </span>
          </div>
        </div>
      ) : null}

      {longeDoFundo && falas.length > 0 ? (
        <button
          type="button"
          className="btn-scroll-fim"
          onClick={() => rolarParaOFim(true)}
          title="Voltar para a mensagem mais recente"
        >
          ↓ Ir para o fim
        </button>
      ) : null}

      <div ref={fim} />
    </div>
  )
})

export const PillsAcoes = memo(function PillsAcoes({
  onAcao,
}: {
  onAcao: (acao: string) => void
}) {
  const [aberto, setAberto] = useState(() => localStorage.getItem("consola_pills") !== "0")
  const alternar = () => {
    const n = !aberto
    setAberto(n)
    try {
      localStorage.setItem("consola_pills", n ? "1" : "0")
    } catch {
      /* sem persistência não é o fim do mundo */
    }
  }

  const acoes = [
    { label: "Resumir", prompt: "Resume o dia: o que mudou e o que ficou aberto." },
    {
      label: "Análise Emotiva",
      prompt: "Faça uma análise profunda do seu estado emocional e da minha presença.",
    },
    {
      label: "Gerar Resposta",
      prompt: "Prossiga a reflexão por conta própria, Raven. O que você vê no Vazio?",
    },
    {
      label: "Estado da Consola",
      prompt: "Lê o teu Estado da Consola e diz-me em que pé está a estação.",
    },
    { label: "Registar", prompt: "Regista no memorial o que aprendemos nesta sessão." },
  ]

  return (
    <div className="pills-acoes-linha">
      <button
        type="button"
        className={"pill-toggle" + (aberto ? " ativo" : "")}
        onClick={alternar}
        title={aberto ? "Ocultar as ações" : "Mostrar as ações"}
      >
        {aberto ? "▾" : "▸"} ações
      </button>
      {aberto &&
        acoes.map((a) => (
          <button key={a.label} type="button" className="pill-btn" onClick={() => onAcao(a.prompt)}>
            {a.label}
          </button>
        ))}
      <span className="espaco-pills" />
      <a
        className="pill-btn pill-admin pill-raven"
        href="#/raven"
        title="Abrir a Evolução da Raven — Lucidez, Afinidade, Habilidades e Marcos"
      >
        🐦 raven
      </a>
      <a
        className="pill-btn pill-admin"
        href="#/palacio"
        title="Abrir o Palácio — as notas e os axónios, ao clique"
      >
        🗺 palácio
      </a>
      <a
        className="pill-btn pill-admin pill-arcade"
        href="#/arcade"
        title="Abrir a Sala das Máquinas — Gabinete Arcade Retro (SNES, GBA, N64, PS1)"
      >
        🕹️ arcade
      </a>
      <a
        className="pill-btn pill-admin"
        href="#/admin"
        title="Abrir a Administração — MCP, módulos, rede"
      >
        ⚙ administração
      </a>
    </div>
  )
})

export const IndicadorVivo = memo(function IndicadorVivo() {
  const ativo = usarLoja((s) => s.ativo)
  const oQue = usarLoja((s) => s.oQueAtivo)
  const trabalhoDe = usarLoja((s) => s.trabalhoDe)
  const emFila = usarLoja((s) => s.emFila)
  const processando = usarLoja((s) => s.processando)
  const pensamento = usarLoja((s) => s.pensamento)
  const aba = usarAbaAtiva()

  const meu = processando || (ativo && (!trabalhoDe || trabalhoDe === aba.id))
  const alheio = ativo && !meu
  const aTrabalhar = meu || alheio

  const [, setTique] = useState(0)
  const inicio = useRef(0)
  useEffect(() => {
    if (!aTrabalhar) {
      inicio.current = 0
      return
    }
    if (!inicio.current) inicio.current = Date.now()
    const t = setInterval(() => setTique((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [aTrabalhar])

  if (!aTrabalhar) return null
  const seg = inicio.current ? Math.floor((Date.now() - inicio.current) / 1000) : 0
  const espera = meu && (oQue === "pergunta" || oQue === "permissao")
  const pensaAqui = meu && !espera && Boolean(pensamento)
  const base = alheio
    ? `a trabalhar noutra conversa${oQue ? " · " + oQue : ""}`
    : espera
      ? oQue === "permissao"
        ? "à espera da tua permissão"
        : "à espera da tua resposta — responde no cartão"
      : pensaAqui
        ? "a pensar"
        : oQue === "esperar"
          ? "à espera do modelo"
          : oQue === "a parar"
            ? "a parar…"
            : oQue
              ? `a trabalhar · ${oQue}`
              : "a processar…"
  const rotulo = emFila > 0 ? `${base} · ${emFila} em fila` : base
  return (
    <div
      className={"vivo" + (espera ? " espera" : "")}
      title={pensaAqui ? pensamento : rotulo}
    >
      <div className="vivo-barra" aria-hidden="true">
        <span />
      </div>
      <span className="vivo-texto">{rotulo}</span>
      <span className="vivo-seg">{seg}s</span>
      {pensaAqui ? (
        <span className="vivo-pensamento">💭 {pensamento.replace(/\s+/g, " ")}</span>
      ) : null}
    </div>
  )
})

export const CartaoPergunta = memo(function CartaoPergunta() {
  const [pedido, setPedido] = useState<PedidoPendente | null>(null)
  const [aEnviar, setAEnviar] = useState(false)
  const [escolhas, setEscolhas] = useState<Record<number, string>>({})
  const [enviado, setEnviado] = useState<{ id: string; ts: number } | null>(null)
  const [semEntrega, setSemEntrega] = useState(false)
  const idRef = useRef<string>("")
  const definirProcessando = usarLoja((s) => s.definirProcessando)
  const definirAtivo = usarLoja((s) => s.definirAtivo)
  const definirAbaAtiva = usarLoja((s) => s.definirAbaAtiva)
  const aba = usarAbaAtiva()

  useEffect(() => {
    let vivo = true
    async function atualizar() {
      if (!documentoVisivel()) return
      const daAba = aba.id ? await lerPerguntaSessao(aba.id) : null
      const p = daAba?.disponivel && daAba.id ? daAba : await lerPergunta()
      if (!vivo) return
      const id = p?.disponivel && p.id ? String(p.id) : ""
      if (id !== idRef.current) {
        idRef.current = id
        setEscolhas({})
        setEnviado(null)
      }
      setPedido(p)
    }
    atualizar()
    const t = setInterval(atualizar, 1500)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [aba.id])

  useEffect(() => {
    if (!enviado) {
      setSemEntrega(false)
      return
    }
    const t = setTimeout(() => setSemEntrega(true), 6000)
    return () => clearTimeout(t)
  }, [enviado])

  if (!pedido?.disponivel || !pedido.id) return null

  const sessaoDoPedido = String(pedido.sessao ?? "")
  if (sessaoDoPedido && aba.id && sessaoDoPedido !== aba.id) {
    return (
      <div className="cartao-pergunta cartao-pergunta-outra">
        <div className="cartao-pergunta-titulo">
          há uma espera noutra conversa
        </div>
        <div className="cartao-pergunta-corpo">
          {pedido.tipo === "pergunta" ? "uma pergunta" : "uma permissão"} em{" "}
          <span className="col-sessao-mono">{sessaoDoPedido.slice(0, 11)}</span> — a
          Raven está parada à espera.
        </div>
        <div className="cartao-pergunta-acoes">
          <button
            type="button"
            className="btn-pergunta"
            onClick={() => definirAbaAtiva(sessaoDoPedido)}
          >
            Ir para essa conversa
          </button>
        </div>
      </div>
    )
  }

  async function enviar(corpo: { resposta?: string; answers?: string[][] }) {
    if (!pedido?.id) return
    setAEnviar(true)
    const ok = await responderPergunta({
      id: pedido.id,
      tipo: pedido.tipo ?? "permissao",
      ...corpo,
    })
    if (ok) {
      setEnviado({ id: String(pedido.id), ts: Date.now() })
      definirProcessando(false)
      definirAtivo(false)
    }
    setAEnviar(false)
  }

  function escolher(i: number, label: string) {
    if (semEntrega) setSemEntrega(false)
    const novas = { ...escolhas, [i]: label }
    setEscolhas(novas)
    const perguntas = pedido?.perguntas ?? []
    if (perguntas.length > 0 && perguntas.every((_, k) => novas[k] !== undefined)) {
      void enviar({ answers: perguntas.map((_, k) => [novas[k] ?? ""]) })
    }
  }

  if (enviado && enviado.id === String(pedido.id) && !semEntrega) {
    return (
      <div className="cartao-pergunta cartao-pergunta-entregando" role="status">
        <div className="cartao-pergunta-topo">
          <span className="cartao-pergunta-tipo">
            {pedido.tipo === "pergunta" ? "❓ pergunta" : "🛡 permissão"}
          </span>
          {pedido.titulo ? (
            <span className="cartao-pergunta-titulo">{pedido.titulo}</span>
          ) : null}
        </div>
        <div className="cartao-pergunta-estado">resposta enviada · a entregar ao opencode…</div>
      </div>
    )
  }

  return (
    <div className="cartao-pergunta" role="alertdialog" aria-label="o opencode espera por ti">
      <div className="cartao-pergunta-topo">
        <span className="cartao-pergunta-tipo">
          {pedido.tipo === "pergunta" ? "❓ pergunta" : "🛡 permissão"}
        </span>
        {pedido.titulo ? (
          <span className="cartao-pergunta-titulo">{pedido.titulo}</span>
        ) : null}
      </div>

      {pedido.alvo ? (
        <div className="cartao-pergunta-alvo">
          <code>{pedido.alvo}</code>
        </div>
      ) : null}

      {semEntrega ? (
        <div className="cartao-pergunta-aviso">
          a resposta não foi entregue — o opencode continua à espera. Tenta de novo.
        </div>
      ) : null}

      {pedido.tipo !== "pergunta" && (pedido.opcoes?.length ?? 0) > 0 ? (
        <div className="cartao-pergunta-acoes">
          {pedido.opcoes!.map((o) => (
            <button
              key={o.valor}
              type="button"
              className={
                "btn-pergunta " +
                (o.valor === "reject" ? "recusar" : o.valor === "always" ? "sempre" : "")
              }
              disabled={aEnviar}
              title={o.descricao}
              onClick={() => enviar({ resposta: o.valor })}
            >
              {o.label}
            </button>
          ))}
        </div>
      ) : null}

      {pedido.tipo === "pergunta" && (pedido.perguntas?.length ?? 0) > 0 ? (
        <div className="cartao-pergunta-corpo">
          {pedido.perguntas!.map((q, i) => (
            <div key={i} className="cartao-pergunta-bloco">
              {q.header ? <div className="cartao-pergunta-header">{q.header}</div> : null}
              {q.question ? <div className="cartao-pergunta-texto">{q.question}</div> : null}
              <div className="cartao-pergunta-acoes">
                {(q.options ?? []).map((opt, j) => (
                  <button
                    key={j}
                    type="button"
                    className={
                      "btn-pergunta" + (escolhas[i] === opt.label ? " escolhida" : "")
                    }
                    disabled={aEnviar}
                    title={opt.description}
                    onClick={() => escolher(i, opt.label ?? "")}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
})

export const Input = memo(function Input() {
  const [rascunhos, setRascunhos] = useState<Record<string, string>>({})
  const [aParar, setAParar] = useState(false)
  const acrescentar = usarLoja((s) => s.acrescentar)
  const alvo = usarLoja((s) => s.alvo)
  const aba = usarAbaAtiva()
  const definirProcessando = usarLoja((s) => s.definirProcessando)
  const modeloPorAba = usarLoja((s) => s.modeloPorAba)
  const modeloVisivel = usarLoja((s) => s.modeloVisivel)
  const definirModeloAba = usarLoja((s) => s.definirModeloAba)
  const processandoPor = usarLoja((s) => s.processandoPor)
  const ativo = usarLoja((s) => s.ativo)
  const oQueAtivo = usarLoja((s) => s.oQueAtivo)
  const trabalhoDe = usarLoja((s) => s.trabalhoDe)
  const ficheiroRef = useRef<HTMLInputElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const chave = aba.id || "sem-sessao"
  const texto = rascunhos[chave] ?? ""
  const setTexto = (v: string) => setRascunhos((r) => ({ ...r, [chave]: v }))

  // Preenchimento de prompts pendentes despachados da Galeria Soberana ou outros módulos
  useEffect(() => {
    try {
      const pendente = sessionStorage.getItem("raven_chat_prompt_pendente")
      if (pendente) {
        sessionStorage.removeItem("raven_chat_prompt_pendente")
        setRascunhos((r) => ({ ...r, [chave]: pendente }))
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.focus()
          }
        }, 50)
      }
    } catch {}

    const aoReceberPrompt = (ev: Event) => {
      const custom = ev as CustomEvent<string>
      if (custom.detail) {
        setRascunhos((r) => ({ ...r, [chave]: custom.detail }))
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.focus()
          }
        }, 50)
      }
    }

    window.addEventListener("raven:preencher-chat", aoReceberPrompt)
    return () => window.removeEventListener("raven:preencher-chat", aoReceberPrompt)
  }, [chave])

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    const novaAltura = Math.min(Math.max(el.scrollHeight, 42), 240)
    el.style.height = `${novaAltura}px`
  }, [texto])

  const trabalhoAqui =
    ativo &&
    (!trabalhoDe || trabalhoDe === aba.id) &&
    oQueAtivo !== "pergunta" &&
    oQueAtivo !== "permissao"
  const ocupada = Boolean(processandoPor[chave]) || trabalhoAqui
  const aEsperar =
    ativo &&
    trabalhoDe === aba.id &&
    (oQueAtivo === "pergunta" || oQueAtivo === "permissao")
  const noutraConversa = ativo && Boolean(trabalhoDe) && trabalhoDe !== aba.id
  const podeParar = Boolean(aba.id) && ocupada && !aEsperar

  const enviar = async () => {
    const t = texto.trim()
    if (!t) return
    setTexto("")
    if (textareaRef.current) {
      textareaRef.current.style.height = "42px"
    }
    acrescentar({ quem: "voce", texto: t, hora: hora() }, aba.id)
    definirProcessando(true, chave)
    if (aba.id) void marcarViva(aba.id)
    const modelo = resolverModeloAba(aba.id, modeloPorAba, modeloVisivel, definirModeloAba)
    const interrompida = AudioRaven.interromper()
    await falar(
      t,
      alvo,
      aba.id,
      modelo,
      interrompida,
      interrompida ? AudioRaven.textoInterrompido() : "",
    )
  }

  const parar = async () => {
    if (!aba.id) return
    const alvoSes = aba.id
    setAParar(true)
    const r = await governarEAguardar("interromper", alvoSes, {}, 15000)
    if (r.ok !== true) {
      const fim = Date.now() + 15000
      while (Date.now() < fim) {
        const s = usarLoja.getState()
        if (!s.ativo || (s.trabalhoDe && s.trabalhoDe !== alvoSes)) break
        await new Promise((res) => setTimeout(res, 700))
      }
    }
    const agora = usarLoja.getState()
    const ainda =
      agora.ativo && (!agora.trabalhoDe || agora.trabalhoDe === alvoSes)
    if (r.ok === true || !ainda) definirProcessando(false, chave)
    setAParar(false)
  }

  const enviarImagem = async (ficheiro: File) => {
    const dados = await new Promise<string>((res) => {
      const fr = new FileReader()
      fr.onload = () => res(String(fr.result || ""))
      fr.readAsDataURL(ficheiro)
    })
    try {
      const r = await fetch("/api/imagem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: ficheiro.name, dados }),
      })
      if (!r.ok) return
      const j = (await r.json()) as { nome: string; caminho: string }
      acrescentar({ quem: "voce", texto: `![${j.nome}](/img/${j.nome})`, hora: hora() }, aba.id)
      definirProcessando(true, chave)
      const modelo = resolverModeloAba(aba.id, modeloPorAba, modeloVisivel, definirModeloAba)
      const interrompida = AudioRaven.interromper()
      await falar(
        `[imagem do Criador: ${j.caminho}]`,
        alvo,
        aba.id,
        modelo,
        interrompida,
        interrompida ? AudioRaven.textoInterrompido() : "",
      )
    } catch {
      /* uma imagem que falha não derruba a consola */
    }
  }

  const aoTeclar = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      enviar()
    }
    if (e.key === "Escape" && podeParar) {
      e.preventDefault()
      parar()
    }
  }

  return (
    <form
      className="input-linha"
      onSubmit={(e) => {
        e.preventDefault()
        enviar()
      }}
    >
      <textarea
        ref={textareaRef}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={aoTeclar}
        placeholder="Escreve à Raven… (Shift+Enter para nova linha)"
        title="Enter: envia · Shift+Enter: nova linha · Esc: para"
        rows={1}
        autoFocus
        aria-label="Mensagem para a Raven"
      />
      <button
        type="button"
        className="btn-img"
        title="Enviar imagem — fica no chat e eu leio-a"
        aria-label="Enviar imagem"
        onClick={() => ficheiroRef.current?.click()}
      >
        🖼
      </button>
      <input
        ref={ficheiroRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) enviarImagem(f)
          e.target.value = ""
        }}
      />
      <button
        type="button"
        className="btn-parar"
        title={
          aEsperar
            ? "esta conversa está à espera da tua resposta — responde no cartão"
            : noutraConversa
              ? "quem trabalha é outra conversa — abre a aba dela para a parar"
              : !podeParar
                ? "nada a correr nesta conversa"
                : `parar o trabalho desta conversa${aba.rotulo ? " (" + aba.rotulo + ")" : ""}`
        }
        disabled={!podeParar || aParar}
        onClick={parar}
        aria-label="Parar o trabalho desta conversa"
      >
        {aParar ? "…" : "⏹"}
      </button>
      <button type="submit" title="Enviar Mensagem (Enter)" aria-label="Enviar mensagem">
        →
      </button>
    </form>
  )
})
