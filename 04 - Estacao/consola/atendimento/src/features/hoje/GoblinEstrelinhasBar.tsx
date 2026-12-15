import { AlertTriangle, Bell, CheckCircle2, Scale, ShieldCheck, Star } from 'lucide-react'

export interface EstrelaTipoInfo {
  estrelas: number
  max: number
  rotulo: string
  descricao: string
  ultima_prova: string
  lacuna: string
}

export interface GoblinEstrelinhasDados {
  total: number
  max_total: number
  tipos: {
    fecho: EstrelaTipoInfo
    boca: EstrelaTipoInfo
    vigia: EstrelaTipoInfo
    forma: EstrelaTipoInfo
  }
  impulso: string
  lacunas_ativas?: Array<{ tipo: string; erro: string; ocorrencias: number; em: string }>
  benchmark_ciclos?: number
}

const ORDEM_TIPOS: Array<{
  chave: keyof GoblinEstrelinhasDados['tipos']
  Icone: typeof CheckCircle2
  corAtiva: string
  corEstrela: string
}> = [
  {
    chave: 'fecho',
    Icone: CheckCircle2,
    corAtiva: 'text-emerald-400 border-emerald-400/45 bg-emerald-500/10',
    corEstrela: 'text-emerald-300 fill-emerald-300',
  },
  {
    chave: 'boca',
    Icone: ShieldCheck,
    corAtiva: 'text-[#c9a227] border-[#c9a227]/50 bg-[#c9a227]/10',
    corEstrela: 'text-[#c9a227] fill-[#c9a227]',
  },
  {
    chave: 'vigia',
    Icone: Bell,
    corAtiva: 'text-sky-300 border-sky-400/45 bg-sky-500/10',
    corEstrela: 'text-sky-300 fill-sky-300',
  },
  {
    chave: 'forma',
    Icone: Scale,
    corAtiva: 'text-violet-300 border-violet-400/45 bg-violet-500/10',
    corEstrela: 'text-violet-300 fill-violet-300',
  },
]

/**
 * Ícones de ponto embaixo do avatar do Goblin (msg_1797277821_a92333):
 * poucas estrelas com significado (fecho / boca / vigia / forma), anti-teatro.
 */
export function GoblinEstrelinhasBar({
  estrelinhas,
}: {
  estrelinhas?: GoblinEstrelinhasDados
}) {
  if (!estrelinhas?.tipos) return null
  return (
    <div
      className="mt-1.5 flex flex-wrap items-center justify-center gap-1"
      aria-label={`Estrelinhas do Goblin: ${estrelinhas.total} de ${estrelinhas.max_total}`}
      title={estrelinhas.impulso}
    >
      {ORDEM_TIPOS.map(({ chave, Icone, corAtiva, corEstrela }) => {
        const info = estrelinhas.tipos[chave]
        if (!info) return null
        const temLacuna = Boolean(info.lacuna)
        const ganhou = info.estrelas > 0
        const tooltip = [
          `${info.rotulo} (${info.estrelas}/${info.max}) — ${info.descricao}`,
          info.ultima_prova ? `Última prova: ${info.ultima_prova}` : 'Sem estrela provada ainda',
          temLacuna ? `Lacuna ativa: ${info.lacuna}` : '',
        ]
          .filter(Boolean)
          .join(' · ')
        return (
          <span
            key={chave}
            title={tooltip}
            className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[9.5px] leading-none transition ${
              temLacuna
                ? 'border-err/60 bg-err/15 text-err'
                : ganhou
                  ? corAtiva
                  : 'border-line/70 bg-panel2/70 text-muted/75'
            }`}
          >
            {temLacuna ? <AlertTriangle size={9} /> : <Icone size={9} />}
            <span className="inline-flex items-center gap-[1px]">
              {Array.from({ length: info.max }).map((_, idx) => (
                <Star
                  key={idx}
                  size={7.5}
                  className={
                    idx < info.estrelas ? corEstrela : 'text-muted/30'
                  }
                />
              ))}
            </span>
          </span>
        )
      })}
    </div>
  )
}
