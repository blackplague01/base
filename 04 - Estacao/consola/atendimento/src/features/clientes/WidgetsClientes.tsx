import { AlertCircle, CheckCircle2, Filter } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { get } from '../../lib/api'
import type { Cliente } from '../../types/api'

interface WidgetsClientesProps {
  clientes: Cliente[]
  onAbrir: (c: Cliente) => void
  onFiltrarSemIdeia?: () => void
  onFiltrarSemIg?: () => void
  onFiltrarConsentidos?: () => void
}

/**
 * Widgets da Casa Clientes (F3):
 * 1) Funil por situação ao vivo;
 * 2) Arquivo Vivo (fichas com consentimento de imagem);
 * 3) Lacunas (sem ideia, sem @ig, sem série, sem tema).
 */
export function WidgetsClientes({
  clientes,
  onAbrir,
  onFiltrarSemIdeia,
  onFiltrarSemIg,
  onFiltrarConsentidos,
}: WidgetsClientesProps) {
  const { funil, consentidos, lacunas } = useMemo(() => {
    const porSit = new Map<string, number>()
    const comConsent: Cliente[] = []
    let semIdeia = 0
    let semIg = 0
    let semSerie = 0
    let semTema = 0

    for (const c of clientes) {
      const sit = c.situacao || 'sem_situacao'
      porSit.set(sit, (porSit.get(sit) ?? 0) + 1)
      if (c.consentimento) comConsent.push(c)
      if (!c.ideia?.trim()) semIdeia++
      if (!c.instagram?.trim()) semIg++
      if (!c.serie?.trim()) semSerie++
      if (!c.tema?.trim()) semTema++
    }

    const funilOrdenado = Array.from(porSit.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)

    return {
      funil: funilOrdenado,
      consentidos: comConsent,
      lacunas: { semIdeia, semIg, semSerie, semTema },
    }
  }, [clientes])

  const blocosQ = useQuery({
    queryKey: ['blocos'],
    queryFn: () =>
      get<{ blocos?: Array<{ bloco: string; rotulo: string; total: number }> }>('/blocos'),
    staleTime: 30_000,
  })
  const blocos = blocosQ.data?.blocos ?? []

  return (
    <>
    <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
      {/* 1. Funil */}
      <div className="rounded-[12px] border border-line bg-panel p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-txt">
            <Filter size={13} className="text-accent" />
            Funil ({clientes.length})
          </span>
          <span className="text-[10.5px] text-muted">Clientes · DB</span>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {funil.map(([sit, qtd]) => (
            <span
              key={sit}
              className="rounded-full border border-line bg-bg px-2 py-0.5 text-txt tabular-nums"
            >
              {sit.replaceAll('_', ' ')} <b>{qtd}</b>
            </span>
          ))}
        </div>
      </div>

      {/* 2. Arquivo Vivo */}
      <div className="rounded-[12px] border border-line bg-panel p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-txt">
            <CheckCircle2 size={13} className="text-ok" />
            Arquivo Vivo ({consentidos.length})
          </span>
          {onFiltrarConsentidos && (
            <button
              type="button"
              onClick={onFiltrarConsentidos}
              className="text-[10.5px] text-accent hover:underline"
            >
              Filtrar
            </button>
          )}
        </div>
        {consentidos.length === 0 ? (
          <p className="text-[11.5px] text-muted">Nenhuma ficha com consentimento ainda.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {consentidos.slice(0, 6).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onAbrir(c)}
                className="rounded-full border border-ok/35 bg-ok/10 px-2 py-0.5 text-txt hover:border-ok"
                title={c.ideia || c.nome}
              >
                {c.nome}
                {c.ideia ? ` · ${c.ideia.slice(0, 18)}` : ''}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. Lacunas */}
      <div className="rounded-[12px] border border-line bg-panel p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-txt">
            <AlertCircle size={13} className="text-warn" />
            Lacunas de Ficha
          </span>
          <span className="text-[10.5px] text-muted">Qualidade</span>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={onFiltrarSemIdeia}
            className="rounded-full border border-warn/40 bg-warn/10 px-2 py-0.5 text-warn hover:bg-warn/20 tabular-nums"
          >
            Sem ideia: <b>{lacunas.semIdeia}</b>
          </button>
          <button
            type="button"
            onClick={onFiltrarSemIg}
            className="rounded-full border border-warn/40 bg-warn/10 px-2 py-0.5 text-warn hover:bg-warn/20 tabular-nums"
          >
            Sem @ig: <b>{lacunas.semIg}</b>
          </button>
          <span className="rounded-full border border-line bg-bg px-2 py-0.5 text-muted tabular-nums">
            Sem série: <b>{lacunas.semSerie}</b>
          </span>
          <span className="rounded-full border border-line bg-bg px-2 py-0.5 text-muted tabular-nums">
            Sem tema: <b>{lacunas.semTema}</b>
          </span>
        </div>
      </div>
    </section>

      {/* 4. Blocos (vistas do backend) */}
      <section className="rounded-[12px] border border-line bg-panel p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[12px] font-semibold text-txt">Blocos de cliente (vistas)</span>
          <span className="text-[10.5px] text-muted">§5 · contagens ao vivo</span>
        </div>
        {blocos.length === 0 ? (
          <p className="text-[11.5px] text-muted">
            {blocosQ.isLoading ? 'A carregar blocos…' : 'Sem dados de blocos.'}
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {blocos.map((b) => (
              <span
                key={b.bloco}
                className="rounded-full border border-line bg-bg px-2 py-0.5 text-txt tabular-nums"
                title={b.bloco}
              >
                {b.rotulo} <b>{b.total}</b>
              </span>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
