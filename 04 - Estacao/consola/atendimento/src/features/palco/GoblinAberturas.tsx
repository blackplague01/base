import { Bell } from 'lucide-react'
import type { MensagemPonte } from '../mercurio/ponteMercurio'

/**
 * Widget do Goblin no cabeçalho do Palco (ao lado dos contadores): a trilha das
 * aberturas de chamadas ligadas a publicações (`palacio_id`). O círculo do
 * avatar tem o mesmo tamanho do círculo da Mesa (80px) e toca o vídeo aprovado
 * `goblin-widget-migalha-v2.mp4`. Só mostra — não publica, não cobra e não cria
 * fila: a chamada nasce no card da publicação ("Abrir chamada").
 */
export function GoblinAberturas({ mensagens }: { mensagens?: MensagemPonte[] }) {
  const ligadas = (mensagens ?? []).filter((m) => m.palacio_id != null)
  const abertas = ligadas
    .filter((m) => !m.resolvido)
    .sort((a, b) => (b.quando || '').localeCompare(a.quando || ''))
  const fechadas = ligadas.filter((m) => m.resolvido).length
  const avatar = `${import.meta.env.BASE_URL}avatars/goblin-widget-migalha-v2.mp4`
  const poster = `${import.meta.env.BASE_URL}avatars/goblin.png`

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
    <section
      className="flex items-start gap-3 rounded-[12px] border border-line bg-panel2/60 px-3 py-2.5"
      aria-label="Goblin · Aberturas"
    >
      {/* Círculo do avatar — mesmo tamanho do rail da Mesa (h-20 w-20) */}
      <div className="relative shrink-0">
        <video
          src={avatar}
          poster={poster}
          autoPlay
          loop
          muted
          playsInline
          className="h-20 w-20 rounded-full border-2 border-amber-400/45 bg-[#0c0d13] object-cover"
        />
        <span
          title={`${abertas.length} abertura(s) ligada(s) a publicações`}
          className="absolute -right-1 -top-1 inline-flex min-w-[20px] items-center justify-center rounded-full border border-amber-400/60 bg-amber-400/20 px-1 font-mono text-[10px] font-bold text-amber-200 tabular-nums"
        >
          {abertas.length}
        </span>
      </div>

      <div className="min-w-0 w-[300px] max-w-full">
        <div className="flex items-center gap-1.5">
          <Bell size={12} className="text-amber-300" />
          <h2 className="text-[12px] font-semibold text-txt">Goblin · Aberturas</h2>
        </div>

        {abertas.length === 0 ? (
          <p className="mt-1 text-[11px] leading-snug text-muted">
            Sem aberturas ligadas a publicações. Abre um card do Palco (botão{' '}
            <strong className="text-txt">Expandir</strong>) e usa{' '}
            <strong className="text-txt">Abrir chamada</strong> para o Goblin registar a trilha.
          </p>
        ) : (
          <ul className="mt-1.5 flex flex-col gap-1">
            {abertas.slice(0, 4).map((m) => (
              <li
                key={m.id}
                className="flex items-center gap-1.5 rounded-[7px] border border-line/70 bg-bg/50 px-1.5 py-1"
                title={m.assunto}
              >
                <span className="shrink-0 rounded border border-line bg-bg px-1 font-mono text-[10px] font-bold text-txt">
                  #{m.palacio_id}
                </span>
                {m.para && (
                  <span className="shrink-0 rounded-full border border-amber-400/40 bg-amber-400/10 px-1.5 text-[9.5px] font-semibold text-amber-200">
                    {m.para}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-[10.5px] text-txt/85">
                  {m.assunto}
                </span>
                <span className="shrink-0 font-mono text-[9px] text-muted tabular-nums">
                  {hora(m.quando)}
                </span>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-1.5 text-[10px] leading-snug text-muted">
          {fechadas > 0 && <>{fechadas} fechada(s) · </>}Só trilha: o Goblin não publica nem cobra.
        </p>
      </div>
    </section>
  )
}
