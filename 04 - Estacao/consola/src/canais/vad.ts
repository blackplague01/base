// ───────────────────────────────────────────────────────────────────────────
//  VAD — deteção de voz do utilizador (energia + histerese)
//
//  O problema que resolve: enquanto a Raven fala, o microfone ouve-a nos
//  altifalantes. Antes, a escuta simplesmente ignorava tudo nesse período —
//  o utilizador não conseguia interrompê-la.
//
//  A chave é o cancelamento de eco do navegador: pedido com
//  `echoCancellation: true`, o WebKit/WebRTC remove a voz que está a sair
//  dos altifalantes do próprio separador. O que sobra é a voz do utilizador.
//
//  A deteção é por ENERGIA (RMS), não por fonética: barata, sem dependências
//  e suficiente para distinguir "silêncio" de "alguém a falar".
//
//  Histerese: o utilizador tem de falar ~180 ms para ser considerado
//  (ataque) e tem de calar-se ~700 ms para o estado cair (queda). Sem isto,
//  uma tosse ou um clique fariam a Raven calar-se a meio.
// ───────────────────────────────────────────────────────────────────────────

export type OpcoesVad = {
  /** Limiar de RMS (0..1) a partir do qual se considera que há voz. */
  limiar?: number
  /** Milissegundos de voz contínua para confirmar que é o utilizador. */
  ataqueMs?: number
  /** Milissegundos de silêncio para voltar ao repouso. */
  quedaMs?: number
  /** Intervalo de amostragem do nível. */
  passoMs?: number
}

type EstadoVad = {
  /** Nível de RMS atual (0..1). */
  nivel: number
  /** O utilizador está a falar (após histerese). */
  aFalar: boolean
  /** Houve uma transição de silêncio -> fala (edge). */
  inicio: boolean
  /** Houve uma transição de fala -> silêncio (edge). */
  fim: boolean
  /** O microfone está ligado e a medir. */
  ativo: boolean
  /** Razão pela falha (ex.: "permissao", "sem-suporte"). */
  erro?: string
}

const ESTADO_INICIAL: EstadoVad = {
  nivel: 0,
  aFalar: false,
  inicio: false,
  fim: false,
  ativo: false,
}

export class VadMicrofone {
  private opcoes: Required<OpcoesVad>
  private stream: MediaStream | null = null
  private ctx: AudioContext | null = null
  private analisador: AnalyserNode | null = null
  private dados: Float32Array<ArrayBuffer> | null = null
  private temporizador: number | null = null
  private acimaDesde = 0
  private abaixoDesde = 0
  private estado: EstadoVad = { ...ESTADO_INICIAL }

  constructor(opcoes: OpcoesVad = {}) {
    this.opcoes = {
      limiar: opcoes.limiar ?? 0.035,
      ataqueMs: opcoes.ataqueMs ?? 180,
      quedaMs: opcoes.quedaMs ?? 700,
      passoMs: opcoes.passoMs ?? 50,
    }
  }

  public get snapshot(): EstadoVad {
    return { ...this.estado }
  }

  /** Liga o microfone e começa a medir. Devolve false se não for possível. */
  public async iniciar(): Promise<boolean> {
    if (this.estado.ativo) return true
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      this.estado = { ...this.estado, erro: "sem-suporte" }
      return false
    }

    try {
      // `echoCancellation` é o que separa a voz do utilizador da voz da Raven
      // que sai nos altifalantes. Sem isto, o barge-in seria imposible.
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      const ClasseCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      if (!ClasseCtx) {
        this.estado = { ...this.estado, erro: "sem-suporte" }
        this.parar()
        return false
      }

      this.ctx = new ClasseCtx()
      if (this.ctx.state === "suspended") {
        try {
          await this.ctx.resume()
        } catch {
          /* o gesto do utilizador há de destravar */
        }
      }

      const fonte = this.ctx.createMediaStreamSource(this.stream)
      this.analisador = this.ctx.createAnalyser()
      this.analisador.fftSize = 1024
      this.analisador.smoothingTimeConstant = 0.2
      this.dados = new Float32Array(this.analisador.fftSize)
      fonte.connect(this.analisador)

      this.estado = { ...ESTADO_INICIAL, ativo: true }
      this.temporizador = window.setInterval(() => this.medir(), this.opcoes.passoMs)
      return true
    } catch (e) {
      const erro = e instanceof Error ? e.name : "desconhecido"
      this.estado = { ...this.estado, erro }
      this.parar()
      return false
    }
  }

  /** Desliga o microfone e liberta o hardware. */
  public parar(): void {
    if (this.temporizador !== null) {
      clearInterval(this.temporizador)
      this.temporizador = null
    }
    if (this.stream) {
      for (const faixa of this.stream.getTracks()) faixa.stop()
      this.stream = null
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {
        /* nada a fazer */
      })
      this.ctx = null
    }
    this.analisador = null
    this.dados = null
    this.acimaDesde = 0
    this.abaixoDesde = 0
    this.estado = { ...ESTADO_INICIAL }
  }

  private medir(): void {
    if (!this.analisador || !this.dados) return

    this.analisador.getFloatTimeDomainData(this.dados)
    let soma = 0
    for (let i = 0; i < this.dados.length; i++) soma += this.dados[i] * this.dados[i]
    const rms = Math.sqrt(soma / this.dados.length)
    const agora = performance.now()

    let inicio = false
    let fim = false

    if (rms >= this.opcoes.limiar) {
      this.acimaDesde = this.acimaDesde || agora
      this.abaixoDesde = 0
      if (!this.estado.aFalar && agora - this.acimaDesde >= this.opcoes.ataqueMs) {
        this.estado.aFalar = true
        inicio = true
      }
    } else {
      this.abaixoDesde = this.abaixoDesde || agora
      this.acimaDesde = 0
      if (this.estado.aFalar && agora - this.abaixoDesde >= this.opcoes.quedaMs) {
        this.estado.aFalar = false
        fim = true
      }
    }

    this.estado = { ...this.estado, nivel: rms, inicio, fim }
  }
}

export const vadMicrofone = new VadMicrofone()

/**
 * A DECISÃO — o que se ouve é eco da Raven ou a voz do utilizador?
 *
 *   - A Raven não está a falar  → aceita sempre.
 *   - A Raven está a falar:
 *       · sem VAD (sem microfone) → ignora (comportamento antigo, seguro);
 *       · com VAD e o utilizador a falar → aceita (barge-in);
 *       · com VAD e silêncio → ignora (é eco).
 *
 * Função pura: testável sem microfone.
 */
export function deveAceitarTranscricao(
  ravenAFalar: boolean,
  vadAtivo: boolean,
  utilizadorAFalar: boolean,
): boolean {
  if (!ravenAFalar) return true
  if (!vadAtivo) return false
  return utilizadorAFalar
}
