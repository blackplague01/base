/* aulas.js — Catálogo de Aulas Faladas da Raven
 *
 * Módulo desacoplado de áudio para evitar monólito no app.js.
 * Suporta o catálogo de Itapoá (novembro 2026) e Garuva (novembro 2026).
 */
window.AULAS_ITAPOA = [
  {
    id: 'aula-01',
    numero: '01',
    titulo: 'Fundamentos da Proposta Curricular',
    subtitulo: 'A Proposta de Itapoá por dentro · Vale 7 das 14 questões da prova',
    duracaoTexto: '7,8 min',
    srcMp3: '../audio/aulas/01-fundamentos.mp3',
    srcWav: '../audio/aulas/01-fundamentos.wav',
    topicos: [
      'Quatro pilares: materialismo histórico dialético, psicologia histórico-cultural, pedagogia histórico-crítica e metodologia orientadora.',
      'Materialismo: a relação homem-sociedade dá-se pela produção e apropriação de bens materiais (não por intuição individual).',
      'Educação integral (estratégia histórica) × formação humana omnilateral (qualidade do sujeito em totalidade).',
      'Educabilidade (condição humana de ser formado) e múltipla dimensionalidade (romper com reducionismos cognitivo vs. afetivo).',
      'Funções psicológicas: cognitivas (memória, atenção, etc.) vs. afetivas (motivação para a ação cognitiva).',
      'Leontiev e Vygotsky: o psiquismo não se desenvolve naturalmente — o mundo não é dado imediatamente, é problema a resolver.',
      'Educação especial como princípio transversal (atendimento preferencialmente na rede regular).'
    ]
  },
  {
    id: 'aula-02',
    numero: '02',
    titulo: 'LDB · Os Artigos 3º, 12, 13 e 14',
    subtitulo: 'A lei que organiza a educação · As alterações recentes mais cobradas pela banca',
    duracaoTexto: '7,6 min',
    srcMp3: '../audio/aulas/02-ldb.mp3',
    srcWav: '../audio/aulas/02-ldb.wav',
    topicos: [
      'Art. 3º (Princípios): II (liberdade e arte expressa), III (pluralismo de ideias), XII (diversidade ÉTNICO-RACIAL), XIII (ao longo da vida) e XV (transparência).',
      'Art. 12 (Incumbências da escola): proposta pedagógica, prover recuperação dos alunos de menor RENDIMENTO, notificar faltas acima de 30% ao Conselho Tutelar.',
      'Art. 13 (Incumbências do professor): participar da proposta, zelar pela aprendizagem, estabelecer estratégias de recuperação.',
      'Art. 14 (Gestão democrática): conselhos escolares e fórum dos conselhos escolares (redação 2023).'
    ]
  },
  {
    id: 'aula-03',
    numero: '03',
    titulo: 'ECA · Estatuto da Criança e do Adolescente',
    subtitulo: 'A lei que garante · Proteção integral e distinção com a LDB',
    duracaoTexto: '8,7 min',
    srcMp3: '../audio/aulas/03-eca.mp3',
    srcWav: '../audio/aulas/03-eca.wav',
    topicos: [
      'Criança (até 12 anos incompletos) e Adolescente (12 a 18 anos); proteção integral.',
      'O que o ECA NÃO tem: deveres do educador, deveres da escola e gestão democrática (tudo isso é LDB).',
      'Art. 53: Direito à educação, igualdade de condições, contestar critérios avaliativos e recorrer a instâncias escolares superiores.',
      'Art. 54: Ensino obrigatório e gratuito como direito público subjetivo (§ 1º); criação artística segundo capacidade de cada um (V); progressiva extensão do ensino médio (II).'
    ]
  },
  {
    id: 'aula-04',
    numero: '04',
    titulo: 'Arte na Proposta Curricular de Itapoá',
    subtitulo: 'Marco legal, formação específica e as quatro linguagens estruturantes',
    duracaoTexto: '11,3 min',
    srcMp3: '../audio/aulas/04-arte.mp3',
    srcWav: '../audio/aulas/04-arte.wav',
    topicos: [
      'Marco legal: 1971 (Educação Artística como atividade) → 1996 (obrigatoriedade no art. 26) → 2016 (as 4 linguagens no art. 26).',
      'Formação docente específica em cada linguagem para EVITAR a polivalência.',
      'Dança — 6 campos: Espaço, Ritmo, Dinâmica, Forma, Locomoção e Gesto.',
      'Laban — 4 fatores do movimento: Tempo, Peso (subida/descida e força), Fluência (contido/livre) e Espaço (dimensão ao esticar membros).',
      'Teatro: formalizado pelos gregos; Spolin nos jogos dramáticos (quem, onde, o que).',
      'Música: Altura (grave/agudo), Intensidade (forte/fraco), Duração (longo/curto) e Timbre (fonte sonora).'
    ]
  },
  {
    id: 'aula-05',
    numero: '05',
    titulo: 'História da Arte · A Linha do Tempo',
    subtitulo: 'Escolas, estilos e rupturas conceituais do século XIX ao Contemporâneo',
    duracaoTexto: '4,7 min',
    srcMp3: '../audio/aulas/05-historia-da-arte.mp3',
    srcWav: '../audio/aulas/05-historia-da-arte.wav',
    topicos: [
      'A Proposta organiza por escolas e rupturas, não por cronologia mecânica de datas.',
      'Século XIX: Realismo e Impressionismo (sensações imediatas, tom realista, luz e ar livre).',
      'Início do século XX: Vanguardas (Surrealismo, Dadaísmo, Suprematismo, Neoplasticismo, Futurismo).',
      'Pós-guerra: Deslocamento do eixo Paris → Nova York (Expressionismo Abstrato, Arte Pop, Minimalismo).',
      'Contemporâneo: Body Art, Op Art e instalações.'
    ]
  },
  {
    id: 'aula-06',
    numero: '06',
    titulo: 'Os teus erros, um a um',
    subtitulo: 'Os sete movimentos da mão — a aula que fecha os 32 erros do primeiro ciclo',
    duracaoTexto: '9,2 min',
    srcMp3: '../audio/aulas/06-os-meus-erros.mp3',
    srcWav: '../audio/aulas/06-os-meus-erros.wav',
    topicos: [
      'Trocar o nome dentro da mesma lista: campos da Dança, fatores de Laban e propriedades do som.',
      'Estética sente (fruição, apreciação) e Crítica julga (análise, interpretação, padrões) — nenhuma é técnica.',
      'A palavra exata da lei: menor rendimento, progressiva extensão, direito público subjetivo, criação artística.',
      'Artigo 3.º, inciso XII: diversidade étnico-racial. III é pluralismo; XV é transparência.',
      'O verbo do enunciado: superar, romper e afastar pedem o defeito; garantir e promover pedem o dever.',
      'A resposta que parece bom senso é a errada: em Itapoá nada é natural, tudo é mediado.',
      'As gavetas dos séculos e o marco legal da Arte em três datas.'
    ]
  },
  {
    id: 'aula-07',
    numero: '07',
    titulo: 'Segunda-feira — os erros de hoje',
    subtitulo: '16 de novembro — quatro gestos de leitura, seis dias antes da prova',
    duracaoTexto: '8,7 min',
    srcMp3: '../audio/aulas/07-segunda-feira.mp3',
    srcWav: '../audio/aulas/07-segunda-feira.wav',
    topicos: [
      'Os doze erros de 16/11 não foram de matéria: foram de sítio — sujeito, sinal, verbo e coluna.',
      'Pergunta sempre quem: a escola (12), o docente (13), o sistema (14), o Conselho Escolar (§1.º) e o Fórum (§3.º).',
      'A palavra «Conselho» não define, não assegura e não provê nada.',
      'Direito público subjetivo é exigível do Estado — a alternativa «favor» é sempre a armadilha.',
      'Dois gatilhos para o Conselho Tutelar: os 30% são da LDB 12-VIII; os recursos esgotados são do ECA 56-II.',
      'As quatro colunas das Artes Visuais: Elementos, Outros Conceitos, Materialidades e Linguagens.',
      'A chamada pública (54, §3.º) é busca ativa, não oferta de vaga; as datas são 1971, 1996, 2016, e as leis de 2023 e 2025.'
    ]
  },
  {
    id: 'aula-reforco-qua',
    numero: 'R-QUA',
    titulo: 'Quarta-feira — Aula de Reforço (18/11)',
    subtitulo: 'Laban, Conselho Tutelar, Artigo 101 e Colunas de Arte · 4 dias para a prova',
    duracaoTexto: '6,5 min',
    srcMp3: '../audio/aulas/aula_reforco_2026-11-18.mp3',
    srcWav: '../audio/aulas/aula_reforco_2026-11-18.wav',
    topicos: [
      'Laban: o fator tempo acolhe a intensidade do movimento (no som, intensidade é forte ou fraco).',
      'Conselho Tutelar: quem comunica é o dirigente da escola; LDB 12-VIII (30% e violência) e ECA 56 (repetência, recursos esgotados).',
      'Artigo 101: a escada 7 (institucional), 8 (familiar, preferência art. 34) e 9 (família substituta/adoção); prazos: 5 dias do juiz, 15 dias do MP.',
      'As quatro colunas de Artes Visuais: Elementos (vê-se), Materialidades (toca-se), Outros Conceitos (abstrato: espaço, rituais, corpo, repetição e seriação) e Linguagens.',
      'Fundamentos: Garantir pede o ideal (omnilateral); Romper pede o defeito (reducionismo, fragmentação).'
    ]
  },
  {
    id: 'aula-08',
    numero: '08',
    titulo: 'Quinta-feira — Nós Desatados e Marcha Final (19/11)',
    subtitulo: 'Saviani, Medidas aos Pais, Sujeitos da Recuperação e Poética vs. Poiética · 3 dias para a prova',
    duracaoTexto: '6,2 min',
    srcMp3: '../audio/aulas/08-quinta-feira.mp3',
    srcWav: '../audio/aulas/08-quinta-feira.wav',
    topicos: [
      'Os 5 passos da PHC de Saviani: Prática abre e fecha (PSI → Problematização → Instrumentalização → Catarse → Prática Social Final).',
      'Conselho Tutelar e os pais: aplica sim medidas aos pais (art. 129, I a VII: cursos, tratamento, advertência); Juiz decide perda de guarda e poder familiar.',
      'Intervenção mínima (ECA 100): atuação restrita às autoridades indispensáveis e medida menos gravosa (sem exigir esgotamento prévio de mediação).',
      'LDB na recuperação: Escola provê os meios (art. 12, V); Docente estabelece estratégias de recuperação (art. 13, IV) e zela pela aprendizagem (art. 13, III).',
      'Poiética vs. Poética: Poiética (poiesis) = o fazer/gestação da matéria no ateliê; Poética (poietiké) = obra concretizada e seus sentidos estéticos.',
      'Pares da Dança (p. 568): simétrico/assimétrico (organização corporal/forma) e contínuo/descontínuo (dinâmica temporal/fluxo).',
      'Propriedades sonoras: grave/agudo é Altura; forte/fraco é Intensidade; identidade é Timbre.'
    ]
  },
  {
    id: 'aula-09',
    numero: '09',
    titulo: 'Tiro Curto de Véspera · As 51 Perguntas Capitais (20/11)',
    subtitulo: 'Evocação ativa sem alternativas: Legislação, Fundamentos, Linguagens e Vanguardas · 48h para a prova',
    duracaoTexto: '12,3 min',
    srcMp3: '../audio/aulas/09-tiro-curto-vespera.mp3',
    srcWav: '../audio/aulas/09-tiro-curto-vespera.wav',
    topicos: [
      'Bloco 1 (Legislação): LDB 3º-XII, 12-V vs 13-IV, 12-VIII (30% e suicídio), ECA 2º, 53, 54, 100 intervenção mínima, prazos do 101 (24h, 5d, 15d) e medidas aos pais (136-II c/c 129).',
      'Bloco 2 (Fundamentos): PHC de Saviani (PSI → PRO → INST → CAT → PSF), Conteúdo Clássico, Leontiev (trabalho social mediador), omnilateralidade e verbos de comando.',
      'Bloco 3 (Linguagens): Marcos legais (1971, 1996, 2016), poiética vs poética, 6 campos da dança (p. 568), Laban (4 fatores e cinesfera), acústica e colunas da matriz.',
      'Bloco 4 (História da Arte): Realismo p. 540 vs Impressionismo, Mondrian, Duchamp, Breton (1924), Pollock, Warhol, Semana de 22, Oswald (1928) e Neoconcretismo (1959).',
      'Bloco 5 (Documentos): Tripé real da p. 476 (BNCC 2018, SC 2014/2019, DCN 2013) e os 5 conceitos da p. 477.'
    ]
  }
];

window.AULAS_GARUVA = [
  {
    id: 'garuva-aula-01',
    numero: '01',
    titulo: 'Didática Geral · Os Quatro Gigantes da Aprendizagem',
    subtitulo: 'Piaget, Vygotsky, Wallon e Ausubel · Gatilhos mentais para a banca SC Treinamentos',
    duracaoTexto: '5,3 min',
    srcMp3: '../../garuva/audio_didatica/didatica_quatro_gigantes.mp3',
    srcWav: '../../garuva/audio_didatica/didatica_quatro_gigantes.mp3',
    topicos: [
      'Piaget (Construtivismo Genético): Maturação biológica precede a aprendizagem; fases sensório-motor, pré-operatório, operatório concreto e formal.',
      'Piaget: O ciclo Assimilação → Desequilíbrio → Acomodação → Equilibração.',
      'Vygotsky (Sócio-Histórico-Cultural): A aprendizagem impulsiona e gera o desenvolvimento.',
      'Vygotsky: ZDP (Zona de Desenvolvimento Proximal) como distância entre o real (sozinho) e o potencial (com ajuda); mediação docente com signos e ferramentas.',
      'Wallon (Psicogenética e Afetividade): A inteligência é inseparável da afetividade e da motricidade corporal (pessoa integral).',
      'Wallon: O ato motor e a emoção orgânica contagiosa como primeira linguagem com o mundo.',
      'Ausubel (Aprendizagem Significativa): O fator isolado mais importante é aquilo que o aluno já sabe.',
      'Ausubel: Subsunçores (estruturas prévias que servem de âncora) e Organizadores Prévios (pontes pedagógicas).'
    ]
  },
  {
    id: 'garuva-aula-02',
    numero: '02',
    titulo: 'CBTC · Currículo Base do Território Catarinense',
    subtitulo: 'Educação Infantil e Ensino Fundamental · Fundamentos de SC e a Arte',
    duracaoTexto: '7,2 min',
    srcMp3: '../../garuva/04 - curriculo-sc/audio/cbtc_aula_completa.mp3',
    srcWav: '../../garuva/04 - curriculo-sc/audio/cbtc_aula_completa.mp3',
    topicos: [
      'Fundamentos conceituais: Educação Integral (omnilateralidade em todas as dimensões, não só turno estendido).',
      'Pedagogia Histórico-Crítica (PHC de Saviani) e a apropriação do patrimônio cultural acumulado pela humanidade.',
      'Educação Infantil: Os 6 Direitos de Aprendizagem (Conviver, Brincar, Participar, Explorar, Expressar, Conhecer-se).',
      'Educação Infantil: Os 5 Campos de Experiências (O eu/outro/nós, Corpo/gestos/movimentos, Traços/sons/cores/formas, Escuta/fala/pensamento/imaginação, Espaços/tempos/quantidades/relações).',
      'Arte no CBTC: Tratada como área de conhecimento estruturada nas quatro linguagens canônicas: Artes Visuais, Dança, Música e Teatro.'
    ]
  },
  {
    id: 'garuva-aula-03',
    numero: '03',
    titulo: 'LDB · Os Artigos Centrais para Garuva',
    subtitulo: 'Princípios, incumbências da escola e o ensino de arte obrigatório',
    duracaoTexto: '7,6 min',
    srcMp3: '../audio/aulas/02-ldb.mp3',
    srcWav: '../audio/aulas/02-ldb.wav',
    topicos: [
      'Art. 3º: Liberdade de aprender, ensinar e divulgar a arte (II); pluralismo de concepções (III); diversidade étnico-racial (XII).',
      'Art. 12: Prover recuperação dos alunos de menor rendimento (V); comunicar faltas acima de 30% ao Conselho Tutelar (VIII).',
      'Art. 13: O professor participa da proposta e estabelece estratégias de recuperação.',
      'Art. 26 § 2º: O ensino da arte é componente curricular OBRIGATÓRIO da educação básica.'
    ]
  },
  {
    id: 'garuva-aula-04',
    numero: '04',
    titulo: 'ECA · Garantias Fundamentais da Criança e do Adolescente',
    subtitulo: 'Proteção integral, direito público subjetivo e instâncias de recurso',
    duracaoTexto: '8,7 min',
    srcMp3: '../audio/aulas/03-eca.mp3',
    srcWav: '../audio/aulas/03-eca.wav',
    topicos: [
      'Criança (até 12 anos incompletos) e Adolescente (12 a 18 anos completos).',
      'Art. 53: Direito de contestar critérios avaliativos e recorrer a instâncias escolares superiores.',
      'Art. 54: Ensino obrigatório e gratuito como direito público subjetivo (§ 1º); acesso aos níveis mais elevados da criação artística (V).',
      'Conselho Tutelar: autoridade autônoma e não jurisdicional que aplica medidas de proteção.'
    ]
  },
  {
    id: 'garuva-aula-05',
    numero: '05',
    titulo: 'Arte e Linguagens · Laban, Teatro e História da Arte',
    subtitulo: 'Fatores do movimento, elementos cênicos e rupturas estéticas',
    duracaoTexto: '11,3 min',
    srcMp3: '../audio/aulas/04-arte.mp3',
    srcWav: '../audio/aulas/04-arte.wav',
    topicos: [
      'Laban: 4 fatores do movimento — Peso (firme/suave), Tempo (súbito/sustentado), Espaço (direto/flexível) e Fluência (livre/contida).',
      'Teatro: Cenografia, figurino, iluminação e sonoplastia como linguagens integradas.',
      'Dança: Os 6 campos (Espaço, Ritmo, Dinâmica, Forma, Locomoção, Gesto).',
      'Música: Altura (grave/agudo), Intensidade (forte/fraco), Duração (longo/curto) e Timbre (fonte/identidade sonoplasta).'
    ]
  },
  {
    id: 'garuva-aula-06',
    numero: '06',
    titulo: 'Redação · Molde Curinga Modular (4 Blocos)',
    subtitulo: 'Estrutura memorizável de 22 a 25 linhas · Vale 4,00 pontos (40% da nota)',
    duracaoTexto: '2,1 min',
    srcMp3: '../../garuva/09 - redacao/audio/01-molde-curinga-redacao.mp3',
    srcWav: '../../garuva/09 - redacao/audio/01-molde-curinga-redacao.mp3',
    topicos: [
      'Bloco 1 (Introdução): Base legal na CF/88 + apresentação do tema + anúncio dos dois eixos (mediação pedagógica e inclusão/equidade).',
      'Bloco 2 (Desenvolvimento 1): Papel mediador da escola e intencionalidade docente + consequência da negligência + planejamento crítico.',
      'Bloco 3 (Desenvolvimento 2): Função social da escola pública, educação integral, acolhimento à diversidade e acesso/permanência/sucesso.',
      'Bloco 4 (Conclusão): "Infere-se, portanto..." + equipe gestora e corpo docente + projetos interdisciplinares com famílias e comunidade.'
    ]
  },
  {
    id: 'garuva-aula-07',
    numero: '07',
    titulo: 'Redação · Texto-Modelo Aplicado à Arte',
    subtitulo: 'Tema: O papel da Arte na formação integral do estudante da Educação Básica',
    duracaoTexto: '3,0 min',
    srcMp3: '../../garuva/09 - redacao/audio/02-redacao-modelo-arte.mp3',
    srcWav: '../../garuva/09 - redacao/audio/02-redacao-modelo-arte.mp3',
    topicos: [
      'Introdução: CF/88 e LDB 9.394/1996 + superação da visão da Arte como mero entretenimento.',
      'Desenvolvimento 1: Arte como área de conhecimento no CBTC (4 linguagens) + Pedagogia Histórico-Crítica e formação omnilateral.',
      'Desenvolvimento 2: Equidade, diversidade e Leis 10.639/2003 (afro-brasileira) e 11.645/2008 (indígena) + fruição, criação e contextualização.',
      'Conclusão: Ação coordenada da gestão e docentes alinhada ao CBTC e à BNCC em projetos interdisciplinares com a comunidade local.'
    ]
  }
];
