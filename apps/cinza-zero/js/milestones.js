const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const BIOLOGICAL_MILESTONES = [
  {
    id: 'm_20m',
    durationMs: 20 * MIN,
    label: '20 minutos',
    title: 'Pulso e Pressão em Queda',
    description: 'A frequência cardíaca e a pressão arterial começam a recuar dos picos causados pela nicotina. A circulação periférica nas mãos e pés já melhora.'
  },
  {
    id: 'm_2h',
    durationMs: 2 * HOUR,
    label: '2 horas',
    title: 'Vaso-dilatação Inicial',
    description: 'O fluxo sanguíneo periférico acelera e o corpo inicia o primeiro ciclo de limpeza de nicotina. É comum surgir a primeira onda curta de fissura.'
  },
  {
    id: 'm_8h',
    durationMs: 8 * HOUR,
    label: '8 horas',
    title: 'Monóxido de Carbono pela Metade',
    description: 'O nível de monóxido de carbono no sangue cai pela metade, liberando hemoglobina para transportar oxigênio real ao cérebro e músculos.'
  },
  {
    id: 'm_12h',
    durationMs: 12 * HOUR,
    label: '12 horas',
    title: 'Oxigenação Normalizada',
    description: 'O monóxido de carbono retorna à faixa normal. O coração já não precisa bater com sobrecarga para compensar a falta de oxigênio.'
  },
  {
    id: 'm_24h',
    durationMs: 1 * DAY,
    label: '24 horas',
    title: 'Primeiro Ciclo Completo Limpo',
    description: 'O risco agudo de espasmo coronariano começa a cair. Os pulmões iniciam a expulsão de muco e resíduos de combustão.'
  },
  {
    id: 'm_48h',
    durationMs: 2 * DAY,
    label: '48 horas',
    title: 'Terminações Nervosas Despertam',
    description: 'Olfato e paladar começam a se regenerar. A nicotina está quase zerada na corrente sanguínea.'
  },
  {
    id: 'm_72h',
    durationMs: 3 * DAY,
    label: '72 horas',
    title: 'Muralha Química Superada',
    description: 'A nicotina foi eliminada do organismo e os brônquios relaxam, ampliando a entrada de ar. O pico físico da abstinência fica para trás.'
  },
  {
    id: 'm_7d',
    durationMs: 7 * DAY,
    label: '1 semana',
    title: 'Primeira Semana de Soberania',
    description: 'As crises de fissura perdem frequência e intensidade. O sono e o nível base de energia começam a se estabilizar.'
  },
  {
    id: 'm_14d',
    durationMs: 14 * DAY,
    label: '2 semanas',
    title: 'Circulação e Fôlego em Ascensão',
    description: 'A função pulmonar e a circulação sanguínea melhoram de forma perceptível. Caminhar, treinar e sustentar foco ficam mais leves.'
  },
  {
    id: 'm_30d',
    durationMs: 30 * DAY,
    label: '1 mês',
    title: 'Cílios Pulmonares Regenerando',
    description: 'Os cílios microscópicos dos pulmões voltam a limpar secreções com eficiência, reduzindo tosse, pigarro e risco de infecções.'
  },
  {
    id: 'm_90d',
    durationMs: 90 * DAY,
    label: '3 meses',
    title: 'Circuito de Dopamina Recalibrado',
    description: 'Os receptores nicotínicos de acetilcolina retornam aos níveis de um não-fumante e a capacidade pulmonar pode crescer até 30%.'
  },
  {
    id: 'm_180d',
    durationMs: 180 * DAY,
    label: '6 meses',
    title: 'Estabilidade Respiratória Profunda',
    description: 'Vias aéreas menos inflamadas, menor estresse basal e controle automático frente a gatilhos antigos.'
  },
  {
    id: 'm_365d',
    durationMs: 365 * DAY,
    label: '1 ano',
    title: 'Coração Blindado pela Metade',
    description: 'O risco excessivo de doença cardíaca coronariana cai pela metade em comparação a quem continua fumando.'
  }
];

export function evaluateMilestones(elapsedMs) {
  const items = BIOLOGICAL_MILESTONES.map((m) => {
    const progress = Math.max(0, Math.min(100, (elapsedMs / m.durationMs) * 100));
    const completed = elapsedMs >= m.durationMs;
    const remainingMs = Math.max(0, m.durationMs - elapsedMs);
    return {
      ...m,
      progress,
      completed,
      remainingMs
    };
  });

  const next = items.find((m) => !m.completed) || null;
  const completedCount = items.filter((m) => m.completed).length;

  return {
    items,
    next,
    completedCount,
    totalCount: items.length
  };
}

export function formatRemaining(ms) {
  if (ms <= 0) return 'Conquistado';
  const totalMinutes = Math.ceil(ms / 60000);
  if (totalMinutes < 60) return `Faltam ${totalMinutes} min`;
  const totalHours = Math.floor(totalMinutes / 60);
  const remMin = totalMinutes % 60;
  if (totalHours < 24) return `Faltam ${totalHours}h ${remMin}m`;
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return `Faltam ${days}d ${remHours}h`;
}
