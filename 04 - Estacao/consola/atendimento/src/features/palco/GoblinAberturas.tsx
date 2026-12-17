import { Bell } from 'lucide-react'
import type { MensagemPonte } from '../mercurio/ponteMercurio'

/**
 * Widget do Goblin na aba Palco (coluna da esquerda): a trilha das aberturas de
 * chamadas ligadas a publicações (`palacio_id`). Só mostra — não publica, não
 * cobra e não cria fila: a chamada nasce no card da publicação ("Abrir chamada").
 */
export function GoblinAberturas({ mensagens }: { mensagens?: MensagemPonte[] }) {
  const ligadas = (mensagens ?? []).filter((m) => m.palacio_id != null)
  const abertas = ligadas
    .filter((m) => !m.resolvido)
    .sort((a, b) => (b.quando || '').localeCompare(a.quando || ''))
  const fechadas = ligadas.filter((m) => m.resolvido).length

  const hora = (iso?: string) => {
    if (!iso) return ''
    const d = new Date(iso)
    return Number.isNaN(d.getTime())
      ? ''
      : d.toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
  }

  return (
    <section className="rounded-[12px] border border-line bg-panel">
      <header className="flex items-center gap-2 border-b border-line px-3 py-2.5">
        <Bell size={13} className="text-amber-300" />
        <h2 className="text-[12px] font-semibold text-txt">Goblin · Aberturas</h2>
        <span className="ml-auto rounded-full border border-amber-400/45 bg-amber-400/15 px-1.5 py-0.2 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
          {abertas.length}
        </span>
      </header>

      {abertas.length === 0 ? (
        <p className="px-3 py-3 text-[11px] leading-snug text-muted">
          Sem aberturas ligadas a publicações. Usa{' '}
          <strong className="text-txt">Abrir chamada</strong> num card do Palco para o Goblin
          registar a trilha.
        </p>
      ) : (
        <ul className="divide-y divide-line/60">
          {abertas.slice(0, 12).map((m) => (
            <li key={m.id} className="px-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded border border-line bg-bg px-1.5 py-0.2 font-mono text-[10px] font-bold text-txt">
                  #{m.palacio_id}
                </span>
                <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.2 text-[9.5px] font-semibold uppercase text-amber-200">
                  aberto
                </span>
                {m.para && (
                  <span className="rounded-full border border-line bg-panel2 px-1.5 py-0.2 text-[9.5px] text-muted">
                    {m.para}
                  </span>
                )}
                <span className="ml-auto font-mono text-[9.5px] text-muted tabular-nums">
                  {hora(m.quando)}
                </span>
              </div>
              <p
                className="mt-1 line-clamp-2 text-[11px] leading-snug text-txt/90"
                title={m.assunto}
              >
                {m.assunto}
              </p>
            </li>
          ))}
        </ul>
      )}

      <footer className="border-t border-line px-3 py-2 text-[10px] leading-snug text-muted">
        {fechadas > 0 && <>{fechadas} fechada(s) · </>}Só trilha: o Goblin não publica nem cobra.
      </footer>
    </section>
  )
}
