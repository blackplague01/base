// falas.ts — o drenador da voz (Degrau 4, 2026-10-28).
//
// O caminho da VOLTA: a consola escreve `visor/falas/<id>.json` e este dreno
// entrega ao agente. São 148 linhas que decidem, a cada 300 ms, **quem entrega o
// quê e quando** — e cada uma dessas decisões nasceu de um defeito real:
//
// - um cadeado de entrega pendurada bloqueava uma conversa para sempre;
// - uma fala endereçada a um pid morto ficava «em voo» a noite inteira;
// - uma fala ilegível travava a fila;
// - uma mensagem de 10 minutos era entregue como se fosse de agora.
//
// ==Aqui isso deixa de ser um comentário perdido num ficheiro de 2 300 linhas e
// passa a um módulo com prova ponta a ponta== (`fumo_falas.test.ts` constrói o
// visor de verdade e exige a entrega).
import { closeSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs"
import { dirname, join } from "node:path"

export type ContextoFalas = {
  /** A pasta das falas em espera (`visor/falas`). */
  falaDir: string
  /** A conversa à vista (a reserva quando a fala não traz sessão). */
  sessaoAtual: () => string
  /** O dono da fala ainda vive? Pergunta-se ao sistema, não se adivinha. */
  pidVivo: (pid: number) => boolean
  /** O cadeado genérico (também usado fora daqui). */
  reclamarEm: (caminho: string, prefixo: string, id: string) => boolean
  /** A entrega verdadeira (`session.prompt`). */
  entregarFala: (
    texto: string,
    sessao?: string,
    modelo?: string,
    interrompida?: boolean,
    ouvidoAte?: string,
  ) => Promise<boolean>
  /** A corrente de cada conversa (sessões diferentes correm em paralelo). */
  filasPorSessao: Map<string, Promise<void>>
  enfileirarPorSessao: (chave: string, tarefa: () => Promise<void>) => void
  /** O contador de «N em fila» que a consola mostra. */
  mudarFila: (ses: string, delta: number) => void
  /** O relógio (injectável para provar em teste). */
  agora?: () => number
}

const MAX_IDADE_MS = 10 * 60_000

/**
 * O CADEADO LEGADO: o plugin antigo (`fala_usuario.json`) usa este ficheiro.
 * Durante a transição, quem o criar primeiro entrega; o outro recua — assim a
 * fila nova e o nervo antigo nunca entregam a MESMA fala duas vezes.
 */
function criarReclamarLegado(falaDir: string) {
  return function reclamarLegado(id: string): boolean {
    try {
      const fd = openSync(join(dirname(falaDir), `fala_${id}.claim`), "wx")
      closeSync(fd)
      return true
    } catch {
      return false
    }
  }
}

export function criarDrenarFalas(ctx: ContextoFalas): () => void {
  const agora = ctx.agora ?? (() => Date.now())
  const reclamarLegado = criarReclamarLegado(ctx.falaDir)
  const caminhoDoCadeado = (id: string) => join(ctx.falaDir, `fala_${id}.claim`)
  const caminhoDoCadeadoLegado = (id: string) => join(dirname(ctx.falaDir), `fala_${id}.claim`)

  /** Solta tudo o que prende uma fala: o pedido e os dois cadeados. */
  const soltar = (caminho: string, id: string) => {
    try {
      rmSync(caminho, { force: true })
    } catch {
      /* silêncio */
    }
    try {
      rmSync(caminhoDoCadeado(id), { force: true })
    } catch {
      /* silêncio */
    }
    try {
      rmSync(caminhoDoCadeadoLegado(id), { force: true })
    } catch {
      /* silêncio */
    }
  }

  return function drenarFalas() {
    let entradas: string[] = []
    try {
      mkdirSync(ctx.falaDir, { recursive: true })
      entradas = readdirSync(ctx.falaDir)
        .filter((n) => n.endsWith(".json"))
        .sort()
      // Limpa cadeados de mensagens que já não existem (crash/restart).
      //
      // ==DEFEITO APANHADO A 2026-10-28, AO EXTRAIR:== a comparação era feita
      // contra `` `${id}.json` `` — mas a lista tem os NOMES dos ficheiros
      // (`fala_<id>.json`). Nunca casava, e por isso **todos** os cadeados eram
      // apagados a cada passagem de 300 ms: o «em voo não se toca» abaixo nunca
      // protegia, e num turno lento a mesma fala podia ser reclamada e entregue
      // outra vez. A prova está em `falas.test.ts` («cadeado existente = em voo»).
      for (const nome of readdirSync(ctx.falaDir)) {
        if (!nome.endsWith(".claim")) continue
        const id = nome.slice("fala_".length, -".claim".length)
        if (!entradas.includes(`fala_${id}.json`)) {
          try {
            rmSync(join(ctx.falaDir, nome), { force: true })
          } catch {
            /* silêncio */
          }
        }
      }
    } catch {
      return
    }

    for (const nome of entradas) {
      const caminho = join(ctx.falaDir, nome)
      let d: any
      try {
        d = JSON.parse(readFileSync(caminho, "utf8"))
      } catch {
        try {
          rmSync(caminho, { force: true })
        } catch {
          /* silêncio */
        }
        continue
      }
      const id = String(d?.id ?? "").trim()
      const texto = String(d?.texto ?? "").trim()
      const alvo = String(d?.alvo ?? "").trim()
      const sessao = String(d?.sessao ?? "").trim()
      // ==O MOTOR VIAJA NA FALA== — a escolha da ABA activa, escrita no pedido.
      const modelo = String(d?.modelo ?? "").trim()
      // ==A RAVEN FOI CALADA A MEIO== (o Criador falou por cima): o agente tem
      // de saber que a resposta anterior ficou pela metade.
      const interrompida = d?.interrompida === true || d?.interrompida === "1"
      // ==ONDE FOI CORTADA:== a frase em voz no momento da interrupção.
      const ouvidoAte = String(d?.ouvido_ate ?? "").trim()
      if (!id || !texto) {
        try {
          rmSync(caminho, { force: true })
        } catch {
          /* silêncio */
        }
        continue
      }
      // ENDEREÇO (multi-execução): só o plugin com este pid entrega. E se o pid
      // que a pediu já morreu (opencode reiniciado), ninguém a entrega:
      // retira-se AQUI — antes do cadeado, senão o «em voo» ficava eterno e
      // bloqueava a fila dessa conversa.
      if (alvo && String(process.pid) !== alvo) {
        if (ctx.pidVivo(Number(alvo))) continue
        soltar(caminho, id)
        continue
      }
      // Mensagem velha (mais de 10 min) É ABANDONADA — e o cadeado morre com
      // ela. A idade mede-se ANTES do «em voo»: um cadeado de uma entrega que
      // ficou pendurada (servidor mudo, processo morto) bloqueava a fala para
      // sempre, e a fila dessa conversa nunca mais andava.
      try {
        if (agora() - statSync(caminho).mtimeMs > MAX_IDADE_MS) {
          soltar(caminho, id)
          continue
        }
      } catch {
        /* sem stat: segue */
      }
      // ==EM VOO NÃO SE TOCA:== se o cadeado existe, a mensagem JÁ foi entregue
      // (a promessa do opencode ainda não resolveu). Não se apaga uma mensagem
      // que está a caminho só porque o turno demora.
      let emVoo = false
      try {
        statSync(caminhoDoCadeado(id))
        emVoo = true
      } catch {
        emVoo = false
      }
      if (emVoo) continue
      // O CADEADO: um ficheiro por fala, uma entrega só.
      if (!ctx.reclamarEm(caminho, "fala", id)) continue
      // O CADEADO LEGADO: se o plugin antigo já reclamou esta fala, a fila nova
      // retira-se. Se fomos nós os primeiros, ele também se retira.
      if (!reclamarLegado(id)) {
        try {
          rmSync(caminho, { force: true })
        } catch {
          /* silêncio */
        }
        try {
          rmSync(caminhoDoCadeado(id), { force: true })
        } catch {
          /* silêncio */
        }
        continue
      }
      const destino = sessao || ctx.sessaoAtual() || "__global"
      const claim = caminhoDoCadeado(id)
      const claimLegado = caminhoDoCadeadoLegado(id)
      // Já há um turno na frente? Então esta fala ESPERA a vez — conta-se.
      const atras = ctx.filasPorSessao.has(destino)
      if (atras) ctx.mudarFila(destino, +1)
      ctx.enfileirarPorSessao(destino, async () => {
        if (atras) ctx.mudarFila(destino, -1)
        const ok = await ctx.entregarFala(texto, sessao, modelo, interrompida, ouvidoAte)
        if (ok) {
          try {
            rmSync(caminho, { force: true })
          } catch {
            /* silêncio */
          }
          try {
            rmSync(claim, { force: true })
          } catch {
            /* silêncio */
          }
        } else {
          // Falhou (sem cliente): solta os cadeados para tentar de novo.
          try {
            rmSync(claim, { force: true })
          } catch {
            /* silêncio */
          }
          try {
            rmSync(claimLegado, { force: true })
          } catch {
            /* silêncio */
          }
        }
      })
    }
  }
}
