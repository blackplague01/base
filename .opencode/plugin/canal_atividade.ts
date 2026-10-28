// canal_atividade.ts — as decisões PURAS do canal de ATIVIDADE.
//
// Três perguntas, três respostas sem efeitos (para se poderem provar em teste):
//
// 1. DE QUE CONVERSA É ESTA PARTE? (`sessaoDaParte`)
//    ==A verdade vem do evento.== O `sessionID` da própria parte manda; se ele não
//    vier, procura-se a mensagem a que a parte pertence; se nem isso, NÃO se
//    adivinha — devolve vazio e quem chama não escreve no canal de ninguém.
//    Era aqui que nascia a testemunha órfã: uma ferramenta da conversa A atribuída
//    à conversa que estava à vista (B), e a barra de B ficava acesa para sempre.
//
// 2. A TESTEMUNHA AINDA VALE? (`testemunhaVencida`)
//    Nenhuma ferramenta, raciocínio ou espera pode ficar «a trabalhar» indefinidamente.
//    Passado o limite sem um único sinal, a testemunha é dada por morta e a barra
//    apaga-se. ==O silêncio longo não é trabalho — é abandono.==
//
// 3. ESTE CANAL É HERANÇA DE UM MORTO? (`atividadeHerdada`)
//    Ao arrancar, o plugin não herda a mentira do processo anterior: um canal com
//    `ativo: true` cujo dono já não vive é limpo. ==Um reinício nunca mostra
//    trabalho que não existe.==

/** Sem sinal durante este tempo, a testemunha é dada por vencida. */
export const LIMITE_TESTEMUNHA_MS = 30 * 60_000

/** Uma fala que espera há mais do que isto já não está «em fila» — está perdida. */
export const LIMITE_FILA_MS = 10 * 60_000

/**
 * A sessão de uma parte de mensagem, sem adivinhar.
 * Ordem: `sessionID` da parte → sessão da `messageID` (mapa do que já se viu) → "".
 */
export function sessaoDaParte(
  parte: { sessionID?: unknown; messageID?: unknown },
  sessaoDaMensagem: { get(chave: string): string | undefined },
): string {
  const propria = String(parte?.sessionID ?? "").trim()
  if (propria) return propria
  const msg = String(parte?.messageID ?? "").trim()
  if (!msg) return ""
  return String(sessaoDaMensagem.get(msg) ?? "").trim()
}

/** Verdadeiro quando não há carimbo ou quando ele já passou do limite. */
export function testemunhaVencida(
  ultimoSinal: number | undefined,
  agora: number,
  limite: number = LIMITE_TESTEMUNHA_MS,
): boolean {
  if (!Number.isFinite(ultimoSinal) || (ultimoSinal as number) <= 0) return true
  return agora - (ultimoSinal as number) > limite
}

/**
 * Um canal de atividade que diz `ativo: true` no instante do arranque é sempre
 * herança: ==esta instância ainda não tem testemunha nenhuma, logo nada pode estar
 * a correr.== Só se poupa o canal de OUTRO processo que ainda viva (duas TUIs).
 * `vivo` pergunta ao sistema.
 */
export function atividadeHerdada(
  canal: unknown,
  pidAtual: number,
  vivo: (pid: number) => boolean,
): boolean {
  const o = canal as { ativo?: unknown; de?: unknown } | null
  if (!o || typeof o !== "object" || o.ativo !== true) return false
  const de = Number(o.de)
  if (!Number.isInteger(de) || de <= 0) return true // ativo sem dono = mentira
  if (de === pidAtual) return true // mesmo pid, instância nova: nada corre ainda
  return !vivo(de)
}

/** O canal de uma sessão parada — o mesmo formato, sem mentir. */
export function atividadeParada(sessao: string, pid: number, ts: string): Record<string, unknown> {
  return { ativo: false, o_que: "", ts, sessao, de: pid }
}
