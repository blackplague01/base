import { Images, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { DebugArteItem, DebugArtesDados } from '../mercurio/ponteMercurio'

function urlArte(rel: string): string {
  if (typeof window === 'undefined') return rel
  return window.location.port === '8770' ? `http://127.0.0.1:8776${rel}` : rel
}

export function DebugArtes({ dados }: { dados?: DebugArtesDados }) {
  const [texto, setTexto] = useState('')
  const [serie, setSerie] = useState('')
  const [grupo, setGrupo] = useState('')
  const [aberta, setAberta] = useState<DebugArteItem | null>(null)
  const [deckIdx, setDeckIdx] = useState(0)

  useEffect(() => {
    setDeckIdx(0)
  }, [grupo, serie, texto])

  const grupos = dados?.grupos ?? {}
  const chaves = Object.keys(grupos).filter((c) => (grupos[c]?.total ?? 0) > 0)
  const totalGeral = chaves.reduce((s, c) => s + (grupos[c]?.total ?? 0), 0)

  const itens = useMemo(() => {
    const base = (grupo ? [grupos[grupo]] : chaves.map((c) => grupos[c])).flatMap(
      (g) => g?.itens ?? [],
    )
    const q = texto.trim().toLowerCase()
    return base.filter((it) => {
      if (serie && it.serie !== serie) return false
      if (!q) return true
      return `${it.numero ?? ''} ${it.nome} ${it.serie ?? ''} ${it.preco ?? ''} ${it.uso ?? ''}`
        .toLowerCase()
        .includes(q)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dados, grupo, serie, texto])

  const deckItem =
    grupo === 'acervo' && itens.length ? itens[Math.min(deckIdx, itens.length - 1)] : null
  const avancarDeck = () => {
    if (deckItem) setDeckIdx((i) => (i + 1) % itens.length)
  }
  const recuarDeck = () => {
    if (deckItem) setDeckIdx((i) => (i - 1 + itens.length) % itens.length)
  }

  return (
    <section className="rounded-[12px] border border-line bg-panel p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-[13px] font-semibold text-txt">
            <Images size={15} className="text-accent" /> Debug das artes
          </h2>
          <p className="text-[11px] text-muted">
            Seleção ao vivo no Palco: grelha do acervo numerado com thumbs de 200px; clique para ver em
            grande com metadados. Fundo vermelho = transparência (PNG); JPG cobre o fundo.
          </p>
        </div>
        <span className="rounded-full border border-line bg-bg px-2.5 py-1 text-[11.5px] text-txt tabular-nums">
          {totalGeral} peças
        </span>
      </div>

      {!dados ? (
        <p className="mt-3 text-[12px] text-muted">A carregar acervo…</p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <label className="flex items-center gap-1.5 rounded-[7px] border border-line bg-panel px-2 py-1">
              <Search size={13} className="text-muted" />
              <input
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Número, nome, série, preço…"
                className="w-[190px] bg-transparent text-[11.5px] text-txt outline-none placeholder:text-muted"
              />
            </label>
            <select
              value={grupo}
              onChange={(e) => setGrupo(e.target.value)}
              className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[11.5px] text-txt"
              aria-label="Grupo"
            >
              <option value="">Todos os grupos</option>
              {chaves.map((c) => (
                <option key={c} value={c}>
                  {grupos[c]?.rotulo ?? c} ({grupos[c]?.total ?? 0})
                </option>
              ))}
            </select>
            <select
              value={serie}
              onChange={(e) => setSerie(e.target.value)}
              className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[11.5px] text-txt"
              aria-label="Série"
            >
              <option value="">Todas as séries</option>
              {(dados.series ?? []).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <span className="text-[11px] text-muted tabular-nums">{itens.length} a mostrar</span>
          </div>

          {!dados.drive_ok && (
            <p className="mt-2 text-[11px] text-warn">
              Drive não montado agora — grupos em Drive podem estar vazios; o acervo local (Desktop)
              continua.
            </p>
          )}

          {itens.length === 0 ? (
            <p className="mt-3 text-[12px] text-muted">Nenhuma peça com estes filtros.</p>
          ) : deckItem ? (
            <div className="mt-3">
              <div className="relative mx-auto w-full max-w-[440px]">
                <div className="absolute inset-0 rotate-[-2deg] rounded-[10px] border border-line bg-panel2" />
                <div className="absolute inset-0 rotate-[1.5deg] rounded-[10px] border border-line bg-panel2/70" />
                <button
                  type="button"
                  onClick={avancarDeck}
                  className="relative block w-full overflow-hidden rounded-[10px] border border-line bg-panel2/50"
                  title="Próxima carta"
                >
                  {deckItem.thumb ? (
                    <img
                      src={urlArte(deckItem.thumb)}
                      alt={deckItem.nome}
                      className="h-80 w-full bg-[#7a1414] object-contain p-3"
                    />
                  ) : (
                    <span className="flex h-80 items-center justify-center bg-[#7a1414] text-[12px] text-white/85">
                      sem arquivo local
                    </span>
                  )}
                </button>
              </div>
              <div className="mt-2 text-center">
                <div className="text-[12px] font-semibold text-txt">
                  {deckItem.titulo || deckItem.nome}
                </div>
                <div className="text-[11px] text-muted">
                  {deckItem.numero != null ? `#${deckItem.numero} · ` : ''}
                  {deckItem.serie || 'Acervo PNG'}
                  {deckItem.preco ? ` · ${deckItem.preco}` : ''}
                </div>
              </div>
              <div className="mt-2 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={recuarDeck}
                  className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-muted hover:text-txt"
                >
                  ‹ Anterior
                </button>
                <span className="text-[11px] text-muted tabular-nums">
                  {Math.min(deckIdx + 1, itens.length)}/{itens.length}
                </span>
                <button
                  type="button"
                  onClick={avancarDeck}
                  className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-muted hover:text-txt"
                >
                  Próxima ›
                </button>
                <button
                  type="button"
                  onClick={() => setAberta(deckItem)}
                  className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent"
                >
                  Ver grande
                </button>
              </div>
              <p className="mt-1 text-center text-[10.5px] text-muted">
                Pilhas de transparentes: uma carta de cada vez — clica na carta para avançar.
              </p>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {itens.map((it) => (
                <button
                  key={`${it.grupo}:${it.nome}`}
                  type="button"
                  onClick={() => setAberta(it)}
                  className="overflow-hidden rounded-[9px] border border-line bg-panel2/50 text-left hover:border-accent/50"
                >
                  {it.thumb ? (
                    <img
                      src={urlArte(it.thumb)}
                      alt={it.nome}
                      loading="lazy"
                      className="h-44 w-full bg-[#7a1414] object-contain p-1.5"
                    />
                  ) : (
                    <div className="flex h-44 w-full items-center justify-center bg-[#7a1414] text-[11px] text-white/85">
                      sem arquivo local
                    </div>
                  )}
                  <div className="space-y-0.5 px-2 pb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {it.numero != null && (
                        <span className="rounded bg-accent/15 px-1 py-0.5 font-mono text-[9.5px] font-bold text-accent">
                          #{it.numero}
                        </span>
                      )}
                      {it.serie && (
                        <span className="rounded bg-panel px-1 py-0.5 text-[9px] font-semibold uppercase text-muted">
                          {it.serie}
                        </span>
                      )}
                    </div>
                    <div className="truncar text-[11px] font-medium text-txt" title={it.nome}>
                      {it.titulo || it.nome}
                    </div>
                    <div className="text-[10px] text-muted tabular-nums">
                      {it.preco || grupos[it.grupo]?.rotulo || it.grupo}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {aberta && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setAberta(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[12px] border border-line bg-panel p-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold text-txt">
                  {aberta.titulo || aberta.nome}
                </div>
                <div className="text-[11px] text-muted">
                  {grupos[aberta.grupo]?.rotulo ?? aberta.grupo}
                  {aberta.numero != null ? ` · #${aberta.numero}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAberta(null)}
                className="rounded-[7px] border border-line bg-panel p-1.5 text-muted hover:text-txt"
                aria-label="Fechar"
              >
                <X size={14} />
              </button>
            </div>
            {aberta.full ? (
              <img
                src={urlArte(aberta.full)}
                alt={aberta.nome}
                className="max-h-[58vh] w-full rounded-[8px] bg-[#7a1414] object-contain"
              />
            ) : (
              <div className="flex h-40 items-center justify-center rounded-[8px] bg-[#7a1414] text-[12px] text-white/85">
                Sem arquivo local para esta peça (recorte do PDF ainda não sincronizado).
              </div>
            )}
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[11.5px] sm:grid-cols-3">
              {(
                [
                  ['Série', aberta.serie],
                  ['Preço', aberta.preco],
                  ['Dimensões', aberta.dimensoes],
                  ['Proporção', aberta.proporcao],
                  ['Uso', aberta.uso],
                  ['PNG original', aberta.png],
                ] as const
              )
                .filter(([, v]) => !!v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[10px] uppercase tracking-wide text-muted">{k}</dt>
                    <dd className="text-txt">{v}</dd>
                  </div>
                ))}
            </dl>
            {aberta.observacao && (
              <p className="mt-2 whitespace-pre-wrap text-[11.5px] text-muted">{aberta.observacao}</p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
