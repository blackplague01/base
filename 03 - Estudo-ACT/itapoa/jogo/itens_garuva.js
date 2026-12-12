/* itens_garuva.js — O banco de treino do Processo Seletivo ACT Garuva 2026 (Arte)
 *
 * Banca: SC Treinamentos · Edital 010/2026 · Prova: 29/11/2026
 * Fontes:
 *   - Didática Geral: Piaget, Vygotsky, Wallon, Ausubel (Caderno Especial dos 4 Gigantes)
 *   - CBTC: Currículo Base do Território Catarinense (Educação Infantil e Fundamental)
 *   - Arte: Rudolf Laban, Elementos Cênicos e Visuais
 *   - Legislação: LDB (Lei 9.394/96) e ECA (Lei 8.069/90)
 *   - Gatilhos Rápidos: Português e Matemática da banca SC Treinamentos
 */
window.BANCO_GARUVA = {
  versao: '2026-11-24',

  /* ══════════════════════════════════════════════════════════════════
     MODO 1 — PAREAR: CAMPO → ELEMENTOS
     ══════════════════════════════════════════════════════════════════ */
  parear: [
    {
      id: 'cbtc_direitos',
      grupo: 'CBTC · Os 6 Direitos de Aprendizagem (Ed. Infantil)',
      fonte: 'CBTC / BNCC Educação Infantil',
      tamanho: 3,
      rotulos: {
        'Conviver': [
          'com outras crianças e adultos',
          'em pequenos e grandes grupos',
          'utilizando diferentes linguagens'
        ],
        'Brincar': [
          'cotidianamente de diversas formas',
          'em diferentes espaços e tempos',
          'ampliando imaginação e criatividade'
        ],
        'Participar': [
          'ativamente do planejamento de atividades',
          'da escolha das brincadeiras',
          'da gestão do cotidiano escolar'
        ],
        'Explorar': [
          'movimentos, gestos, sons e formas',
          'texturas, cores, palavras e emoções',
          'elementos da natureza e da cultura'
        ],
        'Expressar': [
          'como sujeito dialógico e criativo',
          'necessidades, emoções e sentimentos',
          'dúvidas, hipóteses e descobertas'
        ],
        'Conhecer-se': [
          'construir identidade pessoal e social',
          'reconhecer seu corpo e imagem',
          'valorizar suas origens e cultura'
        ]
      }
    },
    {
      id: 'laban_fatores_garuva',
      grupo: 'Fatores do Movimento · Rudolf Laban',
      fonte: 'Arte · Proposta Curricular SC',
      tamanho: 3,
      rotulos: {
        'Peso': [
          'firme (forte)',
          'suave (leve)',
          'sensação de subida ou descida'
        ],
        'Tempo': [
          'súbito (rápido)',
          'sustentado (lento)',
          'urgência e duração'
        ],
        'Espaço': [
          'direto (linha reta, foco único)',
          'flexível (multifocado, ondulante)',
          'relação com a cinesfera'
        ],
        'Fluência': [
          'livre (difícil de interromper)',
          'contida (controlada, fácil de travar)',
          'fluxo da energia corporal'
        ]
      }
    },
    {
      id: 'teatro_elementos_garuva',
      grupo: 'Elementos da Linguagem Teatral',
      fonte: 'Arte · Linguagens Cênicas',
      tamanho: 3,
      rotulos: {
        'Cenografia': [
          'organização do espaço cênico',
          'relação espacial entre ator e público',
          'ambientação estética e visual'
        ],
        'Figurino': [
          'vestimenta e caracterização visual',
          'revela época e perfil do personagem',
          'segunda pele do atuante'
        ],
        'Iluminação': [
          'foco de atenção e recorte dramático',
          'criação de atmosferas e climas',
          'visibilidade intencional no palco'
        ],
        'Sonoplastia': [
          'ruídos e efeitos sonoros incidentais',
          'trilha sonora de suporte dramático',
          'ambientação acústica da cena'
        ]
      }
    },
    {
      id: 'parametros_som_garuva',
      grupo: 'Música · Os Quatro Parâmetros do Som',
      fonte: 'Arte · Parâmetros Físicos e Musicais do Som',
      tamanho: 3,
      rotulos: {
        'Altura': [
          'som grave (frequência baixa) ou agudo (alta)',
          'frequência de vibração da onda sonora',
          'distinção entre voz grossa e voz fina'
        ],
        'Duração': [
          'tempo de sustentação da onda sonora',
          'som longo (prolongado) ou curto (staccato)',
          'diferença entre sino contínuo e palma seca'
        ],
        'Intensidade': [
          'volume e amplitude da onda sonora',
          'som forte (forte) ou fraco/suave (piano)',
          'força da emissão sonora no ambiente'
        ],
        'Timbre': [
          'formato da onda e personalidade acústica',
          'impressão digital da fonte emissora',
          'distingue violão de flauta na mesma nota'
        ]
      }
    },
    {
      id: 'dimensoes_arte_garuva',
      grupo: 'BNCC & CBTC · Dimensões do Conhecimento em Arte',
      fonte: 'CBTC Santa Catarina / BNCC Arte',
      tamanho: 3,
      rotulos: {
        'Criação': [
          'dar forma e materialidade a sentimentos e ideias',
          'fazer artístico e experimentação de técnicas',
          'produção autoral individual ou coletiva'
        ],
        'Fruição': [
          'desfrute estético, prazer e deleite sensível',
          'apreciação reflexiva de obras e manifestações',
          'experiência de contato com a arte de diferentes épocas'
        ],
        'Estesia': [
          'afetação e sensibilidade corporal e dos sentidos',
          'percepção sensorial das formas, cores e sons',
          'reação emocional e perceptiva do sujeito'
        ],
        'Contextualização': [
          'relação da obra com território, história e sociedade',
          'reconhecimento das matrizes culturais e patrimônio',
          'leitura crítica do contexto sociocultural de produção'
        ]
      }
    },
    {
      id: 'espacos_cenicos_garuva',
      grupo: 'Teatro Técnico · Arquitetura do Espaço Cênico',
      fonte: 'Arte · Espaços Cênicos e Cenografia',
      tamanho: 3,
      rotulos: {
        'Palco Italiano': [
          'caixa cênica frontal com moldura (boca de cena)',
          'convenção da quarta parede invisível',
          'palco elevado em relação à plateia frontal'
        ],
        'Palco de Arena': [
          'espaço cênico circular ou quadrado no centro',
          'plateia disposta em 360 graus ao redor da cena',
          'visibilidade completa de todos os ângulos'
        ],
        'Palco Elizabetano': [
          'tablado misto que se projeta até o público',
          'plateia disposta em três lados da cena',
          'relação semi-aberta e dinâmica com os atuantes'
        ]
      }
    }
  ],

  /* ══════════════════════════════════════════════════════════════════
     MODO 2 — CLASSIFICAR: BALDES / COLUNAS
     ══════════════════════════════════════════════════════════════════ */
  classificar: [
    {
      id: 'quatro_gigantes',
      grupo: 'Didática Geral · Os Quatro Gigantes da Aprendizagem',
      fonte: 'Caderno de Didática Garuva · Piaget, Vygotsky, Wallon e Ausubel',
      colunas: [
        { id: 'piaget', nome: 'Piaget (Genético)' },
        { id: 'vygotsky', nome: 'Vygotsky (Sócio-Histórico)' },
        { id: 'wallon', nome: 'Wallon (Afetivo/Motor)' },
        { id: 'ausubel', nome: 'Ausubel (Significativa)' }
      ],
      fichas: [
        { id: 'gar-did-01', col: 'vygotsky', texto: 'Zona de Desenvolvimento Proximal (ZDP): distância entre o real e o potencial' },
        { id: 'gar-did-02', col: 'piaget', texto: 'Assimilação, acomodação e equilibração das estruturas mentais' },
        { id: 'gar-did-03', col: 'wallon', texto: 'Integração indissociável entre afeto, motricidade e cognição (pessoa integral)' },
        { id: 'gar-did-04', col: 'ausubel', texto: 'Subsunçores como ideias-âncora prévias na estrutura cognitiva' },
        { id: 'gar-did-05', col: 'vygotsky', texto: 'Mediação semiótica: o professor intervém intencionalmente com signos e instrumentos' },
        { id: 'gar-did-06', col: 'piaget', texto: 'A maturação biológica precede e determina as possibilidades de aprendizagem' },
        { id: 'gar-did-07', col: 'wallon', texto: 'O tônus muscular e a emoção como primeira linguagem de relação com o mundo' },
        { id: 'gar-did-08', col: 'ausubel', texto: 'Organizadores Prévios como pontes entre o que se sabe e o novo conteúdo' },
        { id: 'gar-did-09', col: 'vygotsky', texto: 'A aprendizagem intencional impulsiona e produz o desenvolvimento psíquico' },
        { id: 'gar-did-10', col: 'piaget', texto: 'Estágios: sensório-motor, pré-operatório, operatório concreto e formal' },
        { id: 'gar-did-11', col: 'wallon', texto: 'Alternância funcional entre movimentos para dentro (si) e para fora (mundo)' },
        { id: 'gar-did-12', col: 'ausubel', texto: 'Aprendizagem mecânica (memorística) oposta à aprendizagem substantiva' },
        { id: 'gar-did-13', col: 'vygotsky', texto: 'Discurso interior e transição da fala social/egocêntrica para o pensamento' },
        { id: 'gar-did-14', col: 'piaget', texto: 'Desequilíbrio cognitivo gerado por desafio que desestabiliza o esquema anterior' },
        { id: 'gar-did-15', col: 'wallon', texto: 'Caráter orgânico e contagioso da emoção nos primeiros meses de vida' },
        { id: 'gar-did-16', col: 'ausubel', texto: 'O fator isolado mais importante é aquilo que o aprendiz já conhece' }
      ]
    },
    {
      id: 'cbtc_campos',
      grupo: 'CBTC · Os 5 Campos de Experiências (Ed. Infantil)',
      fonte: 'CBTC Santa Catarina (2019) · Educação Infantil',
      colunas: [
        { id: 'eu', nome: 'O eu, o outro e o nós' },
        { id: 'corpo', nome: 'Corpo, gestos e movimentos' },
        { id: 'tracos', nome: 'Traços, sons, cores e formas' },
        { id: 'escuta', nome: 'Escuta, fala, pensamento e imaginação' },
        { id: 'espacos', nome: 'Espaços, tempos, relações e transformações' }
      ],
      fichas: [
        { id: 'gar-cmp-01', col: 'eu', texto: 'Construção da identidade, percepção de si e respeito às diferenças do grupo' },
        { id: 'gar-cmp-02', col: 'corpo', texto: 'Exploração do espaço cênico através de dança, mímica e expressão corporal' },
        { id: 'gar-cmp-03', col: 'tracos', texto: 'Manipulação de pigmentos, exploração de timbres sonoros e desenho expressivo' },
        { id: 'gar-cmp-04', col: 'escuta', texto: 'Roda de contação de histórias, contato com livros e hipóteses de escrita' },
        { id: 'gar-cmp-05', col: 'espacos', texto: 'Percepção de medidas, seriação, contagem e relações de causa e efeito' },
        { id: 'gar-cmp-06', col: 'eu', texto: 'Resolução dialogada de conflitos cotidianos e empatia com as emoções alheias' },
        { id: 'gar-cmp-07', col: 'corpo', texto: 'Desenvolvimento do controle motor amplo e fino em jogos corporais e circuitos' },
        { id: 'gar-cmp-08', col: 'tracos', texto: 'Produção bidimensional e tridimensional com argila, colagem e suportes variados' },
        { id: 'gar-cmp-09', col: 'escuta', texto: 'Dramatização de fábulas e elaboração de relatos orais sobre vivências familiares' },
        { id: 'gar-cmp-10', col: 'espacos', texto: 'Orientação temporal (ontem, hoje, amanhã) e observação dos fenômenos climáticos' }
      ]
    },
    {
      id: 'didatica_avaliacao',
      grupo: 'Didática Geral · As Três Funções da Avaliação',
      fonte: 'Didática Geral · Luckesi & Haydt',
      colunas: [
        { id: 'diagnostica', nome: 'Diagnóstica (Início)' },
        { id: 'formativa', nome: 'Formativa (Processo)' },
        { id: 'somativa', nome: 'Somativa (Final/Classificatória)' }
      ],
      fichas: [
        { id: 'gar-av-01', col: 'diagnostica', texto: 'Mapear conhecimentos prévios e necessidades antes de iniciar um novo ciclo' },
        { id: 'gar-av-02', col: 'formativa', texto: 'Regular o processo pedagógico em andamento para corrigir rotas e orientar' },
        { id: 'gar-av-03', col: 'somativa', texto: 'Atribuir notas, conceitos ou classificar o desempenho ao final do período letivo' },
        { id: 'gar-av-04', col: 'diagnostica', texto: 'Identificar prontidão e pontos de partida sem finalidade de reprovação' },
        { id: 'gar-av-05', col: 'formativa', texto: 'Feedback contínuo para o aluno sobre suas conquistas e dificuldades imediatas' },
        { id: 'gar-av-06', col: 'somativa', texto: 'Verificar se os objetivos finais foram alcançados para promoção ou retenção' }
      ]
    }
  ],

  /* ══════════════════════════════════════════════════════════════════
     MODO 3 — LITERAL: A PALAVRA CERTA & GATILHOS DA BANCA
     ══════════════════════════════════════════════════════════════════ */
  literal: [
    {
      id: 'gar-lit-01',
      grupo: 'Didática · David Ausubel',
      fonte: 'Caderno Didática Garuva · Ausubel',
      enunciado: 'Para David Ausubel, o fator isolado mais importante que influencia a aprendizagem escolar é:',
      opcoes: [
        'aquilo que o aluno já sabe (conhecimento prévio)',
        'a maturação biológica dos órgãos dos sentidos',
        'a aplicação de reforços positivos e punições',
        'o estágio etário rigorosamente fixado'
      ],
      certa: 0,
      nota: 'Ausubel: O conhecimento prévio serve de âncora (subsunçor) para ancorar o novo conhecimento.'
    },
    {
      id: 'gar-lit-02',
      grupo: 'Didática · Lev Vygotsky',
      fonte: 'Caderno Didática Garuva · Vygotsky',
      enunciado: 'A distância entre o nível de desenvolvimento real (o que se faz sozinho) e o nível de desenvolvimento potencial (o que se faz com ajuda) é denominada por Vygotsky como:',
      opcoes: [
        'Zona de Desenvolvimento Proximal (ZDP)',
        'Equilibração majorante',
        'Subsunçor cognitivo',
        'Alternância funcional sincrética'
      ],
      certa: 0,
      nota: 'ZDP é a zona onde a intervenção pedagógica do professor é verdadeiramente eficaz.'
    },
    {
      id: 'gar-lit-03',
      grupo: 'Didática · Henri Wallon',
      fonte: 'Caderno Didática Garuva · Wallon',
      enunciado: 'Na teoria psicogenética de Henri Wallon, a primeira manifestação e linguagem de comunicação do bebê com o meio é:',
      opcoes: [
        'o ato motor e a emoção orgânica',
        'a fala egocêntrica',
        'o raciocínio hipotético-dedutivo',
        'a escrita pictográfica'
      ],
      certa: 0,
      nota: 'Wallon: A afetividade e o tônus muscular precedem a fala e estruturam a consciência.'
    },
    {
      id: 'gar-lit-04',
      grupo: 'Didática · Jean Piaget',
      fonte: 'Caderno Didática Garuva · Piaget',
      enunciado: 'Quando a criança modifica suas estruturas cognitivas mentais para conseguir assimilar um novo objeto ou desafio, ocorre o processo de:',
      opcoes: [
        'acomodação',
        'mediação semiótica',
        'ancoragem mecânica',
        'fixação somativa'
      ],
      certa: 0,
      nota: 'Piaget: Assimilação (encaixa no esquema) → Desequilíbrio → Acomodação (altera o esquema) → Equilibração.'
    },
    {
      id: 'gar-lit-05',
      grupo: 'CBTC · Fundamentos',
      fonte: 'CBTC Santa Catarina (2019) · Fundamentos',
      enunciado: 'No Currículo Base do Território Catarinense (CBTC), a "Educação Integral" é concebida como:',
      opcoes: [
        'formação humana em todas as suas dimensões (cognitiva, física, afetiva, social e cultural)',
        'obrigatoriedade de cumprimento de 10 horas diárias em sala de aula',
        'priorização exclusiva do ensino técnico profissionalizante',
        'treinamento focado em testes padronizados de memorização'
      ],
      certa: 0,
      nota: 'Pegadinha de banca: Educação Integral é formação omnilateral do sujeito, não apenas carga horária estendida.'
    },
    {
      id: 'gar-lit-06',
      grupo: 'LDB · Ensino de Arte',
      fonte: 'LDB art. 26 § 2º',
      enunciado: 'De acordo com o art. 26 § 2º da LDB (Lei 9.394/96), o ensino da arte:',
      opcoes: [
        'é componente curricular obrigatório da educação básica',
        'é atividade facultativa a critério da escola',
        'é componente obrigatório apenas nos anos iniciais do fundamental',
        'substitui o componente de história da cultura'
      ],
      certa: 0,
      nota: 'LDB 26 § 2º: O ensino da arte é componente curricular obrigatório da educação básica.'
    },
    {
      id: 'gar-lit-07',
      grupo: 'LDB · Recuperação Escolar',
      fonte: 'LDB art. 12 inciso V',
      enunciado: 'A responsabilidade de "prover meios para a recuperação dos alunos de menor rendimento" é incumbência expressa da:',
      opcoes: [
        'escola (estabelecimento de ensino)',
        'família da criança exclusivamente',
        'secretaria de assistência social do município',
        'vara da infância e juventude'
      ],
      certa: 0,
      nota: 'LDB 12-V: Os estabelecimentos de ensino têm a incumbência de prover meios para a recuperação dos alunos de menor rendimento.'
    },
    {
      id: 'gar-lit-08',
      grupo: 'Português · Crase Proibida',
      fonte: 'Guia de Regras Rápidas · SC Treinamentos',
      enunciado: 'Assinale a alternativa em que o uso do acento grave indicativo de crase está CORRETO conforme a norma-padrão:',
      opcoes: [
        'O professor dedicou-se à aluna com atenção.',
        'Os alunos foram à pé até o teatro municipal.',
        'Ele começou à falar sobre a teoria de Piaget.',
        'O estudo foi direcionado à um grupo selecionado.'
      ],
      certa: 0,
      nota: 'Crase proibida: antes de palavra masculina ("a pé"), antes de verbo ("a falar") e antes de artigo indefinido ("a um").'
    },
    {
      id: 'gar-lit-09',
      grupo: 'Português · Verbo Haver',
      fonte: 'Guia de Regras Rápidas · SC Treinamentos',
      enunciado: 'O verbo HAVER empregado no sentido de "existir" é impessoal e deve permanecer no singular. Assinale a frase gramaticalmente CORRETA:',
      opcoes: [
        'Havia muitos alunos interessados no projeto de arte.',
        'Haviam muitos alunos interessados no projeto de arte.',
        'Houveram grandes debates sobre a avaliação formativa.',
        'Haviam ocorrido vários encontros pedagógicos.'
      ],
      certa: 0,
      nota: 'No sentido de existir, o verbo haver não tem sujeito e NÃO vai para o plural: "Havia muitos alunos".'
    },
    {
      id: 'gar-lit-10',
      grupo: 'Português · Verbo Fazer',
      fonte: 'Guia de Regras Rápidas · SC Treinamentos',
      enunciado: 'Em relação ao verbo FAZER indicando tempo decorrido, assinale a opção com a concordância CORRETA:',
      opcoes: [
        'Faz dois meses que o edital de Garuva foi publicado.',
        'Fazem dois meses que o edital de Garuva foi publicado.',
        'Fazem anos que os teóricos são estudados.',
        'Vão fazerem semanas de intensos estudos.'
      ],
      certa: 0,
      nota: 'Fazer indicando tempo decorrido é impessoal e fica no singular: "Faz dois meses".'
    },
    {
      id: 'gar-lit-11',
      grupo: 'Matemática · Área vs Perímetro',
      fonte: 'Guia de Regras Rápidas · SC Treinamentos',
      enunciado: 'Uma sala de artes retangular possui 6 metros de comprimento por 4 metros de largura. O PERÍMETRO dessa sala é igual a:',
      opcoes: [
        '20 metros',
        '24 metros quadrados',
        '10 metros',
        '24 metros lineares'
      ],
      certa: 0,
      nota: 'Perímetro é o contorno (soma dos lados): 6 + 6 + 4 + 4 = 20 m. (Área seria 6 × 4 = 24 m²).'
    },
    {
      id: 'gar-lit-12',
      grupo: 'Matemática · Média Aritmética',
      fonte: 'Guia de Regras Rápidas · SC Treinamentos',
      enunciado: 'As notas de um estudante em quatro avaliações de Didática foram: 7,0; 8,0; 9,0 e 8,0. A média aritmética simples dessas notas é:',
      opcoes: [
        '8,0',
        '7,5',
        '8,5',
        '32,0'
      ],
      certa: 0,
      nota: 'Média = (7 + 8 + 9 + 8) ÷ 4 = 32 ÷ 4 = 8,0.'
    },
    {
      id: 'gar-lit-13',
      grupo: 'Matemática · Porcentagem de 10%',
      fonte: 'Guia de Regras Rápidas · SC Treinamentos',
      enunciado: 'Em um curso preparatório com 150 inscritos, 30% faltaram no primeiro dia de simulado. O número de alunos PRESENTES foi:',
      opcoes: [
        '105 alunos',
        '45 alunos',
        '50 alunos',
        '115 alunos'
      ],
      certa: 0,
      nota: '10% de 150 = 15. Logo 30% = 3 × 15 = 45 faltaram. Presentes: 150 - 45 = 105 alunos.'
    },
    {
      id: 'gar-lit-14',
      grupo: 'Arte · Rudolf Laban',
      fonte: 'Caderno de Estudo Garuva · Arte',
      enunciado: 'No sistema de análise do movimento criado por Rudolf Laban, o fator "PESO" refere-se à polaridade entre:',
      opcoes: [
        'firme (forte) e suave (leve)',
        'súbito (rápido) e sustentado (lento)',
        'direto e flexível',
        'livre e contido'
      ],
      certa: 0,
      nota: 'Peso = firme (forte) / suave (leve). Tempo = súbito / sustentado. Espaço = direto / flexível. Fluência = livre / contida.'
    },
    {
      id: 'gar-lit-15',
      grupo: 'Arte · Linguagens da BNCC e CBTC',
      fonte: 'CBTC / BNCC Arte',
      enunciado: 'As quatro linguagens artísticas canônicas que estruturam o componente curricular de Arte na Educação Básica são:',
      opcoes: [
        'Artes Visuais, Dança, Música e Teatro',
        'Pintura, Desenho, Escultura e Fotografia',
        'Canto, Dança, Poesia e Literatura',
        'Artes Cênicas, Artes Marciais, Cinema e Música'
      ],
      certa: 0,
      nota: 'LDB 26 § 6º e CBTC: As quatro linguagens são Artes Visuais, Dança, Música e Teatro.'
    },
    {
      id: 'gar-lit-16',
      grupo: 'Música · Parâmetros do Som (Duração vs Intensidade)',
      fonte: 'Caderno de Erros Garuva · Música',
      enunciado: 'O parâmetro físico do som diretamente relacionado ao TEMPO DE EMISSÃO da onda sonora (sons longos ou curtos) é:',
      opcoes: [
        'Duração',
        'Intensidade',
        'Altura',
        'Timbre'
      ],
      certa: 0,
      nota: 'Duração = tempo (longo × curto). Intensidade = volume (forte × fraco). Altura = frequência (grave × agudo). Timbre = fonte/identidade.'
    },
    {
      id: 'gar-lit-17',
      grupo: 'BNCC/CBTC · Criação vs Fruição',
      fonte: 'Caderno de Erros Garuva · Dimensões da Arte',
      enunciado: 'A dimensão do conhecimento em Arte vinculada ao deleite, desfrute estético e apreciação sensível de obras é a:',
      opcoes: [
        'Fruição',
        'Criação',
        'Estesia',
        'Crítica'
      ],
      certa: 0,
      nota: 'Fruição = desfrutar/apreciar. Criação = fazer/materializar. Estesia = sensibilidade dos sentidos. Crítica = reflexão fundamentada.'
    },
    {
      id: 'gar-lit-18',
      grupo: 'Didática · David Ausubel e Subsunçores',
      fonte: 'Caderno de Didática Garuva · Aprendizagem Significativa',
      enunciado: 'Para David Ausubel, as "ideias-âncora" preexistentes na mente do estudante que ancoram novos conteúdos chamam-se:',
      opcoes: [
        'Subsunçores',
        'Esquemas de equilibração',
        'Reflexos incondicionados',
        'Estágios pré-operatórios'
      ],
      certa: 0,
      nota: 'Ausubel = Subsunçores (conhecimentos prévios que servem de âncora cognitiva para a aprendizagem significativa).'
    },
    {
      id: 'gar-lit-19',
      grupo: 'Legislação · LDB Artigo 26-A (Leis 10.639 e 11.645)',
      fonte: 'Legislação Educacional · LDB Atualizada',
      enunciado: 'O ensino da história e cultura afro-brasileira e indígena na Educação Básica é:',
      opcoes: [
        'OBRIGATÓRIO em todo o currículo (com destaque para Arte, Literatura e História)',
        'Facultativo, dependendo da decisão individual de cada professor',
        'Obrigatório apenas para escolas rurais e quilombolas',
        'Exclusivo para datas comemorativas específicas'
      ],
      certa: 0,
      nota: 'LDB art. 26-A: É obrigatório em todo o currículo escolar das redes pública e privada.'
    },
    {
      id: 'gar-lit-20',
      grupo: 'Constituição Federal · Competência Municipal e Mínimo de 25%',
      fonte: 'CF/88 Artigos 211 e 212',
      enunciado: 'A Constituição Federal de 1988 estabelece que os Municípios devem atuar prioritariamente e aplicar percentual mínimo de:',
      opcoes: [
        'Ensino Fundamental e Educação Infantil, aplicando nunca menos de 25% de impostos',
        'Ensino Médio e Superior, aplicando no mínimo 18% de impostos',
        'Ensino Fundamental e Médio, aplicando no mínimo 10% de impostos',
        'Educação Profissional, sem percentual mínimo constitucional'
      ],
      certa: 0,
      nota: 'CF art. 211 § 2º (EI + EF) e art. 212 (Mínimo de 25% para Estados e Municípios; 18% para a União).'
    },
    {
      id: 'gar-lit-21',
      grupo: 'Arte Catarinense · Victor Meirelles',
      fonte: 'História da Arte Brasileira · Século XIX',
      enunciado: 'A célebre pintura histórica "Primeira Missa no Brasil" (1860) é de autoria do artista catarinense:',
      opcoes: [
        'Victor Meirelles',
        'Candido Portinari',
        'Pedro Américo',
        'Almeida Júnior'
      ],
      certa: 0,
      nota: 'Victor Meirelles nasceu em Nossa Senhora do Desterro (Florianópolis) e pintou a Primeira Missa no Brasil (1860).'
    }
  ]
};
