/**
 * config.js — Dados do território de Itapoá e balanceamento do jogo.
 * Nas oficinas do GameLab Itapoá, os alunos começam editando este ficheiro
 * para alterar dificuldade, fauna e memórias locais sem quebrar o motor.
 */

export const GAME_CONFIG = {
  /** Distância total da travessia (em unidades de mundo). ~90 a 110 segundos. */
  targetDistance: 7200,

  /** Velocidade base da correnteza/remo (unidades/segundo). */
  baseScrollSpeed: 105,
  maxScrollSpeed: 175,
  boostMultiplier: 1.55,
  boostDuration: 0.75,
  boostCooldown: 1.4,

  /** Canoa caiçara */
  player: {
    maxHearts: 3,
    radius: 19,
    speedX: 310,
    speedY: 245,
    invulnSeconds: 1.6,
    marginRatioX: 0.11,
  },

  /** Pontuações */
  scores: {
    toninha: 150,
    guara: 120,
    memoria: 200,
    arrivalBonus: 500,
    heartBonus: 150,
  },

  /** Cadência de geração (em segundos) */
  spawn: {
    obstacleMin: 0.78,
    obstacleMax: 1.45,
    wildlifeMin: 1.35,
    wildlifeMax: 2.35,
    memoryInterval: 10.5,
  },
};

/**
 * Memórias e curiosidades reais de Itapoá e da Baía da Babitonga.
 * Exibidas quando o jogador coleta garrafas luminosas ou faz descobertas.
 */
export const BABITONGA_MEMORIES = [
  {
    id: 'toninha',
    tag: 'Fauna da Babitonga',
    title: 'A Toninha (Pontoporia blainvillei)',
    text: 'A Baía da Babitonga abriga uma das populações residentes mais importantes de toninhas do Brasil — um golfinho discreto que depende de águas calmas e livres de redes abandonadas.',
  },
  {
    id: 'guara',
    tag: 'Aves do Mangue',
    title: 'O Voo do Guará-Vermelho',
    text: 'O vermelho vibrante do guará vem da sua alimentação nos manguezais da Babitonga, especialmente pequenos caranguejos ricos em carotenoides.',
  },
  {
    id: 'canoa',
    tag: 'Tradição Caiçara',
    title: 'Canoa de Um Pau Só',
    text: 'Tradicionalmente entalhada em tronco de garapuvu ou guapuruvu, a canoa caiçara atravessa gerações levando pescadores entre os canais e ilhas da baía.',
  },
  {
    id: 'mangue',
    tag: 'Berçário Natural',
    title: 'Manguezal da Babitonga',
    text: 'A baía possui o maior remanescente de manguezal de Santa Catarina — berçário natural de peixes, camarões e moluscos que sustentam a pesca artesanal.',
  },
  {
    id: 'sambaqui',
    tag: 'Memória Ancestral',
    title: 'Sambaquis do Litoral',
    text: 'Há milhares de anos, povos sambaquieiros já navegavam e pescavam nas margens da Babitonga, deixando montes de conchas que guardam a história antiga do território.',
  },
  {
    id: 'mare',
    tag: 'Saber de Pescador',
    title: 'Leitura da Maré e do Vento Sul',
    text: 'Quem conhece Itapoá lê o céu antes de soltar a poita: quando o vento vira para o quadrante sul, a água encrespa rápido e é hora de rumar para o trapiche.',
  },
];
