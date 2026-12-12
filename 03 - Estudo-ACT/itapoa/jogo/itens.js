/* itens.js — o banco de treino do Caderno de Erros (ACT 2027 · Professor de Arte)
 *
 * Fonte única: 03 - Estudo-ACT/itapoa/erros_act_2027_arte.md e as cinco fichas.
 * Cada item carrega a âncora (página) e, quando existe, a FRASE LITERAL da ficha.
 * Regra do Caderno: não fixar a letra — fixar o conceito, a página e a palavra exata.
 *
 * Para acrescentar munição: adiciona uma ficha ao set certo, com id estável.
 * O id é a chave do progresso — nunca o mudes depois de jogado.
 */
window.BANCO = window.BANCO_ITAPOA = {
  versao: '2026-11-18',

  /* ══════════════════════════════════════════════════════════════════
     MODO 1 — PAR: CAMPO → ELEMENTOS
     Mata a recidiva mais teimosa do Caderno (03-04, 05-05, 06-12):
     entregar os elementos de um campo no nome de outro.
     ══════════════════════════════════════════════════════════════════ */
  parear: [
    {
      id: 'danca',
      grupo: 'Campos da Dança',
      fonte: 'Arte, p. 568',
      tamanho: 3,
      rotulos: {
        'Espaço': ['direção', 'nível', 'amplitude', 'foco', 'ordem', 'forma'],
        'Ritmo': ['tempo', 'duração', 'ênfase', 'compasso'],
        'Dinâmica': ['força', 'energia', 'tensão', 'relaxamento', 'fluxo'],
        'Forma': ['relação com o outro', 'relação com o espaço', 'relação com os objetos'],
        'Locomoção': ['caminhar', 'pular', 'correr', 'saltar', 'rolar', 'estirar-se', 'rodopiar'],
        'Gesto': ['rotação', 'flexão', 'extensão', 'vibração']
      }
    },
    {
      id: 'laban',
      grupo: 'Fatores de Laban',
      fonte: 'Arte, p. 494',
      tamanho: 3,
      rotulos: {
        'Tempo': ['pulso', 'duração', 'velocidade', 'começo, intervalo e encerramento'],
        'Peso': ['subida e descida', 'a força necessária'],
        'Fluência': ['contido', 'livre'],
        'Espaço': ['a dimensão ocupada ao esticar os membros ao máximo']
      }
    },
    {
      id: 'colunasav',
      grupo: 'Colunas da matriz · Artes Visuais',
      fonte: 'Arte, p. 492 e 528',
      tamanho: 3,
      rotulos: {
        'Elementos da Linguagem': ['linha', 'ponto', 'cor', 'forma', 'planos', 'textura', 'volume', 'ritmo', 'movimento'],
        'Outros Conceitos na Arte': ['arte como ritual', 'símbolos'],
        'Materialidades': ['suportes', 'materiais', 'ferramentas', 'procedimentos'],
        'Linguagens': ['desenho', 'gravura', 'muralismo', 'grafite']
      }
    }
  ],

  /* ══════════════════════════════════════════════════════════════════
     MODO 2 — COLUNAS: sentir × julgar · gavetas do século · o verbo
     Mata a palavra certa na coluna errada (02-06, 05-04, 06-13),
     o eixo dos séculos (01-03, 02-05) e o verbo negativo (06-06).
     ══════════════════════════════════════════════════════════════════ */
  classificar: [
    {
      id: 'sentir-julgar',
      grupo: 'Estética × Crítica',
      fonte: 'Arte, p. 599',
      quantos: 10,
      colunas: [
        { id: 'estetica', nome: 'Estética — o sentir' },
        { id: 'critica', nome: 'Crítica de Arte — o julgar' }
      ],
      fichas: [
        { id: 'sj-01', texto: 'fruição', col: 'estetica' },
        { id: 'sj-02', texto: 'apreciação', col: 'estetica' },
        { id: 'sj-03', texto: 'vivência estética', col: 'estetica' },
        { id: 'sj-04', texto: 'o estudo do belo e também do feio', col: 'estetica' },
        { id: 'sj-05', texto: 'o campo do sentir', col: 'estetica' },
        { id: 'sj-06', texto: 'julgamento', col: 'critica' },
        { id: 'sj-07', texto: 'análise', col: 'critica' },
        { id: 'sj-08', texto: 'interpretação', col: 'critica' },
        { id: 'sj-09', texto: 'padrões de beleza', col: 'critica' },
        { id: 'sj-10', texto: 'o campo do julgamento', col: 'critica' }
      ]
    },
    {
      id: 'seculo',
      grupo: 'Gavetas do Século',
      fonte: 'História da Arte, p. 547',
      quantos: 12,
      colunas: [
        { id: 'xix', nome: 'Século XIX' },
        { id: 'xx', nome: 'Início do séc. XX' },
        { id: 'pos', nome: 'Pós-guerra' },
        { id: 'contemp', nome: 'Contemporâneo' }
      ],
      fichas: [
        { id: 'sec-01', texto: 'Realismo', col: 'xix' },
        { id: 'sec-02', texto: 'Impressionismo', col: 'xix' },
        { id: 'sec-03', texto: 'Surrealismo', col: 'xx' },
        { id: 'sec-04', texto: 'Dadaísmo', col: 'xx' },
        { id: 'sec-05', texto: 'Suprematismo', col: 'xx' },
        { id: 'sec-06', texto: 'Neoplasticismo', col: 'xx' },
        { id: 'sec-07', texto: 'Futurismo', col: 'xx' },
        { id: 'sec-08', texto: 'deslocamento do eixo Paris → Nova York', col: 'pos' },
        { id: 'sec-09', texto: 'Expressionismo Abstrato', col: 'pos' },
        { id: 'sec-10', texto: 'Arte Pop', col: 'pos' },
        { id: 'sec-11', texto: 'Minimalismo', col: 'pos' },
        { id: 'sec-12', texto: 'Body Art', col: 'contemp' },
        { id: 'sec-13', texto: 'Op Art', col: 'contemp' },
        { id: 'sec-14', texto: 'instalações', col: 'contemp' }
      ]
    },
    {
      id: 'verbo',
      grupo: 'O Verbo do Enunciado',
      fonte: 'Fundamentos, p. 25-26 · leitura de prova',
      quantos: 9,
      colunas: [
        { id: 'elimina', nome: '«superar» → o defeito que se elimina' },
        { id: 'constroi', nome: '«garantir» → o dever que se constrói' }
      ],
      fichas: [
        { id: 'vb-01', texto: 'a fragmentação das propostas pedagógicas', col: 'elimina' },
        { id: 'vb-02', texto: 'o espontaneísmo (o desenvolvimento «natural»)', col: 'elimina' },
        { id: 'vb-03', texto: 'a exclusão, no lugar da inclusão', col: 'elimina' },
        { id: 'vb-04', texto: 'a polivalência imposta ao professor de arte', col: 'elimina' },
        { id: 'vb-05', texto: 'a intuição individual como origem do conhecimento', col: 'elimina' },
        { id: 'vb-06', texto: 'a formação humana omnilateral', col: 'constroi' },
        { id: 'vb-07', texto: 'a educação integral', col: 'constroi' },
        { id: 'vb-08', texto: 'a transversalidade da Educação Especial', col: 'constroi' },
        { id: 'vb-09', texto: 'a mediação docente', col: 'constroi' },
        { id: 'vb-10', texto: 'o acesso ao ensino obrigatório como direito público subjetivo', col: 'constroi' }
      ]
    },
    {
      id: 'sitio-101',
      grupo: 'O sítio do art. 101',
      fonte: 'ECA, art. 101, IV, VII, VIII e IX',
      quantos: 8,
      colunas: [
        { id: 'vii', nome: 'VII — acolhimento institucional' },
        { id: 'viii', nome: 'VIII — acolhimento familiar' },
        { id: 'ix', nome: 'IX — família substituta' },
        { id: 'iv', nome: 'IV — apoio à família (o falso acolhimento)' }
      ],
      fichas: [
        { id: 's101-01', texto: 'acolhimento institucional', col: 'vii' },
        { id: 's101-02', texto: 'inclusão em programa de acolhimento familiar', col: 'viii' },
        { id: 's101-03', texto: 'colocação em família substituta', col: 'ix' },
        { id: 's101-04', texto: 'inclusão em serviços e programas oficiais ou comunitários de proteção, apoio e promoção da família', col: 'iv' },
        { id: 's101-05', texto: 'a criança sai de casa e fica numa unidade de acolhimento — a casa de passagem', col: 'vii' },
        { id: 's101-06', texto: 'a criança passa a viver com uma família acolhedora cadastrada — que tem preferência sobre a institucional', col: 'viii' },
        { id: 's101-07', texto: 'a criança é integrada a uma nova família, por guarda, tutela ou adoção', col: 'ix' },
        { id: 's101-08', texto: 'a família de origem recebe apoio do poder público para manter a criança consigo', col: 'iv' }
      ]
    },
    {
      id: 'sitio-canais',
      grupo: 'A quem se comunica o quê',
      fonte: 'ECA, arts. 13 e 56 · LDB, art. 12, VIII e IX',
      quantos: 9,
      colunas: [
        { id: 'eca13', nome: 'ECA 13 — o que se comunica' },
        { id: 'eca56', nome: 'ECA 56 — o que os dirigentes comunicam' },
        { id: 'ldb12viii', nome: 'LDB 12-VIII — faltas e violência' },
        { id: 'ldb12ix', nome: 'LDB 12-IX — bullying (medidas)' }
      ],
      fichas: [
        { id: 'sc-01', texto: 'suspeita ou confirmação de castigo físico', col: 'eca13' },
        { id: 'sc-02', texto: 'tratamento cruel ou degradante contra a criança', col: 'eca13' },
        { id: 'sc-03', texto: 'maus-tratos envolvendo os alunos', col: 'eca56' },
        { id: 'sc-04', texto: 'reiteração de faltas injustificadas, esgotados os recursos escolares', col: 'eca56' },
        { id: 'sc-05', texto: 'elevados níveis de repetição', col: 'eca56' },
        { id: 'sc-06', texto: 'negligência, abuso ou abandono pelos responsáveis', col: 'eca56' },
        { id: 'sc-07', texto: 'relação de alunos com faltas acima de 30% do percentual permitido', col: 'ldb12viii' },
        { id: 'sc-08', texto: 'ocorrências de automutilação, tentativa de suicídio e suicídio consumado', col: 'ldb12viii' },
        { id: 'sc-09', texto: 'intimidação sistemática (bullying) — conscientização e combate', col: 'ldb12ix' }
      ]
    }
  ],

  /* ══════════════════════════════════════════════════════════════════
     MODO 3 — A PALAVRA LITERAL (escolha múltipla com armadilha)
     Mata o mecanismo 4 (a lei trocada por sinónimo) e a inversão de sinal.
     A opção certa é sempre a frase da ficha; as erradas são as que já te
     enganaram nos simulados.
     ══════════════════════════════════════════════════════════════════ */
  literal: [
    {
      id: 'lit-ldb-3-xii',
      grupo: 'LDB · art. 3º',
      fonte: 'LDB, art. 3º, XII',
      enunciado: 'Qual é o princípio fixado no art. 3º, XII da LDB?',
      opcoes: [
        'Consideração com a diversidade étnico-racial',
        'Pluralismo de ideias e de concepções pedagógicas',
        'Garantia do direito de acesso a informações públicas sobre a gestão da educação',
        'Valorização da diversidade étnico-cultural'
      ],
      certa: 0,
      nota: '3º-XII = diversidade ÉTNICO-RACIAL (Lei 12.796/2013). III = pluralismo de ideias; XV = transparência. Este inciso já te traiu duas vezes (02-01 e RE-01) — a certa repete a palavra da lei, não a que soa bonita.'
    },
    {
      id: 'lit-ldb-12-v',
      grupo: 'LDB · art. 12',
      fonte: 'LDB, art. 12, V',
      enunciado: 'A palavra literal do art. 12, V da LDB é «recuperação dos alunos de menor…»:',
      opcoes: [
        'rendimento',
        'desempenho',
        'aproveitamento',
        'frequência'
      ],
      variantes: [
        {
          enunciado: 'Um professor escreve no projeto: «recuperação dos alunos de menor desempenho». A coordenação corrige, porque o inciso da LDB diz outra palavra. A palavra da lei é:',
          opcoes: [
            'rendimento.',
            'desempenho.',
            'aproveitamento.',
            'coeficiente.'
          ]
        }
      ],
      certa: 0,
      nota: 'RENDIMENTO — não «desempenho». Uma só palavra separa a certa da quase-certa, e a banca cobra a letra da lei (03-01, mecanismo 4).'
    },
    {
      id: 'lit-eca-54-1',
      grupo: 'ECA · art. 54',
      fonte: 'ECA, art. 54, § 1º',
      enunciado: 'Segundo o § 1º, o acesso ao ensino obrigatório e gratuito é:',
      opcoes: [
        'direito público subjetivo',
        'favor do poder público, conforme a disponibilidade de vagas',
        'benefício assistencial, mediante comprovação de renda',
        'concessão discricionária da direção da escola'
      ],
      variantes: [
        {
          enunciado: 'Um pai vai à Defensoria porque o filho ficou sem vaga no ensino fundamental. O que a lei lhe assegura é que o acesso ao ensino obrigatório e gratuito:',
          opcoes: [
            'é direito público subjetivo, exigível do Estado pelo seu titular.',
            'é um favor do poder público, conforme a disponibilidade de vagas.',
            'depende da disponibilidade orçamentária do município.',
            'é resolvido caso a caso pelo Conselho Tutelar.'
          ]
        },
        {
          enunciado: 'O município alega falta de previsão orçamentária e deixa de oferecer vagas no ensino fundamental. Nos termos do § 1.º do art. 54, o acesso é:',
          opcoes: [
            'direito público subjetivo — e a omissão importa responsabilidade da autoridade competente.',
            'um favor, que depende do caixa do município em cada exercício.',
            'uma benesse que só se garante quando há vaga na rede.',
            'uma concessão do diretor da escola, conforme a lista de espera.'
          ]
        }
      ],
      certa: 0,
      nota: 'DIREITO PÚBLICO SUBJETIVO — exigível. A alternativa «favor» é a inversão de sinal clássica (03-02): a que soa de bom senso é a armadilha.'
    },
    {
      id: 'lit-eca-54-v',
      grupo: 'ECA · art. 54',
      fonte: 'ECA, art. 54, V',
      enunciado: 'O inciso V do art. 54 do ECA assegura:',
      opcoes: [
        'acesso aos níveis mais elevados do ensino, da pesquisa e da criação artística, segundo a capacidade de cada um',
        'acesso gratuito e obrigatório a todos os níveis de ensino, sem distinção',
        'acesso ao ensino superior apenas após exame nacional de seleção',
        'acesso à educação profissional de nível técnico, exclusivamente'
      ],
      certa: 0,
      nota: 'O inciso é o da cara desta prova: cita a CRIAÇÃO ARTÍSTICA. O distrator genérico («gratuito para todos») perdeu-te em 04-01.'
    },
    {
      id: 'lit-art-482-hist',
      grupo: 'Arte · conceitos gerais',
      fonte: 'Arte, p. 482',
      enunciado: '«Refere-se à realidade histórica, no caso a história da arte.» Este conceito é:',
      opcoes: [
        'Historicidade',
        'Linguagens',
        'Processo de criação',
        'Sistema da arte'
      ],
      certa: 0,
      nota: 'HISTORICIDADE é a história da arte; o FAZER artístico é o Processo de criação. Trocar os dois foi o erro 05-03.'
    },
    {
      id: 'lit-art-483-proc',
      grupo: 'Arte · conceitos gerais',
      fonte: 'Arte, p. 483',
      enunciado: '«Refere-se ao fazer artístico: elaborar, criar, produzir, construir e materializar.» Este conceito é:',
      opcoes: [
        'Processo de criação (poética e poiética)',
        'Historicidade',
        'Estética',
        'Sistema da arte'
      ],
      certa: 0,
      nota: 'PROCESSO DE CRIAÇÃO = fazer artístico (02-04). O «sistema da arte» é o dos espaços onde circulam obras e pessoas.'
    },
    {
      id: 'lit-art-485-permeiam',
      grupo: 'Arte · conceitos gerais',
      fonte: 'Arte, p. 485',
      enunciado: 'Quais conceitos permeiam todos os campos sem figurar na matriz?',
      opcoes: [
        'Semiose e axiologias / ideologias',
        'Processo de criação e linguagens',
        'Historicidade e sistema da arte',
        'Estética e crítica'
      ],
      certa: 0,
      nota: 'SEMIOSE (produção e apreensão de sentido) e AXIOLOGIAS (ética e estética) permeiam sem figurar (03-03). Processo de criação e linguagens FIGURAM na matriz.'
    },
    {
      id: 'lit-art-599-est',
      grupo: 'Arte · conceitos gerais',
      fonte: 'Arte, p. 599',
      enunciado: 'A Estética é o campo:',
      opcoes: [
        'do sentir',
        'do julgamento',
        'da técnica',
        'da crítica'
      ],
      certa: 0,
      nota: 'Estética = SENTIR; Crítica de Arte = JULGAR (02-06 e 05-04 — duas ocorrências). Nenhum dos dois é «técnica».'
    },
    {
      id: 'lit-art-599-vivencia',
      grupo: 'Arte · conceitos gerais',
      fonte: 'Arte, p. 599',
      enunciado: 'A vivência estética corresponde a:',
      opcoes: [
        'fruição e apreciação',
        'julgamento e padrões de beleza',
        'análise e interpretação',
        'contextualização histórica'
      ],
      certa: 0,
      nota: 'Vivência estética = FRUIÇÃO e APRECIAÇÃO; o julgamento é da Crítica. Foi a terceira vez que trocaste a coluna (06-13).'
    },
    {
      id: 'lit-art-484-est',
      grupo: 'Arte · conceitos gerais',
      fonte: 'Arte, p. 484',
      enunciado: 'A Estética é o estudo:',
      opcoes: [
        'do belo e também do feio',
        'exclusivamente do julgamento técnico da obra',
        'da técnica de produção',
        'dos padrões de mercado'
      ],
      certa: 0,
      nota: 'Belo E feio (05-04). O julgamento técnico pertence à Crítica — não à Estética.'
    },
    {
      id: 'lit-fund-33',
      grupo: 'Fundamentos · a Proposta',
      fonte: 'Fundamentos, p. 33',
      enunciado: 'Na Proposta, a relação do homem com a sociedade dá-se:',
      opcoes: [
        'pela produção e apropriação de bens materiais',
        'pela intuição individual, independente da cultura',
        'pela reprodução de modelos herdados',
        'pelo domínio técnico dos instrumentos'
      ],
      certa: 0,
      nota: 'Materialismo histórico: PRODUÇÃO E APROPRIAÇÃO DE BENS MATERIAIS (05-01). «Intuição individual» é o avesso da Proposta — Cartão 4.'
    },
    {
      id: 'lit-fund-47',
      grupo: 'Fundamentos · a Proposta',
      fonte: 'Fundamentos, p. 47 (Leontiev)',
      enunciado: 'Para Leontiev, o mundo:',
      opcoes: [
        'não é dado imediatamente ao indivíduo; apresenta-se como um problema a resolver',
        'é dado imediatamente ao indivíduo pela observação',
        'é apreendido pela intuição individual, independente da cultura',
        'é reproduzido espontaneamente pelo psiquismo infantil'
      ],
      certa: 0,
      nota: 'O «NÃO» carrega a questão inteira (04-02). E o desenvolvimento não é natural nem espontâneo (02-03) — é cultural e mediado.'
    },
    {
      id: 'lit-fund-26',
      grupo: 'Fundamentos · a Proposta',
      fonte: 'Fundamentos, p. 26',
      enunciado: 'A escola deve SUPERAR:',
      opcoes: [
        'a fragmentação das propostas pedagógicas',
        'a formação humana omnilateral',
        'a educação integral',
        'a mediação docente'
      ],
      certa: 0,
      nota: 'Verbo negativo → pede o DEFEITO. A omnilateralidade é o que se constrói (p. 25), não o que se supera. Foi o erro 06-06 (Cartão 8).'
    },
    {
      id: 'lit-art-476',
      grupo: 'Arte · eixos estruturantes',
      fonte: 'Arte, p. 476',
      enunciado: 'O eixo estruturante da formação docente em Arte propõe:',
      opcoes: [
        'ampliar a formação docente nas linguagens específicas, a fim de evitar a exigência da polivalência',
        'unificar as quatro linguagens num único componente, dispensando a formação específica',
        'substituir as linguagens por projetos interdisciplinares sem conteúdo próprio',
        'ensinar apenas a linguagem da habilitação do professor'
      ],
      certa: 0,
      nota: 'A Proposta quer FORMAÇÃO ESPECÍFICA para EVITAR a polivalência (05-02). A alternativa «prática» (unificar, dispensar) é a armadilha — inversão de sinal.'
    },
    {
      id: 'lit-art-547',
      grupo: 'História da Arte',
      fonte: 'História da Arte, p. 547',
      enunciado: 'O deslocamento do eixo Paris → Nova York acontece:',
      opcoes: [
        'após a 2ª Guerra Mundial, com o Expressionismo Abstrato, a Arte Pop e o Minimalismo',
        'com as vanguardas europeias do início do século XX',
        'com o Realismo e o Impressionismo',
        'no Renascimento, com a perspectiva linear'
      ],
      certa: 0,
      nota: 'Pós-guerra. As vanguardas são PRÉ-guerra (início do séc. XX) e Realismo/Impressionismo são séc. XIX (01-03 e 02-05) — não misturar as gavetas.'
    },
    {
      id: 'lit-art-494-peso',
      grupo: 'Fatores de Laban',
      fonte: 'Arte, p. 494',
      enunciado: '«Movimentos de subida e descida, considerando-se a força necessária.» Este fator é:',
      opcoes: [
        'peso',
        'espaço',
        'tempo',
        'fluência'
      ],
      certa: 0,
      nota: 'PESO = subida e descida + a força necessária. A «dimensão ocupada ao esticar os membros ao máximo» é ESPAÇO (04-03).'
    },
    {
      id: 'lit-art-498-spolin',
      grupo: 'Teatro',
      fonte: 'Arte, p. 498',
      enunciado: '«Quem, onde e o que» pertencem a:',
      opcoes: [
        'Spolin, no jogo dramático',
        'Laban, nos fatores do movimento',
        'à matriz curricular de Arte de Itapoá',
        'ao teatro grego formalizado'
      ],
      certa: 0,
      nota: 'SPOLIN = quem / onde / o que. LABAN = tempo / peso / fluência / espaço (05-06). Não trocar os autores.'
    },
    {
      id: 'lit-art-497-gregos',
      grupo: 'Teatro',
      fonte: 'Arte, p. 497-498',
      enunciado: 'Enquanto expressão artística, o teatro foi formalizado pelos:',
      opcoes: [
        'gregos',
        'romanos',
        'egípcios',
        'medievais'
      ],
      certa: 0,
      nota: 'GREGOS — o teatro grego antecede o romano (01-02). A ordem da história não se inverte.'
    },
    {
      id: 'lit-eca-54-ii',
      grupo: 'ECA · art. 54',
      fonte: 'ECA, art. 54, II',
      enunciado: 'O inciso II do art. 54 do ECA assegura, quanto ao ensino médio:',
      opcoes: [
        'progressiva extensão da obrigatoriedade e gratuidade',
        'obrigatoriedade e gratuidade imediatas',
        'gratuidade apenas para quem não puder pagar',
        'oferta facultativa pelos sistemas de ensino'
      ],
      certa: 0,
      nota: 'PROGRESSIVA extensão (07-04) — nunca «imediatamente». A lei promete progressividade; o distrator promete o imediato, que soa melhor e é falso.'
    },
    {
      id: 'lit-art-585-intensidade',
      grupo: 'Arte · a música',
      fonte: 'Arte, p. 585',
      enunciado: 'Na música, a intensidade do som refere-se a:',
      opcoes: [
        'ser forte ou fraco',
        'ser agudo ou grave',
        'ser curto ou longo',
        'a fonte sonora que o produz'
      ],
      certa: 0,
      nota: 'INTENSIDADE = forte/fraco. Agudo/grave é ALTURA; curto/longo é DURAÇÃO; a fonte é o TIMBRE (07-09 — e a altura acertaste no 08-10).'
    },
    {
      id: 'lit-art-494-fluencia',
      grupo: 'Fatores de Laban',
      fonte: 'Arte, p. 494',
      enunciado: 'No fator FLUÊNCIA, Laban explora movimentos:',
      opcoes: [
        'ora contidos, ora com liberdade de expressão',
        'de subida e descida, com a força necessária',
        'que ocupam a dimensão máxima do corpo esticado',
        'de pulso, ritmo, duração e velocidade'
      ],
      certa: 0,
      nota: 'FLUÊNCIA = contido ou livre (07-10). Subida/descida é PESO; a dimensão máxima é ESPAÇO; pulso e duração são TEMPO. Quatro fatores, quatro colunas.'
    },
    {
      id: 'lit-art-568-forma',
      grupo: 'Campos da Dança',
      fonte: 'Arte, p. 568',
      enunciado: 'Na matriz de Dança, o campo FORMA explora:',
      opcoes: [
        'a relação com o outro, com o espaço e com os objetos',
        'rotação, flexão, extensão e vibração',
        'direção, nível, amplitude, foco, ordem e forma',
        'força, energia, tensão, relaxamento e fluxo'
      ],
      certa: 0,
      nota: 'FORMA = relação (07-11). Rotação/flexão/extensão/vibração é GESTO; direção/nível/amplitude é ESPAÇO; força/energia/tensão é DINÂMICA.'
    },
    {
      id: 'lit-art-599-julgamento',
      grupo: 'Arte · conceitos gerais',
      fonte: 'Arte, p. 599',
      enunciado: 'O julgamento, no campo da arte, envolve:',
      opcoes: [
        'análise, interpretação e padrões de beleza',
        'fruição, apreciação e vivência',
        'sensação, emoção e subjetividade',
        'domínio técnico e reprodução de modelos'
      ],
      certa: 0,
      nota: 'JULGAR = análise, interpretação, padrões de beleza — é a Crítica de Arte. Fruição e apreciação são a VIVÊNCIA ESTÉTICA, que é o sentir (07-13, quarta vez).'
    },
    {
      id: 'lit-fund-25-reducionista',
      grupo: 'Fundamentos · a Proposta',
      fonte: 'Fundamentos, p. 25',
      enunciado: 'A Proposta manda romper com visões reducionistas que privilegiam:',
      opcoes: [
        'ou a dimensão intelectual (cognitiva) ou a dimensão afetiva',
        'a educabilidade humana em sua totalidade',
        'o percurso formativo como continuum',
        'a formação omnilateral do sujeito'
      ],
      variantes: [
        {
          enunciado: 'Uma escola decide acabar com a separação entre o que é «intelectual» e o que é «afetivo» no seu planeamento. As visões que ela está a combater:',
          opcoes: [
            'privilegiam ora a dimensão intelectual, ora a afetiva.',
            'defendem a formação humana omnilateral.',
            'tomam o percurso formativo como continuum.',
            'reconhecem a educabilidade em sua múltipla dimensionalidade.'
          ]
        }
      ],
      certa: 0,
      nota: 'O verbo é ROMPER: a resposta é o DEFEITO descrito, não o ideal que se defende (08b-06). Totalidade, continuum e omnilateral são o que a Proposta constrói — e por isso são os distratores.'
    },
    {
      id: 'lit-art-476-marco',
      grupo: 'Arte · marco legal',
      fonte: 'Arte, p. 476',
      enunciado: 'Sobre o marco legal do componente Arte, é correto afirmar:',
      opcoes: [
        'a Lei 5.692/1971 criou a Educação Artística, como atividade; em 2016 a LDB passou a incluir Artes Visuais, Dança, Música e Teatro',
        'a Lei 5.692/1971 tornou a Arte componente obrigatório com as quatro linguagens',
        'a LDB 9.394/1996 incluiu as quatro linguagens no art. 26 desde a promulgação',
        'a BNCC de 2018 criou a obrigatoriedade do componente Arte'
      ],
      certa: 0,
      nota: '1971 = atividade · 1996 = obrigatoriedade (sem as quatro) · 2016 = as quatro linguagens no art. 26 (08b-08). Três datas, três factos — trocar uma derruba a questão.'
    },
    {
      id: 'lit-ldb-12-iv',
      grupo: 'LDB · art. 12',
      fonte: 'LDB, art. 12, IV e art. 13, II',
      enunciado: 'O plano de trabalho de cada docente aparece em dois incisos. Qual par está correto?',
      opcoes: [
        'art. 12, IV — o estabelecimento vela pelo cumprimento do plano de trabalho de cada docente; art. 13, II — o docente elabora e cumpre o plano segundo a proposta pedagógica',
        'art. 12, IV — o docente vela pelo cumprimento do plano; art. 13, II — o estabelecimento elabora e cumpre o plano',
        'art. 12, I — o estabelecimento elabora e cumpre o plano; art. 13, I — o docente vela pelo seu cumprimento',
        'art. 12, V — o estabelecimento elabora e cumpre o plano; art. 13, IV — o docente vela pelo seu cumprimento'
      ],
      variantes: [
        {
          enunciado: 'A coordenadora criou um painel para verificar se cada professor cumpre o plano que ele próprio escreveu. Quem tem o dever legal de velar por esse cumprimento?',
          opcoes: [
            'O estabelecimento de ensino — o docente elabora e cumpre o plano, mas é a escola que vela pelo seu cumprimento.',
            'O próprio docente, que é o único responsável pelo plano que escreveu.',
            'O sistema de ensino, que define as normas da gestão democrática.',
            'O Conselho Escolar, por ser o órgão deliberativo da escola.'
          ]
        }
      ],
      certa: 0,
      nota: 'Dois donos, dois verbos: a ESCOLA vela (12-IV), o DOCENTE elabora e cumpre (13-II). Foi o erro 10-02 — o plano tem dono em cada ponta.'
    },
    {
      id: 'lit-ldb-14-3',
      grupo: 'LDB · art. 14',
      fonte: 'LDB, art. 14, § 3º',
      enunciado: 'O Fórum dos Conselhos Escolares é composto por:',
      opcoes: [
        '2 representantes do órgão responsável pelo sistema de ensino e 2 representantes de cada Conselho Escolar da circunscrição',
        'cinco representantes eleitos por seus pares, mais o Diretor da Escola como membro nato',
        'um representante de cada escola da rede, eleito exclusivamente entre os professores',
        'membros indicados pelo Conselho Tutelar e pelo Ministério Público'
      ],
      variantes: [
        {
          enunciado: 'O colegiado formado por dois representantes do órgão responsável pelo sistema e dois de cada Conselho Escolar da circunscrição é:',
          opcoes: [
            'o Fórum dos Conselhos Escolares.',
            'o Conselho Escolar de cada escola.',
            'a Comissão de Processo Seletivo.',
            'o Conselho de Classe, formado pelos professores de cada escola.'
          ]
        }
      ],
      certa: 0,
      nota: 'FÓRUM (§ 3º) = 2 + 2. O Diretor nato com cinco categorias é o CONSELHO ESCOLAR (§ 1º) — trocar os dois foi o erro 11-04.'
    },
    {
      id: 'lit-ldb-14-1',
      grupo: 'LDB · art. 14',
      fonte: 'LDB, art. 14, § 1º',
      enunciado: 'O Conselho Escolar, órgão deliberativo, é composto por:',
      opcoes: [
        'Diretor da Escola, membro nato, e representantes das comunidades escolar e local, eleitos por seus pares em cinco categorias',
        '2 representantes do órgão do sistema de ensino e 2 representantes de cada escola',
        'apenas professores e servidores administrativos da escola',
        'membros indicados pelo Conselho Tutelar do município'
      ],
      variantes: [
        {
          enunciado: 'Numa escola, o órgão que reúne o diretor como membro nato e representantes eleitos de professores, servidores, estudantes, pais e comunidade local é:',
          opcoes: [
            'o Conselho Escolar, previsto no § 1.º do art. 14.',
            'o Fórum dos Conselhos Escolares, previsto no § 3.º do art. 14.',
            'o Conselho Tutelar, previsto no ECA.',
            'a assembleia geral de pais e mestres.'
          ]
        }
      ],
      certa: 0,
      nota: 'CONSELHO (§ 1º) = Diretor nato + cinco categorias eleitas (professores e especialistas, demais servidores, estudantes, pais, comunidade local). É órgão do art. 14 — NÃO responde pelas incumbências do art. 12 (11-02 e 11-04).'
    },
    {
      id: 'lit-ldb-14-caput',
      grupo: 'LDB · art. 14',
      fonte: 'LDB, art. 14, caput',
      enunciado: 'As normas da gestão democrática do ensino público na educação básica são definidas:',
      opcoes: [
        'pelos sistemas de ensino, de acordo com as suas peculiaridades',
        'pelo estabelecimento de ensino, no seu regimento interno',
        'pelo Conselho Tutelar do município',
        'pelos docentes, em assembleia'
      ],
      variantes: [
        {
          enunciado: 'Um município publica decreto com as normas de escolha de diretores, alegando autonomia da escola. Quem tem competência legal para definir essas normas?',
          opcoes: [
            'Os sistemas de ensino, na forma do art. 14.',
            'O estabelecimento de ensino, no seu regimento interno.',
            'O Conselho Tutelar, em conjunto com o Ministério Público.',
            'O Fórum dos Conselhos Escolares, por ser colegiado deliberativo.'
          ]
        }
      ],
      certa: 0,
      nota: 'SISTEMAS DE ENSINO definem as normas (art. 14). O estabelecimento tem incumbências (art. 12) e provê meios (12-V). A palavra «Conselho» não define nada — erros 13-01 e RE-04.'
    },
    {
      id: 'lit-ldb-14644',
      grupo: 'LDB · marco legal',
      fonte: 'LDB, arts. 12, XII e 14 — Lei 14.644/2023',
      enunciado: 'O que a Lei 14.644/2023 fez na LDB?',
      opcoes: [
        'incluiu no art. 12 a incumbência de instituir os Conselhos Escolares e reescreveu o art. 14, com a composição do Conselho e o Fórum',
        'criou a notificação obrigatória de violência, automutilação e tentativa de suicídio',
        'tornou obrigatório o ensino das quatro linguagens no art. 26',
        'instituiu o direito público subjetivo ao ensino obrigatório e gratuito'
      ],
      variantes: [
        {
          enunciado: 'Um professor afirma que a Lei 14.644/2023 criou a notificação de violência e automutilação. Corrige-o:',
          opcoes: [
            'A 14.644/2023 instituiu os Conselhos Escolares no art. 12 e reescreveu o art. 14; a notificação de violência é da Lei 15.231/2025.',
            'A 14.644/2023 tornou obrigatórias as quatro linguagens no art. 26.',
            'A 14.644/2023 criou o direito público subjetivo ao ensino obrigatório.',
            'A 14.644/2023 revogou a exigência de proposta pedagógica.'
          ]
        }
      ],
      certa: 0,
      nota: 'Trio de datas: 2016 = quatro linguagens · 2023 = Conselhos Escolares (12-XII + art. 14) · 2025 = violência/automutilação (12-VIII). Erros 11-03 e RE-02.'
    },
    {
      id: 'lit-eca-56-ii',
      grupo: 'ECA · art. 56',
      fonte: 'ECA, art. 56, II',
      enunciado: 'Para comunicar ao Conselho Tutelar a reiteração de faltas e a evasão, o art. 56 exige que:',
      opcoes: [
        'estejam esgotados os recursos escolares',
        'as faltas superem trinta por cento do percentual permitido em lei',
        'o caso seja previamente submetido à autoridade judiciária',
        'a família tenha sido advertida antes pelo Conselho Tutelar'
      ],
      variantes: [
        {
          enunciado: 'A direção reuniu a família três vezes, ofereceu reforço e recuperação, e nada resultou. Só então comunica as faltas ao Conselho Tutelar. O gatilho que a lei exige é:',
          opcoes: [
            'os recursos escolares esgotados, no art. 56, II, do ECA.',
            'as faltas acima de trinta por cento, no art. 56, II.',
            'a decisão prévia da autoridade judiciária.',
            'a advertência prévia do Conselho Tutelar à família.'
          ]
        }
      ],
      certa: 0,
      nota: 'ECA 56-II = recursos escolares ESGOTADOS. Os 30% pertencem à LDB 12-VIII, «a» — outra lei, outro gatilho, o mesmo destinatário (10-07).'
    },
    {
      id: 'lit-art-492-outros',
      grupo: 'Arte · colunas da matriz',
      fonte: 'Arte, p. 492 (e p. 528)',
      enunciado: 'Na matriz de Artes Visuais, «seriação» e «repetição» pertencem à coluna:',
      opcoes: [
        'Outros Conceitos na Arte',
        'Elementos da Linguagem',
        'Materialidades',
        'Possibilidades de Exploração'
      ],
      variantes: [
        {
          enunciado: 'Um professor organiza uma sequência em que a mesma forma se repete ritmicamente, como numa série. Na matriz, esse conteúdo pertence à coluna:',
          opcoes: [
            'Outros Conceitos na Arte — seriação e repetição.',
            'Elementos da Linguagem — ritmo e movimento.',
            'Materialidades — suportes e procedimentos.',
            'Possibilidades de Exploração — texturas gráficas.'
          ]
        }
      ],
      certa: 0,
      nota: 'Outros Conceitos = arte como ritual, símbolos, espaço, corpo, seriação, repetição. Elementos (p. 528) = linha, ponto, cor, forma, planos, textura, volume, ritmo, movimento. Erros 11-08 e RE-03 — a coluna errada MUDA a cada prova.'
    },
    {
      id: 'lit-art-568-pares',
      grupo: 'Campos da Dança',
      fonte: 'Arte, p. 568',
      enunciado: 'Além dos seis campos de exploração, a matriz de Dança prevê pares de qualidades do movimento. Quais?',
      opcoes: [
        'simétrico e assimétrico, contínuo e descontínuo',
        'convencional e não convencional',
        'forte e fraco, agudo e grave',
        'analógico e digital'
      ],
      variantes: [
        {
          enunciado: 'Numa aula, o professor pede a metade da turma que espelhe a outra metade e, depois, movimentos com pausas e retomadas. Que par da matriz sustenta a proposta?',
          opcoes: [
            'simétrico e assimétrico; contínuo e descontínuo.',
            'convencional e não convencional.',
            'forte e fraco; agudo e grave.',
            'analógico e digital.'
          ]
        }
      ],
      certa: 0,
      nota: 'Os pares da DANÇA são simétrico/assimétrico e contínuo/descontínuo. «Convencional e não convencional» são os ESPAÇOS DO TEATRO; forte/fraco e agudo/grave são propriedades do SOM; analógico/digital é da materialidade. Erro 10-09.'
    },
    {
      id: 'lit-art-585-duracao',
      grupo: 'Arte · a música',
      fonte: 'Arte, p. 585',
      enunciado: 'Na música, a duração do som refere-se a:',
      opcoes: [
        'ser curto ou longo',
        'ser forte ou fraco',
        'ser agudo ou grave',
        'a fonte sonora que o produz'
      ],
      variantes: [
        {
          enunciado: 'A turma sustenta uma nota longamente e depois corta-a de imediato. A propriedade do som trabalhada é:',
          opcoes: [
            'a duração — curto ou longo.',
            'a intensidade — forte ou fraco.',
            'a altura — agudo ou grave.',
            'o timbre — a fonte sonora.'
          ]
        }
      ],
      certa: 0,
      nota: 'DURAÇÃO = curto/longo. Forte/fraco é INTENSIDADE (o erro 07-09); agudo/grave é ALTURA; a fonte é o TIMBRE. O quarteto fecha sempre por pares.'
    },
    {
      id: 'lit-art-599-estranhamento',
      grupo: 'Arte · conceitos gerais',
      fonte: 'Arte, p. 599',
      enunciado: 'O estranhamento, na Proposta, é elemento do campo:',
      opcoes: [
        'da Estética',
        'da Crítica de Arte',
        'do Sistema da Arte',
        'da Historicidade'
      ],
      variantes: [
        {
          enunciado: 'Os alunos saem da exposição desconcertados e a discutir o que viram. Na Proposta, esse desconforto produtivo diante da obra chama-se:',
          opcoes: [
            'estranhamento, elemento da Estética.',
            'julgamento, elemento da Crítica de Arte.',
            'padrão de beleza, próprio da Crítica.',
            'sistema da arte, ligado à circulação das obras.'
          ]
        }
      ],
      certa: 0,
      nota: 'Estética = sentir: sensação, emoção, subjetividade, relações, sentidos e ESTRANHAMENTO. Análise, interpretação e padrões de beleza são da Crítica. Erro 11-11.'
    },
    {
      id: 'lit-fund-25-constroi',
      grupo: 'Fundamentos · a Proposta',
      fonte: 'Fundamentos, p. 25',
      enunciado: 'A educação integral visa GARANTIR:',
      opcoes: [
        'a formação humana omnilateral — o sujeito em sua totalidade',
        'ou a dimensão intelectual (cognitiva) ou a dimensão afetiva',
        'a fragmentação das propostas pedagógicas',
        'a superação da educabilidade humana'
      ],
      certa: 0,
      nota: 'O par do lit-fund-25-reducionista. O verbo mudou: GARANTIR pede o DEVER que se constrói; ROMPER pedia o DEFEITO. ==Este par existe porque o cartão do «romper» tinha e0 no jogo e o mecanismo caiu quatro vezes na prova (06-06, 08b-06, 13-07, RE-05): ele reconhecia a alternativa, não lia o verbo.=='
    },
    {
      id: 'lit-art-492-espaco',
      grupo: 'Arte · colunas da matriz',
      fonte: 'Arte, p. 492 e 568',
      enunciado: '«Espaço» aparece em três sítios da Proposta. Na matriz de ARTES VISUAIS, pertence à coluna:',
      opcoes: [
        'Outros Conceitos na Arte — com ritual, símbolos, corpo, seriação e repetição.',
        'Elementos da Linguagem — com linha, ponto, cor e forma.',
        'Materialidades — com suportes, materiais e ferramentas.',
        'Possibilidades de Exploração — com texturas gráficas e naturais.'
      ],
      certa: 0,
      nota: 'Nas Artes Visuais, «espaço» é Outro Conceito. Na Dança é um campo (direção, nível, amplitude...); em Laban é a dimensão ocupada ao esticar os membros. ==Três senhores, um substantivo — e o cartão de pareamento não deixava saber qual. Agora a pergunta diz o dono.=='
    },
    {
      id: 'lit-art-492-corpo',
      grupo: 'Arte · colunas da matriz',
      fonte: 'Arte, p. 492, 493 e 497',
      enunciado: '«Corpo» também tem mais de um dono. Na matriz de ARTES VISUAIS, pertence à coluna:',
      opcoes: [
        'Outros Conceitos na Arte — com ritual, símbolos, espaço, seriação e repetição.',
        'Linguagens — com desenho, gravura, muralismo e grafite.',
        'Materialidades — com suportes, materiais e ferramentas.',
        'Elementos da Linguagem — com linha, ponto, cor e forma.'
      ],
      certa: 0,
      nota: 'Nas Artes Visuais, «corpo» é Outro Conceito. Na Dança, «corpo e movimento» são linguagens; no Teatro, o corpo é a ferramenta do ator. ==O pareamento mostrava a palavra sem o campo — e o cartão ficava indecidível.=='
    },
    {
      id: 'lit-art-494-intensidade',
      grupo: 'Fatores de Laban',
      fonte: 'Arte, p. 494 e 585',
      enunciado: '«Intensidade» aparece em dois sítios da Proposta. No fator TEMPO de Laban, ela é:',
      opcoes: [
        'a intensidade do movimento — ao lado de pulso, ritmo, duração e velocidade.',
        'o som forte ou fraco, como nas propriedades do som.',
        'a fonte sonora que produz o som.',
        'o som agudo ou grave.'
      ],
      certa: 0,
      nota: 'No som, intensidade é **forte ou fraco**; em Laban, é a intensidade **do movimento**, na lista do tempo. ==O pareamento mostrava a palavra sem o dono, e o cartão ficou 16✓/15✗ em 31 tentativas — o mais jogado e o mais impossível do banco. Agora a pergunta diz de que campo fala.=='
    },
    {
      id: 'lit-eca-2-paragrafo',
      grupo: 'ECA · art. 2º',
      fonte: 'ECA, art. 2º, parágrafo único',
      enunciado: 'O ECA aplica-se, em regra, a crianças e adolescentes. Nos casos expressos em lei, aplica-se excepcionalmente:',
      opcoes: [
        'às pessoas entre dezoito e vinte e um anos de idade',
        'até os dezoito anos completos, sem qualquer exceção',
        'apenas aos maiores de vinte e um anos',
        'somente em medidas de internação'
      ],
      variantes: [
        {
          enunciado: 'Um jovem de dezanove anos é alcançado por medida do ECA num caso expresso em lei. Isso é possível porque o Estatuto:',
          opcoes: [
            'aplica-se excepcionalmente às pessoas entre dezoito e vinte e um anos.',
            'cobre normalmente até aos dezoito anos completos, e nunca além.',
            'só se aplica a maiores de vinte e um anos.',
            'só vale em medidas de internação.'
          ]
        }
      ],
      certa: 0,
      nota: 'NORMAL = criança (até 12 incompletos) + adolescente (12–18) → cobre até aos 18. EXCEÇÃO (§ único) = 18 a 21, só nos casos expressos em lei. O «até 18» é a regra geral disfarçada: a pergunta sobre «excepcionalmente» quer o complemento (21-04).'
    },
    {
      id: 'lit-eca-2-caput',
      grupo: 'ECA · art. 2º',
      fonte: 'ECA, art. 2º, caput',
      enunciado: 'Nos termos literais do caput do art. 2º do ECA, considera-se criança a pessoa de:',
      opcoes: [
        'até doze anos de idade incompletos',
        'até doze anos de idade completos',
        'até dez anos de idade incompletos',
        'até catorze anos de idade incompletos'
      ],
      variantes: [
        {
          enunciado: 'Um menino comemora o seu aniversário de 12 anos hoje. Juridicamente, perante o art. 2º do ECA, ele é:',
          opcoes: [
            'adolescente, pois criança é a pessoa até doze anos incompletos.',
            'criança, pois criança é até doze anos completos.',
            'jovem adulto, na faixa excepcional do parágrafo único.',
            'infante tutelado pelo conselho.'
          ]
        }
      ],
      certa: 0,
      nota: 'CRIANÇA = até 12 anos INCOMPLETOS. Fez 12 anos completos (o dia do aniversário) = já é ADOLESCENTE (12 a 18 anos). A palavra da lei é INCOMPLETOS (55-03).'
    },
    {
      id: 'lit-ldb-13-ii',
      grupo: 'LDB · art. 12 e 13',
      fonte: 'LDB, art. 13, II (contraste com 12, I)',
      enunciado: 'O art. 13 incumbe o docente de:',
      opcoes: [
        'elaborar e cumprir plano de trabalho, segundo a proposta pedagógica do estabelecimento de ensino',
        'elaborar e executar a proposta pedagógica do estabelecimento',
        'administrar seu pessoal e seus recursos materiais e financeiros',
        'velar pelo cumprimento do plano de trabalho de cada docente'
      ],
      variantes: [
        {
          enunciado: 'Um diretor pede ao professor que «execute a proposta pedagógica», citando o art. 13. Corrige-o:',
          opcoes: [
            'o docente participa da elaboração da proposta (13, I) e elabora e cumpre o plano de trabalho (13, II); quem executa a proposta é o estabelecimento (12, I)',
            'o docente elabora e executa a proposta, e o estabelecimento apenas a aprova',
            'o docente vela pelo cumprimento do plano de trabalho dos colegas (12, IV)',
            'o docente administra os recursos materiais e financeiros da escola (12, II)'
          ]
        }
      ],
      certa: 0,
      nota: 'Três verbos, três donos: 12-I = estabelecimento «elabora e EXECUTA» a proposta · 13-I = docente «PARTICIPA da elaboração» · 13-II = docente «elabora e CUMPRE o plano de trabalho». Pegar o verbo do 12 e colá-lo no 13 derruba a questão (22-01).'
    },
    {
      id: 'lit-eca-53-iii-iv',
      grupo: 'ECA · art. 53',
      fonte: 'ECA, art. 53, III e IV',
      enunciado: 'No art. 53, o inciso IV assegura:',
      opcoes: [
        'direito de organização e participação em entidades estudantis',
        'direito de contestar critérios avaliativos, podendo recorrer às instâncias escolares superiores',
        'igualdade de condições para o acesso e permanência na escola',
        'acesso à escola pública e gratuita próxima de sua residência'
      ],
      variantes: [
        {
          enunciado: 'Um grêmio estudantil pede o amparo legal para existir e participar. O inciso que o sustenta é:',
          opcoes: [
            'o art. 53, IV — organização e participação em entidades estudantis',
            'o art. 53, III — contestar critérios avaliativos',
            'o parágrafo único do art. 53 — direito dos pais',
            'o art. 53, II — ser respeitado pelos educadores'
          ]
        }
      ],
      certa: 0,
      nota: 'Ordem do 53: I igualdade · II respeitado pelos educadores · III CONTESTAR critérios · IV ORGANIZAÇÃO E PARTICIPAÇÃO em entidades estudantis · V escola perto de casa. Contestar é o III — o pedido era o IV (22-02). O parágrafo único é dos pais e não é inciso.'
    },
    {
      id: 'lit-conselho-quatro-canais',
      grupo: 'ECA × LDB · Conselho Tutelar',
      fonte: 'ECA, art. 56, III · LDB, art. 12, VIII, «b»',
      enunciado: 'Além dos maus-tratos (I) e da reiteração de faltas e evasão (II), o art. 56 manda comunicar ao Conselho Tutelar:',
      opcoes: [
        'os elevados níveis de repetição',
        'as ocorrências de violência, automutilação e tentativa de suicídio',
        'a relação dos alunos com faltas acima de trinta por cento do percentual permitido',
        'a negligência, o abuso ou o abandono, na forma dos arts. 4º e 5º'
      ],
      variantes: [
        {
          enunciado: 'A escola quer comunicar ao Conselho Tutelar um caso de automutilação. Em que norma está esse dever?',
          opcoes: [
            'na LDB, art. 12, VIII, «b» (Lei 15.231/2025) — outro canal para o mesmo destinatário',
            'no ECA, art. 56, III — elevados níveis de repetição',
            'no ECA, art. 56, IV — negligência, abuso e abandono',
            'no ECA, art. 13 — deveres do docente'
          ]
        }
      ],
      certa: 0,
      nota: 'QUATRO canais para o mesmo destinatário: LDB 12-VIII «a» (faltas acima de 30%) · LDB 12-VIII «b» (violência, automutilação, tentativa de suicídio, suicídio consumado) · ECA 56 I–III (maus-tratos, faltas/evasão, REPETIÇÃO) · ECA 56 IV (negligência, abuso, abandono — Lei 15.240/2025). Em 22-03 a letra B era verdadeira, mas era da LDB: o stem dizia «dirigentes» e já citara maus-tratos e faltas, logo era o terceiro do ECA.'
    },
    {
      id: 'lit-eca-5-caput',
      grupo: 'ECA · art. 5º',
      fonte: 'ECA, art. 5º, caput e parágrafo único',
      enunciado: 'Nenhuma criança ou adolescente será objeto de qualquer forma de:',
      opcoes: [
        'negligência, discriminação, exploração, violência, crueldade e opressão',
        'abandono afetivo, exclusivamente',
        'violência física e psicológica, apenas',
        'negligência e discriminação, apenas'
      ],
      variantes: [
        {
          enunciado: 'O abandono afetivo, pela Lei 15.240/2025, aparece no art. 5º como:',
          opcoes: [
            'caso incluído entre as ofensas a direito fundamental, sujeitas a reparação de danos (parágrafo único)',
            'a primeira das seis formas do caput',
            'substituto da lista do caput',
            'matéria estranha ao ECA, tratada apenas no Código Civil'
          ]
        }
      ],
      certa: 0,
      nota: 'CAPUT = as seis formas (negligência, discriminação, exploração, violência, crueldade, opressão). § ÚNICO = conduta ilícita sujeita a reparação de danos, «incluídos os casos de abandono afetivo». O abandono ENTRA na lista, não a substitui (22-05). Palavra absoluta — exclusivamente, apenas, só — quase nunca é a certa.'
    },
    {
      id: 'lit-eca-101-prazos',
      grupo: 'ECA · art. 101, §§ 8º e 10',
      fonte: 'ECA, art. 101, § 8º e § 10',
      enunciado: 'Apresentado o relatório, a autoridade judiciária tem para decidir o prazo de:',
      opcoes: [
        'cinco dias',
        'quinze dias',
        'trinta dias',
        'quarenta e oito horas'
      ],
      variantes: [
        {
          enunciado: 'O Ministério Público dispõe, para ingressar com a ação de destituição do poder familiar, do prazo de:',
          opcoes: [
            'quinze dias (art. 101, § 10, redação da Lei 13.509/2017)',
            'cinco dias (art. 101, § 8º)',
            'trinta dias (redação antiga do § 10, já substituída)',
            'quarenta e oito horas (medida de urgência)'
          ]
        }
      ],
      certa: 0,
      nota: 'Primeiro o sujeito, depois o número: § 8º = 5 dias, o JUIZ decide após o relatório · § 10 = 15 dias, o MP ingressa com a destituição (Lei 13.509/2017; a redação antiga dizia 30). Em 22-06 marquei o prazo do MP a uma pergunta sobre o juiz.'
    },
    {
      id: 'lit-eca-101-rol',
      grupo: 'ECA · art. 101, rol',
      fonte: 'ECA, art. 101, VII a IX',
      enunciado: 'No rol das medidas do art. 101, o acolhimento institucional é o inciso:',
      opcoes: ['VII', 'VIII', 'IX', 'IV'],
      variantes: [
        {
          enunciado: 'O Conselho Tutelar propõe a inclusão da criança num programa de acolhimento FAMILIAR. No art. 101, essa medida é o inciso:',
          opcoes: ['VIII', 'VII', 'IX', 'IV']
        }
      ],
      certa: 0,
      nota: 'Fim do rol: V requisição de tratamento · VI alcoólatras/toxicômanos · VII ACOLHIMENTO INSTITUCIONAL · VIII inclusão em programa de acolhimento FAMILIAR · IX colocação em família substituta. O IV é «inclusão em serviços e programas oficiais ou comunitários de proteção, apoio e promoção da família» — não é acolhimento (23-03).'
    },
    {
      id: 'lit-eca-34-preferencia',
      grupo: 'ECA · art. 34 — acolhimento',
      fonte: 'ECA, art. 34 (ficha, nota 3)',
      enunciado: 'Entre as modalidades de acolhimento, a lei confere preferência:',
      opcoes: [
        'ao acolhimento familiar, sobre o institucional',
        'ao acolhimento institucional, por oferecer mais segurança',
        'ao abrigo coletivo de grande porte',
        'à colocação imediata em família substituta, em qualquer caso'
      ],
      variantes: [
        {
          enunciado: 'Uma equipe tem de escolher entre acolhimento institucional e familiar. A regra do ECA é:',
          opcoes: [
            'o familiar tem preferência sobre o institucional (art. 34)',
            'o institucional tem preferência sobre o familiar',
            'as duas modalidades são indiferentes para a lei',
            'a escolha é sempre da família biológica'
          ]
        }
      ],
      certa: 0,
      nota: '«Abrigo» saiu do texto: hoje são acolhimento institucional (101-VII) e inclusão em programa de acolhimento familiar (101-VIII), e o FAMILIAR tem preferência sobre o institucional (art. 34). O abrigo é medida provisória, de transição para a família substituta (23-04).'
    },
    {
      id: 'lit-eca-13-castigo',
      grupo: 'ECA · art. 13',
      fonte: 'ECA, art. 13 (Lei 13.010/2014)',
      enunciado: 'A redação vigente do art. 13 manda comunicar ao Conselho Tutelar os casos de suspeita ou confirmação de:',
      opcoes: [
        'castigo físico, tratamento cruel ou degradante e maus-tratos',
        'bullying e violência escolar',
        'evasão escolar e repetência',
        'trabalho infantil e exploração sexual'
      ],
      variantes: [
        {
          enunciado: 'Um professor vê marcas de castigo numa criança e quer saber que norma obriga a comunicação. É o:',
          opcoes: [
            'art. 13 do ECA — castigo físico, tratamento cruel ou degradante e maus-tratos',
            'art. 13 do ECA, mas só para o bullying, matéria da LDB 12-IX',
            'art. 56 do ECA, que trata de faltas e repetência',
            'art. 5º do ECA, que só define condutas ilícitas'
          ]
        }
      ],
      certa: 0,
      nota: 'O art. 13 é ENXUTO: maus-tratos + castigo físico + tratamento cruel ou degradante (Lei 13.010/2014). Bullying não está aí — é LDB 12-IX (medidas de combate). Faltas e repetência são o art. 56; conduta ilícita e reparação de danos são o art. 5º, § único (23-06).'
    },
    {
      id: 'lit-eca-56-caput',
      grupo: 'ECA · art. 56, caput (o sujeito)',
      fonte: 'ECA, art. 56, caput',
      enunciado: 'A comunicação ao Conselho Tutelar cabe:',
      opcoes: [
        'aos dirigentes de estabelecimentos de ensino fundamental',
        'aos professores, individualmente',
        'ao Conselho de Classe',
        'aos pais ou responsáveis'
      ],
      variantes: [
        {
          enunciado: 'Quem comunica ao Conselho Tutelar, segundo o caput do art. 56?',
          opcoes: [
            'os dirigentes do estabelecimento de ensino fundamental',
            'cada professor que presenciou o caso',
            'o Conselho de Classe, por votação',
            'o Conselho Tutelar do município vizinho'
          ]
        }
      ],
      certa: 0,
      nota: 'SUJEITO do art. 56 = DIRIGENTES de estabelecimentos de ensino fundamental. Não é o professor isolado (o 13-V é dever docente, não comunicação), não é o Conselho de Classe, não são os pais (o art. 55 é a matrícula). Terceira queda do operador SUJEITO no bloco da lei (23-07).'
    },
    {
      id: 'lit-art-540-realismo',
      grupo: 'História da Arte · séc. XIX',
      fonte: 'História da Arte, p. 540 (ficha, §1)',
      enunciado: 'A Proposta trata Realismo e Impressionismo no mesmo eixo (séc. XIX). Das frases abaixo, a do registo REALISTA é:',
      opcoes: [
        'tom realista, caracterização individualizada das figuras do povo e emprego livre de cores vivas',
        'suspensão dos contornos e dos claro-escuros',
        'decomposição da luz em pinceladas justapostas',
        'recusa da figura humana'
      ],
      variantes: [
        {
          enunciado: 'Qual destas descrições pertence ao IMPRESSIONISMO, e não ao Realismo?',
          opcoes: [
            'observação da natureza com base em impressões pessoais e suspensão dos contornos e dos claro-escuros',
            'caracterização individualizada das figuras do povo',
            'emprego livre de cores vivas',
            'tom realista'
          ]
        }
      ],
      certa: 0,
      nota: 'A fonte junta as duas descrições no mesmo parágrafo (p. 540) e a ficha avisa: Realismo ≠ Impressionismo, apesar do mesmo eixo. Lado REALISTA: «tom realista», figuras do povo individualizadas, cores vivas, pinceladas expressivas. Lado IMPRESSIONISTA: impressões pessoais e sensações visuais imediatas, suspensão dos contornos e dos claro-escuros (23-11).'
    },
    {
      id: 'lit-eca-101-tres-acolhimentos',
      grupo: 'ECA · art. 101, VII a IX',
      fonte: 'ECA, art. 101, VII, VIII e IX',
      enunciado: 'Os três últimos incisos do art. 101, na ordem da lei, são:',
      opcoes: [
        'VII acolhimento institucional · VIII inclusão em programa de acolhimento familiar · IX colocação em família substituta',
        'VII colocação em família substituta · VIII acolhimento familiar · IX acolhimento institucional',
        'VII acolhimento familiar · VIII acolhimento institucional · IX colocação em família substituta',
        'VII inclusão em serviços e programas de proteção à família · VIII acolhimento institucional · IX acolhimento familiar'
      ],
      variantes: [
        {
          enunciado: 'A colocação em família substituta é o inciso:',
          opcoes: ['IX', 'VII', 'VIII', 'VI']
        },
        {
          enunciado: 'O acolhimento familiar é o inciso:',
          opcoes: ['VIII', 'VII', 'IX', 'IV']
        }
      ],
      certa: 0,
      nota: 'Regra de memória: a ordem numérica segue a permanência — VII institucional (passagem) → VIII familiar (família acolhedora) → IX substituta (nova família). Três quedas nos mesmos três números: 23-03, 24-01 e 24-02.'
    },
    {
      id: 'lit-ldb-14-i-ii',
      grupo: 'LDB · art. 14, I e II',
      fonte: 'LDB, art. 14, I e II (Lei 14.644/2023)',
      enunciado: 'A gestão democrática do ensino público tem como princípio, no inciso I:',
      opcoes: [
        'participação dos profissionais da educação na elaboração do projeto pedagógico da escola',
        'participação das comunidades escolar e local em Conselhos Escolares e Fóruns dos Conselhos Escolares',
        'nomeação do diretor pelo sistema de ensino',
        'escolha do projeto pedagógico exclusivamente pelos pais'
      ],
      variantes: [
        {
          enunciado: 'A participação das comunidades escolar e local em Conselhos Escolares e Fóruns é o princípio do inciso:',
          opcoes: ['II', 'I', '§ 1º — composição do Conselho Escolar', '§ 2º — finalidades do Fórum']
        }
      ],
      certa: 0,
      nota: 'Par do art. 14: **I = profissionais da educação + projeto pedagógico** (a comunidade não aparece aqui); **II = comunidades escolar e local + Conselhos Escolares e Fóruns**. O § 1º só descreve a composição do Conselho e o § 2º as finalidades do Fórum — não são incisos (24-03).'
    },
    {
      id: 'lit-art-528-linhas',
      grupo: 'Arte · Artes Visuais, exploração',
      fonte: 'Arte, p. 528',
      enunciado: 'Na matriz de Artes Visuais, as LINHAS são:',
      opcoes: [
        'reta, curva, sinuosa, ondulada e mista',
        'silhueta, claro, escuro, figura e fundo',
        'texturas gráficas e naturais',
        'horizontal, vertical e diagonal'
      ],
      variantes: [
        {
          enunciado: 'E as TEXTURAS, no mesmo campo, são:',
          opcoes: [
            'gráficas e naturais',
            'reta, curva e sinuosa',
            'silhueta e figura-fundo',
            'plano, volume e cor'
          ]
        }
      ],
      certa: 0,
      nota: 'Campo «Possibilidades de Exploração» (p. 528): LINHAS reta, curva, sinuosa, ondulada, mista · FORMAS silhueta, claro, escuro, figura e fundo · TEXTURAS gráficas e naturais. Em 24-08 marquei a textura numa pergunta sobre linhas.'
    },
    {
      id: 'lit-art-476-documentos',
      grupo: 'Arte · documentos-base',
      fonte: 'Arte, p. 476',
      enunciado: 'A Seção Arte declara-se ancorada, entre outros, em:',
      opcoes: [
        'BNCC (2018), Propostas Curriculares de SC (2014 e 2019) e DCN (2013)',
        'Parâmetros Curriculares Nacionais (1997) e Lei 5.692/1971',
        'BNCC (2018), Referencial Curricular Nacional (1998) e LDB (1996)',
        'Diretrizes Municipais de Itapoá (2022) e Base Nacional (2020)'
      ],
      variantes: [
        {
          enunciado: 'Qual destes documentos NÃO é citado como base da Seção Arte (p. 476)?',
          opcoes: [
            'Os Parâmetros Curriculares Nacionais (1997)',
            'A BNCC (2018)',
            'As Propostas Curriculares de SC (2014 e 2019)',
            'As DCN (2013)'
          ]
        }
      ],
      certa: 0,
      nota: 'Lista literal da abertura (p. 476): BNCC 2018 + Propostas Curriculares de SC 2014 e 2019 + DCN 2013 — além das quatro bases teóricas (Materialismo Histórico Dialético, Psicologia Histórico-Cultural, Pedagogia Histórico-Crítica, Metodologia AOE). PCN e Lei 5.692 são de outra época (24-10).'
    },
    {
      id: 'lit-art-477-cinco',
      grupo: 'Arte · os cinco conceitos',
      fonte: 'Arte, p. 477',
      enunciado: 'Sobre os conceitos gerais da Arte, é correto afirmar:',
      opcoes: [
        'são cinco, e estética e crítica de arte formam um só conceito, ainda que ocupem duas colunas da matriz',
        'são quatro, porque o sistema da arte é espaço e não conceito',
        'são seis, um por eixo e mais dois transversais',
        'são cinco, e cada um ocupa exactamente uma coluna da matriz'
      ],
      variantes: [
        {
          enunciado: 'Quantos conceitos gerais a Proposta lista (p. 477), e o que acontece com estética e crítica?',
          opcoes: [
            'cinco conceitos; estética e crítica de arte são um só conceito, em duas colunas',
            'quatro conceitos; estética e crítica são dois conceitos distintos',
            'seis conceitos; estética e crítica são transversais',
            'cinco conceitos; cada conceito é uma coluna da matriz'
          ]
        }
      ],
      certa: 0,
      nota: 'Cinco: historicidade · processo de criação (poética e poiética) · linguagens (elementos e materialidades) · estética (e crítica de arte) · sistema da arte. Estética e crítica = UM conceito, DUAS colunas. Semiose e axiologias permeiam tudo, mas não são conceitos da matriz (24-11).'
    },
  ]
};
