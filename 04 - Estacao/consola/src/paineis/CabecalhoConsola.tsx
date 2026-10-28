// ───────────────────────────────────────────────────────────────────────────
//  CABEÇALHO E SELETOR DE MOTOR DA CONSOLA
//
//  Design Alinhado ao Sistema Cyber-Gótico e ao Subsistema de Aparência:
//  - Ícones vetoriais inline (SVG) substituindo emojis nativos do SO
//  - Isolamento granular de re-renders de alta frequência (Visão / FPS 3D)
//  - Adaptação dinâmica às variáveis do tema (:root, ModuloAparencia)
//  - Selo vivo de Evolução da Raven (Lucidez + Afinidade) com link para #/raven
//  - Barramento sensorial e de comando estável sem saltos de layout
// ───────────────────────────────────────────────────────────────────────────

import { memo, useEffect, useRef, useState } from "react"
import { usarLoja } from "../estado/loja"
import {
  lerProvider,
  definirProvider,
  type EstadoProvider,
} from "../canais/hub"
import { AudioRaven, PERFIS_VOZ, type PerfilVoz } from "../canais/audio"
import { avatarCtl, GESTOS_PROCEDURAIS } from "../cara/avatar/avatarCtl"
import { carregarCatalogoAnims } from "../cara/avatar/vrmaCatalogo"
import { VisaoRaven } from "../canais/visao"
import { EscutaRaven } from "../canais/escuta"
import { documentoVisivel } from "../lib/visibilidade"
import { WaveformHeader } from "./WaveformHeader"
import { usarAbaAtiva } from "./hooksSessao"

// ── Micro-Ícones Vetoriais Inline ───────────────────────────────────────────

function IconeMicrofone({ className }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
    </svg>
  )
}

function IconeOlho({ className }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function IconeEspelho({ className }: { className?: string }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polyline points="16 3 21 8 16 13" />
      <line x1="21" x2="9" y1="8" y2="8" />
      <polyline points="8 21 3 16 8 11" />
      <line x1="3" x2="15" y1="16" y2="16" />
    </svg>
  )
}

function IconeVoz({ ativa, className }: { ativa: boolean; className?: string }) {
  if (!ativa) {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <line x1="1" x2="23" y1="1" y2="23" />
        <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
        <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23" />
        <line x1="12" x2="12" y1="19" y2="22" />
      </svg>
    )
  }
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  )
}

function IconeTomVoz({ className }: { className?: string }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  )
}

function IconeMais({ className }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="19" cy="12" r="1.5" />
      <circle cx="5" cy="12" r="1.5" />
    </svg>
  )
}

// ── Cluster Isolado de Visão Computacional ───────────────────────────────────
// Isola dadosVisao de alta frequência de polling para não forçar re-render na barra.

const ControleVisao = memo(function ControleVisao() {
  const visaoAtiva = usarLoja((s) => s.visaoAtiva)
  const definirVisaoAtiva = usarLoja((s) => s.definirVisaoAtiva)
  const dadosVisao = usarLoja((s) => s.dadosVisao)
  const [inversaoVisaoX, setInversaoVisaoX] = useState<boolean>(() => VisaoRaven.inverterX)

  const alternarVisao = async () => {
    const nv = await VisaoRaven.alternar()
    definirVisaoAtiva(nv)
  }

  const alternarEspelho = () => {
    const novo = VisaoRaven.alternarInversaoX()
    setInversaoVisaoX(novo)
  }

  const formatarGesto = (gesto?: string) => {
    if (!gesto || gesto === "nenhum") return null
    if (gesto === "palma_erguida") return "✋ pare"
    if (gesto === "positivo") return "👍"
    if (gesto === "vitoria") return "✌"
    if (gesto === "pensativo") return "🤔"
    return "👉"
  }

  const tooltipVisao = visaoAtiva
    ? `Visão Ativa${dadosVisao?.detectado ? ` · ${dadosVisao.nome || (dadosVisao.conhecido ? "Marcus" : "Presente")} (${dadosVisao.expressao || "neutro"})` : " · Sem rosto à vista"}`
    : "Alternar Visão Computacional"

  return (
    <div className="cabecalho-cluster-visao">
      <button
        type="button"
        className={"btn-hud btn-hud-visao " + (visaoAtiva ? "ativo" : "")}
        onClick={alternarVisao}
        title={tooltipVisao}
        aria-label={visaoAtiva ? "Desligar visão" : "Ligar visão"}
        aria-pressed={visaoAtiva}
      >
        <IconeOlho />
        {visaoAtiva && dadosVisao?.detectado ? (
          <span
            className={
              "badge-visao-telemetria " +
              (dadosVisao.conhecido ? "conhecido" : "presente")
            }
          >
            <span className="ponto-vivo" aria-hidden="true" />
            <span className="visao-nome">
              {dadosVisao.nome || (dadosVisao.conhecido ? "Marcus" : "Rosto")}
            </span>
            {dadosVisao.expressao ? (
              <span className="visao-expressao">· {dadosVisao.expressao}</span>
            ) : null}
            {dadosVisao.gesto && dadosVisao.gesto !== "nenhum" ? (
              <span className="visao-gesto">{formatarGesto(dadosVisao.gesto)}</span>
            ) : null}
          </span>
        ) : null}
      </button>

      {visaoAtiva && (
        <button
          type="button"
          className="btn-hud btn-visao-espelho"
          onClick={alternarEspelho}
          title={
            inversaoVisaoX
              ? "Eixo Horizontal: Modo Espelho ativo (clique para alternar para Direto)"
              : "Eixo Horizontal: Modo Direto ativo (clique para alternar para Espelho)"
          }
          aria-label={inversaoVisaoX ? "Alternar para modo direto" : "Alternar para modo espelho"}
        >
          <IconeEspelho />
          <span className="espelho-rotulo">{inversaoVisaoX ? "Espelho" : "Direto"}</span>
        </button>
      )}
    </div>
  )
})

// ── Componente Principal do Cabeçalho ────────────────────────────────────────

export const Cabecalho = memo(function Cabecalho() {
  const ligado = usarLoja((s) => s.ligado)
  const falasCount = usarLoja((s) => s.falas.length)
  const fioContagem = usarLoja((s) => s.fioContagem)
  const modoVisual = usarLoja((s) => s.modoVisual)
  const definirModoVisual = usarLoja((s) => s.definirModoVisual)
  const vozAtiva = usarLoja((s) => s.vozAtiva)
  const definirVozAtiva = usarLoja((s) => s.definirVozAtiva)
  const sonsAtivos = usarLoja((s) => s.sonsAtivos)
  const alternarSonsAtivos = usarLoja((s) => s.alternarSonsAtivos)
  const escutaAtiva = usarLoja((s) => s.escutaAtiva)
  const definirEscutaAtiva = usarLoja((s) => s.definirEscutaAtiva)
  const vozInterrompida = usarLoja((s) => s.vozInterrompida)
  const debugAberto = usarLoja((s) => s.debugAberto)
  const definirDebugAberto = usarLoja((s) => s.definirDebugAberto)
  const soChat = usarLoja((s) => s.soChat)
  const definirSoChat = usarLoja((s) => s.definirSoChat)
  const corpoAtivo = usarLoja((s) => s.corpoAtivo)
  const definirCorpoAtivo = usarLoja((s) => s.definirCorpoAtivo)
  const controlesAvatar = usarLoja((s) => s.controlesAvatar)
  const definirControlesAvatar = usarLoja((s) => s.definirControlesAvatar)
  const gestosDisponiveis = usarLoja((s) => s.gestosDisponiveis)
  const telemetriaGestos = usarLoja((s) => s.telemetriaGestos)
  const evolucaoEstacao = usarLoja((s) => s.evolucaoEstacao)

  const [maisAberto, setMaisAberto] = useState(false)
  const maisRef = useRef<HTMLDivElement | null>(null)
  const [perfilVoz, setPerfilVoz] = useState<PerfilVoz>(() => AudioRaven.perfilVoz)

  useEffect(() => {
    if (!maisAberto) return
    const aoClicarFora = (ev: MouseEvent) => {
      if (maisRef.current && !maisRef.current.contains(ev.target as Node)) {
        setMaisAberto(false)
      }
    }
    const aoTeclar = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setMaisAberto(false)
    }
    window.addEventListener("mousedown", aoClicarFora)
    window.addEventListener("keydown", aoTeclar)
    return () => {
      window.removeEventListener("mousedown", aoClicarFora)
      window.removeEventListener("keydown", aoTeclar)
    }
  }, [maisAberto])

  useEffect(() => {
    AudioRaven.somContextualAtivo = sonsAtivos
  }, [sonsAtivos])

  const alternarVoz = () => {
    const nv = AudioRaven.alternarVoz()
    definirVozAtiva(nv)
  }

  const alternarEscuta = async () => {
    const ne = await EscutaRaven.alternar()
    definirEscutaAtiva(ne)
  }

  return (
    <header className="cabecalho painel">
      {/* ── 1. IDENTIDADE & ESTADO ────────────────────────────────────────── */}
      <div className="cabecalho-identidade">
        <span className="marca">RAVEN</span>
        <span className="item cabecalho-estado" title="estado da ligação ao hub">
          <span className={"ponto " + (ligado ? "on" : "off")} aria-hidden="true" />{" "}
          hub <b>{ligado ? "online" : "offline"}</b>
        </span>
        <span
          className="item cabecalho-falas"
          title="mensagens da conversa à vista (lidas da fonte)"
        >
          falas <b>{fioContagem ?? (falasCount || "—")}</b>
        </span>
        {evolucaoEstacao ? (
          <a
            href="#/raven"
            className="item selo-evolucao-header"
            title={`Evolução Soberana da Raven — Lucidez Nível ${evolucaoEstacao.lucidez} · Afinidade ${evolucaoEstacao.afinidade}% · ${evolucaoEstacao.marcos} marcos`}
          >
            ✦ nv.<b>{evolucaoEstacao.lucidez}</b> · <b>{evolucaoEstacao.afinidade}%</b>
          </a>
        ) : null}
      </div>

      {/* ── 2. NÚCLEO COGNITIVO / MODELOS ─────────────────────────────────── */}
      <div className="capsulas-centro">
        <SeletorProvider />
      </div>

      {/* ── 3. BARRAMENTO SENSORIAL & COMANDOS ────────────────────────────── */}
      <div className="cabecalho-controles">
        {/* Cluster de Percepção: Escuta (Microfone) & Visão */}
        <button
          type="button"
          className={
            "btn-hud btn-hud-escuta " +
            (escutaAtiva ? "ativo escutando" : "") +
            (vozInterrompida ? " interrompeu" : "")
          }
          onClick={alternarEscuta}
          title="Alternar Escuta / Microfone (Tecla M)"
          aria-label={escutaAtiva ? "Desligar escuta" : "Ligar escuta"}
          aria-pressed={escutaAtiva}
        >
          <IconeMicrofone />
        </button>

        <ControleVisao />

        {/* Cluster Vocal: Visualizador Senoidal, TTS e Perfil Tonal */}
        <div className="header-waveform-slot" title="Fluxo de Frequência Vocal" aria-hidden="true">
          <WaveformHeader />
        </div>

        <button
          type="button"
          className={"btn-hud btn-hud-voz " + (vozAtiva ? "ativo" : "")}
          onClick={alternarVoz}
          title="Alternar Voz Dora (Tecla V)"
          aria-label={vozAtiva ? "Desligar voz" : "Ligar voz"}
          aria-pressed={vozAtiva}
        >
          <IconeVoz ativa={vozAtiva} />
        </button>

        <button
          type="button"
          className={
            "btn-hud btn-voz-perfil " +
            (perfilVoz.id !== PERFIS_VOZ[0].id ? "ativo" : "")
          }
          onClick={() => setPerfilVoz(AudioRaven.ciclarPerfilVoz())}
          title={`Voz: ${perfilVoz.nome} — clique para trocar`}
          aria-label={`Voz ${perfilVoz.nome}. Trocar voz`}
        >
          <IconeTomVoz />
          <span className="voz-perfil-nome">{perfilVoz.nome}</span>
        </button>

        {/* Menu Expandido de Controlos */}
        <div className="cabecalho-mais-wrap" ref={maisRef}>
          <button
            type="button"
            className={"btn-hud btn-mais " + (maisAberto ? "ativo" : "")}
            onClick={() => {
              const prox = !maisAberto
              setMaisAberto(prox)
              if (prox) void carregarCatalogoAnims()
            }}
            title="Mais controlos"
            aria-label="Mais controlos"
            aria-haspopup="menu"
            aria-expanded={maisAberto}
          >
            <IconeMais />
          </button>
          {maisAberto ? (
            <div className="cabecalho-mais-pop" role="menu">
              <button
                type="button"
                role="menuitem"
                className={debugAberto ? "ativo" : ""}
                onClick={() => {
                  definirDebugAberto(!debugAberto)
                  setMaisAberto(false)
                }}
              >
                <span>Depuração / FACS</span>
                <span className="atalho">D</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={soChat ? "ativo" : ""}
                onClick={() => {
                  definirSoChat(!soChat)
                  setMaisAberto(false)
                }}
              >
                <span>{soChat ? "Mostrar estação" : "Só diálogo"}</span>
                <span className="atalho">💬</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={corpoAtivo ? "ativo" : ""}
                onClick={() => {
                  definirCorpoAtivo(!corpoAtivo)
                  setMaisAberto(false)
                }}
              >
                <span>{corpoAtivo ? "Esconder corpo" : "Mostrar corpo"}</span>
                <span className="atalho">ON/OFF</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={controlesAvatar ? "ativo" : ""}
                onClick={() => {
                  definirControlesAvatar(!controlesAvatar)
                  setMaisAberto(false)
                }}
              >
                <span>{controlesAvatar ? "Esconder controlos" : "Mostrar controlos"}</span>
                <span className="atalho">avatar</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  definirModoVisual(modoVisual === "3d" ? "2d" : "3d")
                  setMaisAberto(false)
                }}
              >
                <span>Renderizador</span>
                <span className="atalho">{modoVisual.toUpperCase()}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={sonsAtivos ? "ativo" : ""}
                onClick={() => {
                  alternarSonsAtivos()
                  setMaisAberto(false)
                }}
                title="Sons contextuais do estado e [SOUND:x] (não afeta a voz)"
              >
                <span>Sons</span>
                <span className="atalho">{sonsAtivos ? "ON" : "OFF"}</span>
              </button>

              <div
                className="cabecalho-mais-secao"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
                aria-hidden="true"
              >
                <span>Gestos</span>
                <a
                  href="#/studio"
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: "var(--ouro)",
                    fontSize: "10.5px",
                    textDecoration: "none",
                    fontWeight: 600,
                    letterSpacing: "0.5px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "3px",
                  }}
                  title="Abrir o Raven Pose Studio para curadoria e edição"
                >
                  Studio ↗
                </a>
              </div>
              <div className="cabecalho-mais-gestos">
                {gestosDisponiveis.map((gesto) => {
                  const ehProcedural = (GESTOS_PROCEDURAIS as readonly string[]).includes(gesto)
                  const tel = telemetriaGestos[gesto]
                  const maestria = tel?.maestria ?? 1
                  const usos = tel?.usos ?? 0
                  const badge =
                    maestria === 4 ? "👑" : maestria === 3 ? "🔥" : maestria === 2 ? "⚡" : "🌱"
                  return (
                    <button
                      key={gesto}
                      type="button"
                      role="menuitem"
                      title={`Tocar o gesto ${gesto} (Maestria: Nível ${maestria} · ${usos} usos)${ehProcedural ? " [procedural]" : ""}`}
                      onClick={() => {
                        const s = usarLoja.getState()
                        if (s.cameraModo === "close") s.definirCameraModo("torso")
                        avatarCtl.tocar(gesto)
                        setMaisAberto(false)
                      }}
                    >
                      <span style={{ marginRight: "5px", fontSize: "11px" }}>{badge}</span>
                      {gesto}
                      {usos > 0 ? (
                        <span style={{ opacity: 0.6, fontSize: "10px", marginLeft: "4px" }}>
                          ({usos})
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  )
})

// ── Seletor Integrado de Provider & Modelo ───────────────────────────────────

function SeletorProvider() {
  const [estado, setEstado] = useState<EstadoProvider | null>(null)
  const [escolha, setEscolha] = useState<{ provider: string; modelo: string } | null>(null)
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean } | null>(null)
  const [aEnviar, setAEnviar] = useState(false)
  const abaAtiva = usarLoja((s) => s.abaAtiva)
  const aba = usarAbaAtiva()
  const definirModeloAba = usarLoja((s) => s.definirModeloAba)
  const modeloPorAba = usarLoja((s) => s.modeloPorAba)
  const definirModeloVisivel = usarLoja((s) => s.definirModeloVisivel)

  useEffect(() => {
    setEscolha(null)
  }, [abaAtiva])

  useEffect(() => {
    let vivo = true
    async function atualizar() {
      if (!documentoVisivel()) return
      const e = await lerProvider()
      if (vivo && e) setEstado(e)
    }
    atualizar()
    const t = setInterval(atualizar, 4000)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 4000)
    return () => clearTimeout(t)
  }, [aviso])

  const providers = estado?.providers ?? []
  const salvo = aba.id ? modeloPorAba[aba.id] ?? "" : ""
  const [provSalvo, modSalvo] = salvo.includes("/") ? salvo.split("/", 2) : ["", ""]
  const provValido = providers.some((p) => p.id === provSalvo) ? provSalvo : ""
  const providerAtual =
    escolha?.provider || provValido || estado?.provider || providers[0]?.id || ""
  const modelos = providers.find((p) => p.id === providerAtual)?.modelos ?? []
  const modValido = modelos.some((m) => m.id === modSalvo) ? modSalvo : ""
  const modeloAtual =
    escolha?.modelo || modValido || estado?.modelo || modelos[0]?.id || ""

  useEffect(() => {
    if (!providerAtual || !modeloAtual) return
    definirModeloVisivel(`${providerAtual}/${modeloAtual}`)
  }, [providerAtual, modeloAtual, definirModeloVisivel])

  useEffect(() => {
    if (!aba.id || !providerAtual || !modeloAtual) return
    if (modeloPorAba[aba.id]) return
    definirModeloAba(aba.id, `${providerAtual}/${modeloAtual}`)
  }, [aba.id, providerAtual, modeloAtual, modeloPorAba, definirModeloAba])

  if (!providers.length) {
    return (
      <div className="capsula-nucleo-motor">
        <span
          className="capsula-campo"
          title="o seletor acende quando o plugin do opencode publicar os providers"
        >
          <span className="capsula-rotulo">motor</span>
          <span className="capsula-vazio">à espera do sinal</span>
        </span>
      </div>
    )
  }

  const aplicar = async (provId: string, modId: string) => {
    if (!provId || !modId) return
    const alvo = `${provId}/${modId}`
    const anterior = aba.id ? modeloPorAba[aba.id] ?? "" : ""
    setEscolha({ provider: provId, modelo: modId })
    if (aba.id) definirModeloAba(aba.id, alvo)
    setAEnviar(true)
    try {
      const ok = await definirProvider(alvo, aba.id || abaAtiva)
      setAviso(ok ? { texto: "aplicado", erro: false } : { texto: "falhou", erro: true })
      if (!ok) {
        setEscolha(null)
        if (aba.id) definirModeloAba(aba.id, anterior)
      }
    } finally {
      setAEnviar(false)
    }
  }

  const trocarProvider = (provId: string) => {
    const novos = providers.find((p) => p.id === provId)?.modelos ?? []
    const modId = novos.some((m) => m.id === modeloAtual) ? modeloAtual : novos[0]?.id ?? ""
    aplicar(provId, modId)
  }

  return (
    <div className="capsula-nucleo-motor">
      <label className="capsula-campo" title="o provider (o motor do modelo)">
        <span className="capsula-rotulo">provider</span>
        <select
          className="capsula-select"
          value={providerAtual}
          onChange={(ev) => trocarProvider(ev.target.value)}
          disabled={aEnviar}
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name || p.id}
            </option>
          ))}
        </select>
      </label>

      <span className="capsula-divisor" aria-hidden="true" />

      <span className="capsula-campo" title="o modelo (clique para procurar)">
        <span className="capsula-rotulo">modelo</span>
        <SeletorModelo
          modelos={modelos}
          atual={modeloAtual}
          disabled={aEnviar}
          onEscolher={(id) => aplicar(providerAtual, id)}
        />
      </span>

      {estado?.omniroute && !estado.omniroute.viva && (
        <span
          className="capsula-aviso erro"
          title="o gateway OmniRoute (localhost:20128) está desligado — os modelos dele não aparecem"
        >
          OmniRoute off
        </span>
      )}

      {aviso && (
        <span className={"capsula-aviso" + (aviso.erro ? " erro" : "")}>{aviso.texto}</span>
      )}
    </div>
  )
}

function SeletorModelo({
  modelos,
  atual,
  disabled,
  onEscolher,
}: {
  modelos: { id: string; name: string }[]
  atual: string
  disabled: boolean
  onEscolher: (id: string) => void
}) {
  const [aberto, setAberto] = useState(false)
  const [busca, setBusca] = useState("")
  const caixaRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!aberto) return
    const aoClicarFora = (ev: MouseEvent) => {
      if (caixaRef.current && !caixaRef.current.contains(ev.target as Node)) setAberto(false)
    }
    const aoTeclar = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setAberto(false)
    }
    window.addEventListener("mousedown", aoClicarFora)
    window.addEventListener("keydown", aoTeclar)
    return () => {
      window.removeEventListener("mousedown", aoClicarFora)
      window.removeEventListener("keydown", aoTeclar)
    }
  }, [aberto])

  const q = busca.trim().toLowerCase()
  const filtrados = q
    ? modelos.filter(
        (m) => m.id.toLowerCase().includes(q) || (m.name || "").toLowerCase().includes(q),
      )
    : modelos
  const rotulo = atual ? modelos.find((m) => m.id === atual)?.name || atual : "—"

  return (
    <div className="combo" ref={caixaRef}>
      <button
        type="button"
        className="capsula-select combo-gatilho"
        onClick={() => setAberto((v) => !v)}
        disabled={disabled || modelos.length === 0}
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-label="Escolher modelo"
      >
        <span className="combo-rotulo">{rotulo}</span>
        <span className="combo-seta">▾</span>
      </button>
      {aberto && (
        <div className="combo-pop">
          <input
            className="combo-busca"
            autoFocus
            value={busca}
            onChange={(ev) => setBusca(ev.target.value)}
            placeholder="procurar modelo…"
            aria-label="Procurar modelo"
          />
          <div className="combo-lista">
            {filtrados.length === 0 ? (
              <div className="combo-vazio">nenhum</div>
            ) : (
              filtrados.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={"combo-item" + (m.id === atual ? " ativo" : "")}
                  onClick={() => {
                    onEscolher(m.id)
                    setAberto(false)
                    setBusca("")
                  }}
                >
                  <span className="combo-nome">{m.name || m.id}</span>
                  <span className="combo-id">{m.id}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
