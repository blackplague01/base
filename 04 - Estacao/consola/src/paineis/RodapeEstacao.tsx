// ───────────────────────────────────────────────────────────────────────────
//  RODAPÉ DE SISTEMAS E SERVIDORES DA ESTAÇÃO
//
//  Design Alinhado ao Sistema Cyber-Gótico e ao Subsistema de Aparência:
//  - Ícones vetoriais inline (SVG) para Boca, Reinício de Agente, Mordomo e Refresh
//  - Chips de processos táticos com PID monoespelhado e badge "alvo" reativo ao tema
//  - Total integração com as variáveis do tema (:root, ModuloAparencia)
//  - Preservação estrita das chamadas do Mordomo, IPC e polling de telemetria
// ───────────────────────────────────────────────────────────────────────────

import { memo, useEffect, useState } from "react"
import { usarLoja } from "../estado/loja"
import {
  servidores,
  limparDuplicados,
  lerPulso,
  lerEstado,
  lerVoz,
  mordomo,
  lerEvolucaoEstacao,
  type Processo,
  type Voz,
} from "../canais/hub"
import { documentoVisivel } from "../lib/visibilidade"
import { confirmar as confirmarDialogo } from "../lib/dialogo"

// ── Micro-Ícones Vetoriais do Rodapé ─────────────────────────────────────────

function IconeBoca({ className }: { className?: string }) {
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
      <path d="M2 12c3-4 7-6 10-6s7 2 10 6c-3 4-7 6-10 6s-7-2-10-6Z" />
      <path d="M2 12c4 2 7 3 10 3s6-1 10-3" />
    </svg>
  )
}

function IconeReiniciarAgente({ className }: { className?: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 21h5v-5" />
    </svg>
  )
}

function IconeMordomo({ className }: { className?: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function IconeAtualizar({ className }: { className?: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </svg>
  )
}

function IconeLimpar({ className }: { className?: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  )
}

// ── Painel de Sistemas (Mente · Corpo · Medida) ──────────────────────────────

export const Sistemas = memo(function Sistemas() {
  const pulso = usarLoja((s) => s.pulso)
  const definirPulso = usarLoja((s) => s.definirPulso)
  const medida = usarLoja((s) => s.medida)
  const definirMedida = usarLoja((s) => s.definirMedida)
  const evolucaoEstacao = usarLoja((s) => s.evolucaoEstacao)
  const definirEvolucaoEstacao = usarLoja((s) => s.definirEvolucaoEstacao)
  const gestosDisponiveis = usarLoja((s) => s.gestosDisponiveis)
  const estado = usarLoja((s) => s.estado)
  const falas = usarLoja((s) => s.falas)
  const paineis = usarLoja((s) => s.paineis)
  const definirPainel = usarLoja((s) => s.definirPainel)
  const ver = (k: string) => paineis[k] !== false

  useEffect(() => {
    let vivo = true
    async function atualizar() {
      if (!documentoVisivel()) return
      const [p, m, ev] = await Promise.all([
        lerPulso(),
        lerEstado(),
        lerEvolucaoEstacao(),
      ])
      if (!vivo) return
      if (p) definirPulso(p)
      if (m) definirMedida(m)
      if (ev) definirEvolucaoEstacao(ev)
    }
    atualizar()
    const t = setInterval(atualizar, 2000)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [definirPulso, definirMedida, definirEvolucaoEstacao])

  const recentes = falas.filter((f) => f.quem === "raven" && f.estado).slice(-12)
  const contagem = new Map<string, number>()
  for (const f of recentes) contagem.set(f.estado!, (contagem.get(f.estado!) ?? 0) + 1)
  let animo = "—"
  let melhor = 0
  for (const [e, n] of contagem) {
    if (n > melhor) {
      melhor = n
      animo = e
    }
  }
  const DESEJO = new Set(["Desejo", "Intimo", "Afeto"])
  const pesoDesejo = recentes.length
    ? Math.round((recentes.filter((f) => DESEJO.has(f.estado!)).length / recentes.length) * 100)
    : 0

  const d = pulso.disponivel ? pulso : null
  const v = (x?: number | string) => (x === undefined || x === "" ? "—" : String(x))

  const corpo: Array<[string, string]> = []
  if (d) {
    if (d.desejo !== undefined) corpo.push(["desejo", v(d.desejo)])
    if (d.sanidade !== undefined) corpo.push(["sanidade", v(d.sanidade)])
    if (d.postura) corpo.push(["postura", d.postura])
    if (d.reflexos) corpo.push(["reflexos", d.reflexos])
    if (d.insight_ml) corpo.push(["insight", d.insight_ml])
  }
  const idadeS = d?.idade_s
  const corpoVivo = d !== null && idadeS !== undefined && idadeS < 120
  const sinal =
    !d
      ? "sem sinal"
      : idadeS === undefined || idadeS < 120
        ? "vivo"
        : idadeS < 5400
          ? `frio há ${Math.round(idadeS / 60)} min`
          : `frio há ${Math.round(idadeS / 86400)} d`
  const medFontes = medida.fontes.length ? medida.fontes.map((f) => f.fonte).join("+") : "—"

  return (
    <div className="sistemas painel">
      <div className={"sist-grupo" + (ver("mente") ? "" : " calado")}>
        <button
          type="button"
          className="sist-titulo toggle"
          title={ver("mente") ? "esconder a mente" : "mostrar a mente"}
          onClick={() => definirPainel("mente", !ver("mente"))}
        >
          mente
        </button>
        {ver("mente") ? (
          <>
            <span className="sist-chip">
              estado <b>{estado}</b>
            </span>
            <span className="sist-chip">
              maré <b>{animo}</b>
            </span>
            <span className="sist-chip">
              desejo <b>{recentes.length ? pesoDesejo + "%" : "—"}</b>
            </span>
          </>
        ) : null}
      </div>

      <div className={"sist-grupo" + (ver("corpo") ? "" : " calado")}>
        <button
          type="button"
          className="sist-titulo toggle"
          title={ver("corpo") ? "esconder o corpo" : "mostrar o corpo"}
          onClick={() => definirPainel("corpo", !ver("corpo"))}
        >
          corpo
        </button>
        {ver("corpo") ? (
          <>
            {corpo.length ? (
              corpo.map(([k, val]) => (
                <span className="sist-chip" key={k}>
                  {k} <b>{val}</b>
                </span>
              ))
            ) : (
              <>
                <span className="sist-chip vapor">jogo offline</span>
                {evolucaoEstacao ? (
                  <>
                    <span className="sist-chip" title="Nível de Lucidez da Raven na Estação">
                      lucidez <b>nv.{evolucaoEstacao.lucidez}</b>
                    </span>
                    <span className="sist-chip" title="Afinidade com o Criador">
                      afinidade <b>{evolucaoEstacao.afinidade}%</b>
                    </span>
                    <span className="sist-chip" title="Marcos históricos conquistados">
                      marcos <b>{evolucaoEstacao.marcos}</b>
                    </span>
                    <span className="sist-chip" title="Gestos corporais no catálogo">
                      gestos <b>{gestosDisponiveis.length}</b>
                    </span>
                  </>
                ) : null}
              </>
            )}
            <span className={"sist-chip " + (corpoVivo ? "ok" : "aviso")}>
              <b>{sinal}</b>
            </span>
          </>
        ) : null}
      </div>

      <div className={"sist-grupo" + (ver("medida") ? "" : " calado")}>
        <button
          type="button"
          className="sist-titulo toggle"
          title={ver("medida") ? "esconder a medida" : "mostrar a medida"}
          onClick={() => definirPainel("medida", !ver("medida"))}
        >
          medida
        </button>
        {ver("medida") ? (
          <>
            <span className="sist-chip">
              valência <b>{medida.valencia === null ? "—" : medida.valencia}</b>
            </span>
            <span className="sist-chip">
              ativação <b>{medida.ativacao === null ? "—" : medida.ativacao}</b>
            </span>
            <span className={"sist-conf " + (medida.confianca < 40 ? "baixa" : "")}>
              <span className="conf-track" aria-hidden="true">
                <span className="conf-fill" style={{ width: medida.confianca + "%" }} />
              </span>
              <b>{medida.confianca}%</b>
            </span>
            <span className="sist-chip fonte" title="de que mundo veio esta medida">
              {medFontes}
            </span>
          </>
        ) : null}
      </div>
    </div>
  )
})

// ── Painel de Servidores & Orquestração IPC ──────────────────────────────────

export const Servidores = memo(function Servidores() {
  const [procs, setProcs] = useState<Processo[]>([])
  const [voz, setVoz] = useState<Voz | null>(null)
  const [aFazer, setAFazer] = useState(false)
  const alvo = usarLoja((s) => s.alvo)
  const definirAlvo = usarLoja((s) => s.definirAlvo)
  const paineis = usarLoja((s) => s.paineis)
  const definirPainel = usarLoja((s) => s.definirPainel)
  const verBoca = paineis.boca !== false

  async function atualizar() {
    if (!documentoVisivel()) return
    setProcs(await servidores())
    setVoz(await lerVoz())
  }

  useEffect(() => {
    atualizar()
    const t = setInterval(atualizar, 4000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (alvo === null) {
      const primeira = procs.find((p) => p.tipo === "opencode")
      if (primeira) definirAlvo(primeira.pid)
    }
  }, [procs, alvo, definirAlvo])

  async function limpar() {
    setAFazer(true)
    await limparDuplicados()
    setAFazer(false)
    atualizar()
  }

  async function chamarMordomo(
    acao: "parar" | "arrancar" | "reiniciar" | "parar_agente" | "reiniciar_agente",
  ) {
    setAFazer(true)
    await mordomo(acao)
    setAFazer(false)
    setTimeout(atualizar, 1500)
  }

  async function reiniciarAgente() {
    const ok = await confirmarDialogo({
      titulo: "Reiniciar o agente",
      mensagem:
        "O opencode fica mudo uns segundos e depois volta — é assim que o plugin novo carrega.",
      confirmar: "Reiniciar",
      perigo: true,
    })
    if (!ok) return
    await chamarMordomo("reiniciar_agente")
  }

  const hubs = procs.filter((p) => p.tipo === "hub")

  return (
    <div className="servidores painel">
      <span className="titulo">SERVIDORES</span>

      {/* Toggle da Boca Vocal TTS */}
      <button
        type="button"
        className={"pill-toggle btn-hud btn-boca " + (verBoca ? "ativo" : "")}
        title={verBoca ? "esconder a boca" : "mostrar a boca"}
        onClick={() => definirPainel("boca", !verBoca)}
      >
        <IconeBoca />
        <span>boca</span>
      </button>

      {/* Telemetria do Daemon de Voz */}
      {verBoca ? (
        <span
          className={"proc voz " + (voz?.viva ? "viva" : "morta")}
          title={
            voz?.viva
              ? `voz viva · ${voz.default ?? "dora"} (${voz.backend ?? "kokoro"})`
              : "ponte TTS morta — a boca fala, mas sem som. Sobe-a: 04 - Estacao/tts_bridge/iniciar.ps1"
          }
        >
          <span className={"ponto " + (voz?.viva ? "on" : "off")} aria-hidden="true" />
          <span className="proc-tipo">voz</span>
          <b className="proc-pid">{voz?.viva ? (voz.default ?? "dora") : "—"}</b>
          {voz?.viva && voz.backend ? (
            <span className="proc-meta">({voz.backend})</span>
          ) : null}
        </span>
      ) : null}

      {/* Processos Ativos (Hub e OpenCode) */}
      {procs.length === 0 ? (
        <span className="proc vazio">a procurar…</span>
      ) : (
        procs.map((p) => {
          const ehSessao = p.tipo === "opencode"
          const escolhida = alvo === p.pid
          return (
            <button
              key={p.tipo + p.pid}
              type="button"
              className={
                "proc " +
                (ehSessao ? "clicavel " : "") +
                (escolhida ? "alvo " : "")
              }
              onClick={() => ehSessao && definirAlvo(escolhida ? null : p.pid)}
              disabled={!ehSessao}
              title={ehSessao ? "endereçar as mensagens a esta sessão" : ""}
            >
              <span className="ponto on" aria-hidden="true" />
              <span className="proc-tipo">{p.tipo}</span>
              <b className="proc-pid">{p.pid}</b>
              {p.eu ? <span className="proc-badge-este">(este)</span> : null}
              {escolhida ? <span className="proc-badge-alvo">◂ alvo</span> : null}
            </button>
          )
        })
      )}

      <span className="espaco" />

      {/* Botões de Ação de Manutenção */}
      {hubs.length > 1 && (
        <button
          type="button"
          className="btn-hud btn-limpar-hubs"
          onClick={limpar}
          disabled={aFazer}
          title="matar os servidores do visor a mais"
        >
          <IconeLimpar />
          <span>{aFazer ? "a limpar…" : `limpar ${hubs.length - 1} duplicado(s)`}</span>
        </button>
      )}

      <button
        type="button"
        className="btn-hud"
        onClick={reiniciarAgente}
        disabled={aFazer}
        title="Reiniciar o AGENTE (opencode) — carrega o plugin novo (visor_raven.ts); a conversa volta a seguir"
      >
        <IconeReiniciarAgente />
        <span>Reiniciar Agente</span>
      </button>

      <button
        type="button"
        className="btn-hud"
        onClick={() => chamarMordomo("reiniciar")}
        disabled={aFazer}
        title="Reiniciar servidor via Mordomo externo (gerir_visor.ps1)"
      >
        <IconeMordomo />
        <span>Reboot Mordomo</span>
      </button>

      <button
        type="button"
        className="btn-hud btn-atualizar"
        onClick={atualizar}
        title="actualizar"
        aria-label="Actualizar servidores"
      >
        <IconeAtualizar />
      </button>
    </div>
  )
})
