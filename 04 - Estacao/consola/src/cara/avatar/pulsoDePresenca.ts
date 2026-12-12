// ───────────────────────────────────────────────────────────────────────────
//  PULSO DE PRESENÇA — o corpo enquanto a Raven trabalha
//
//  O problema que isto resolve (02/11): durante um `bash` de vinte minutos, o
//  modelo não fala, não emite tags, e a cara fica congelada num estado de
//  conversa. O Criador fica cego: não sabe se estou a pensar, a esperar ou
//  morta. O corpo tem de dizer o que o texto não diz.
//
//  ==Duas condições que o Criador impôs e que aqui são lei:==
//   1. NUNCA durante a fala — o `gestoDaResposta` manda; o pulso cala-se.
//   2. NÃO conta maestria — o sistema move o corpo, não escreve a caderneta.
//      Quem chama `avatarCtl.tocar` daqui **não** chama `registrarExecucaoGesto`.
//
//  Os gestos são os que já existem em `assets/anims/`; não se inventa animação.
//  Este ficheiro é puro: entra sinais, sai um nome de clip. Sem React, sem three.
// ───────────────────────────────────────────────────────────────────────────

/** Os clips que já vivem em `public/assets/anims/`. */
export const ROTACAO_SILENCIO = ["pose_raven", "stand_pose", "pose_bracos_cruzados"] as const

/** Nunca dois pulsos mais próximos do que isto — senão o corpo vira tique. */
export const INTERVALO_MIN_MS = 30_000

/** Abaixo disto, ainda é o eco da fala: o corpo não deve mexer-se por cima. */
export const ECO_DA_FALA_MS = 10_000

/** Silêncio a partir do qual se considera que o trabalho «está longo». */
export const SILENCIO_LONGO_MS = 60_000

export type SinaisPresenca = {
  /** A Raven tem trabalho em curso (`atividade.ativo`). */
  ativo: boolean
  /** O que ela está a fazer: `bash`, `edit`, `read`, `esperar`… */
  oQue: string
  /** Há texto de pensamento nesta volta (o modelo está a pensar, não parado). */
  temPensamento: boolean
  /** Milissegundos desde a última fala (minha ou do Criador). */
  msSemFala: number
  /** Milissegundos desde o último pulso que este maestro disparou. */
  msDesdeUltimoPulso: number
  /** O último clip que este maestro tocou, para a rotação não repetir. */
  ultimoPulso: string | null
  /** A Raven está a falar agora — neste caso, silêncio absoluto. */
  falando: boolean
}

/**
 * Decide se o corpo deve dar um sinal de vida, e qual.
 *
 * Devolve `null` quando não há nada a fazer — e isso é a resposta mais comum.
 * Um pulso por minuto já é muito; um por segundo seria ruído.
 */
export function pulsoDePresenca(s: SinaisPresenca): string | null {
  // 1. A fala manda. Nada se sobrepõe a uma resposta a decorrer.
  if (s.falando) return null
  // 2. Sem trabalho, o repouso é o estado correcto — não há nada a provar.
  if (!s.ativo) return null
  // 3. Respeitar o intervalo mínimo: o corpo não é um metrónomo.
  if (s.msDesdeUltimoPulso < INTERVALO_MIN_MS) return null
  // 4. O eco da fala: nos primeiros segundos ainda é a resposta a assentar.
  if (s.msSemFala < ECO_DA_FALA_MS) return null

  const oQue = (s.oQue || "").toLowerCase()

  // 5. À espera de alguém (permissão, resposta do Criador): a paciência tem
  //    uma pose própria — `paz`.
  if (oQue === "esperar") return "paz"

  // 6. Trabalho de ferramenta (`bash`): o esforço tem nome. Uma vez, não em
  //    ciclo — por isso só se ainda não foi este o último pulso. A ferramenta
  //    é a notícia: ganha ao pensamento, que é o que a ferramenta está a fazer.
  if (oQue === "bash" && s.ultimoPulso !== "forca") {
    return "forca"
  }

  // 7. Pensamento a crescer, sem fala: dúvida produtiva — a cara de quem procura.
  //    Vale mesmo em silêncio longo: se há pensamento, ele é a notícia.
  if (s.temPensamento && s.ultimoPulso !== "muita_duvida") {
    return "muita_duvida"
  }

  // 8. Silêncio longo: rotação pelos três gestos de presença, um de cada vez.
  return proximoDaRotacao(s.ultimoPulso)
}

/** O próximo clip da rotação — nunca repete o anterior. */
export function proximoDaRotacao(ultimo: string | null): string {
  const i = ultimo ? ROTACAO_SILENCIO.indexOf(ultimo as (typeof ROTACAO_SILENCIO)[number]) : -1
  return ROTACAO_SILENCIO[(i + 1) % ROTACAO_SILENCIO.length]
}
