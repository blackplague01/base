// ───────────────────────────────────────────────────────────────────────────
//  MÉTRICAS — a latência REAL dos módulos, medida no browser.
//
//  Regra do projeto: nunca um número sem a sua fonte. Cada módulo registra o
//  seu tempo por operação; aqui guardamos uma JANELA deslizante e devolvemos a
//  média E a mediana. Uma leitura isolada de latência mente tanto quanto uma de
//  sentimento — por isso o mostrador nunca mostra um número só.
//
//  Isto é a resposta ao painel que dizia «/Visão | Ativa | 12ms/» sem medir
//  nada. Aqui, se não houver amostras, não há linha.
// ───────────────────────────────────────────────────────────────────────────

const JANELA = 60

export type ResumoModulo = {
  modulo: string
  estado: string
  n: number
  media: number
  mediana: number
}

function media(xs: number[]): number {
  if (!xs.length) return 0
  return xs.reduce((a, b) => a + b, 0) / xs.length
}

function mediana(xs: number[]): number {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

class MetricasSubsystem {
  private janelas = new Map<string, { estado: string; tempos: number[] }>()

  /** Registra uma medição de `ms` para um módulo, com o seu estado/modo atual. */
  public registrar(modulo: string, ms: number, estado = ""): void {
    if (!Number.isFinite(ms) || ms < 0) return
    let j = this.janelas.get(modulo)
    if (!j) {
      j = { estado, tempos: [] }
      this.janelas.set(modulo, j)
    }
    if (estado) j.estado = estado
    j.tempos.push(ms)
    if (j.tempos.length > JANELA) j.tempos.shift()
  }

  /** O resumo honesto de cada módulo que já reportou. */
  public resumo(): ResumoModulo[] {
    const fora: ResumoModulo[] = []
    for (const [modulo, j] of this.janelas) {
      fora.push({
        modulo,
        estado: j.estado,
        n: j.tempos.length,
        media: media(j.tempos),
        mediana: mediana(j.tempos),
      })
    }
    return fora
  }
}

export const Metricas = new MetricasSubsystem()
