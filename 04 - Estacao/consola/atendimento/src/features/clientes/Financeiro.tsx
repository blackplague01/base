import { TriangleAlert, ChevronRight, Wallet, Check } from 'lucide-react'
import type { ResumoAgenda, ResumoFinanceiro } from '../../types/api'
import { dinheiro, dinheiroCurto } from '../../lib/format'

/**
 * Barra unica com o resumo. Antes eram tres cartoes empilhados; numa tela
 * cheia isso empurrava a tabela para baixo e o olho nao achava o saldo.
 */
export function FinanceiroResumo({ f }: { f: ResumoFinanceiro }) {
  const semValor = f.fichas_com_valor === 0
  const pendentes = f.a_receber_count
  return (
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