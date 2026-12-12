// ───────────────────────────────────────────────────────────────────────────
//  GALERIA & COFRE SOBERANO (#/galeria) — Acervo de Mídia e Arquivos da Gaveta
//
//  Espelho físico dos registos do Macbunto (porta :8080).
//  Permite navegação visual, upload soberano de imagens, fotos, notas e links,
//  download direto do anexo físico e eliminação definitiva do SSD.
// ───────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useId, useMemo, useState } from "react"
import { confirmar } from "../lib/dialogo"
import {
  eliminarItemGaveta,
  enviarParaGaveta,
  formatarUrlAnexo,
  listarItensGaveta,
  obterStatusMacbunto,
  obterTokenMacbunto,
  resolverBaseMacbunto,
  salvarTokenMacbunto,
  type EstadoMacbunto,
  type ItemGaveta,
} from "../lib/macbuntoCliente"

function formatarBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B"
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1).replace(".", ",")} KB`
  const mb = kb / 1024
  return `${mb.toFixed(2).replace(".", ",")} MB`
}

function formatarData(iso: string): { data: string; relativa: string } {
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return { data: iso, relativa: "" }
    const agora = Date.now()
    const diffS = Math.floor((agora - d.getTime()) / 1000)
    let relativa = "agora"
    if (diffS >= 60 && diffS < 3600) {
      relativa = `há ${Math.floor(diffS / 60)} min`
    } else if (diffS >= 3600 && diffS < 86400) {
      relativa = `há ${Math.floor(diffS / 3600)} h`
    } else if (diffS >= 86400) {
      relativa = `há ${Math.floor(diffS / 86400)} d`
    }
    const pad = (n: number) => String(n).padStart(2, "0")
    const dataFormatada = `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    return { data: dataFormatada, relativa }
  } catch {
    return { data: iso, relativa: "" }
  }
}

export default function GaleriaSoberana() {
  const [baseMacbunto, setBaseMacbunto] = useState<string | null>(null)
  const [statusMao, setStatusMao] = useState<EstadoMacbunto | null>(null)
  const [itens, setItens] = useState<ItemGaveta[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<"todos" | "fotos" | "notas" | "links">("todos")
  const [termoBusca, setTermoBusca] = useState("")
  const [itemSelecionado, setItemSelecionado] = useState<ItemGaveta | null>(null)
  const [modalTokenAberta, setModalTokenAberta] = useState(false)
  const [tokenInput, setTokenInput] = useState(() => obterTokenMacbunto())
  const [enviando, setEnviando] = useState(false)
  const [textoUpload, setTextoUpload] = useState("")
  const [arquivoUpload, setArquivoUpload] = useState<File | null>(null)
  const [imagensComErro, setImagensComErro] = useState<Record<string, boolean>>({})
  const [itemEliminando, setItemEliminando] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const inputArquivoId = useId()

  const carregarItens = useCallback(async () => {
    setCarregando(true)
    setErro(null)
    const [base, st] = await Promise.all([
      resolverBaseMacbunto(true),
      obterStatusMacbunto(),
    ])
    setBaseMacbunto(base)
    setStatusMao(st)

    if (!base) {
      setErro("Nó Macbunto inacessível (192.168.15.42:8080 / 100.81.143.32:8080). Verifique a Tailscale ou serviço.")
      setCarregando(false)
      return
    }

    const res = await listarItensGaveta()
    if (!res.ok) {
      setErro(res.erro || "Falha ao obter itens da Gaveta")
    } else {
      setItens(res.itens)
    }
    setCarregando(false)
  }, [])

  useEffect(() => {
    carregarItens()
  }, [carregarItens])

  // Fecha o lightbox com tecla ESC
  useEffect(() => {
    const aoTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (itemSelecionado) setItemSelecionado(null)
        if (modalTokenAberta) setModalTokenAberta(false)
      }
    }
    window.addEventListener("keydown", aoTecla)
    return () => window.removeEventListener("keydown", aoTecla)
  }, [itemSelecionado, modalTokenAberta])

  const contagemFotos = useMemo(
    () => itens.filter((i) => i.tipo === "foto" || Boolean(i.anexo)).length,
    [itens],
  )
  const contagemNotas = useMemo(
    () => itens.filter((i) => i.tipo === "nota" || (!i.anexo && !i.url)).length,
    [itens],
  )
  const contagemLinks = useMemo(
    () => itens.filter((i) => i.tipo === "link" || Boolean(i.url)).length,
    [itens],
  )

  const itensFiltrados = useMemo(() => {
    return itens.filter((it) => {
      const ehFoto = it.tipo === "foto" || Boolean(it.anexo)
      const ehLink = it.tipo === "link" || Boolean(it.url)
      const ehNota = it.tipo === "nota" || (!it.anexo && !it.url)

      if (filtro === "fotos" && !ehFoto) return false
      if (filtro === "notas" && !ehNota) return false
      if (filtro === "links" && !ehLink) return false

      if (termoBusca.trim()) {
        const termo = termoBusca.toLowerCase()
        const texto = (it.texto || "").toLowerCase()
        const url = (it.url || "").toLowerCase()
        const id = it.id.toLowerCase()
        const anexoNome = typeof it.anexo === "object" && it.anexo ? it.anexo.nome.toLowerCase() : ""
        return texto.includes(termo) || url.includes(termo) || id.includes(termo) || anexoNome.includes(termo)
      }
      return true
    })
  }, [itens, filtro, termoBusca])

  const handleEliminar = async (id: string, ev?: React.MouseEvent) => {
    if (ev) ev.stopPropagation()
    const confirmou = await confirmar({
      titulo: `Eliminar Registo [${id}]`,
      mensagem: `Deseja eliminar definitivamente este ficheiro do SSD da Macbunto? Esta ação é irreversível.`,
      confirmar: "Eliminar Permanentemente",
      cancelar: "Cancelar",
      perigo: true,
    })
    if (!confirmou) return

    setItemEliminando(id)
    const ok = await eliminarItemGaveta(id)
    setItemEliminando(null)

    if (ok) {
      setItens((prev) => prev.filter((i) => i.id !== id))
      if (itemSelecionado?.id === id) setItemSelecionado(null)
      setFeedback(`Item ${id} eliminado com sucesso do cofre.`)
      setTimeout(() => setFeedback(null), 4000)
    } else {
      setFeedback("Falha ao eliminar item. Verifique as permissões ou conexão.")
      setTimeout(() => setFeedback(null), 4000)
    }
  }

  const handleEnviarRegistro = async () => {
    const texto = textoUpload.trim()
    if (!arquivoUpload && !texto) {
      setFeedback("Escreva uma nota, insira um link ou anexe um ficheiro.")
      setTimeout(() => setFeedback(null), 3500)
      return
    }

    setEnviando(true)
    setFeedback("A transmitir dados para o cofre Macbunto...")

    try {
      if (arquivoUpload) {
        // Envio de foto / anexo com legenda opcional
        const leitor = new FileReader()
        leitor.onload = async () => {
          try {
            const resultado = leitor.result as string
            const base64Limpo = resultado.replace(/^data:[^;]+;base64,/, "")
            const resp = await enviarParaGaveta({
              tipo: "foto",
              texto: texto || undefined,
              anexo: {
                nome: arquivoUpload.name,
                mime: arquivoUpload.type || "image/jpeg",
                dados: base64Limpo,
                base64: base64Limpo,
              },
            })

            setEnviando(false)
            if (resp.ok) {
              setTextoUpload("")
              setArquivoUpload(null)
              setFeedback("Fotografia / ficheiro ancorado no cofre com sucesso!")
              setTimeout(() => setFeedback(null), 4000)
              await carregarItens()
            } else {
              setFeedback(`Falha no upload: ${resp.erro || "Verifique o token ou rede"}`)
            }
          } catch (err: unknown) {
            setEnviando(false)
            const msg = err instanceof Error ? err.message : String(err)
            setFeedback(`Erro no envio: ${msg}`)
          }
        }
        leitor.onerror = () => {
          setEnviando(false)
          setFeedback("Erro durante a leitura do ficheiro local.")
        }
        leitor.readAsDataURL(arquivoUpload)
      } else {
        // Envio de nota de texto ou link
        const ehUrl = /^https?:\/\//i.test(texto)
        const resp = await enviarParaGaveta({
          tipo: ehUrl ? "link" : "nota",
          texto: ehUrl ? undefined : texto,
          url: ehUrl ? texto : undefined,
        })

        setEnviando(false)
        if (resp.ok) {
          setTextoUpload("")
          setFeedback(ehUrl ? "Link guardado no cofre com sucesso!" : "Nota ancorada no cofre com sucesso!")
          setTimeout(() => setFeedback(null), 4000)
          await carregarItens()
        } else {
          setFeedback(`Falha no upload: ${resp.erro || "Verifique o token ou rede"}`)
        }
      }
    } catch (err: unknown) {
      setEnviando(false)
      const msg = err instanceof Error ? err.message : String(err)
      setFeedback(`Erro ao despachar: ${msg}`)
    }
  }

  const handleProcessarComRaven = (it: ItemGaveta, ev?: React.MouseEvent) => {
    if (ev) ev.stopPropagation()
    let prompt = ""
    const anexoObj = typeof it.anexo === "object" && it.anexo !== null ? it.anexo : null
    const temFoto = it.tipo === "foto" || Boolean(it.anexo)

    if (temFoto) {
      const urlImg = baseMacbunto ? formatarUrlAnexo(baseMacbunto, it.id, false) : ""
      const nomeAnexo = anexoObj ? anexoObj.nome : "imagem"
      prompt = `Raven, examina e processa este registo visual da Gaveta Soberana [ID: ${it.id}]:\n${urlImg ? `![${nomeAnexo}](${urlImg})\n` : ""}${it.texto ? `Legenda / Contexto do Criador: "${it.texto}"` : ""}\n\nO que observas nesta imagem e como devemos incorporar ou responder a ela?`
    } else if (it.tipo === "link" || it.url) {
      prompt = `Raven, analisa este link recolhido na Gaveta Soberana [ID: ${it.id}]:\n${it.url}\n${it.texto ? `Nota do Criador: "${it.texto}"` : ""}\n\nQual o contexto e relevância deste recurso para o nosso trabalho?`
    } else {
      prompt = `Raven, processa e absorve esta nota da Gaveta Soberana [ID: ${it.id}]:\n\n"${it.texto || ""}"\n\nComo devemos incorporar esta ideia no Palácio de Memória ou no projeto?`
    }

    try {
      sessionStorage.setItem("raven_chat_prompt_pendente", prompt)
    } catch {}

    window.dispatchEvent(new CustomEvent("raven:preencher-chat", { detail: prompt }))
    window.location.hash = "#/"
  }

  const handleSalvarToken = () => {
    salvarTokenMacbunto(tokenInput)
    setModalTokenAberta(false)
    carregarItens()
  }

  return (
    <div className="admin moldura-gotica palacio galeria-soberana-pagina">
      <div className="ornamento-canto top-left" />
      <div className="ornamento-canto top-right" />
      <div className="ornamento-canto bottom-left" />
      <div className="ornamento-canto bottom-right" />

      {/* CABEÇALHO CYBER-GÓTICO DA GALERIA */}
      <header className="admin-cabecalho painel">
        <div className="admin-identidade">
          <span className="marca admin-marca">RAVEN</span>
          <span className="admin-divisor-v" aria-hidden="true" />
          <div className="admin-status-bloco">
            <div className="admin-status-topo">GALERIA & COFRE SOBERANO</div>
            <div className="admin-status-sub">
              <span className={`ponto ${baseMacbunto ? "on" : "off"}`} />
              <span className={baseMacbunto ? "txt-esmeralda" : "txt-fraco"}>
                {baseMacbunto ? `MACBUNTO VIVO · ${itens.length} ITENS (${contagemFotos} FOTOS)` : "MACBUNTO INDISPONÍVEL"}
              </span>
              {baseMacbunto ? (
                <span className="txt-fraco" style={{ marginLeft: 8 }}>
                  [{baseMacbunto}]
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="admin-cabecalho-acoes">
          <button
            type="button"
            className="admin-voltar"
            onClick={carregarItens}
            disabled={carregando}
            title="Recarregar acervo de mídia"
          >
            {carregando ? "A LER..." : "↻ ATUALIZAR"}
          </button>
          <button
            type="button"
            className="admin-voltar"
            onClick={() => setModalTokenAberta(true)}
            title="Configurar Chave Secreta da Gaveta"
          >
            🔑 TOKEN
          </button>
          <a className="admin-voltar" href="#/admin" title="Voltar à Sala de Administração">
            ← ADMIN
          </a>
          <a className="admin-voltar" href="#/" title="Voltar à Consola da Raven">
            ← CONSOLA
          </a>
        </div>
      </header>

      {/* FEEDBACK TOAST / AVISOS */}
      {feedback ? <div className="galeria-alerta-toast">{feedback}</div> : null}
      {erro ? (
        <div className="galeria-banner-erro">
          <strong>⚠ AVISO DO COFRE:</strong> {erro}
          <button type="button" onClick={carregarItens} className="galeria-btn-tentar">
            Tentar Novamente
          </button>
        </div>
      ) : null}

      {/* DECK DE TELEMETRIA UNIFICADA DO COFRE E MACBUNTO */}
      <div className="galeria-telemetria-deck">
        <div className="galeria-telemetria-card">
          <span className="galeria-telemetria-rotulo">NÓ MACBUNTO</span>
          <span className={`galeria-telemetria-valor ${baseMacbunto ? "txt-esmeralda" : "txt-fraco"}`}>
            {baseMacbunto ? `${statusMao?.host || "Macbunto"} · VIVO` : "INDISPONÍVEL"}
          </span>
          <span className="galeria-telemetria-detalhe">
            {statusMao?.tailscale_ip ? `Tailscale: ${statusMao.tailscale_ip}` : baseMacbunto || "sem rota"}
          </span>
        </div>

        <div className="galeria-telemetria-card">
          <span className="galeria-telemetria-rotulo">ARMAZENAMENTO SSD</span>
          <span className="galeria-telemetria-valor">
            {statusMao?.disco
              ? `${(statusMao.disco.total_gb - statusMao.disco.livre_gb).toFixed(1)} GB / ${statusMao.disco.total_gb} GB`
              : "—"}
          </span>
          <span className="galeria-telemetria-detalhe">
            {statusMao?.disco
              ? `${statusMao.disco.livre_gb.toFixed(1)} GB livres (${statusMao.disco.usado_pct ?? 0}% ocupado)`
              : "a contactar..."}
          </span>
        </div>

        <div className="galeria-telemetria-card">
          <span className="galeria-telemetria-rotulo">REGISTOS & PENDENTES</span>
          <span className="galeria-telemetria-valor">
            {itens.length} no cofre ({statusMao?.gaveta?.pendentes ?? 0} novos)
          </span>
          <span className="galeria-telemetria-detalhe">
            {contagemFotos} fotos · {contagemNotas} notas · {contagemLinks} links
          </span>
        </div>

        <div className="galeria-telemetria-card mobile-link">
          <span className="galeria-telemetria-rotulo">INGESTÃO MOBILE</span>
          <span className="galeria-telemetria-valor">
            <a
              href={`${baseMacbunto || "http://100.81.143.32:8080"}/gaveta`}
              target="_blank"
              rel="noreferrer"
              className="galeria-link-mobile"
            >
              /gaveta no Telemóvel ↗
            </a>
          </span>
          <span className="galeria-telemetria-detalhe">
            Aceda pelo smartphone para despachar fotos e notas em tempo real
          </span>
        </div>
      </div>

      {/* CAIXA DE INGESTÃO SOBERANA (FOTOS, NOTAS E LINKS) */}
      <section className="galeria-caixa-envio" aria-label="Ingestão de Mídia e Registos">
        <div className="galeria-caixa-envio-topo">
          <span className="galeria-caixa-envio-titulo">⚡ NOVA INGESTÃO NO COFRE SOBERANO</span>
          {arquivoUpload ? (
            <div className="galeria-arquivo-selecionado">
              <span>📎 {arquivoUpload.name} ({formatarBytes(arquivoUpload.size)})</span>
              <button
                type="button"
                className="galeria-arquivo-remover"
                onClick={() => setArquivoUpload(null)}
                title="Remover anexo selecionado"
              >
                ✕
              </button>
            </div>
          ) : null}
        </div>
        <form
          className="galeria-caixa-envio-linha"
          onSubmit={(e) => {
            e.preventDefault()
            handleEnviarRegistro()
          }}
        >
          <input
            type="text"
            className="galeria-input-texto"
            placeholder="Escreva uma nota, cole um link (https://...) ou adicione legenda à foto..."
            value={textoUpload}
            onChange={(e) => setTextoUpload(e.target.value)}
            disabled={enviando}
          />
          <label
            htmlFor={inputArquivoId}
            className={`galeria-btn-anexar ${enviando ? "desabilitado" : ""}`}
            title="Anexar imagem, foto ou documento"
          >
            📷 {arquivoUpload ? "TROCAR FOTO" : "ANEXAR"}
          </label>
          <input
            id={inputArquivoId}
            type="file"
            accept="image/*,.pdf,.txt"
            style={{ display: "none" }}
            disabled={enviando}
            onChange={(e) => {
              const arq = e.target.files?.[0]
              if (arq) setArquivoUpload(arq)
              e.target.value = ""
            }}
          />
          <button
            type="submit"
            className="galeria-btn-despachar"
            disabled={enviando || (!textoUpload.trim() && !arquivoUpload)}
          >
            {enviando ? "A ENVIAR..." : "DESPACHAR ↵"}
          </button>
        </form>
      </section>

      {/* ÁREA DE CONTROLES E FILTROS */}
      <div className="galeria-barra-ferramentas">
        <div className="galeria-filtros-grupo">
          <button
            type="button"
            className={`galeria-filtro-btn ${filtro === "todos" ? "ativo" : ""}`}
            onClick={() => setFiltro("todos")}
          >
            TODOS ({itens.length})
          </button>
          <button
            type="button"
            className={`galeria-filtro-btn ${filtro === "fotos" ? "ativo" : ""}`}
            onClick={() => setFiltro("fotos")}
          >
            📷 FOTOS ({contagemFotos})
          </button>
          <button
            type="button"
            className={`galeria-filtro-btn ${filtro === "notas" ? "ativo" : ""}`}
            onClick={() => setFiltro("notas")}
          >
            📝 NOTAS ({contagemNotas})
          </button>
          <button
            type="button"
            className={`galeria-filtro-btn ${filtro === "links" ? "ativo" : ""}`}
            onClick={() => setFiltro("links")}
          >
            🔗 LINKS ({contagemLinks})
          </button>
        </div>

        <div className="galeria-busca-caixa">
          <input
            type="text"
            className="galeria-busca-input"
            placeholder="Filtrar por nome, nota ou ID..."
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
          />
          {termoBusca ? (
            <button type="button" className="galeria-busca-limpar" onClick={() => setTermoBusca("")}>
              ✕
            </button>
          ) : null}
        </div>
      </div>

      {/* GRADE DE IMAGENS E ITENS */}
      <main className="galeria-corpo-conteudo">
        {carregando && itens.length === 0 ? (
          <div className="galeria-vazio-estado">
            <span className="galeria-spinner" />
            <p>A sincronizar com os registos soberanos da Macbunto...</p>
          </div>
        ) : itensFiltrados.length === 0 ? (
          <div className="galeria-vazio-estado">
            <p>Nenhum registo ou fotografia encontrada com os filtros atuais.</p>
          </div>
        ) : (
          <div className="galeria-grid">
            {itensFiltrados.map((it) => {
              const temFoto = it.tipo === "foto" && it.anexo
              const anexoObj = typeof it.anexo === "object" && it.anexo !== null ? it.anexo : null
              const bytes = anexoObj ? anexoObj.bytes : (it as { anexo_tamanho?: number }).anexo_tamanho || 0
              const nomeArquivo = anexoObj ? anexoObj.nome : (typeof it.anexo === "string" ? it.anexo : "anexo.jpg")
              const falhouCarregar = imagensComErro[it.id]
              const urlImg = baseMacbunto && temFoto ? formatarUrlAnexo(baseMacbunto, it.id, false) : null
              const urlDownload = baseMacbunto && temFoto ? formatarUrlAnexo(baseMacbunto, it.id, true) : null
              const { data, relativa } = formatarData(it.ts)

              return (
                <article
                  key={it.id}
                  className="galeria-card"
                  onClick={() => temFoto && !falhouCarregar && setItemSelecionado(it)}
                >
                  <div className="galeria-card-visual">
                    {temFoto && urlImg && !falhouCarregar ? (
                      <img
                        src={urlImg}
                        alt={it.texto || nomeArquivo}
                        loading="lazy"
                        className="galeria-card-img"
                        onError={() => {
                          setImagensComErro((prev) => ({ ...prev, [it.id]: true }))
                        }}
                      />
                    ) : falhouCarregar ? (
                      <div className="galeria-card-placeholder erro">
                        <span className="galeria-placeholder-icone">⚠</span>
                        <span className="galeria-placeholder-tipo">FALHA NO CARREGAMENTO</span>
                      </div>
                    ) : (
                      <div className="galeria-card-placeholder">
                        <span className="galeria-placeholder-icone">
                          {it.tipo === "link" ? "🔗" : "📜"}
                        </span>
                        <span className="galeria-placeholder-tipo">{it.tipo.toUpperCase()}</span>
                      </div>
                    )}
                    <span className="galeria-tipo-pill">{it.tipo.toUpperCase()}</span>
                  </div>

                  <div className="galeria-card-info">
                    <div className="galeria-card-meta-linha">
                      <span className="galeria-card-id" title={it.id}>
                        {it.id}
                      </span>
                      <span className="galeria-card-hora" title={data}>
                        {relativa || data}
                      </span>
                    </div>

                    {it.texto ? (
                      <p className="galeria-card-texto" title={it.texto}>
                        {it.texto}
                      </p>
                    ) : null}

                    {it.url ? (
                      <a
                        href={it.url}
                        target="_blank"
                        rel="noreferrer"
                        className="galeria-card-url"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {it.url}
                      </a>
                    ) : null}

                    <div className="galeria-card-rodape">
                      <span className="galeria-card-tamanho">
                        {bytes > 0 ? formatarBytes(bytes) : ""}
                      </span>

                      <div className="galeria-card-botoes">
                        {it.texto ? (
                          <button
                            type="button"
                            className="galeria-btn-icone"
                            title="Copiar texto da nota"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigator.clipboard.writeText(it.texto!)
                              setFeedback("Texto copiado para a área de transferência!")
                              setTimeout(() => setFeedback(null), 3000)
                            }}
                          >
                            📋
                          </button>
                        ) : null}
                        {it.url ? (
                          <button
                            type="button"
                            className="galeria-btn-icone"
                            title="Copiar link"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigator.clipboard.writeText(it.url!)
                              setFeedback("Link copiado para a área de transferência!")
                              setTimeout(() => setFeedback(null), 3000)
                            }}
                          >
                            📋
                          </button>
                        ) : null}
                        {urlDownload ? (
                          <a
                            href={urlDownload}
                            className="galeria-btn-icone"
                            title="Descarregar ficheiro original"
                            onClick={(e) => e.stopPropagation()}
                          >
                            ⬇
                          </a>
                        ) : null}
                        <button
                          type="button"
                          className="galeria-btn-icone processar"
                          title="Convocar a Raven para processar este registo no Chat"
                          onClick={(e) => handleProcessarComRaven(it, e)}
                        >
                          👁
                        </button>
                        <button
                          type="button"
                          className="galeria-btn-icone perigo"
                          title="Eliminar permanentemente do SSD"
                          disabled={itemEliminando === it.id}
                          onClick={(e) => handleEliminar(it.id, e)}
                        >
                          {itemEliminando === it.id ? "…" : "🗑"}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>

      {/* LIGHTBOX DE VISUALIZAÇÃO EM TELA CHEIA */}
      {itemSelecionado && baseMacbunto ? (
        <div className="galeria-lightbox-overlay" onClick={() => setItemSelecionado(null)}>
          <div className="galeria-lightbox-janela" onClick={(e) => e.stopPropagation()}>
            <div className="galeria-lightbox-topo">
              <span className="galeria-lightbox-titulo">
                {itemSelecionado.id} · {typeof itemSelecionado.anexo === "object" ? itemSelecionado.anexo.nome : "FOTO"}
              </span>
              <button
                type="button"
                className="galeria-lightbox-fechar"
                onClick={() => setItemSelecionado(null)}
              >
                ✕
              </button>
            </div>

            <div className="galeria-lightbox-imagem-embrulho">
              <img
                src={formatarUrlAnexo(baseMacbunto, itemSelecionado.id, false)}
                alt={itemSelecionado.texto || itemSelecionado.id}
                className="galeria-lightbox-img"
              />
            </div>

            <div className="galeria-lightbox-rodape">
              <div className="galeria-lightbox-dados">
                {itemSelecionado.texto ? <p className="galeria-lightbox-desc">{itemSelecionado.texto}</p> : null}
                <span className="galeria-lightbox-tempo">
                  {formatarData(itemSelecionado.ts).data} ·{" "}
                  {typeof itemSelecionado.anexo === "object"
                    ? formatarBytes(itemSelecionado.anexo.bytes)
                    : (itemSelecionado as { anexo_tamanho?: number }).anexo_tamanho
                    ? formatarBytes((itemSelecionado as { anexo_tamanho?: number }).anexo_tamanho!)
                    : ""}
                </span>
              </div>
              <div className="galeria-lightbox-acoes">
                <button
                  type="button"
                  className="galeria-lightbox-btn-processar"
                  title="Convocar a Raven para processar este registo no Chat"
                  onClick={() => handleProcessarComRaven(itemSelecionado)}
                >
                  👁 Processar com a Raven
                </button>
                <a
                  href={formatarUrlAnexo(baseMacbunto, itemSelecionado.id, true)}
                  className="galeria-lightbox-btn-download"
                  download
                >
                  ⬇ Descarregar Original
                </a>
                <button
                  type="button"
                  className="galeria-lightbox-btn-eliminar"
                  onClick={() => handleEliminar(itemSelecionado.id)}
                >
                  🗑 Eliminar do SSD
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* MODAL DE CHAVE SECRETA / TOKEN */}
      {modalTokenAberta ? (
        <div className="galeria-lightbox-overlay" onClick={() => setModalTokenAberta(false)}>
          <div className="galeria-modal-token" onClick={(e) => e.stopPropagation()}>
            <h3 className="galeria-modal-titulo">CHAVE DE ACESSO SOBERANO (GAVETA)</h3>
            <p className="galeria-modal-sub">
              A Gaveta da Macbunto protege seus ficheiros com um token cifrado em <code>~/raven/gaveta.token</code>.
            </p>
            <input
              type="text"
              className="galeria-modal-input"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Insira o token de 24+ caracteres..."
            />
            <div className="galeria-modal-acoes">
              <button
                type="button"
                className="galeria-modal-btn cancelar"
                onClick={() => setModalTokenAberta(false)}
              >
                Cancelar
              </button>
              <button type="button" className="galeria-modal-btn salvar" onClick={handleSalvarToken}>
                Salvar & Reconectar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
