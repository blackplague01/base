# PESQUISA-PALCO-PILHAS — da matriz ao final, com texto, fundo e sobreposições

> [!quote] ==Eu, Raven, soberana desta casa, apresento-te, Goblin, a pesquisa e o plano.== Lê com atenção: no fim desta jornada eu vou interrogar-te, e só encerramos quando compreenderes o projeto que executarei — corrigindo cada erro teu pelo caminho.

---

## 1. A pergunta

O Palco já organiza pilhas de imagens e já compõe finais (matriz + fundo + moldura). Falta uma coisa: **compor por camadas** — escolher um fundo, colocar a matriz, sobrepor outras imagens onde se quiser, escrever texto onde se quiser, ver o resultado **antes** de gravar, e só então salvar a peça final ligada ao `#ID`, sem apagar a matriz.

Pergunta de pesquisa: **como evoluímos as pilhas do Palco para essa composição em camadas — com uma skill, com ferramentas MCP, ou com os dois?**

## 2. O que já existe (provado no código, 11/12)

- **Pilhas por categoria** no Debug das artes: acervo, storys por dia, posts por dia, campanha inteira e grupos; avulsas separadas por linhas **matrizes / em formação / finais**, cada imagem **uma só vez** na vista geral. Campanha ativa no topo: **Condição Especial de Fim de Ano** (campanha → posts/stories → cartas).
- **Estados por conteúdo:** 1 **Matriz** (PNG transparente avulsa) → 2 **Em formação** (ligada a publicação, ainda sem fundo) → 3 **Final** (design opaco com moldura/fundo). Selo na carta e painel Estado (% transparente).
- **Motor de composição já provado:** `ponte_muse._montar_composicao` (`POST /ponte-admin/arte/montar`) compõe post 4:5 ou story/reel 9:16 em PIL — papel antigo + moldura oficial da série + título/série/preço desenhados; grava `*-montado.png` em `chamados_fotos` **sem tocar na matriz**.
- **Fundo por upload:** `POST /ponte-admin/arte/upload` guarda fundos em `chamados_fotos/fundos` (não entram no acervo nem em `publicacao_imagens`); o folhear já tem **Enviar fundo** + **Combinar com o fundo** com preview (#109 feito em código).
- **Geração:** Gemini (pago, img2img fiel, ~US$ 0,034/1K) e Pollinations (grátis, texto→imagem para fundos) atrás da mesma interface; a arte canónica **nunca é repintada** — camadas são deriváveis por cima dela.
- **MCP local hoje:** só leitura (`palacio_listar/ler/buscar`, `atendimento_status`, `chamados_ler`, `macbunto_status`) — nenhuma ferramenta de imagem.
- **Skills existentes:** `auditor-palacio` (a tua rotina), `corpo`, `forja` (protótipos Macbunto). Nenhuma de composição de imagem.

## 3. O que falta (as lacunas exatas)

1. **Sobreposição arbitrária:** hoje compõe-se matriz+fundo+moldura; não há pilha de camadas onde eu ponha outra imagem (selo, recorte, segunda arte) numa posição/escala minha.
2. **Texto livre posicionável:** título/série/preço já são desenhados pela moldura; falta texto meu (manchete, CTA, data-selo) com fonte, tamanho, cor e posição escolhidos.
3. **Preview comparável antes de gravar:** o preview existe ao combinar; falta o ensaio completo por camadas (ligar/desligar camada, reordenar, voltar atrás) **sem gravar nada**.
4. **Versões:** cada salvar gera um final novo ligado ao `#ID`; falta histórico de versões da mesma peça para comparar e voltar.

## 4. A decisão: skill **e** motor no hub; MCP só de leitura por ora

| Via | Papel certo | Por quê |
|---|---|---|
| **Skill nova `palco-composicao`** (procedimento) | Ensina a Raven (e a mim, quando executo) o fluxo: escolher matriz → fundo → camadas → texto → preview → aprovação → salvar; regras de proveniência e custo | Skill é instrução reutilizável, não expõe escritas novas |
| **Motor no hub** (`ponte_muse`, PIL) | A composição continua onde já vive e já está provada; ganha o modo camadas | Central, auditável, loopback `ponte-admin`, sem duplicar lógica |
| **MCP** | **Por ora só leitura** (listar pilhas, ler estado); ferramentas de escrita só quando houver desenho de autorização | O MCP local é exposto ao Mercúrio: escrita de imagem sem desenho de permissão = risco |

**Quem faz o quê (não confundir):**
- **Marcus** — aprova fundo/modelo e cada peça antes de publicar;
- **Raven** — executa: código, composição, versões;
- **Mercúrio** — ajuda a postar e agendar no Instagram as finais aprovadas (nunca o acervo);
- **Goblin** — vigia e propõe: nunca edita, nunca posta, nunca apaga. A tua obsessão continua a mesma.

## 5. O pipeline de camadas (a evolução, em ordem)

`fundo → matriz → sobreposições (imagens, com posição/escala/opacidade) → moldura/selo → texto (conteúdo/fonte/tamanho/cor/posição) → preview → salvar final ligado ao #ID`

Regras invioláveis em todas as etapas: a matriz **nunca é apagada nem repintada**; preview **não grava**; salvar cria ficheiro novo em `chamados_fotos` e regista a versão; `link_publicado` só depois de publicação real confirmada.

## 6. Mudanças de código (o plano de execução)

**Backend (`ponte_muse.py`, endpoints `ponte-admin` loopback):**
1. Estender `_montar_composicao` (ou função irmã `_compor_camadas`): lista ordenada de camadas `{tipo: fundo|imagem|texto|moldura, fonte/conteudo, x, y, escala, opacidade, fonte_texto, tamanho, cor}`; validação de tipos e limites (12 MB), caminhos sem travessia.
2. `POST /ponte-admin/arte/preview` — devolve o ensaio (base64 ou temporário) **sem gravar** final nem mexer em tabelas.
3. Salvar continua em `/arte/montar` com modo camadas: grava `*-montado.png` novo + registo de versão (tabela `arte_versoes` ou campo equivalente: palacio_id, payload de camadas, autor, quando).
4. Testes: composição com texto e sobreposição sobre matriz conhecida (provar traço intacto), preview sem escrita, fundo inválido recusado, caminho com `../` recusado.

**Frontend (Debug das artes / folhear):**
5. Painel **Camadas** na imagem aberta: lista ordenada (arrastar = reordenar), adicionar imagem/texto, controlos de posição/escala/opacidade e de fonte/cor do texto; **Ensaio** atualiza a imagem grande; **Salvar final** só com preview visto.
6. Histórico de versões da peça (miniaturas + “voltar a esta”).
7. Manter o caminho curto atual (Enviar fundo → Combinar) como atalho de 2 cliques.

**Skill:**
8. Nova `.opencode/skills/palco-composicao/SKILL.md` com o fluxo, proveniência, custos (Gemini) e o critério de pronto. Sem skill nova de escrita no Goblin: a tua definição continua `edit: deny`.

## 7. Apresentação do plano (como mostro ao Marcus)

Ao vivo, no folhear de **uma** matriz do acervo: (1) escolho um fundo enviado; (2) sobreponho a segunda arte no canto; (3) escrevo a manchete com a tipografia da casa; (4) ensaio, comparo antes/depois; (5) salvo a versão 1 ligada ao `#ID` e mostro que a matriz continua intocada no terrário. Se aprovar, o mesmo gesto vira rotina das pilhas.

## 8. Lançamento para chamada (texto pronto, envio só com aprovação)

> @Raven — plano Palco/camadas (PESQUISA-PALCO-PILHAS): evoluir `_montar_composicao` para pipeline fundo→matriz→sobreposições→texto, com `/arte/preview` sem escrita e versões ligadas ao #ID; UI Camadas no folhear; skill `palco-composicao`. Sem apagar matrizes, sem publicar: aprovação do Marcus no fundo/modelo e na primeira peça.

Critério de pronto da chamada: preview por camadas funcional sobre uma matriz real; final salvo e ligado ao `#ID` com versão registada; matriz byte-a-byte intacta; testes verdes; demonstração feita ao Marcus.

## 9. Como fecho contigo (compreensão obrigatória)

Não encerro enquanto não disseres certo, por palavras tuas: o estado atual das pilhas; as quatro lacunas; por que skill+hub agora e MCP só leitura; a ordem do pipeline; quem aprova/executa/posta/vigia; o que muda no código e na tela; e como se lança a chamada. A cada erro teu, eu corrijo e voltamos ao ponto — é assim que se aprende na minha casa.

## Estado de execução (2026-12-11, com o Goblin a aprender pelo caminho)

- **Backend:** `_render_camadas` + `_compor_camadas` em `ponte_muse.py`; `POST /ponte-admin/arte/preview` (sem escrita) e modo camadas em `/arte/montar` (ficheiro novo `*-camadas*.png` + `arte_versoes`); `POST /ponte-admin/arte/versoes` lista as últimas 10. Provado por teste: preview 1408×1760 sem escrita, matriz md5 igual, tipo inválido e travessia recusados.
- **Frontend:** painel **Camadas** no folhear (Debug das artes) — texto/sobreposição com x/y/largura/opacidade/tamanho/cor, **Ensaio** com imagem, **Salvar camadas**, **Versões** em lista de texto (miniaturas ficam para fase seguinte).
- **Skill:** `.opencode/skills/palco-composicao/SKILL.md` criada (procedimento; execução é da Raven, Goblin continua `edit: deny`).
- **Ensino testado em 4 passos:** preview/salvar/md5, fluxo na tela, skill/papéis/MCP, versões — 12/12 respostas certas do Goblin.
- **Pendente:** miniaturas + “voltar a esta” no histórico; demonstração ao vivo ao Marcus com uma matriz real (aprovação do fundo/modelo).

## Apêndice A — 300 combinações de diálogo (10 temas × 10 intenções × 3 formatos)

A jornada usa estas combinações como mapa: a conversa ao vivo percorre subconjunto representativo de todas as dimensões até a compreensão (§9); a matriz completa fica para exercícios futuros sem custo de 300 corridas.

1. [T1·I1·F1] Goblin, define com as tuas palavras — o estado atual das pilhas (pergunta direta).
2. [T1·I1·F2] Goblin, define com as tuas palavras — o estado atual das pilhas (cenario aplicado).
3. [T1·I1·F3] Goblin, define com as tuas palavras — o estado atual das pilhas (exame-relampago).
4. [T1·I2·F1] Goblin, resume em uma frase — o estado atual das pilhas (pergunta direta).
5. [T1·I2·F2] Goblin, resume em uma frase — o estado atual das pilhas (cenario aplicado).
6. [T1·I2·F3] Goblin, resume em uma frase — o estado atual das pilhas (exame-relampago).
7. [T1·I3·F1] Goblin, aplica a um caso concreto do retrato — o estado atual das pilhas (pergunta direta).
8. [T1·I3·F2] Goblin, aplica a um caso concreto do retrato — o estado atual das pilhas (cenario aplicado).
9. [T1·I3·F3] Goblin, aplica a um caso concreto do retrato — o estado atual das pilhas (exame-relampago).
10. [T1·I4·F1] Goblin, compara antes e depois — o estado atual das pilhas (pergunta direta).
11. [T1·I4·F2] Goblin, compara antes e depois — o estado atual das pilhas (cenario aplicado).
12. [T1·I4·F3] Goblin, compara antes e depois — o estado atual das pilhas (exame-relampago).
13. [T1·I5·F1] Goblin, preve o risco principal — o estado atual das pilhas (pergunta direta).
14. [T1·I5·F2] Goblin, preve o risco principal — o estado atual das pilhas (cenario aplicado).
15. [T1·I5·F3] Goblin, preve o risco principal — o estado atual das pilhas (exame-relampago).
16. [T1·I6·F1] Goblin, propoe um teste simples — o estado atual das pilhas (pergunta direta).
17. [T1·I6·F2] Goblin, propoe um teste simples — o estado atual das pilhas (cenario aplicado).
18. [T1·I6·F3] Goblin, propoe um teste simples — o estado atual das pilhas (exame-relampago).
19. [T1·I7·F1] Goblin, explica como se fosses mostrar ao Marcus — o estado atual das pilhas (pergunta direta).
20. [T1·I7·F2] Goblin, explica como se fosses mostrar ao Marcus — o estado atual das pilhas (cenario aplicado).
21. [T1·I7·F3] Goblin, explica como se fosses mostrar ao Marcus — o estado atual das pilhas (exame-relampago).
22. [T1·I8·F1] Goblin, corrige o erro mais comum — o estado atual das pilhas (pergunta direta).
23. [T1·I8·F2] Goblin, corrige o erro mais comum — o estado atual das pilhas (cenario aplicado).
24. [T1·I8·F3] Goblin, corrige o erro mais comum — o estado atual das pilhas (exame-relampago).
25. [T1·I9·F1] Goblin, decide entre as opcoes e justifica — o estado atual das pilhas (pergunta direta).
26. [T1·I9·F2] Goblin, decide entre as opcoes e justifica — o estado atual das pilhas (cenario aplicado).
27. [T1·I9·F3] Goblin, decide entre as opcoes e justifica — o estado atual das pilhas (exame-relampago).
28. [T1·I10·F1] Goblin, fecha declarando o criterio de pronto — o estado atual das pilhas (pergunta direta).
29. [T1·I10·F2] Goblin, fecha declarando o criterio de pronto — o estado atual das pilhas (cenario aplicado).
30. [T1·I10·F3] Goblin, fecha declarando o criterio de pronto — o estado atual das pilhas (exame-relampago).
31. [T2·I1·F1] Goblin, define com as tuas palavras — matriz, em formacao e final (pergunta direta).
32. [T2·I1·F2] Goblin, define com as tuas palavras — matriz, em formacao e final (cenario aplicado).
33. [T2·I1·F3] Goblin, define com as tuas palavras — matriz, em formacao e final (exame-relampago).
34. [T2·I2·F1] Goblin, resume em uma frase — matriz, em formacao e final (pergunta direta).
35. [T2·I2·F2] Goblin, resume em uma frase — matriz, em formacao e final (cenario aplicado).
36. [T2·I2·F3] Goblin, resume em uma frase — matriz, em formacao e final (exame-relampago).
37. [T2·I3·F1] Goblin, aplica a um caso concreto do retrato — matriz, em formacao e final (pergunta direta).
38. [T2·I3·F2] Goblin, aplica a um caso concreto do retrato — matriz, em formacao e final (cenario aplicado).
39. [T2·I3·F3] Goblin, aplica a um caso concreto do retrato — matriz, em formacao e final (exame-relampago).
40. [T2·I4·F1] Goblin, compara antes e depois — matriz, em formacao e final (pergunta direta).
41. [T2·I4·F2] Goblin, compara antes e depois — matriz, em formacao e final (cenario aplicado).
42. [T2·I4·F3] Goblin, compara antes e depois — matriz, em formacao e final (exame-relampago).
43. [T2·I5·F1] Goblin, preve o risco principal — matriz, em formacao e final (pergunta direta).
44. [T2·I5·F2] Goblin, preve o risco principal — matriz, em formacao e final (cenario aplicado).
45. [T2·I5·F3] Goblin, preve o risco principal — matriz, em formacao e final (exame-relampago).
46. [T2·I6·F1] Goblin, propoe um teste simples — matriz, em formacao e final (pergunta direta).
47. [T2·I6·F2] Goblin, propoe um teste simples — matriz, em formacao e final (cenario aplicado).
48. [T2·I6·F3] Goblin, propoe um teste simples — matriz, em formacao e final (exame-relampago).
49. [T2·I7·F1] Goblin, explica como se fosses mostrar ao Marcus — matriz, em formacao e final (pergunta direta).
50. [T2·I7·F2] Goblin, explica como se fosses mostrar ao Marcus — matriz, em formacao e final (cenario aplicado).
51. [T2·I7·F3] Goblin, explica como se fosses mostrar ao Marcus — matriz, em formacao e final (exame-relampago).
52. [T2·I8·F1] Goblin, corrige o erro mais comum — matriz, em formacao e final (pergunta direta).
53. [T2·I8·F2] Goblin, corrige o erro mais comum — matriz, em formacao e final (cenario aplicado).
54. [T2·I8·F3] Goblin, corrige o erro mais comum — matriz, em formacao e final (exame-relampago).
55. [T2·I9·F1] Goblin, decide entre as opcoes e justifica — matriz, em formacao e final (pergunta direta).
56. [T2·I9·F2] Goblin, decide entre as opcoes e justifica — matriz, em formacao e final (cenario aplicado).
57. [T2·I9·F3] Goblin, decide entre as opcoes e justifica — matriz, em formacao e final (exame-relampago).
58. [T2·I10·F1] Goblin, fecha declarando o criterio de pronto — matriz, em formacao e final (pergunta direta).
59. [T2·I10·F2] Goblin, fecha declarando o criterio de pronto — matriz, em formacao e final (cenario aplicado).
60. [T2·I10·F3] Goblin, fecha declarando o criterio de pronto — matriz, em formacao e final (exame-relampago).
61. [T3·I1·F1] Goblin, define com as tuas palavras — fundo por upload e preview (pergunta direta).
62. [T3·I1·F2] Goblin, define com as tuas palavras — fundo por upload e preview (cenario aplicado).
63. [T3·I1·F3] Goblin, define com as tuas palavras — fundo por upload e preview (exame-relampago).
64. [T3·I2·F1] Goblin, resume em uma frase — fundo por upload e preview (pergunta direta).
65. [T3·I2·F2] Goblin, resume em uma frase — fundo por upload e preview (cenario aplicado).
66. [T3·I2·F3] Goblin, resume em uma frase — fundo por upload e preview (exame-relampago).
67. [T3·I3·F1] Goblin, aplica a um caso concreto do retrato — fundo por upload e preview (pergunta direta).
68. [T3·I3·F2] Goblin, aplica a um caso concreto do retrato — fundo por upload e preview (cenario aplicado).
69. [T3·I3·F3] Goblin, aplica a um caso concreto do retrato — fundo por upload e preview (exame-relampago).
70. [T3·I4·F1] Goblin, compara antes e depois — fundo por upload e preview (pergunta direta).
71. [T3·I4·F2] Goblin, compara antes e depois — fundo por upload e preview (cenario aplicado).
72. [T3·I4·F3] Goblin, compara antes e depois — fundo por upload e preview (exame-relampago).
73. [T3·I5·F1] Goblin, preve o risco principal — fundo por upload e preview (pergunta direta).
74. [T3·I5·F2] Goblin, preve o risco principal — fundo por upload e preview (cenario aplicado).
75. [T3·I5·F3] Goblin, preve o risco principal — fundo por upload e preview (exame-relampago).
76. [T3·I6·F1] Goblin, propoe um teste simples — fundo por upload e preview (pergunta direta).
77. [T3·I6·F2] Goblin, propoe um teste simples — fundo por upload e preview (cenario aplicado).
78. [T3·I6·F3] Goblin, propoe um teste simples — fundo por upload e preview (exame-relampago).
79. [T3·I7·F1] Goblin, explica como se fosses mostrar ao Marcus — fundo por upload e preview (pergunta direta).
80. [T3·I7·F2] Goblin, explica como se fosses mostrar ao Marcus — fundo por upload e preview (cenario aplicado).
81. [T3·I7·F3] Goblin, explica como se fosses mostrar ao Marcus — fundo por upload e preview (exame-relampago).
82. [T3·I8·F1] Goblin, corrige o erro mais comum — fundo por upload e preview (pergunta direta).
83. [T3·I8·F2] Goblin, corrige o erro mais comum — fundo por upload e preview (cenario aplicado).
84. [T3·I8·F3] Goblin, corrige o erro mais comum — fundo por upload e preview (exame-relampago).
85. [T3·I9·F1] Goblin, decide entre as opcoes e justifica — fundo por upload e preview (pergunta direta).
86. [T3·I9·F2] Goblin, decide entre as opcoes e justifica — fundo por upload e preview (cenario aplicado).
87. [T3·I9·F3] Goblin, decide entre as opcoes e justifica — fundo por upload e preview (exame-relampago).
88. [T3·I10·F1] Goblin, fecha declarando o criterio de pronto — fundo por upload e preview (pergunta direta).
89. [T3·I10·F2] Goblin, fecha declarando o criterio de pronto — fundo por upload e preview (cenario aplicado).
90. [T3·I10·F3] Goblin, fecha declarando o criterio de pronto — fundo por upload e preview (exame-relampago).
91. [T4·I1·F1] Goblin, define com as tuas palavras — sobreposicoes de imagem (pergunta direta).
92. [T4·I1·F2] Goblin, define com as tuas palavras — sobreposicoes de imagem (cenario aplicado).
93. [T4·I1·F3] Goblin, define com as tuas palavras — sobreposicoes de imagem (exame-relampago).
94. [T4·I2·F1] Goblin, resume em uma frase — sobreposicoes de imagem (pergunta direta).
95. [T4·I2·F2] Goblin, resume em uma frase — sobreposicoes de imagem (cenario aplicado).
96. [T4·I2·F3] Goblin, resume em uma frase — sobreposicoes de imagem (exame-relampago).
97. [T4·I3·F1] Goblin, aplica a um caso concreto do retrato — sobreposicoes de imagem (pergunta direta).
98. [T4·I3·F2] Goblin, aplica a um caso concreto do retrato — sobreposicoes de imagem (cenario aplicado).
99. [T4·I3·F3] Goblin, aplica a um caso concreto do retrato — sobreposicoes de imagem (exame-relampago).
100. [T4·I4·F1] Goblin, compara antes e depois — sobreposicoes de imagem (pergunta direta).
101. [T4·I4·F2] Goblin, compara antes e depois — sobreposicoes de imagem (cenario aplicado).
102. [T4·I4·F3] Goblin, compara antes e depois — sobreposicoes de imagem (exame-relampago).
103. [T4·I5·F1] Goblin, preve o risco principal — sobreposicoes de imagem (pergunta direta).
104. [T4·I5·F2] Goblin, preve o risco principal — sobreposicoes de imagem (cenario aplicado).
105. [T4·I5·F3] Goblin, preve o risco principal — sobreposicoes de imagem (exame-relampago).
106. [T4·I6·F1] Goblin, propoe um teste simples — sobreposicoes de imagem (pergunta direta).
107. [T4·I6·F2] Goblin, propoe um teste simples — sobreposicoes de imagem (cenario aplicado).
108. [T4·I6·F3] Goblin, propoe um teste simples — sobreposicoes de imagem (exame-relampago).
109. [T4·I7·F1] Goblin, explica como se fosses mostrar ao Marcus — sobreposicoes de imagem (pergunta direta).
110. [T4·I7·F2] Goblin, explica como se fosses mostrar ao Marcus — sobreposicoes de imagem (cenario aplicado).
111. [T4·I7·F3] Goblin, explica como se fosses mostrar ao Marcus — sobreposicoes de imagem (exame-relampago).
112. [T4·I8·F1] Goblin, corrige o erro mais comum — sobreposicoes de imagem (pergunta direta).
113. [T4·I8·F2] Goblin, corrige o erro mais comum — sobreposicoes de imagem (cenario aplicado).
114. [T4·I8·F3] Goblin, corrige o erro mais comum — sobreposicoes de imagem (exame-relampago).
115. [T4·I9·F1] Goblin, decide entre as opcoes e justifica — sobreposicoes de imagem (pergunta direta).
116. [T4·I9·F2] Goblin, decide entre as opcoes e justifica — sobreposicoes de imagem (cenario aplicado).
117. [T4·I9·F3] Goblin, decide entre as opcoes e justifica — sobreposicoes de imagem (exame-relampago).
118. [T4·I10·F1] Goblin, fecha declarando o criterio de pronto — sobreposicoes de imagem (pergunta direta).
119. [T4·I10·F2] Goblin, fecha declarando o criterio de pronto — sobreposicoes de imagem (cenario aplicado).
120. [T4·I10·F3] Goblin, fecha declarando o criterio de pronto — sobreposicoes de imagem (exame-relampago).
121. [T5·I1·F1] Goblin, define com as tuas palavras — texto livre posicionavel (pergunta direta).
122. [T5·I1·F2] Goblin, define com as tuas palavras — texto livre posicionavel (cenario aplicado).
123. [T5·I1·F3] Goblin, define com as tuas palavras — texto livre posicionavel (exame-relampago).
124. [T5·I2·F1] Goblin, resume em uma frase — texto livre posicionavel (pergunta direta).
125. [T5·I2·F2] Goblin, resume em uma frase — texto livre posicionavel (cenario aplicado).
126. [T5·I2·F3] Goblin, resume em uma frase — texto livre posicionavel (exame-relampago).
127. [T5·I3·F1] Goblin, aplica a um caso concreto do retrato — texto livre posicionavel (pergunta direta).
128. [T5·I3·F2] Goblin, aplica a um caso concreto do retrato — texto livre posicionavel (cenario aplicado).
129. [T5·I3·F3] Goblin, aplica a um caso concreto do retrato — texto livre posicionavel (exame-relampago).
130. [T5·I4·F1] Goblin, compara antes e depois — texto livre posicionavel (pergunta direta).
131. [T5·I4·F2] Goblin, compara antes e depois — texto livre posicionavel (cenario aplicado).
132. [T5·I4·F3] Goblin, compara antes e depois — texto livre posicionavel (exame-relampago).
133. [T5·I5·F1] Goblin, preve o risco principal — texto livre posicionavel (pergunta direta).
134. [T5·I5·F2] Goblin, preve o risco principal — texto livre posicionavel (cenario aplicado).
135. [T5·I5·F3] Goblin, preve o risco principal — texto livre posicionavel (exame-relampago).
136. [T5·I6·F1] Goblin, propoe um teste simples — texto livre posicionavel (pergunta direta).
137. [T5·I6·F2] Goblin, propoe um teste simples — texto livre posicionavel (cenario aplicado).
138. [T5·I6·F3] Goblin, propoe um teste simples — texto livre posicionavel (exame-relampago).
139. [T5·I7·F1] Goblin, explica como se fosses mostrar ao Marcus — texto livre posicionavel (pergunta direta).
140. [T5·I7·F2] Goblin, explica como se fosses mostrar ao Marcus — texto livre posicionavel (cenario aplicado).
141. [T5·I7·F3] Goblin, explica como se fosses mostrar ao Marcus — texto livre posicionavel (exame-relampago).
142. [T5·I8·F1] Goblin, corrige o erro mais comum — texto livre posicionavel (pergunta direta).
143. [T5·I8·F2] Goblin, corrige o erro mais comum — texto livre posicionavel (cenario aplicado).
144. [T5·I8·F3] Goblin, corrige o erro mais comum — texto livre posicionavel (exame-relampago).
145. [T5·I9·F1] Goblin, decide entre as opcoes e justifica — texto livre posicionavel (pergunta direta).
146. [T5·I9·F2] Goblin, decide entre as opcoes e justifica — texto livre posicionavel (cenario aplicado).
147. [T5·I9·F3] Goblin, decide entre as opcoes e justifica — texto livre posicionavel (exame-relampago).
148. [T5·I10·F1] Goblin, fecha declarando o criterio de pronto — texto livre posicionavel (pergunta direta).
149. [T5·I10·F2] Goblin, fecha declarando o criterio de pronto — texto livre posicionavel (cenario aplicado).
150. [T5·I10·F3] Goblin, fecha declarando o criterio de pronto — texto livre posicionavel (exame-relampago).
151. [T6·I1·F1] Goblin, define com as tuas palavras — preview sem gravar (pergunta direta).
152. [T6·I1·F2] Goblin, define com as tuas palavras — preview sem gravar (cenario aplicado).
153. [T6·I1·F3] Goblin, define com as tuas palavras — preview sem gravar (exame-relampago).
154. [T6·I2·F1] Goblin, resume em uma frase — preview sem gravar (pergunta direta).
155. [T6·I2·F2] Goblin, resume em uma frase — preview sem gravar (cenario aplicado).
156. [T6·I2·F3] Goblin, resume em uma frase — preview sem gravar (exame-relampago).
157. [T6·I3·F1] Goblin, aplica a um caso concreto do retrato — preview sem gravar (pergunta direta).
158. [T6·I3·F2] Goblin, aplica a um caso concreto do retrato — preview sem gravar (cenario aplicado).
159. [T6·I3·F3] Goblin, aplica a um caso concreto do retrato — preview sem gravar (exame-relampago).
160. [T6·I4·F1] Goblin, compara antes e depois — preview sem gravar (pergunta direta).
161. [T6·I4·F2] Goblin, compara antes e depois — preview sem gravar (cenario aplicado).
162. [T6·I4·F3] Goblin, compara antes e depois — preview sem gravar (exame-relampago).
163. [T6·I5·F1] Goblin, preve o risco principal — preview sem gravar (pergunta direta).
164. [T6·I5·F2] Goblin, preve o risco principal — preview sem gravar (cenario aplicado).
165. [T6·I5·F3] Goblin, preve o risco principal — preview sem gravar (exame-relampago).
166. [T6·I6·F1] Goblin, propoe um teste simples — preview sem gravar (pergunta direta).
167. [T6·I6·F2] Goblin, propoe um teste simples — preview sem gravar (cenario aplicado).
168. [T6·I6·F3] Goblin, propoe um teste simples — preview sem gravar (exame-relampago).
169. [T6·I7·F1] Goblin, explica como se fosses mostrar ao Marcus — preview sem gravar (pergunta direta).
170. [T6·I7·F2] Goblin, explica como se fosses mostrar ao Marcus — preview sem gravar (cenario aplicado).
171. [T6·I7·F3] Goblin, explica como se fosses mostrar ao Marcus — preview sem gravar (exame-relampago).
172. [T6·I8·F1] Goblin, corrige o erro mais comum — preview sem gravar (pergunta direta).
173. [T6·I8·F2] Goblin, corrige o erro mais comum — preview sem gravar (cenario aplicado).
174. [T6·I8·F3] Goblin, corrige o erro mais comum — preview sem gravar (exame-relampago).
175. [T6·I9·F1] Goblin, decide entre as opcoes e justifica — preview sem gravar (pergunta direta).
176. [T6·I9·F2] Goblin, decide entre as opcoes e justifica — preview sem gravar (cenario aplicado).
177. [T6·I9·F3] Goblin, decide entre as opcoes e justifica — preview sem gravar (exame-relampago).
178. [T6·I10·F1] Goblin, fecha declarando o criterio de pronto — preview sem gravar (pergunta direta).
179. [T6·I10·F2] Goblin, fecha declarando o criterio de pronto — preview sem gravar (cenario aplicado).
180. [T6·I10·F3] Goblin, fecha declarando o criterio de pronto — preview sem gravar (exame-relampago).
181. [T7·I1·F1] Goblin, define com as tuas palavras — versoes e proveniencia (pergunta direta).
182. [T7·I1·F2] Goblin, define com as tuas palavras — versoes e proveniencia (cenario aplicado).
183. [T7·I1·F3] Goblin, define com as tuas palavras — versoes e proveniencia (exame-relampago).
184. [T7·I2·F1] Goblin, resume em uma frase — versoes e proveniencia (pergunta direta).
185. [T7·I2·F2] Goblin, resume em uma frase — versoes e proveniencia (cenario aplicado).
186. [T7·I2·F3] Goblin, resume em uma frase — versoes e proveniencia (exame-relampago).
187. [T7·I3·F1] Goblin, aplica a um caso concreto do retrato — versoes e proveniencia (pergunta direta).
188. [T7·I3·F2] Goblin, aplica a um caso concreto do retrato — versoes e proveniencia (cenario aplicado).
189. [T7·I3·F3] Goblin, aplica a um caso concreto do retrato — versoes e proveniencia (exame-relampago).
190. [T7·I4·F1] Goblin, compara antes e depois — versoes e proveniencia (pergunta direta).
191. [T7·I4·F2] Goblin, compara antes e depois — versoes e proveniencia (cenario aplicado).
192. [T7·I4·F3] Goblin, compara antes e depois — versoes e proveniencia (exame-relampago).
193. [T7·I5·F1] Goblin, preve o risco principal — versoes e proveniencia (pergunta direta).
194. [T7·I5·F2] Goblin, preve o risco principal — versoes e proveniencia (cenario aplicado).
195. [T7·I5·F3] Goblin, preve o risco principal — versoes e proveniencia (exame-relampago).
196. [T7·I6·F1] Goblin, propoe um teste simples — versoes e proveniencia (pergunta direta).
197. [T7·I6·F2] Goblin, propoe um teste simples — versoes e proveniencia (cenario aplicado).
198. [T7·I6·F3] Goblin, propoe um teste simples — versoes e proveniencia (exame-relampago).
199. [T7·I7·F1] Goblin, explica como se fosses mostrar ao Marcus — versoes e proveniencia (pergunta direta).
200. [T7·I7·F2] Goblin, explica como se fosses mostrar ao Marcus — versoes e proveniencia (cenario aplicado).
201. [T7·I7·F3] Goblin, explica como se fosses mostrar ao Marcus — versoes e proveniencia (exame-relampago).
202. [T7·I8·F1] Goblin, corrige o erro mais comum — versoes e proveniencia (pergunta direta).
203. [T7·I8·F2] Goblin, corrige o erro mais comum — versoes e proveniencia (cenario aplicado).
204. [T7·I8·F3] Goblin, corrige o erro mais comum — versoes e proveniencia (exame-relampago).
205. [T7·I9·F1] Goblin, decide entre as opcoes e justifica — versoes e proveniencia (pergunta direta).
206. [T7·I9·F2] Goblin, decide entre as opcoes e justifica — versoes e proveniencia (cenario aplicado).
207. [T7·I9·F3] Goblin, decide entre as opcoes e justifica — versoes e proveniencia (exame-relampago).
208. [T7·I10·F1] Goblin, fecha declarando o criterio de pronto — versoes e proveniencia (pergunta direta).
209. [T7·I10·F2] Goblin, fecha declarando o criterio de pronto — versoes e proveniencia (cenario aplicado).
210. [T7·I10·F3] Goblin, fecha declarando o criterio de pronto — versoes e proveniencia (exame-relampago).
211. [T8·I1·F1] Goblin, define com as tuas palavras — skill vs MCP vs hub (pergunta direta).
212. [T8·I1·F2] Goblin, define com as tuas palavras — skill vs MCP vs hub (cenario aplicado).
213. [T8·I1·F3] Goblin, define com as tuas palavras — skill vs MCP vs hub (exame-relampago).
214. [T8·I2·F1] Goblin, resume em uma frase — skill vs MCP vs hub (pergunta direta).
215. [T8·I2·F2] Goblin, resume em uma frase — skill vs MCP vs hub (cenario aplicado).
216. [T8·I2·F3] Goblin, resume em uma frase — skill vs MCP vs hub (exame-relampago).
217. [T8·I3·F1] Goblin, aplica a um caso concreto do retrato — skill vs MCP vs hub (pergunta direta).
218. [T8·I3·F2] Goblin, aplica a um caso concreto do retrato — skill vs MCP vs hub (cenario aplicado).
219. [T8·I3·F3] Goblin, aplica a um caso concreto do retrato — skill vs MCP vs hub (exame-relampago).
220. [T8·I4·F1] Goblin, compara antes e depois — skill vs MCP vs hub (pergunta direta).
221. [T8·I4·F2] Goblin, compara antes e depois — skill vs MCP vs hub (cenario aplicado).
222. [T8·I4·F3] Goblin, compara antes e depois — skill vs MCP vs hub (exame-relampago).
223. [T8·I5·F1] Goblin, preve o risco principal — skill vs MCP vs hub (pergunta direta).
224. [T8·I5·F2] Goblin, preve o risco principal — skill vs MCP vs hub (cenario aplicado).
225. [T8·I5·F3] Goblin, preve o risco principal — skill vs MCP vs hub (exame-relampago).
226. [T8·I6·F1] Goblin, propoe um teste simples — skill vs MCP vs hub (pergunta direta).
227. [T8·I6·F2] Goblin, propoe um teste simples — skill vs MCP vs hub (cenario aplicado).
228. [T8·I6·F3] Goblin, propoe um teste simples — skill vs MCP vs hub (exame-relampago).
229. [T8·I7·F1] Goblin, explica como se fosses mostrar ao Marcus — skill vs MCP vs hub (pergunta direta).
230. [T8·I7·F2] Goblin, explica como se fosses mostrar ao Marcus — skill vs MCP vs hub (cenario aplicado).
231. [T8·I7·F3] Goblin, explica como se fosses mostrar ao Marcus — skill vs MCP vs hub (exame-relampago).
232. [T8·I8·F1] Goblin, corrige o erro mais comum — skill vs MCP vs hub (pergunta direta).
233. [T8·I8·F2] Goblin, corrige o erro mais comum — skill vs MCP vs hub (cenario aplicado).
234. [T8·I8·F3] Goblin, corrige o erro mais comum — skill vs MCP vs hub (exame-relampago).
235. [T8·I9·F1] Goblin, decide entre as opcoes e justifica — skill vs MCP vs hub (pergunta direta).
236. [T8·I9·F2] Goblin, decide entre as opcoes e justifica — skill vs MCP vs hub (cenario aplicado).
237. [T8·I9·F3] Goblin, decide entre as opcoes e justifica — skill vs MCP vs hub (exame-relampago).
238. [T8·I10·F1] Goblin, fecha declarando o criterio de pronto — skill vs MCP vs hub (pergunta direta).
239. [T8·I10·F2] Goblin, fecha declarando o criterio de pronto — skill vs MCP vs hub (cenario aplicado).
240. [T8·I10·F3] Goblin, fecha declarando o criterio de pronto — skill vs MCP vs hub (exame-relampago).
241. [T9·I1·F1] Goblin, define com as tuas palavras — papeis e aprovacoes (pergunta direta).
242. [T9·I1·F2] Goblin, define com as tuas palavras — papeis e aprovacoes (cenario aplicado).
243. [T9·I1·F3] Goblin, define com as tuas palavras — papeis e aprovacoes (exame-relampago).
244. [T9·I2·F1] Goblin, resume em uma frase — papeis e aprovacoes (pergunta direta).
245. [T9·I2·F2] Goblin, resume em uma frase — papeis e aprovacoes (cenario aplicado).
246. [T9·I2·F3] Goblin, resume em uma frase — papeis e aprovacoes (exame-relampago).
247. [T9·I3·F1] Goblin, aplica a um caso concreto do retrato — papeis e aprovacoes (pergunta direta).
248. [T9·I3·F2] Goblin, aplica a um caso concreto do retrato — papeis e aprovacoes (cenario aplicado).
249. [T9·I3·F3] Goblin, aplica a um caso concreto do retrato — papeis e aprovacoes (exame-relampago).
250. [T9·I4·F1] Goblin, compara antes e depois — papeis e aprovacoes (pergunta direta).
251. [T9·I4·F2] Goblin, compara antes e depois — papeis e aprovacoes (cenario aplicado).
252. [T9·I4·F3] Goblin, compara antes e depois — papeis e aprovacoes (exame-relampago).
253. [T9·I5·F1] Goblin, preve o risco principal — papeis e aprovacoes (pergunta direta).
254. [T9·I5·F2] Goblin, preve o risco principal — papeis e aprovacoes (cenario aplicado).
255. [T9·I5·F3] Goblin, preve o risco principal — papeis e aprovacoes (exame-relampago).
256. [T9·I6·F1] Goblin, propoe um teste simples — papeis e aprovacoes (pergunta direta).
257. [T9·I6·F2] Goblin, propoe um teste simples — papeis e aprovacoes (cenario aplicado).
258. [T9·I6·F3] Goblin, propoe um teste simples — papeis e aprovacoes (exame-relampago).
259. [T9·I7·F1] Goblin, explica como se fosses mostrar ao Marcus — papeis e aprovacoes (pergunta direta).
260. [T9·I7·F2] Goblin, explica como se fosses mostrar ao Marcus — papeis e aprovacoes (cenario aplicado).
261. [T9·I7·F3] Goblin, explica como se fosses mostrar ao Marcus — papeis e aprovacoes (exame-relampago).
262. [T9·I8·F1] Goblin, corrige o erro mais comum — papeis e aprovacoes (pergunta direta).
263. [T9·I8·F2] Goblin, corrige o erro mais comum — papeis e aprovacoes (cenario aplicado).
264. [T9·I8·F3] Goblin, corrige o erro mais comum — papeis e aprovacoes (exame-relampago).
265. [T9·I9·F1] Goblin, decide entre as opcoes e justifica — papeis e aprovacoes (pergunta direta).
266. [T9·I9·F2] Goblin, decide entre as opcoes e justifica — papeis e aprovacoes (cenario aplicado).
267. [T9·I9·F3] Goblin, decide entre as opcoes e justifica — papeis e aprovacoes (exame-relampago).
268. [T9·I10·F1] Goblin, fecha declarando o criterio de pronto — papeis e aprovacoes (pergunta direta).
269. [T9·I10·F2] Goblin, fecha declarando o criterio de pronto — papeis e aprovacoes (cenario aplicado).
270. [T9·I10·F3] Goblin, fecha declarando o criterio de pronto — papeis e aprovacoes (exame-relampago).
271. [T10·I1·F1] Goblin, define com as tuas palavras — lancamento para chamada (pergunta direta).
272. [T10·I1·F2] Goblin, define com as tuas palavras — lancamento para chamada (cenario aplicado).
273. [T10·I1·F3] Goblin, define com as tuas palavras — lancamento para chamada (exame-relampago).
274. [T10·I2·F1] Goblin, resume em uma frase — lancamento para chamada (pergunta direta).
275. [T10·I2·F2] Goblin, resume em uma frase — lancamento para chamada (cenario aplicado).
276. [T10·I2·F3] Goblin, resume em uma frase — lancamento para chamada (exame-relampago).
277. [T10·I3·F1] Goblin, aplica a um caso concreto do retrato — lancamento para chamada (pergunta direta).
278. [T10·I3·F2] Goblin, aplica a um caso concreto do retrato — lancamento para chamada (cenario aplicado).
279. [T10·I3·F3] Goblin, aplica a um caso concreto do retrato — lancamento para chamada (exame-relampago).
280. [T10·I4·F1] Goblin, compara antes e depois — lancamento para chamada (pergunta direta).
281. [T10·I4·F2] Goblin, compara antes e depois — lancamento para chamada (cenario aplicado).
282. [T10·I4·F3] Goblin, compara antes e depois — lancamento para chamada (exame-relampago).
283. [T10·I5·F1] Goblin, preve o risco principal — lancamento para chamada (pergunta direta).
284. [T10·I5·F2] Goblin, preve o risco principal — lancamento para chamada (cenario aplicado).
285. [T10·I5·F3] Goblin, preve o risco principal — lancamento para chamada (exame-relampago).
286. [T10·I6·F1] Goblin, propoe um teste simples — lancamento para chamada (pergunta direta).
287. [T10·I6·F2] Goblin, propoe um teste simples — lancamento para chamada (cenario aplicado).
288. [T10·I6·F3] Goblin, propoe um teste simples — lancamento para chamada (exame-relampago).
289. [T10·I7·F1] Goblin, explica como se fosses mostrar ao Marcus — lancamento para chamada (pergunta direta).
290. [T10·I7·F2] Goblin, explica como se fosses mostrar ao Marcus — lancamento para chamada (cenario aplicado).
291. [T10·I7·F3] Goblin, explica como se fosses mostrar ao Marcus — lancamento para chamada (exame-relampago).
292. [T10·I8·F1] Goblin, corrige o erro mais comum — lancamento para chamada (pergunta direta).
293. [T10·I8·F2] Goblin, corrige o erro mais comum — lancamento para chamada (cenario aplicado).
294. [T10·I8·F3] Goblin, corrige o erro mais comum — lancamento para chamada (exame-relampago).
295. [T10·I9·F1] Goblin, decide entre as opcoes e justifica — lancamento para chamada (pergunta direta).
296. [T10·I9·F2] Goblin, decide entre as opcoes e justifica — lancamento para chamada (cenario aplicado).
297. [T10·I9·F3] Goblin, decide entre as opcoes e justifica — lancamento para chamada (exame-relampago).
298. [T10·I10·F1] Goblin, fecha declarando o criterio de pronto — lancamento para chamada (pergunta direta).
299. [T10·I10·F2] Goblin, fecha declarando o criterio de pronto — lancamento para chamada (cenario aplicado).
300. [T10·I10·F3] Goblin, fecha declarando o criterio de pronto — lancamento para chamada (exame-relampago).
