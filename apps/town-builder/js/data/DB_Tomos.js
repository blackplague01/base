/**
 * VOID_OS DB_Tomos
 * Os Três Tomos Sagrados de Progressão Canônica do Reino.
 */

export const TOMOS = {
  1: {
    numero: 1,
    titulo: "Tomo do Despertar",
    subtitulo: "Ato I: Floresta Negra",
    icone: "📜",
    desc: "Fundação primordial do domínio. Libera celas, caminhos de pedra, madeiras ancestrais e agricultura rústica.",
    custoDesbloqueio: null
  },
  2: {
    numero: 2,
    titulo: "Tomo da Podridão & O Talho",
    subtitulo: "Ato II: Refino Visceral & Defesa",
    icone: "🩸",
    desc: "A carne é desossada e a forja ganha vida. Libera o Talho dos Exumados, Ceifadores (Tier 2 acelerado), Forjas e Muros de Ossos.",
    custoDesbloqueio: { madeira: 30, carneOssos: 20 }
  },
  3: {
    numero: 3,
    titulo: "Tomo da Ascensão do Vazio",
    subtitulo: "Ato III: O Ápice & O Éter",
    icone: "✨",
    desc: "O Véu se rompe. Libera a Fonte Primordial, Templos de Devoção, Monólitos Flutuantes, Portais e os Guardiões Ascensos.",
    custoDesbloqueio: { carneOssos: 50, essencia: 20 }
  }
};
