// ───────────────────────────────────────────────────────────────────────────
//  PAINEL DE CONVERSAS E COLUNA DE ARTEFACTOS DA SESSÃO
//
//  Extraído de App.tsx na Frente 5 e protegido contra piscadas na troca de abas
//  usando `statsPorAba[id]` (Frente 1).
// ───────────────────────────────────────────────────────────────────────────

import { memo, useEffect, useRef, useState } from "react"
import { usarLoja } from "../estado/loja"
import {
  lerSessoes,
  governarEAguardar,
  type SessaoResumo,
  type AcaoGoverno,
  type RespostaGoverno,
} from "../canais/hub"
import { confirmar as confirmarDialogo, perguntar as perguntarDialogo } from "../lib/dialogo"
import { usarAbaAtiva, idadeCurta, compacto, desde } from "./hooksSessao"

export const ListaConversas = memo(function ListaConversas() {
  const reg = usarLoja((s) => s.sessoes)
  const stats = usarLoja((s) => s.stats)
  const fixadas = usarLoja((s) => s.fixadas)
  const definirFixada = usarLoja((s) => s.definirFixada)
  const escolhida = usarLoja((s) => s.abaAtiva)
  const definirAbaAtiva = usarLoja((s) => s.definirAbaAtiva)
  const definirSessoes = usarLoja((s) => s.definirSessoes)
  const pastas = usarLoja((s) => s.pastas)
  const definirPasta = usarLoja((s) => s.definirPasta)
  const pastasFechadas = usarLoja((s) => s.pastasFechadas)
  const alternarPasta = usarLoja((s) => s.alternarPasta)
  const processandoPor = usarLoja((s) => s.processandoPor)
  const ativo = usarLoja((s) => s.ativo)
  const oQueAtivo = usarLoja((s) => s.oQueAtivo)
  const trabalhoDe = usarLoja((s) => s.trabalhoDe)
  const pensamento = usarLoja((s) => s.pensamento)
  const [, setTique] = useState(0)
  const inicios = useRef<Record<string, number>>({})

  useEffect(() => {
    if (!ativo) return
    const t = setInterval(() => setTique((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [ativo])

  const [verArquivadas, setVerArquivadas] = useState(false)
  const [menu, setMenu] = useState("")
  const [aFazer, setAFazer] = useState("")
  const [aCriar, setACriar] = useState(false)

  async function novaConversa() {
    setACriar(true)
    const r = await governarEAguardar("nova", "", {})
    setACriar(false)
    const novo = r.ok ? String((r.dados as { id?: string } | undefined)?.id ?? "") : ""
    if (!novo) return
    definirAbaAtiva(novo)
    const rr = await lerSessoes()
    if (rr) definirSessoes(rr)
  }

  const vivaId = stats?.sessao ?? reg?.viva ?? ""
  const activa = escolhida || vivaId
  const todas = [...(reg?.sessoes ?? [])]
    .filter((x) => x.id)
    .sort((a, b) => {
      const fa = fixadas[a.id] ? 1 : 0
      const fb = fixadas[b.id] ? 1 : 0
      if (fa !== fb) return fb - fa
      return (b.tocada ?? 0) - (a.tocada ?? 0)
    })
  const visiveis = todas.filter((s) => verArquivadas || !s.arquivada)

  async function agir(acao: "arquivar" | "desarquivar" | "apagar", id: string) {
    setMenu("")
    setAFazer(id)
    await governarEAguardar(acao, id, {})
    setAFazer("")
  }

  async function moverParaPasta(id: string) {
    setMenu("")
    const existentes = [...new Set(Object.values(pastas).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    )
    const nome = await perguntarDialogo({
      titulo: "Mover para pasta",
      mensagem: "Escolhe uma pasta existente ou escreve um nome novo.",
      valor: pastas[id] ?? "",
      placeholder: "nome da pasta",
      confirmar: "Mover",
      opcoes: [
        { valor: "", rotulo: "sem pasta" },
        ...existentes.map((p) => ({ valor: p, rotulo: p })),
      ],
    })
    if (nome === null) return
    const limpo = nome.trim()
    if (!limpo) {
      definirPasta(id, "")
      return
    }
    const existente = existentes.find(
      (p) => p.localeCompare(limpo, "pt", { sensitivity: "base" }) === 0,
    )
    definirPasta(id, existente ?? limpo)
  }

  async function arquivarPasta(nome: string) {
    const ids = Object.keys(pastas).filter((k) => pastas[k] === nome)
    for (const id of ids) await governarEAguardar("arquivar", id, {})
  }

  const pastasExistentes = [...new Set(Object.values(pastas).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  )
  const grupos: Array<{ nome: string; itens: SessaoResumo[] }> = []
  {
    const mapa = new Map<string, SessaoResumo[]>()
    for (const nome of pastasExistentes) mapa.set(nome, [])
    for (const s of visiveis) {
      const nome = pastas[s.id] ?? ""
      const arr = mapa.get(nome) ?? []
      arr.push(s)
      mapa.set(nome, arr)
    }
    if (!mapa.get("")?.length) mapa.delete("")
    const nomes = [...mapa.keys()].sort((a, b) => {
      const va = (mapa.get(a)?.length ?? 0) > 0 ? 0 : 1
      const vb = (mapa.get(b)?.length ?? 0) > 0 ? 0 : 1
      if (va !== vb) return va - vb
      if (a === "") return 1
      if (b === "") return -1
      return a.localeCompare(b)
    })
    for (const n of nomes) grupos.push({ nome: n, itens: mapa.get(n)! })
  }
  const temGavetas = pastasExistentes.length > 0 || grupos.some((g) => g.nome !== "")

  return (
    <aside className="lista-conversas" aria-label="conversas">
      <div className="lista-topo">
        <span className="lista-titulo">conversas</span>
        <span className="lista-contagem">{visiveis.length}</span>
        <button
          type="button"
          className={"lista-filtro" + (verArquivadas ? " ativo" : "")}
          title={verArquivadas ? "esconder as arquivadas" : "mostrar as arquivadas"}
          onClick={() => setVerArquivadas((v) => !v)}
        >
          arquivadas
        </button>
        <button
          type="button"
          className="lista-nova"
          title="abrir uma conversa nova no opencode"
          disabled={aCriar}
          onClick={novaConversa}
        >
          {aCriar ? "…" : "+ nova"}
        </button>
      </div>

      {visiveis.length === 0 && pastasExistentes.length === 0 ? (
        <div className="lista-frio">sem conversas — opencode offline</div>
      ) : (
        <div className="lista-corpo">
          {grupos.map((g) => {
            const fechada = g.nome !== "" && Boolean(pastasFechadas[g.nome])
            return (
              <div className="pasta" key={g.nome || "__sem"}>
                {temGavetas ? (
                  <div className="pasta-topo">
                    <button
                      type="button"
                      className="pasta-nome"
                      title={fechada ? "abrir a gaveta" : "fechar a gaveta"}
                      onClick={() => g.nome && alternarPasta(g.nome)}
                    >
                      <span className="pasta-seta">
                        {g.nome === "" ? "•" : fechada ? "▸" : "▾"}
                      </span>
                      {g.nome || "sem pasta"}
                      <span className="pasta-conta">{g.itens.length}</span>
                    </button>
                    {g.nome ? (
                      <button
                        type="button"
                        className="pasta-acao"
                        title="arquivar todas as conversas desta gaveta"
                        onClick={() => arquivarPasta(g.nome)}
                      >
                        arquivar
                      </button>
                    ) : null}
                  </div>
                ) : null}
                {!fechada ? (
                  g.itens.length === 0 ? (
                    <div className="pasta-vazia">sem conversas visíveis</div>
                  ) : (
                    g.itens.map((s) => {
                      const fixada = Boolean(fixadas[s.id])
                      const viva = s.id === vivaId
                      const aProcessar =
                        Boolean(processandoPor[s.id]) || (ativo && trabalhoDe === s.id)
                      const esperando =
                        aProcessar &&
                        (oQueAtivo === "pergunta" || oQueAtivo === "permissao") &&
                        trabalhoDe === s.id
                      const rotuloProcesso = esperando
                        ? "à espera de ti — responde no cartão"
                        : oQueAtivo === "esperar"
                          ? "à espera do modelo"
                          : `a trabalhar · ${oQueAtivo || "…"}`
                      const inicio = inicios.current[s.id] ?? 0
                      if (aProcessar && !inicio) inicios.current[s.id] = Date.now()
                      else if (!aProcessar && inicio) delete inicios.current[s.id]
                      const seg = inicio ? Math.floor((Date.now() - inicio) / 1000) : 0
                      const pensaAqui =
                        viva && aProcessar && !esperando && Boolean(pensamento)
                      return (
                        <div
                          key={s.id}
                          className={
                            "lista-item" +
                            (s.id === activa ? " ativo" : "") +
                            (fixada ? " fixada" : "") +
                            (s.arquivada ? " arquivada" : "")
                          }
                        >
                          <button
                            type="button"
                            className="lista-linha"
                            title={(s.titulo ?? "").trim() || s.id}
                            onClick={() => definirAbaAtiva(s.id === vivaId ? "" : s.id)}
                          >
                            <span className={"lista-ponto" + (viva ? " viva" : "")} />
                            <span className="lista-nome">
                              {(s.titulo ?? "").trim() || s.id.slice(0, 11)}
                            </span>
                            {aProcessar ? (
                              <span
                                className={"lista-processo" + (esperando ? " espera" : "")}
                                title={rotuloProcesso}
                              >
                                <span
                                  className="lista-processo-texto"
                                  title={pensaAqui ? pensamento : rotuloProcesso}
                                >
                                  {(esperando
                                    ? "à espera"
                                    : pensaAqui
                                      ? `💭 ${pensamento.replace(/\s+/g, " ").slice(0, 60)}`
                                      : "a trabalhar") + ` · ${seg}s`}
                                </span>
                                <span className="lista-processo-barra" aria-hidden="true">
                                  <span />
                                </span>
                              </span>
                            ) : (
                              <span className="lista-idade">{idadeCurta(s.tocada)}</span>
                            )}
                          </button>
                          <button
                            type="button"
                            className={"lista-pin" + (fixada ? " on" : "")}
                            title={fixada ? "desafixar" : "fixar no topo (não expira)"}
                            aria-label={fixada ? "Desafixar conversa" : "Fixar conversa no topo"}
                            aria-pressed={fixada}
                            onClick={() => definirFixada(s.id, !fixada)}
                          >
                            📌
                          </button>
                          <button
                            type="button"
                            className={"lista-mais" + (menu === s.id ? " aberto" : "")}
                            title="mais ações"
                            aria-label="Mais ações da conversa"
                            aria-expanded={menu === s.id}
                            disabled={aFazer === s.id}
                            onClick={() => setMenu(menu === s.id ? "" : s.id)}
                          >
                            {aFazer === s.id ? "…" : "⋯"}
                          </button>
                          {menu === s.id ? (
                            <div className="lista-menu">
                              <button type="button" onClick={() => definirFixada(s.id, !fixada)}>
                                {fixada ? "desafixar" : "fixar no topo"}
                              </button>
                              <button type="button" onClick={() => moverParaPasta(s.id)}>
                                mover para pasta…
                              </button>
                              {s.arquivada ? (
                                <button type="button" onClick={() => agir("desarquivar", s.id)}>
                                  desarquivar
                                </button>
                              ) : (
                                <button type="button" onClick={() => agir("arquivar", s.id)}>
                                  arquivar
                                </button>
                              )}
                              <button
                                type="button"
                                className="perigo"
                                onClick={async () => {
                                  const ok = await confirmarDialogo({
                                    titulo: "Apagar conversa",
                                    mensagem:
                                      "Esta conversa e todo o seu histórico serão apagados. Não volta.",
                                    confirmar: "Apagar",
                                    perigo: true,
                                  })
                                  if (ok) void agir("apagar", s.id)
                                }}
                              >
                                apagar
                              </button>
                            </div>
                          ) : null}
                        </div>
                      )
                    })
                  )
                ) : null}
              </div>
            )
          })}
        </div>
      )}
    </aside>
  )
})

export const ColunaSessao = memo(function ColunaSessao() {
  const reg = usarLoja((s) => s.sessoes)
  const statsViva = usarLoja((s) => s.stats)
  const statsAba = usarLoja((s) => s.statsAba)
  const statsPorAba = usarLoja((s) => s.statsPorAba)
  const { id, rotulo, registo, viva } = usarAbaAtiva()
  const filhas = (reg?.sessoes ?? []).filter((x) => x.pai && x.pai === id)

  const statsCache = id ? statsPorAba[id] : undefined
  const stats =
    statsCache && statsCache.sessao === id
      ? statsCache
      : statsAba && statsAba.sessao === id
        ? statsAba
        : viva
          ? statsViva
          : null

  const selo = !id
    ? "frio"
    : !registo
      ? "sem-registo"
      : registo.arquivada
        ? "arquivada"
        : registo.a_resumir
          ? "a-resumir"
          : "activa"
  const temTokens = Boolean(stats?.disponivel && (stats.tokens_in || stats.tokens_out))

  return (
    <aside className="coluna-sessao" aria-label="artefactos da sessão">
      <div className="col-sessao-titulo">
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flex: 1, minWidth: 0, overflow: "hidden" }}>
          <span className={"col-sessao-selo " + selo}>{selo}</span>
          <span className="col-sessao-nome" title={id || ""}>
            {rotulo || "sem sessão"}
          </span>
        </div>
        <button
          type="button"
          className="btn-fechar-col-sessao"
          onClick={() => usarLoja.getState().definirPainelSessaoVisivel(false)}
          title="Ocultar painel da sessão"
          aria-label="Ocultar painel da sessão"
        >
          ✕
        </button>
      </div>

      <div className="col-sessao-corpo">
        {id ? (
          <dl className="col-sessao-lista">
            <div>
              <dt>sessão</dt>
              <dd className="col-sessao-mono">{id.slice(0, 11)}</dd>
            </div>
            {registo?.tocada ? (
              <div>
                <dt>tocada</dt>
                <dd>{desde(registo.tocada)}</dd>
              </div>
            ) : null}
            {registo?.criada ? (
              <div>
                <dt>criada</dt>
                <dd>{desde(registo.criada)}</dd>
              </div>
            ) : null}
            {temTokens ? (
              <div>
                <dt>tokens</dt>
                <dd>
                  {compacto(stats?.tokens_in)} <span className="stats-dim">→</span>{" "}
                  {compacto(stats?.tokens_out)}
                </dd>
              </div>
            ) : null}
            {stats?.cache_read ? (
              <div>
                <dt>cache</dt>
                <dd>{compacto(stats.cache_read)}</dd>
              </div>
            ) : null}
            {typeof stats?.custo === "number" && stats.custo > 0 ? (
              <div>
                <dt>custo</dt>
                <dd>${stats.custo.toFixed(3)}</dd>
              </div>
            ) : null}
            {registo ? (
              <div>
                <dt>ficheiros</dt>
                <dd>
                  {registo.ficheiros ?? 0}{" "}
                  <span className="stats-dim">
                    (+{registo.mais ?? 0} / −{registo.menos ?? 0})
                  </span>
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        {filhas.length ? (
          <div className="col-sessao-arvore">
            <div className="col-sessao-rotulo">filhas (subagentes)</div>
            {filhas.map((f) => (
              <div key={f.id} className="col-sessao-filha" title={f.id}>
                <span className="col-sessao-mono">{f.id.slice(0, 11)}</span>
                <span className="stats-dim">{(f.titulo ?? "").trim() || "—"}</span>
              </div>
            ))}
          </div>
        ) : null}

        {id && !reg?.disponivel ? (
          <div className="col-sessao-frio">
            registo frio — o plugin ainda não publicou as sessões.
            <br />
            (chega no próximo arranque do opencode)
          </div>
        ) : null}
        {id ? (
          <AcoesSessao
            id={id}
            arquivada={Boolean(registo?.arquivada)}
            titulo={rotulo}
          />
        ) : null}
        {!id ? (
          <div className="col-sessao-frio">sem sessão — opencode offline.</div>
        ) : null}
      </div>
    </aside>
  )
})

function AcoesSessao({
  id,
  arquivada,
  titulo,
}: {
  id: string
  arquivada: boolean
  titulo: string
}) {
  const governo = usarLoja((s) => s.governo)
  const definirSessoes = usarLoja((s) => s.definirSessoes)
  const [ocupado, setOcupado] = useState<AcaoGoverno | "">("")
  const [eco, setEco] = useState<RespostaGoverno | null>(null)

  async function pedir(
    acao: AcaoGoverno,
    args: Record<string, unknown> = {},
    confirmacao?: string,
  ) {
    if (!id) return
    if (confirmacao) {
      const ok = await confirmarDialogo({
        titulo: acao === "apagar" ? "Apagar conversa" : "Confirmar ação",
        mensagem: confirmacao,
        confirmar: acao === "apagar" ? "Apagar" : "Continuar",
        perigo: acao === "apagar",
      })
      if (!ok) return
    }
    setOcupado(acao)
    const r = await governarEAguardar(acao, id, args)
    setEco(r)
    setOcupado("")
    if (r.ok) {
      const reg = await lerSessoes()
      if (reg) definirSessoes(reg)
    }
  }

  const doHub = governo?.resposta ?? null
  let ultima: RespostaGoverno | null = null
  if (eco && doHub && doHub.id === eco.id) ultima = doHub
  else if (eco) ultima = eco
  else if (doHub && doHub.sessao === id) ultima = doHub
  const url = String((ultima?.dados as { url?: string } | undefined)?.url ?? "")
  const estado = ocupado
    ? `a ${ocupado}…`
    : ultima
      ? ultima.ok === true
        ? `${ultima.acao}: feito`
        : ultima.ok === false
          ? `${ultima.acao}: ${ultima.erro || "falhou"}`
          : `${ultima.acao}: a caminho… (o opencode demora neste passo)`
      : governo?.pendente
        ? "à espera do opencode…"
        : ""

  return (
    <div className="col-sessao-acoes">
      <div className="col-sessao-rotulo">governar</div>
      <div className="col-sessao-botoes">
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title="dar outro nome à conversa"
          onClick={async () => {
            const nome = await perguntarDialogo({
              titulo: "Renomear conversa",
              mensagem: "O nome aparece no registo do opencode.",
              valor: titulo || "",
              placeholder: "novo nome",
              confirmar: "Renomear",
            })
            if (nome && nome.trim()) void pedir("renomear", { titulo: nome.trim() })
          }}
        >
          renomear
        </button>
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title="resumir o contexto antigo num resumo (a memória crua fica)"
          onClick={() => pedir("compactar")}
        >
          resumir
        </button>
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title="duplicar a conversa (nasce uma filha com o mesmo fio)"
          onClick={() => pedir("duplicar")}
        >
          duplicar
        </button>
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title="voltar atrás a um turno reverter — desfazer essa reversão"
          onClick={() => pedir("restaurar")}
        >
          restaurar
        </button>
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title="partilhar a conversa (gera um link) — arquivar é esconder, não apagar"
          onClick={() => pedir("partilhar")}
        >
          partilhar
        </button>
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title={arquivada ? "tirar do arquivo" : "arquivar (esconder, sem apagar)"}
          onClick={() => pedir(arquivada ? "desarquivar" : "arquivar")}
        >
          {arquivada ? "desarquivar" : "arquivar"}
        </button>
        <button
          type="button"
          className="perigo"
          disabled={!id || Boolean(ocupado)}
          title="apagar a conversa e todo o seu histórico"
          onClick={() => pedir("apagar", {}, "Apagar esta conversa e todo o seu histórico?")}
        >
          apagar
        </button>
      </div>
      {estado ? (
        <div className={"col-sessao-desfecho" + (ultima?.ok === false ? " erro" : "")}>
          {estado}
        </div>
      ) : null}
      {url ? (
        <a className="col-sessao-partilha" href={url} target="_blank" rel="noreferrer">
          {url}
        </a>
      ) : null}
    </div>
  )
}
