import type { Cliente, GrupoEtapa, SituacaoInfo } from '../../types/api'
import { etapaAccent, etapaRotulo } from '../../constants/visual'
import { quando } from '../../lib/format'

/**
 * Quadro por etapa. E a vista "onde esta cada um" -- a lista responde "quem
 * eu falo hoje". Ficam as duas de proposito: sao perguntas diferentes.
 *
 * Nao ha arrastar-e-soltar: mover o cartao para "Agendados" sem uma data
 * marcada recriaria o problema atual (um estado que pede data e nao tem onde
 * por). Enquanto o arrasto nao exigir a data, o quadro e so leitura.
 */
export function QuadroClientes({
  clientes,
  etapas,
  situacoes,
  onAbrir,
}: {
  clientes: Cliente[]
  etapas: GrupoEtapa[]
  situacoes: SituacaoInfo[]
  onAbrir: (c: Cliente) => void
}) {
  const rotulo = new Map(situacoes.map((s) => [s.id, s]))

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {etapas.map((etapa) => {
        const lista = clientes.filter((c) => c.etapa === etapa.id)
        return (
          <section
            key={etapa.id}
            className={`flex flex-col gap-2 rounded-[12px] border border-line bg-panel p-2.5 ${etapaAccent[etapa.id] ?? ''}`}
          >
            <header className="flex items-center gap-2 px-1">
              <span className="font-semibold">
                {etapa.rotulo || etapaRotulo[etapa.id]}
              </span>
              <span className="rounded-full bg-panel2 px-2 py-0.5 text-[11px] tabular-nums text-muted">
                {lista.length}
              </span>
            </header>

            {lista.map((c) => (
              <Cartao key={c.id} c={c} info={rotulo.get(c.situacao)} onAbrir={() => onAbrir(c)} />
            ))}

            {lista.length === 0 && (
              <p className="px-1 py-3 text-[12px] text-muted">nada nesta faixa</p>
            )}
          </section>
        )
      })}
    </div>
  )
}

function Cartao({
  c,
  info,
  onAbrir,
}: {
  c: Cliente
  info?: SituacaoInfo
  onAbrir: () => void
}) {
  return (
    <button
      type="button"
      onClick={onAbrir}
      className="flex flex-col gap-1 rounded-[9px] border border-line bg-panel2 px-2.5 py-2 text-left hover:border-accent/50"
    >
      <span className="truncar font-medium" title={c.nome}>
        {c.nome}
      </span>
      <span className="flex items-center gap-1.5 text-[11px] text-muted">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: 'var(--cat, var(--color-muted))' }} />
        <span className="truncar">{info?.rotulo ?? c.situacao}</span>
      </span>
      {c.proxima_acao_em && (
        <span className={`text-[11px] ${c.proxima_vencida ? 'text-warn' : 'text-muted'}`}>
          {c.proxima_vencida ? 'venceu' : 'falar'} {quando(c.proxima_acao_em)}
        </span>
      )}
      {c.saldo_num !== null && c.saldo_num > 0 && (
        <span className="text-[11px] tabular-nums text-warn">
          saldo {c.saldo_num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}
        </span>
      )}
    </button>
  )
}
