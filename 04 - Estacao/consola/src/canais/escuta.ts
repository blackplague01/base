// ───────────────────────────────────────────────────────────────────────────
//  SUBSISTEMA DE ESCUTA HANDS-FREE DA RAVEN
//
//  - Captura contínua de áudio do microfone com SpeechRecognition (pt-BR)
//  - VAD com cancelamento de eco: distingue a voz do UTILIZADOR da voz da
//    Raven que sai nos altifalantes (é o que permite o barge-in)
//  - Supressão de eco: sem VAD, o que se ouve durante a fala é descartado
//  - Envio automático ao nervo da Raven via falar()
// ───────────────────────────────────────────────────────────────────────────

import { falar } from "./hub"
import { AudioRaven } from "./audio"
import { deveAceitarTranscricao, vadMicrofone } from "./vad"
import { usarLoja } from "../estado/loja"

class EscutaSubsystem {
  public ativo = false
  public ouvindo = false
  public transcricaoAtual = ""
  private reconhecedor: any = null
  private vigiaVad: number | null = null
  public onStatus?: (ouvindo: boolean, texto: string, finalizado: boolean) => void
  /** Avisa a consola ANTES de enviar ao nervo — para a barra acender já, mesmo
   *  quando o envio veio da VOZ (não do teclado). ==Enviar é trabalhar.== */
  public onEnvio?: () => void
  /** O utilizador falou por cima: a Raven foi interrompida. */
  public onInterrompeu?: () => void

  public async alternar(forcar?: boolean): Promise<boolean> {
    const novo = forcar !== undefined ? !!forcar : !this.ativo
    if (novo) {
      await this.iniciar()
    } else {
      this.parar()
    }
    return this.ativo
  }

  public async iniciar(): Promise<boolean> {
    if (typeof window === "undefined") return false
    const SpeechRecognitionClass =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

    if (!SpeechRecognitionClass) {
      console.warn("[ESCUTA RAVEN] Navegador sem suporte à SpeechRecognition API.")
      return false
    }

    try {
      this.reconhecedor = new SpeechRecognitionClass()
      this.reconhecedor.lang = "pt-BR"
      this.reconhecedor.continuous = true
      this.reconhecedor.interimResults = true
      this.reconhecedor.maxAlternatives = 1

      this.reconhecedor.onstart = () => {
        this.ouvindo = true
        if (this.onStatus) this.onStatus(true, "", false)
      }

      this.reconhecedor.onspeechstart = () => {
        // Se a Raven estiver falando, o que se ouve pode ser eco dela.
        if (this.deveIgnorarEco()) return
        this.ouvindo = true
        if (this.onStatus) this.onStatus(true, "...", false)
      }

      this.reconhecedor.onspeechend = () => {
        this.ouvindo = false
        if (this.onStatus) this.onStatus(false, "", false)
      }

      this.reconhecedor.onresult = async (evento: any) => {
        // Supressão de eco: durante a fala da Raven, o que o microfone apanha
        // é a voz DELA — a não ser que o VAD diga que é o utilizador.
        if (this.deveIgnorarEco()) {
          return
        }

        let textoFinal = ""
        let textoParcial = ""

        for (let i = evento.resultIndex; i < evento.results.length; ++i) {
          const res = evento.results[i]
          if (res.isFinal) {
            textoFinal += res[0].transcript
          } else {
            textoParcial += res[0].transcript
          }
        }

        const t = (textoFinal || textoParcial).trim()
        this.transcricaoAtual = t
        if (this.onStatus) {
          this.onStatus(this.ouvindo, t, !!textoFinal)
        }

        if (textoFinal.trim()) {
          console.log("[ESCUTA RAVEN] Fala do usuário capturada:", textoFinal.trim())
          // Se a Raven estava a falar, esta fala é uma INTERRUPÇÃO: ela foi
          // calada a meio. A memória de interrupção diz-lho.
          const interrompida = AudioRaven.estaFalando()
          if (interrompida) {
            AudioRaven.marcarInterrupcao()
            this.onInterrompeu?.()
          }
          this.onEnvio?.() // a barra acende já — a voz também põe a Raven a trabalhar
          // ==O ENDEREÇO VIAJA NA VOZ TAMBÉM (F5):== a fala ditada entra na ABA À
          // VISTA — não na viva por omissão. ==Sem isto, falar numa conversa
          // entregava noutra:== era o mesmo defeito do teclado, pela boca.
          const est = usarLoja.getState()
          const sessao = est.abaAtiva || est.stats?.sessao || est.sessoes?.viva || ""
          const modelo = est.modeloPorAba[sessao] || est.modeloVisivel
          if (sessao && modelo && !est.modeloPorAba[sessao]) {
            est.definirModeloAba(sessao, modelo)
          }
          AudioRaven.interromperFala()
          await falar(
            textoFinal.trim(),
            est.alvo,
            sessao,
            modelo,
            interrompida,
            interrompida ? AudioRaven.textoInterrompido() : "",
          )
        }
      }

      this.reconhecedor.onerror = (e: any) => {
        if (e.error === "no-speech") return
        if (e.error === "not-allowed") {
          this.parar()
        }
      }

      this.reconhecedor.onend = () => {
        if (this.ativo) {
          setTimeout(() => {
            if (this.ativo && this.reconhecedor) {
              try {
                this.reconhecedor.start()
              } catch {
                /* silêncio */
              }
            }
          }, 300)
        }
      }

      this.reconhecedor.start()
      this.ativo = true
      this.iniciarVad()
      return true
    } catch (err) {
      console.warn("[ESCUTA RAVEN] Falha ao iniciar reconhecimento:", err)
      this.parar()
      return false
    }
  }

  /**
   * O VAD é o que permite INTERROMPER a Raven a falar: sem ele, o que o
   * microfone apanha durante a fala dela é descartado por ser eco.
   */
  private iniciarVad(): void {
    if (this.vigiaVad !== null) return
    void vadMicrofone.iniciar().then((ok) => {
      if (!ok) {
        console.warn(
          "[ESCUTA RAVEN] VAD indisponível: a escuta continua, mas sem interrupção por fala.",
        )
      }
    })
    // Vigia o VAD: quando o utilizador fala por cima, a Raven cala-se.
    this.vigiaVad = window.setInterval(() => {
      const s = vadMicrofone.snapshot
      if (!s.ativo || !s.aFalar) return
      if (!AudioRaven.estaFalando()) return
      AudioRaven.interromperFala()
      console.log("[ESCUTA RAVEN] Interrompida por fala do utilizador.")
      this.onInterrompeu?.()
    }, 150)
  }

  /**
   * Eco: durante a fala da Raven, o microfone ouve-a nos altifalantes.
   * Só se o VAD disser que o utilizador está a falar é que passa.
   */
  private deveIgnorarEco(): boolean {
    const s = vadMicrofone.snapshot
    return !deveAceitarTranscricao(AudioRaven.estaFalando(), s.ativo, s.aFalar)
  }

  public parar(): void {
    this.ativo = false
    this.ouvindo = false
    if (this.vigiaVad !== null) {
      clearInterval(this.vigiaVad)
      this.vigiaVad = null
    }
    vadMicrofone.parar()
    if (this.reconhecedor) {
      try {
        this.reconhecedor.abort()
      } catch {
        /* silêncio */
      }
      this.reconhecedor = null
    }
    if (this.onStatus) this.onStatus(false, "", true)
  }
}

export const EscutaRaven = new EscutaSubsystem()
