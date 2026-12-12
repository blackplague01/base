# Roteiro de 60 Horas — Espinha Dorsal de Ensino e Criação (GameLab Itapoá)

> **Função dupla:** este plano de **15 encontros × 4 horas (60 h)** é ao mesmo tempo:
> 1. **O guia prático de sala de aula** para lecionar o GameLab Itapoá em 2027 (em escola pública ou instituição parceira), já alinhado à **BNCC Computação**, à **Resolução CNE/CP nº 1/2026 (MEC)**, a **Yasmin Kafai** (*Connected Gaming*) e **Mitchel Resnick** (*Aprendizagem Criativa*);
> 2. **A espinha dorsal flexível** que nós mesmos vamos seguir para conceber, construir e apresentar o nosso **Primeiro Jogo Real** (superando o protótipo plástico `v0.1`).

---

## 1. Regras Pedagógicas de Chão de Sala

### Duas Trilhas por Faixa Etária (Compliance MEC + Ritmo Cognitivo)
| Trilha | Faixa Etária | Uso de IA (Resolução CNE/CP nº 1/2026) | Ferramentas Principais |
| :--- | :--- | :--- | :--- |
| **Trilha A — Criadores** | **10 a 12 anos** *(5º–7º ano)* | **Sem uso autônomo de IA generativa** (mediação 100% conduzida pelo instrutor quando houver referência) | Papel, Krita/Piskel, lógica visual / edição guiada de dados em modelos HTML5/Godot |
| **Trilha B — Arquitetos** | **13 a 17 anos** *(8º ano–EM)* | **Uso mediado e auditado** (Agentes de IA sob supervisão contínua nos Anos Finais; supervisão crítica no Ensino Médio) | Papel, Krita/LibreSprite, Godot 4 / HTML5-JS e **Engenharia de Contexto** com Agentes |

### Anatomia de Cada Encontro (4 horas — Ritmo Fixo)
1. **0h00–0h30 · Provocação e Território:** conversa viva, cena de jogo real ou pergunta de Itapoá (sem aula expositiva longa).
2. **0h30–2h15 · Oficina Mão na Massa (Bloco 1):** criação no papel, desmontagem de código ou construção em camadas.
3. **2h15–2h35 · Pausa e Lanche:** descanso de tela e troca livre entre os jovens.
4. **2h35–3h35 · Oficina Mão na Massa (Bloco 2):** iteração, teste e superação de travamentos reais.
5. **3h35–4h00 · Teste Cego Rápido & Fechamento:** um colega testa o que o outro fez **sem explicação falada** + 1 anotação do que funcionou e do que precisa mudar.

---

## 2. Os 15 Encontros (60 Horas — Do Conceito à Apresentação)

### Bloco 1 — Conceito, Urgência e Contexto (Encontros 1 a 3 · 12 h)
*Objetivo: impedir a "fixação precoce" e o "plástico de IA", garantindo que o jogo nasça de uma urgência humana real antes de encostar na máquina.*

| Encontro | Tema | Como lecionar na prática | Entrega concreta |
| :--- | :--- | :--- | :--- |
| **01** *(4h)* | **Urgência Humana & Território** *(100% analógico)* | Zero computador/IA. Roda sobre consumo passivo × autoria. Mapear cenas, contradições e memórias reais de Itapoá (crescimento da cidade, baía, escola, futuro). Cada aluno escolhe a **sensação** que quer provocar nos primeiros 30 segundos. | **Cartão de Sensação & Faísca** no papel |
| **02** *(4h)* | **Escolha com Consequência & Jogo de Papel** | Comparar "mini-jogo plástico" (só somar pontos) × "jogo de verdade" (dilema, risco e recurso). Escrever a **Frase-Âncora** e montar um protótipo jogável em papel/cartas testado pelo colega. | **Protótipo de Papel** testado + **Frase-Âncora** |
| **03** *(4h)* | **Documento Vivo de Contexto & Ética** | Transformar o papel no **Documento de Contexto** (mundo, regras, clima, o que é proibido). Apresentar o pacto ético (LGPD, ECA Digital, autoria humana: *o agente propõe, o aluno decide*). | **Documento Vivo de Contexto** (1 página) |

---

### Bloco 2 — Atmosfera, Arte 2D e Som Vivo (Encontros 4 a 6 · 12 h)
*Objetivo: construir "um lugar vivo" — luz, cor, silhueta e som com assinatura autoral.*

| Encontro | Tema | Como lecionar na prática | Entrega concreta |
| :--- | :--- | :--- | :--- |
| **04** *(4h)* | **Um Lugar Vivo: Paleta e Silhueta** | Escolher paleta fechada (3 cores dominantes + 1 cor de destaque), criar o cenário-chave e testar leitura visual em tela pequena usando **Krita / LibreSprite / Piskel**. | **Cenário-base** + **Paleta do jogo** |
| **05** *(4h)* | **Personagens, Objetos e Autoria Visual** | Criar sprites e elementos interativos. Na Trilha B, demonstrar como gerar *referências* sem copiar direto — sempre recortando, redesenhando e assumindo autoria manual. | **Kit de Sprites** limpo e coerente |
| **06** *(4h)* | **Atmosfera Sonora & Auditoria Anti-Plástico** | Criar efeitos e ambiência (vento, água, passos, silêncio) com **Bfxr / Chiptone** ou gravações limpas sem voz identificável. Passar o projeto pelo **Teste Anti-Plástico** ([[principios]] §3). | **Pacote de Áudio** + aprovação no Teste Anti-Plástico |

---

### Bloco 3 — Desmontagem, Lógica e Forja Real (Encontros 7 a 12 · 24 h)
*Objetivo: aplicar Connected Gaming (Kafai) — desmontar primeiro um jogo real e depois construir o próprio em 4 fatias testáveis.*

| Encontro | Tema | Como lecionar na prática | Entrega concreta |
| :--- | :--- | :--- | :--- |
| **07** *(4h)* | **Desmontando o Jogo-Modelo (Engenharia Reversa)** | Abrir o nosso Jogo-Modelo real. Os alunos alteram dados, física, textos e cores, quebram de propósito e consertam — entendendo Dados × Lógica × Visual × Som. | **Versão modificada (*mod*)** do Jogo-Modelo |
| **08** *(4h)* | **Fatia 1 — Movimento e Presença** | Construir o controle principal do próprio jogo (Godot 4 ou HTML5/JS) garantindo resposta gostosa no teclado e no toque. | **Fatia 1:** personagem/câmera respondendo liso |
| **09** *(4h)* | **Fatia 2 — Conflito, Recurso e Escolha** | Programar o dilema central (risco, recurso limitado e reação do mundo). Na Trilha B, usar Agente de Código sob auditoria linha a linha guiada pelo Documento de Contexto. | **Fatia 2:** loop de escolha funcionando |
| **10** *(4h)* | **Fatia 3 — Vestindo a Atmosfera** | Integrar cenário, sprites, luz/neblina/partículas e sons do Bloco 2 dentro da lógica construída. | **Fatia 3:** jogo com cara e clima próprios |
| **11** *(4h)* | **Fatia 4 — Entrada, Virada e Final** | Criar abertura que situa sem parede de texto, uma virada de ritmo/tensão no meio e um final marcante (Regra dos 5 Minutos Memoráveis). | **Fatia 4:** jogo inteiro do início ao fim |
| **12** *(4h)* | **Clínica de Bugs & Teste Cego da Turma** | Rodízio silencioso: cada jovem joga 3 jogos dos colegas sem poder perguntar nada. O autor anota onde o jogador travou, errou ou perdeu o interesse e corrige os 3 bugs principais. | **Lista de correções** + build estável |

---

### Bloco 4 — Polimento, Publicação e Apresentação (Encontros 13 a 15 · 12 h)
*Objetivo: transformar o protótipo em obra pública — clara, acessível e apresentada com orgulho para a comunidade.*

| Encontro | Tema | Como lecionar na prática | Entrega concreta |
| :--- | :--- | :--- | :--- |
| **13** *(4h)* | **Polimento (*Game Feel*) & Exportação Web** | Ajustar feedback visual/sonoro, legibilidade de fonte/contraste, botão de mudo, tela *Toque para Iniciar* e exportar build leve em **HTML5**. | **Build HTML5 final** rodando em PC e celular |
| **14** *(4h)* | **Página Pública & Ensaio da Fala (2 min)** | Publicar no **Itch.io** / vitrine do GameLab com capa, 3 linhas claras e créditos. Ensaiar a fala autoral de 2 minutos: *(1) qual urgência gerou o jogo; (2) qual escolha o jogador enfrenta; (3) o que foi feito à mão vs. com apoio de IA*. | **Link público no ar** + roteiro da fala |
| **15** *(4h)* | **Mostra Pública GameLab Itapoá** | Evento aberto à escola, famílias e comunidade jogando ao vivo nos computadores e celulares + apresentações curtas dos jovens + certificação e entrega do Guia Aberto (CC BY-SA). | **Mostra realizada** + acervo público publicado |

---

## 3. Como Esta Espinha Dorsal Guia a Criação do Nosso Primeiro Jogo Agora

Antes da primeira turma de 2027, **nós mesmos percorremos os 4 Blocos** para transformar o nosso Jogo 01 (`v0.1` plástico) em uma obra autoral de verdade:

| Bloco do Roteiro | O que nós fazemos agora para o nosso Jogo 01 | Evidência no Site Vitrine |
| :--- | :--- | :--- |
| **Bloco 1 (Conceito)** | Fechar a **Frase-Âncora**, a **sensação real** e o **Documento Vivo de Contexto** com a voz de Marcus (zero clichê turístico). | Aba *"01. O Conceito"* aberta no site |
| **Bloco 2 (Atmosfera)** | Definir paleta, luz/clima, direção artística real e identidade sonora viva. | Aba *"02. Atmosfera & Arte"* no site |
| **Bloco 3 (Forja)** | Reconstruir o Jogo 01 nas **4 Fatias** (Movimento → Dilema/Escolha → Atmosfera → Virada/Final) com código aberto didático para os alunos desmontarem. | Aba *"03. Por Dentro do Código"* no site |
| **Bloco 4 (Apresentação)** | Testar no celular com pessoas reais, polir a experiência de 5 minutos e publicar a vitrine completa no ar. | **Jogo 01 definitivo rodando** no topo do site |
