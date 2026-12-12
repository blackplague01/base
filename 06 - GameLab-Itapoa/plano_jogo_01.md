# Plano do Primeiro Jogo Rodável — Protótipo Zero (Jogo 01)

> **Objetivo:** ter **1 jogo completo, curto (2 a 3 minutos), bonito e divertido** sobre Itapoá rodando direto no navegador (PC e celular), para provar o GameLab na prática antes de qualquer negociação.
>
> **Regra de ouro do Protótipo Zero:** pequeno o bastante para ficar pronto e polido rápido; forte o bastante para qualquer pessoa sorrir ao jogar no celular e entender o potencial do curso.

---

## 1. Escolha do Conceito (3 caminhos já alinhados ao projeto)

Antes de escrever a primeira linha de código do jogo, escolhemos **um** dos três moldes de [[projeto_base]] §5 para nascer primeiro:

| Opção | Conceito Jogável | Experiência em 2–3 min | Por que funciona bem como Jogo #1 |
| :--- | :--- | :--- | :--- |
| **A — Travessia da Babitonga** *(Recomendado para impacto imediato)* | **Exploração 2D / Arcade Caiçara** | Você conduz uma canoa/barco caiçara pela Baía da Babitonga ao entardecer: desvia de redes/troncos, acompanha **toninhas**, fotografa/avistamentos de **guarás** e coleta memórias da baía antes da maré virar. | Ação imediata em 5 segundos; visual marcante; qualquer idade entende sem ler manual. |
| **B — Causos da Maré** | **Narrativa Interativa & Investigação** | Um mistério curto no Trapiche / Pontal de Itapoá: conversar com 3 moradores/pescadores, juntar pistas no caderno e desvendar um causo local com finais diferentes. | Mostra na prática **Engenharia de Contexto** e escrita ramificada; super leve no celular. |
| **C — Grimório Vivo da Babitonga** | **Aplicação Cultural Gamificada** | Mapa interativo de Itapoá com pontos clicáveis (fauna, praias, pesca artesanal), mini-desafios rápidos e fichas vivas desbloqueáveis. | Já serve como esqueleto do "Mapa Jogável de Itapoá" e prova utilidade educativa direta para escolas. |

---

## 2. Stack Técnica do Jogo 01 (Leve, Aberta e à Prova de Celular)

Para o **Jogo 01** abrir quase instantaneamente no celular de qualquer pessoa pelo WhatsApp:
- **Motor:** **HTML5 Canvas / PixiJS v8 + Vanilla JS (ES6 Modules)** (abre em < 2 segundos, peso < 2 MB, roda em qualquer PC de escola ou celular antigo) **OU** **Godot 4 (GDScript, modo Compatibility + Single-Threaded)** se a prioridade for demonstrar o motor Godot logo na estreia.
- **Controles duplos nativos:**
  - **PC:** teclado (setas / WASD / Espaço) e mouse.
  - **Celular:** toque direto na tela (botões virtuais grandes ou arrastar com o dedo).
- **Áudio seguro para celular:** tela inicial clara (**`Tocar / Jogar`**) que desbloqueia o som no primeiro clique/toque (evita bloqueio de áudio no iPhone/Android), com botão de mudo sempre visível.
- **Código didático e modular:** dividido em pastas claras (`dados/`, `cena/`, `entidades/`, `ui/`) porque esse mesmo código depois será desmontado pelos alunos na oficina.

---

## 3. Escopo Mínimo Fechado (para terminar sem virar monstro)

Todo Jogo 01 precisa ter apenas **5 peças completas**:
1. **Tela de Título:** nome do jogo, identidade visual de Itapoá e botão `Jogar`.
2. **1 Loop Principal Polido:** mecânica clara com objetivo, feedback visual/sonoro e começo-meio-fim em 2–3 minutos.
3. **Identidade Local Real:** referências reais de Itapoá (Baía da Babitonga, toninha, guará, canoa caiçara, trapiche/pontal).
4. **Tela de Fim / Resultado:** resumo do que o jogador descobriu/pontuou + botão `Jogar de novo` + crédito *"Protótipo 01 — GameLab Itapoá"*.
5. **Painel "Por dentro do código" (opcional/simples):** um botão discreto mostrando em 3 linhas como aquele jogo foi estruturado (Contexto → Arte → Código), já vendendo o método pedagógico.

---

## 4. Critério de "Pronto" (Checklist antes de subir no site)

- [ ] Roda liso no navegador do PC (Chrome/Edge/Firefox).
- [ ] Roda liso no navegador do celular (tela em pé ou deitada, sem cortar botões).
- [ ] Carrega rápido e tem som funcionando após o primeiro toque.
- [ ] Qualquer pessoa consegue jogar do início ao fim sem precisar de explicação falada.
- [ ] Embutido na página `site/index.html` e acessível por um único link público.
