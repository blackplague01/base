import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronRight, Map as MapIcon } from 'lucide-react'
import { get } from '../../lib/api'
import { MarkdownLeve } from './MesaDebateCard'

interface MapaDados {
  ok: boolean
  caminho: string
  atualizado_em: string
  markdown: string
  erro?: string
}

/**
 * Mapa & Regras do painel: uma unica fonte em git (`MAPA_E_REGRAS.md`),
 * lida do disco pelo hub. Sem copia no front, sem espelho com vontade propria:
 * o que se mostra e exatamente o que esta gravado.
 */
export function MapaRegrasCard() {
  const [aberto, setAberto] = useState(false)
  const mapa = useQuery({
    queryKey: ['mapa-painel'],
    queryFn: () => get<MapaDados>('/mapa'),
    staleTime: 60_000,
  })
  const dados = mapa.data
  const atualizado = dados?.atualizado_em
    ? dados.atualizado_em.replace('T', ' ').slice(0, 16)
    : 'sem leitura'

  return (
    <section className="rounded-[12px] border border-line bg-panel p-3.5">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="flex w-full items-center gap-2 text-left"
      >
        <MapIcon size={15} className="text-accent" />
        <h2 className="text-[13px] font-semibold text-txt">Mapa &amp; Regras do painel</h2>
        <span className="rounded-full bg-panel2 px-2 py-0.5 text-[10px] tabular-nums text-muted">
          {dados?.ok ? `lido ${atualizado}` : dados?.erro ?? 'a ler…'}
        </span>
        <span className="ml-auto text-muted">
          {aberto ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </span>
      </button>

      {dados?.caminho && (
        <div className="mt-1 truncar text-[10px] text-muted" title={dados.caminho}>
          fonte única: {dados.caminho}
        </div>
      )}

      {aberto && (
        <div className="mt-2 max-h-[460px] overflow-y-auto rounded-[8px] border border-line/70 bg-panel2/40 p-3">
          {dados?.markdown ? (
            <MarkdownLeve texto={dados.markdown} />
          ) : (
            <p className="text-[12px] text-muted">
              Mapa indisponível neste disco — o ficheiro canónico é{' '}
              <code className="rounded bg-panel px-1 font-mono text-[11px] text-accent">
                visor/atendimento/MAPA_E_REGRAS.md
              </code>
              .
            </p>
          )}
        </div>
      )}
    </section>
  )
}
