// ───────────────────────────────────────────────────────────────────────────
//  SUBSISTEMA DE ÁUDIO, VOZ DORA & SFX CONTEXTUAIS DA RAVEN
//
//  - Conecta com o WebAudio API (AudioContext + AnalyserNode FFT)
//  - Desbloqueio de autoplay no primeiro gesto do usuário
//  - Modulação fonética em tempo real (Lip-Sync via FFT)
//  - Síntese de fala neural com Voz Dora (/api/tts)
//  - 21 Efeitos sonoros contextuais do AudioContextBank do motor (/sfx/)
// ───────────────────────────────────────────────────────────────────────────

import { Metricas } from "./metricas"
import {
  dividirFrases,
  limparParaVoz,
  normalizarTexto,
  picarEmFrases,
} from "./fala"

export { dividirFrases, limparParaVoz, normalizarTexto, picarEmFrases }

/** A IDENTIDADE DA VOZ: um perfil = voz do bridge + andamento.
 *  `voz` é o nome que viaja no POST /api/tts; o bridge resolve o blend. */
export type PerfilVoz = {
  id: string
  nome: string
  voz: string
  speed: number
  /** Timbre aplicado no bridge (FFmpeg). Ausente = voz crua. */
  preset?: string
}

export const PERFIS_VOZ: PerfilVoz[] = [
  { id: "dora", nome: "Dora", voz: "dora", speed: 1.0 },
  { id: "doce", nome: "Doce", voz: "dora_doce", speed: 0.92 },
  { id: "veludo", nome: "Veludo", voz: "dora_doce", speed: 0.9, preset: "veludo" },
]

export const SOM_ESTADO: Record<string, string> = {
  Foco: "female_awesome.mp3",
  Alegria: "female_laughter.mp3",
  Duvida: "female_uhm_negative.mp3",
  Surpresa: "female_sorprise.mp3",
  Tristeza: "female_sigh.mp3",
  Frustracao: "female_oh-no.mp3",
  Concordancia: "female_yes.mp3",
  Corvo: "crow.mp3",
  Coleta: "coleta.wav",
  Negacao: "female_no.mp3",
  Curiosidade: "female_hmm.mp3",
  Dor: "female_pain.mp3",
  Raiva: "female_angry.mp3",
  Medo: "female_gasp.mp3",
  Alivio: "female_alivio.mp3",
  Sussurro: "female_whisper.mp3",
  Divertida: "female_hehehehe.mp3",
  Contemplacao: "female_casual-humming.mp3",
  Afeto: "female_kissing-lips.mp3",
  Intimo: "female_horny_sigh.mp3",
  Vigilia: "female_heavy-girl-breathing.mp3",
}

/** Nomes emitidos pelo hub em `sons` (`[SOUND:x]`) → ficheiro em `/sfx/`. */
export const SOM_NOME: Record<string, string> = {
  awesome: "female_awesome.mp3",
  laughter: "female_laughter.mp3",
  uhm_negative: "female_uhm_negative.mp3",
  sorprise: "female_sorprise.mp3",
  sigh: "female_sigh.mp3",
  oh_no: "female_oh-no.mp3",
  yes: "female_yes.mp3",
  crow: "crow.mp3",
  coleta: "coleta.wav",
  no: "female_no.mp3",
  hmm: "female_hmm.mp3",
  pain: "female_pain.mp3",
  angry: "female_angry.mp3",
  gasp: "female_gasp.mp3",
  alivio: "female_alivio.mp3",
  whisper: "female_whisper.mp3",
  hehehehe: "female_hehehehe.mp3",
  humming: "female_casual-humming.mp3",
  kissing_lips: "female_kissing-lips.mp3",
  horny_sigh: "female_horny_sigh.mp3",
  breathing: "female_heavy-girl-breathing.mp3",
}

/** Ação de uma frase: expressão/sons que a consola aplica quando o áudio começa.
 *  `texto` é o que se EXIBE; `fala` é o que se DIZ (limpo, sem marcação). */
export type AcaoFrase = {
  texto: string
  fala?: string
  estado?: string
  sons?: string[]
  /** O gesto do corpo pedido pela frase (`[ANIM:pose_raven]`). */
  anim?: string
  /** A frase já está fechada? (no parcial, a última ainda está a crescer) */
  fechada?: boolean
  /** Postura sustentada, ex.: "braco_dir=cintura, cabeca=inclinada_dir". */
  postura?: string
}

type ItemFala = { texto: string; acao?: AcaoFrase }

class AudioSubsystem {
  private ctx: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private dadosFreq: Uint8Array | null = null
  private fonteAtual: AudioBufferSourceNode | null = null
  private analyserLigado = false
  private somUltimoMs: Record<string, number> = {}
  /** Token de cancelamento da fala em cadeia: pararVoz() incrementa-o; cada
   *  cadeia guarda o seu e abandona em silêncio se o token mudar. */
  private geracaoFala = 0

  /** Fila da fala em fluxo (texto parcial do plugin). */
  private geracaoFluxo = 0
  private filaFluxo: ItemFala[] = []
  private tocandoFluxo = false
  private fraseAtual: string | null = null
  private sessoesFluxo = new Map<string, { texto: string; frases: number; fim: boolean }>()
  private fluxosFinalizados = new Set<string>()
  private ultimoFluxoId: string | null = null
  /** A parte (resposta) que está a falar neste momento. */
  private parteAtual: string | null = null
  /** Respostas que foram ultrapassadas: o final delas já não se fala. */
  private partesSuperadas = new Set<string>()

  /** Chamado quando o áudio de uma frase começa: aplica expressão/sons. */
  public onAcaoFrase: ((acao: AcaoFrase) => void) | null = null

  public vozAtiva = true
  public somContextualAtivo = true
  public amplitudeAudio = 0
  /** A voz escolhida (persiste entre sessões). */
  public perfilVoz: PerfilVoz = PERFIS_VOZ[0]
  /** Janela da BOCA (visual): vem do evento e sobrevive à falha do TTS. */
  public falandoAte = 0
  /** Janela da VOZ (áudio real): só existe enquanto o áudio toca. */
  public vozAte = 0
  /** Texto que está a ser falado agora (para registar o que ficou por dizer). */
  public textoEmVoz = ""

  constructor() {
    try {
      this.vozAtiva = localStorage.getItem("consola_voz") !== "0"
      // Sons começam OFF; só ligam por escolha explícita (consola_sons = "1").
      this.somContextualAtivo = localStorage.getItem("consola_sons") === "1"
      const perfil = localStorage.getItem("consola_voz_perfil")
      if (perfil) {
        this.perfilVoz = PERFIS_VOZ.find((p) => p.id === perfil) ?? PERFIS_VOZ[0]
      }
    } catch {
      this.vozAtiva = true
      this.somContextualAtivo = false
    }

    // Autoplay unlock nos primeiros gestos do usuário
    if (typeof window !== "undefined") {
      const destravar = () => {
        this.obterContexto()
      }
      ;["pointerdown", "keydown", "touchstart"].forEach((evt) => {
        window.addEventListener(evt, destravar, { once: true })
      })
    }
  }

  public obterContexto(): AudioContext | null {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (AudioContextClass) {
        this.ctx = new AudioContextClass()
        this.analyser = this.ctx.createAnalyser()
        this.analyser.fftSize = 128
        this.analyser.smoothingTimeConstant = 0.7
        this.dadosFreq = new Uint8Array(this.analyser.frequencyBinCount)
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume()
    }
    return this.ctx
  }

  private garantirSaida(ctx: AudioContext): void {
    if (this.analyser && !this.analyserLigado) {
      this.analyser.connect(ctx.destination)
      this.analyserLigado = true
    }
  }

  public alternarVoz(forcar?: boolean): boolean {
    this.vozAtiva = forcar !== undefined ? !!forcar : !this.vozAtiva
    try {
      localStorage.setItem("consola_voz", this.vozAtiva ? "1" : "0")
    } catch {
      /* silêncio */
    }
    if (this.vozAtiva) {
      this.obterContexto()
    } else {
      this.pararVoz()
    }
    return this.vozAtiva
  }

  /** A IDENTIDADE DA VOZ: troca o perfil ativo (id de `PERFIS_VOZ`). */
  public definirPerfilVoz(id: string): PerfilVoz {
    const achado = PERFIS_VOZ.find((p) => p.id === id)
    if (achado) this.perfilVoz = achado
    try {
      localStorage.setItem("consola_voz_perfil", this.perfilVoz.id)
    } catch {
      /* silêncio */
    }
    return this.perfilVoz
  }

  /** Passa ao perfil seguinte — o botão do rodapé não abre menu. */
  public ciclarPerfilVoz(): PerfilVoz {
    const i = PERFIS_VOZ.findIndex((p) => p.id === this.perfilVoz.id)
    const seguinte = PERFIS_VOZ[(i + 1) % PERFIS_VOZ.length]
    return this.definirPerfilVoz(seguinte.id)
  }

  public alternarSomContextual(forcar?: boolean): boolean {
    this.somContextualAtivo = forcar !== undefined ? !!forcar : !this.somContextualAtivo
    try {
      localStorage.setItem("consola_sons", this.somContextualAtivo ? "1" : "0")
    } catch {
      /* silêncio */
    }
    return this.somContextualAtivo
  }

  /** A Raven está a FALAR agora (áudio real a tocar)? */
  public estaFalando(): boolean {
    return performance.now() < this.vozAte
  }

  /** Registo de interrupção: a fala foi cortada a meio. */
  private interrompidoEm = 0
  private interrompidoTexto = ""

  /** Marca que a fala em curso foi interrompida (barge-in do utilizador). */
  public marcarInterrupcao(): void {
    this.interrompidoEm = performance.now()
    this.interrompidoTexto = this.textoEmVoz
  }

  /** Interrompe a fala em curso. Devolve true se foi MESMO uma interrupção
   *  (a Raven estava a falar) — é o que o agente tem de saber. */
  public interromper(): boolean {
    const cortada = this.estaFalando()
    if (cortada) this.marcarInterrupcao()
    // A parte interrompida fica superada: o final dela não repete a fala.
    if (this.parteAtual) {
      this.partesSuperadas.add(this.parteAtual)
      this.parteAtual = null
    }
    this.interromperFala()
    return cortada
  }

  /** Houve interrupção há pouco? (janela de 60 s) */
  public houveInterrupcao(): boolean {
    return this.interrompidoEm > 0 && performance.now() - this.interrompidoEm < 60000
  }

  /** Texto que ficou por dizer quando a interrupção aconteceu. */
  public textoInterrompido(): string {
    return this.interrompidoTexto
  }

  public pararVoz(): void {
    // Invalida qualquer cadeia em curso (a fala em cadeia toca em série).
    this.geracaoFala++
    this.geracaoFluxo++
    this.filaFluxo = []
    this.sessoesFluxo.clear()
    this.fluxosFinalizados.clear()
    this.ultimoFluxoId = null
    this.fraseAtual = null
    this.vozAte = 0
    this.parteAtual = null
    if (this.fonteAtual) {
      try {
        this.fonteAtual.stop()
        this.fonteAtual.disconnect()
      } catch {
        /* silêncio */
      }
      this.fonteAtual = null
    }
    this.amplitudeAudio = 0
  }

  /** Interrupção do usuário: para a fala E fecha a janela da boca. */
  public interromperFala(): void {
    this.pararVoz()
    this.falandoAte = 0
    this.vozAte = 0
    this.amplitudeAudio = 0
  }

  /** Abre a janela de fala a partir do EVENTO (paridade com o visor antigo):
   *  a boca articula mesmo sem voz — a Dora refina a janela por cima quando o
   *  áudio chega. Assim o busto nunca fica mudo se a ponte TTS (Kokoro) falhar. */
  public abrirFala(duracaoMs: number): void {
    const dur = Number(duracaoMs)
    if (dur > 0) this.falandoAte = performance.now() + dur
  }

  /** Toca um AudioBuffer e resolve quando termina (ou quando a cadeia é
   *  cancelada — `pararVoz()` faz `stop()`, e o `onended` resolve na mesma). */
  private tocarBuffer(ctx: AudioContext, buffer: AudioBuffer): Promise<void> {
    return new Promise((resolve) => {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      if (this.analyser) {
        source.connect(this.analyser)
        this.garantirSaida(ctx)
      } else {
        source.connect(ctx.destination)
      }
      source.onended = () => {
        if (this.fonteAtual === source) {
          this.fonteAtual = null
          this.amplitudeAudio = 0
        }
        resolve()
      }
      source.start(0)
      this.fonteAtual = source
    })
  }

  /** A VOZ — em cadeia. O Kokoro trunca aos 800 caracteres; aqui picamos a
   *  resposta em frases curtas e tocamo-las em fila, ==pré-buscando a seguinte
   *  enquanto a atual toca==. Assim a Raven fala a resposta INTEIRA, não só o
   *  princípio. Devolve a duração total tocada (0 se a voz está desligada). */
  public async reproduzirVozDora(texto: string, acoes?: AcaoFrase[]): Promise<number> {
    if (!this.vozAtiva || (!texto && !acoes?.length)) return 0
    const ctx = this.obterContexto()
    if (!ctx) return 0

    this.pararVoz() // corta o que estivesse a falar...
    const minhaGeracao = this.geracaoFala // ...e esta cadeia é a geração viva.

    const itens: ItemFala[] = []
    if (acoes && acoes.length > 0) {
      for (const acao of acoes) {
        // `fala` é o texto limpo que o hub preparou; `texto` é o de exibição.
        const partes = picarEmFrases(acao.fala || limparParaVoz(acao.texto))
        partes.forEach((t, i) => {
          itens.push({ texto: t, acao: i === 0 ? acao : undefined })
        })
      }
    }
    if (itens.length === 0) {
      for (const t of picarEmFrases(limparParaVoz(texto))) itens.push({ texto: t })
    }
    if (itens.length === 0) return 0

    const buscar = (i: number) =>
      fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: itens[i].texto,
          voice: this.perfilVoz.voz,
          speed: this.perfilVoz.speed,
          preset: this.perfilVoz.preset,
        }),
      }).then((r) => (r.ok ? r.arrayBuffer() : null))

    let duracaoTotal = 0
    let tocou = false
    let proxima = buscar(0) // pré-busca: pipelina o 1.º pedido
    for (let i = 0; i < itens.length; i++) {
      if (minhaGeracao !== this.geracaoFala) break
      const t0 = performance.now()
      const buf = await proxima
      if (minhaGeracao !== this.geracaoFala) break
      if (i + 1 < itens.length) proxima = buscar(i + 1) // pipelina o seguinte
      if (!buf) {
        // ==A VOZ FALHOU, A CARA NÃO (2026-10-25):== sem áudio a frase era
        // saltada inteira — e levava consigo a ação (estado/sons) que trazia.
        const acaoSemVoz = itens[i].acao
        if (acaoSemVoz) this.onAcaoFrase?.(acaoSemVoz)
        continue
      }
      try {
        const audioBuffer = await ctx.decodeAudioData(buf)
        if (minhaGeracao !== this.geracaoFala) break
        Metricas.registrar("Áudio TTS", performance.now() - t0, "Dora")
        const duracaoMs = audioBuffer.duration * 1000
        duracaoTotal += duracaoMs
        const acao = itens[i].acao
        if (acao) this.onAcaoFrase?.(acao)
        this.textoEmVoz = itens[i].texto
        this.falandoAte = performance.now() + duracaoMs // refina a janela por pedaço
        this.vozAte = performance.now() + duracaoMs // só há voz enquanto o áudio toca
        tocou = true
        await this.tocarBuffer(ctx, audioBuffer)
      } catch (err) {
        console.warn("[AUDIO RAVEN] Pedaço de voz falhou:", err)
      }
    }
    // Nenhum pedaço tocou (TTS em baixo): a boca articula na mesma, pela
    // duração estimada — o rosto nunca fica mudo.
    if (!tocou) {
      const estimado = Math.max(1200, Math.min(texto.length * 80, 16000))
      this.abrirFala(estimado)
    }
    return duracaoTotal
  }

  /** Fala em fluxo: recebe texto parcial e enfileira só frases completas. */
  public atualizarFluxo(
    id: string,
    texto: string,
    fim = false,
    acoes?: AcaoFrase[],
  ): void {
    if (!this.vozAtiva || !id || !texto) return
    if (this.fluxosFinalizados.has(id)) return
    if (this.partesSuperadas.has(id)) return

    // ==UMA RESPOSTA NOVA SUPERA A ANTERIOR==: o Criador interrompeu e o
    // agente já começou outra. A anterior deixa de se falar.
    if (this.parteAtual && this.parteAtual !== id) {
      this.partesSuperadas.add(this.parteAtual)
      this.pararVoz()
    }
    this.parteAtual = id

    let sessao = this.sessoesFluxo.get(id)
    if (!sessao) {
      if (this.sessoesFluxo.size > 0) this.interromperFala()
      sessao = { texto: "", frases: 0, fim: false }
      this.sessoesFluxo.set(id, sessao)
    }
    this.ultimoFluxoId = id
    sessao.texto = texto

    // ==FONTE ÚNICA DAS FRASES==: o hub já as divide (e sabe quais estão
    // fechadas). Só quando o evento não traz `frases` é que a consola divide
    // por conta própria.
    if (acoes && acoes.length > 0) {
      let fechadas = 0
      for (const a of acoes) {
        if (a.fechada === false) break
        fechadas++
      }
      for (let i = sessao.frases; i < fechadas; i++) {
        const a = acoes[i]
        this.enfileirarFluxo([{ texto: a.fala || a.texto, acao: a }])
      }
      sessao.frases = Math.max(sessao.frases, fechadas)
    } else {
      const { completas } = dividirFrases(limparParaVoz(texto))
      for (let i = sessao.frases; i < completas.length; i++) {
        this.enfileirarFluxo([{ texto: completas[i] }])
      }
      sessao.frases = Math.max(sessao.frases, completas.length)
    }

    if (fim) sessao.fim = true
  }

  /** O evento final chegou: fecha o fluxo, anexa ações por frase ou cai no one-shot. */
  public finalizarFluxo(
    id: string | undefined,
    texto: string,
    acoes?: AcaoFrase[],
  ): void {
    if (!this.vozAtiva || !texto) return
    const chave = id || this.ultimoFluxoId || undefined
    if (chave && this.fluxosFinalizados.has(chave)) return
    // ==RESPOSTA SUPERADA==: o Criador interrompeu e já há outra a falar. O
    // final antigo não se repete (e não volta a arrastar a voz atrás da nova).
    if (id && this.partesSuperadas.has(id)) return
    if (id && this.parteAtual && this.parteAtual !== id) {
      this.partesSuperadas.add(id)
      return
    }
    const sessao = chave ? this.sessoesFluxo.get(chave) : undefined
    if (chave && sessao) {
      this.atualizarFluxo(chave, texto, true, acoes)
      const { resto } = dividirFrases(limparParaVoz(texto))
      if (resto) this.enfileirarFluxo([{ texto: resto }])

      if (acoes && acoes.length > 0) {
        this.anexarAcoes(acoes)
        // A primeira frase pode já estar a tocar: aplica a ação dela agora.
        if (this.fraseAtual) {
          const alvo = normalizarTexto(this.fraseAtual)
          const acao = acoes.find((a) => normalizarTexto(a.texto) === alvo)
          if (acao) this.onAcaoFrase?.(acao)
        }
      }

      this.sessoesFluxo.delete(chave)
      this.fluxosFinalizados.add(chave)
      if (this.ultimoFluxoId === chave) this.ultimoFluxoId = null
      return
    }
    if (chave) this.fluxosFinalizados.add(chave)
    // ==DIAGNÓSTICO DA VOZ DUPLICADA (2026-10-28):== chegar aqui com uma `chave`
    // que o fluxo NÃO conhece significa que os parciais usaram outro id (o
    // `e.id`) e o final trouxe outro (o `e.part_id`). A resposta é então dita
    // INTEIRA outra vez, depois de o streaming já a ter dito em parte — é o
    // «às vezes» que se ouve. ==O aviso nomeia a causa em vez de a esconder.==
    if (chave && !sessao) {
      console.warn(
        `[AUDIO RAVEN] fala final sem sessão em fluxo (chave=${chave}, emFluxo=${[...this.sessoesFluxo.keys()].join(",") || "nenhuma"}) — a resposta vai ser dita outra vez`,
      )
    } else if (!chave) {
      console.warn("[AUDIO RAVEN] fala final sem chave — não há como saber o que já foi dito")
    }
    void this.reproduzirVozDora(texto, acoes)
  }

  private enfileirarFluxo(itens: ItemFala[]): void {
    const limpos = itens
      .map((item) => ({ ...item, texto: item.texto.trim() }))
      .filter((item) => item.texto.length > 0)
    if (limpos.length === 0) return
    this.filaFluxo.push(...limpos)
    void this.bombearFluxo()
  }

  /** Liga cada ação à frase pendente correspondente (texto normalizado). */
  private anexarAcoes(acoes: AcaoFrase[]): void {
    let j = 0
    for (const item of this.filaFluxo) {
      if (item.acao) continue
      const alvo = normalizarTexto(item.texto)
      while (j < acoes.length && !normalizarTexto(acoes[j].texto).startsWith(alvo)) j++
      if (j < acoes.length) {
        item.acao = acoes[j]
        j++
      }
    }
  }

  private async buscarFrase(frase: string): Promise<ArrayBuffer | null> {
    try {
      const resp = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: frase,
          voice: this.perfilVoz.voz,
          speed: this.perfilVoz.speed,
          preset: this.perfilVoz.preset,
        }),
      })
      return resp.ok ? await resp.arrayBuffer() : null
    } catch {
      return null
    }
  }

  private async bombearFluxo(): Promise<void> {
    if (this.tocandoFluxo) return
    this.tocandoFluxo = true
    const geracao = this.geracaoFluxo
    // ==SINTETIZAR EM PARALELO, TOCAR EM ORDEM== (como o VTuber): enquanto a
    // frase atual toca, a seguinte já está a ser sintetizada. Sem isto, o Kokoro
    // em CPU (dezenas de segundos por frase) deixava um silêncio entre frases.
    let proxima: Promise<ArrayBuffer | null> | null = null
    try {
      while (this.filaFluxo.length > 0 && geracao === this.geracaoFluxo) {
        const item = this.filaFluxo.shift()!
        const ctx = this.obterContexto()
        if (!ctx) break
        const buf = await (proxima ?? this.buscarFrase(item.texto))
        proxima =
          this.filaFluxo.length > 0 ? this.buscarFrase(this.filaFluxo[0].texto) : null
        if (geracao !== this.geracaoFluxo) break
        if (!buf) {
          // ==A VOZ FALHOU, A CARA NÃO (2026-10-25):== a ação da frase não pode
          // morrer com o Kokoro (nem com um timeout do TTS).
          if (item.acao) this.onAcaoFrase?.(item.acao)
          continue
        }
        try {
          const audio = await ctx.decodeAudioData(buf)
          if (geracao !== this.geracaoFluxo) break
          this.fraseAtual = item.texto
          if (item.acao) this.onAcaoFrase?.(item.acao)
          this.textoEmVoz = item.texto
          this.falandoAte = performance.now() + audio.duration * 1000
          this.vozAte = performance.now() + audio.duration * 1000
          await this.tocarBuffer(ctx, audio)
          if (this.fraseAtual === item.texto) this.fraseAtual = null
        } catch (err) {
          console.warn("[AUDIO RAVEN] Frase em fluxo falhou:", err)
        }
      }
    } finally {
      this.tocandoFluxo = false
      // ==A BOMBA TEM DE VOLTAR COM A GERAÇÃO DE AGORA==: se a fila ganhou
      // frases durante um cancelamento, a geração antiga já não as serve —
      // sem isto, a Raven calava-se para sempre depois de uma interrupção.
      if (this.filaFluxo.length > 0) {
        void this.bombearFluxo()
      }
    }
  }

  /** Toca os sons explícitos de `[SOUND:x]`; ignora nomes desconhecidos. */
  public tocarSons(nomes: string[]): void {
    if (!this.somContextualAtivo) return
    for (const nome of nomes) {
      const chave = String(nome).trim().toLowerCase()
      const ficheiro = SOM_NOME[chave]
      if (ficheiro) void this.tocarFicheiro(ficheiro, chave)
    }
  }

  public async tocarSomContextual(estado: string): Promise<void> {
    if (!this.somContextualAtivo) return
    const ficheiro = SOM_ESTADO[estado]
    if (!ficheiro) return
    await this.tocarFicheiro(ficheiro, estado)
  }

  private async tocarFicheiro(ficheiro: string, chave: string): Promise<void> {
    const agora = performance.now()
    if (this.somUltimoMs[chave] && agora - this.somUltimoMs[chave] < 4000) return
    this.somUltimoMs[chave] = agora

    const ctx = this.obterContexto()
    if (!ctx) return

    try {
      const resp = await fetch("/sfx/" + ficheiro)
      if (!resp.ok) return
      const buf = await ctx.decodeAudioData(await resp.arrayBuffer())

      this.garantirSaida(ctx)
      const src = ctx.createBufferSource()
      src.buffer = buf
      if (this.analyser) {
        src.connect(this.analyser)
      } else {
        src.connect(ctx.destination)
      }
      src.start(0)
    } catch {
      /* a voz do motor não derruba a consola */
    }
  }

  /** Atualiza o cálculo da amplitude instantânea via FFT para o Lip-Sync */
  public obterAmplitudeInstantanea(): number {
    if (
      this.analyser &&
      this.dadosFreq &&
      (this.fonteAtual || performance.now() < this.falandoAte)
    ) {
      this.analyser.getByteFrequencyData(this.dadosFreq as any)
      let soma = 0
      const bins = Math.min(16, this.dadosFreq.length)
      for (let i = 0; i < bins; i++) {
        soma += this.dadosFreq[i]
      }
      const ampInstantanea = soma / (bins * 255)
      this.amplitudeAudio += (ampInstantanea - this.amplitudeAudio) * 0.45
      return this.amplitudeAudio
    }
    this.amplitudeAudio = 0
    return 0
  }
}

export const AudioRaven = new AudioSubsystem()

if (import.meta.env.DEV && typeof window !== "undefined") {
  ;(window as unknown as { __RAVEN_AUDIO__?: unknown }).__RAVEN_AUDIO__ = AudioRaven
}
