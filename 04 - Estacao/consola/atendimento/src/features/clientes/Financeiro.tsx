import { TriangleAlert, ChevronRight, Wallet, Check, CalendarRange } from 'lucide-react'
import type { ResumoAgenda, ResumoFinanceiro } from '../../types/api'
import { diaCurto, dinheiro, dinheiroCurto } from '../../lib/format'

/**
 * Barra unica com o resumo geral + card da semana corrente.
 */
export function FinanceiroResumo({ f }: { f: ResumoFinanceiro }) {
  const semValor = f.fichas_com_valor === 0
  const pendentes = f.a_receber_count
  const sem = f.semana
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[12px] border border-line bg-panel px-4 py-3">
        {semValor ? (
          <span className="text-muted">
            Nenhum valor anotado ainda. Preencha <b className="text-txt">Valor total</b> e{' '}
            <b className="text-txt">Já pago</b> nas fichas para ver o caixa.
          </span>
        ) : (
          <>
            <Item
              rotulo="a receber"
              valor={dinheiro(f.a_receber)}
              cor={pendentes > 0 ? 'text-warn' : 'text-ok'}
              icone={pendentes > 0 ? <TriangleAlert size={13} /> : <Check size={13} />}
            />
            <Item rotulo="já entrou" valor={dinheiro(f.pago)} cor="text-ok" />
            <Item rotulo="contratado" valor={dinheiro(f.total)} cor="text-txt" />
            <Item
              rotulo={pendentes === 1 ? 'cliente devendo' : 'clientes devendo'}
              valor={String(pendentes)}
              cor={pendentes > 0 ? 'text-warn' : 'text-muted'}
            />
            <Item rotulo="já quitados" valor={String(f.quitadas)} cor="text-muted" />
          </>
        )}
      </div>

      {sem && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[12px] border border-line bg-panel2/60 px-4 py-2.5 text-[12.5px]">
          <span className="flex items-center gap-1.5 font-semibold text-txt">
            <CalendarRange size={14} className="text-accent" />
            Semana ({diaCurto(sem.inicio)} — {diaCurto(sem.fim)})
          </span>
          <Item rotulo="sessões" valor={String(sem.sessoes)} cor="text-txt" />
          <Item rotulo="entrou na semana" valor={dinheiro(sem.entrou)} cor="text-ok" />
          <Item
            rotulo="falta receber (semana)"
            valor={dinheiro(sem.a_receber)}
            cor={sem.a_receber > 0 ? 'text-warn' : 'text-muted'}
          />
          <Item
            rotulo={sem.vencido_count === 1 ? 'cobrança vencida' : 'cobranças vencidas'}
            valor={sem.vencido > 0 ? dinheiro(sem.vencido) : '0'}
            cor={sem.vencido > 0 ? 'text-warn' : 'text-muted'}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line bg-panel px-4 py-2.5 text-[12px]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="flex items-center gap-1.5 font-semibold text-txt">
            <Wallet size={14} className="text-accent2" />
            Meta 2027: {dinheiro(50000)}
          </span>
          <span className="text-muted">
            Marco até mar/2027: <b className="text-txt">{dinheiro(4200)}/mês</b>
          </span>
          <span className="text-muted">
            Base atual: <b className="text-ok">{dinheiro(f.pago)}</b> pago ·{' '}
            <b className="text-txt">{dinheiro(f.total)}</b> contratado
          </span>
        </div>
        <span className="rounded-full border border-line bg-bg px-2.5 py-0.5 text-[11px] tabular-nums text-muted">
          {Math.min(100, Math.round((f.pago / 50000) * 100))}% da meta anual
        </span>
      </div>
    </div>
  )
}

function Item({
  rotulo,
  valor,
  cor,
  icone,
}: {
  rotulo: string
  valor: string
  cor: string
  icone?: React.ReactNode
}) {
  return (
    <span className="flex items-baseline gap-1.5">
      <b className={`text-[15px] tabular-nums ${cor}`}>{valor}</b>
      <span className="flex items-center gap-1 text-muted">
        {icone}
        {rotulo}
      </span>
    </span>
  )
}

/**
 * Quem tem dinheiro dentro e ainda nao tem data. E a fila que machuca:
 * a venda existe, a agenda nao.
 */
export function AlertaAgenda({ agenda }: { agenda: ResumoAgenda }) {
  if (agenda.sem_data.length === 0) return null
  const n = agenda.sem_data.length
  return (
    <div className="flex items-center gap-2 rounded-[10px] border border-warn/40 bg-warn/10 px-3 py-2 text-warn">
      <TriangleAlert size={15} />
      <span>
        <b>
          {n} {n === 1 ? 'cliente pagou' : 'clientes pagaram'}
        </b>{' '}
        e ainda {n === 1 ? 'não tem data' : 'não têm data'} marcada
      </span>
      <span className="truncar text-muted" title={agenda.sem_data.map((f) => f.nome).join(', ')}>
        {agenda.sem_data.map((f) => f.nome).join(', ')}
      </span>
    </div>
  )
}

/** Quem ainda deve, em accordion: ate 5 linhas e o resto sob demanda. */
export function PendentesAccordion({ f }: { f: ResumoFinanceiro }) {
  if (f.pendentes.length === 0) return null
  return (
    <details className="group rounded-[12px] border border-line bg-panel">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-muted hover:text-txt">
        <ChevronRight
          size={14}
          className="transition group-open:rotate-90"
          aria-hidden
        />
        <span className="truncar">
          <b className="text-warn">{f.a_receber_count}</b> com saldo em aberto — ver
          quem deve
        </span>
      </summary>
      <ul className="divide-y divide-line border-t border-line">
        {f.pendentes.map((p) => (
          <li key={p.id} className="flex items-center gap-3 px-4 py-2">
            <Wallet size={13} className="shrink-0 text-muted" aria-hidden />
            <span className="truncar">{p.nome}</span>
            {p.vencida && (
              <span className="rounded-full bg-warn/15 px-2 py-0.5 text-[10.5px] font-semibold text-warn">
                vencido
              </span>
            )}
            <span className="ml-auto shrink-0 tabular-nums">
              <b className="text-warn">{dinheiro(p.saldo)}</b>
              <span className="text-muted">
                {' '}
                de {dinheiroCurto(p.total)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </details>
  )
}