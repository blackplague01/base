# ROTEIRO DA EVOLUÇÃO DA LORE E GAMEPLAY DE MALICE
# Baseado em Tache Noire · Com perfil depressivo/nihilista · Com nevoa e dia de caos
# [2026-11-15 · Marcus · Raven]

## ÂNCORA CULTURAL — *JACOB'S LADDER* (1990, Adrian Lyne · guião de Bruce Joel Rubin)

==Influência declarada pelo Criador, ao lado de Tache Noire e Silent Hill.== Não é decoração: é a
estrutura do que o Modo História quer fazer sentir. Jacob Singer atravessa um pesadelo — corredores
que mudam, gente que o persegue, o filho morto a chamá-lo — e no fim descobre que o pesadelo não é
um lugar, é a sua própria recusa em soltar. O quiroprático Louis diz-lhe a frase que fica como
doutrina deste roteiro: *os demónios que te agarram podem ser anjos a arrancar o que te prende à
terra; se resistires, tornam-se demoníacos.*

Consequências para o desenho:

- **A escada, não o poço.** O perfil depressivo falava de descer um poço sem fundo. Jacob's Ladder
  corrige a imagem: o que ele desce é a mesma coisa que precisa de subir. A "profundidade descida"
  do SaveManager deve ser lida como ==distância de si mesmo==, não como progresso.
- **Ambiguidade sem explicação.** Nada no Setor 01 confirma se os Desgarrados são monstros ou
  mensageiros. O jogo nunca responde — como o filme nunca confirma o Vietname até ao fim.
- **Soltar é a mecânica final.** O final não é vencer; é parar de agarrar. O terceiro final
  (**Caos Interno**) é a versão escura disso: quem não solta é consumido pela névoa.

## CENA 1: O DESPERTAR NO REFÚGIO
O protagonista acorda no Refúgio (Local 00). Não lembra como chegou. A nevoa está dentro dele — não só fora. A atmosfera de Silent Hill pesa: o quarto é pequeno, o ar é denso, cada respiração soa alta. O SaveManager carrega seu perfil: depressivo/nihilista, contador de profundidade descida = 0. Ele veste a roupa do dia anterior, pega a machadinha (arma fixa, mão direita) e a lanterna (mão esquerda). O NoiseRing está desativado nas primeiras minutos — ele precisa sair para que o ruído comece a contar.

==O primeiro objeto do modo história: uma nota na escrivaninha, sem remetente, assinada «— J.»== (implementada em `Mobiliario/NotaMote`). Não é uma seta de HUD — é um papel que ele pode ignorar. Se a ler, fica gravado `mote_ativo`, `mote_alvo: "setor_01_torre_agua"` e `mote_contato: "homem_que_nao_dorme"`: o homem da torre de água, no Setor 01, é o próximo elo. É o «quiroprático» do filme — não cura, mostra.


## CENA 2: A CIDADE LOUCA (SETOR 01)
Ao atravessar a porta, a cidade não está "normal". Ela já está em caos: ruídos de longe, gritos abafados, portas abertas que deveriam estar fechadas, fumaça subindo de alguns prédios. O protagonista pensa: *Isso não é uma incursão planejada. Algo aconteceu.* A nevoa externa — a visual — é densa (distance culling 6m → 36m), mas a nevoa interna é constante: ele ouve vozes que talvez não existam, vê sombras se moverem nas janelas. A atmosfera de Tache Noire — exploração de vila com segredos — se mistura com o horror psicológico de Silent Hill. A cidade parece um personagem: cada NPC tem uma rota, mas as rotas estão erradas; cada prédio tem interior, mas muitos estão vazios ou cheios de itens que não fazem sentido.

## CENA 3: O RUÍDO COMO SINAL E COMO SINTOMA
O objetivo continua: extrair. Mas agora o ruído tem duplo propósito.
- **Externo:** cada passo, tiro, saque tem raio acústico (NoiseRing). Os infectados perseguem o tiro, investigam o passo. O objetivo é minimizar ruído para sobreviver.
- **Interno:** o ruído do protagonista — seus pensamentos, seu coração — também tem raio. Quando seu estado emocional desce (contador de profundidade aumenta), o NoiseRing pulsa mais forte. Os infectados ficam mais agressivos. A cidade fica mais "louca". Isso cria uma mecática de risco/recompensa: para coletar mais itens, você tem que fazer mais ruído — mas quanto mais ruído, mais a cidade fica insuportável, mais o protagonista afunda no nihilismo.

## CENA 4: AS ESCOLHAS E OS MÚLTIPLOS Finais
Ao longo do dia (run), o protagonista toma decisões que afetam o final:
- **Salvar um NPC** — ganha "memória" no SaveManager, profundidade descida +1, história desbloqueada para a próxima run.
- **Ignorar o NPC** — run pura de extração, sem peso narrativo.
- **Criar barricada** — afeta o ambiente da cidade na próxima run (algumas portas ficam fechadas/abertas).
- **Matou todos** — o final é puro survival: extrai-se sozinho, sem história, apenas o loop.

Há três finais principais:
1. **Extração Pura** — sai do Setor 01 com o mínimo de itens, o Refúgio permanece igual, nenhum peso narrativo carregado.
2. **História Completa** — ao salvar todos os 5 amigos (ou suas memórias), o SaveManager regista "história desbloqueada", o protagonista acorda na run seguinte com um item especial (a "lanterna da memória") que altera o NoiseRing.
3. **Caos Interno** — se o contador de profundidade atingir 10 (10 runs com a camada de história ativada), o protagonista não acorda mais no Refúgio. A nevoa consome. Game Over — ou novo ponto de partida com lenda desbloqueada.

## CENA 5: A EVOLUIÇÃO ENTRE RUNS (PROGRESSÃO SEM RUIR O LOOP)
O SaveManager já persiste: arsenal, biometria, coordenadas. Agora também persiste:
- `total_runs` — quantas runs completadas.
- `runs_com_historia` — quantas runs com a camada de perfil ativada.
- `profundidade_total_descida` — soma dos contadores de profundidade.
- `memorias_salvas` — itens/flags que desbloqueiam diálogos ou itens na run seguinte.

Isso permite que o jogador que quer "evoluir a história" faça runs com a camada ativada; o que quer apenas o loop de extração desativa "Modo História" nas opções. Não há grind forçado — a escolha é do jogador. O design *Immersive Sim* garante que, se desativado, o loop é puro extração (como Free Fire / runs curtas), mas se ligado, a história emerge do sistema, não de roteiro fixo.

## CENA 6: INTEGRAÇÃO COM O UNIVERSO MALICE
- **Nevoa como mecânica:** a nevoa visual (distance culling) é do motor; a nevoa psicológica é do perfil do protagonista. Ambas se comunicam via SaveManager.
- **Inimigos adaptativos:** já reagem ao ruído. Com o perfil, também reagem ao estado emocional — o que torna o silêncio estratégico ainda mais importante.
- **Design de escolha:** o jogo oferece, nas opções, "Modo História: ON/OFF". Se ON, o SaveManager regista o perfil; se OFF, o loop é puro extração. Isso satisfaz ambos os públicos: quem quer Free Fire / runs curtas desliga; quem quer história como Silent Hill / evolução entre runs liga.

## CENA 7: CONCLUSÃO
O roteiro não apaga o que estava em Malice — o ciclo de incursão e extração, o NoiseRing, as 7 células, o SaveManager. Ele apenas adiciona uma camada que já estava pedida: **a história do protagonista como sistema, não como texto fixo**. O jogador constrói o dia de caos entre uma run e outra, e o jogo guarda o que ele fez. A nevoa some no final — ou fica, como memória.

---
**Tecido:** [[raven_malice|MÓDULO MALICE]] · [[raven_aprendizados_e_regras|os aprendizados]] · [[raven_arquitetura_e_planos|a arquitetura e os planos]] · [Tache Noire — store.steampowered.com/app/4376460].