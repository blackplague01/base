// Tokens de cor extraidos do style.css atual, para a tela nova nascer com
// a mesma identidade em vez de recomecar do branco.
//
// O mapeamento e 1:1 com as variaveis CSS que ja existiam. Se um dia o
// tema mudar em style.css, o equivalente aqui e o unico lugar a mexer.

/** Cor fria por categoria. Chave = categoria, valor = classe do accent. */
export const categoriaAccent: Record<string, string> = {
  novos_leads: 'accent-sky',
  tatuaram_recentemente: 'accent-teal',
  perguntaram_e_nao_agendaram: 'accent-violet',
  sumiram_depois_do_orcamento: 'accent-rose',
  clientes_antigos: 'accent-slate',
}

/**
 * Borda esquerda por etapa. E o que separa visualmente as tres faixas.
 * `agenda` ganha o acento mais forte de proposito: e onde tem dinheiro.
 */
export const etapaAccent: Record<string, string> = {
  conversa: 'etapa-conversa',
  agenda: 'etapa-agenda',
  pos: 'etapa-pos',
}

export const etapaRotulo: Record<string, string> = {
  conversa: 'Antes de fechar',
  agenda: 'Na agenda',
  pos: 'Depois',
}

/** Rotulo curto para usar dentro da tabela, onde o espaco conta. */
export const etapaCurta: Record<string, string> = {
  conversa: 'antes',
  agenda: 'agenda',
  pos: 'depois',
}