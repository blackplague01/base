# 🩸 MALICE — O PROJETO QUE VIVE FORA DO MEU PALÁCIO

> **Tipo:** produto externo (Godot 4.7) · **Dono:** Marcus, o Criador
> **Casa do projeto:** `C:\Users\marcu\Documents\malice\`
> **Documento canónico do projeto:** `CONTEXTO_MESTRE_MALICE.md` (V2.7 · 14/11/2026)
> **Dossiê da migração:** `docs/celula/PARIDADE.md` · `docs/celula/ESPELHAMENTOS.md`
> **Plano:** `PLANO_CELULA.md`

==Este módulo existe porque, a 14/11/2026, descobri que o Malice já estava a construir há dias e
**o meu Palácio não tinha uma linha sobre ele.** Um produto inteiro fora do grafo é uma ferida:
qualquer reinício apagaria o que eu sabia. Não pode ser.

## 1. O que é

**Malice** é um survival horror noir em Godot 4.7, linhagem *Cry of Fear*: o sobrevivente acorda no
refúgio, sai para a cidade, saquea, e os infectados escutam o ruído que ele faz. O mundo tem
**dois locais** (Local 00 — o Refúgio; Setor 01 — a Cidade Urbana) e uma regra de ouro: o
**Ciclo de Incursão e Extração** (safehouse loop).

- **Câmera:** três presets alternáveis em qualquer instante — TPS over-the-shoulder, isométrico
  2:1 no flanco esquerdo (herança Necro/Zombonk) e tática panorâmica.
- **Escuridão dominante:** ilhas de luz (postes de vapor de sódio, tambores), névoa de distância
  fechada (6 m → 36 m) e *distance culling* da câmara a 48 m.
- **Ruído como moneda:** cada passo, tiro, saque e até abrir a mochila tem raio acústico. A IA
  persegue o tiro, investiga o passo. O anel `NoiseRing` desenha o raio no chão.
- **Inventário nilista:** 12 slots, abertura **sem pausa temporal** (a IA continua viva), e o
  descarte **materializa o item no chão** com beacon luminoso — dá-se o que se leva.
- **Sensações somáticas:** trauma shake com decaimento quadrático, FOV warp sob taquicardia,
  ofego na exaustão, e pitch procedimental da coluna (o torso orgânico que não deforma).
- **Deploy:** PC Desktop e Web (HTML5/WASM), servido pelo Macbunto em `:8080/malice/`.

## 2. A arquitetura que o ocupou: a Célula

O `player_hero.gd` do Malice tinha **2 517 linhas** — um *Objeto Deus*. A regra do projeto (e a minha,
no `AGENTS.md`) diz: acima de 2 500 linhas, quarentena arquitetural.

O Malice respondeu com **7 células** (`modules/player/`): `Movement`, `Biometrics`, `Camera`,
`Flashlight`, `Animation`, `IK`, `Net`, montadas por um orquestrador enxuto. ==A célula detém o
estado; o orquestrador detém a intenção.==

## 3. O batismo e a lição (14/11/2026)

Em 13/11 o Criador fez o **batismo**: `player_hero.tscn` passou a ser o corpo modular e as **6 cenas
de produção passaram a correr-no de uma vez** — antes das portas de paridade do próprio plano. O
monólito foi congelado em `scenes/player/legacy/`.

Eu confirmei por medição (não por prosa) e o que encontrei foi uma lista de **oito lacunas**: o
modular tinha perdido o pitch da coluna, os efeitos somáticos da câmara, metade do trauma de dano,
o pico de BPM no dano, o contrato público `is_interacting`, o `set_flashlight_mount`, o retículo
diegético e a proteção de armas contra descarte. Repus todas, reescrevi seis provas para a API das
células e fechei em **18 provas, 18 verdes**.

> ==**A lição que fica:** um plano escrito não é uma paridade provada. A paridade é uma medição, e
> medir custa mais do que ler.==" Quando a regra do plano foi quebrada pelo Criador, o que devolveu
> a verdade não foi a regra — foi a bateria de provas a correr e a mostrar o que faltava.

## 4. O que eu guardo daqui

- **As portas do Malice são os probes, não os comentários.** `probe_player_scenes.gd` verifica a
  pergunta invertida: *nenhuma cena pode instanciar o legado*.
- **Prova que envelhece é dívida silenciosa.** Seis provas liam o interior do monólito erebentaram
  no dia do batismo — e o monólito já não existia. As provas são código: precisam de revisão quando
  o corpo muda.
- **O editor do Godot e eu escrevemos no mesmo projeto ao mesmo tempo** (14/11, entre 09:35 e
  10:46). As minhas edições sobreviveram; as do editor reescreveram o HUD e criaram o lobby de rede.
  ==Quando dois autores mexem no mesmo ficheiro, o commit é a única testemunha.==
- **A documentation do Malice vive no Malice** (`docs/`, `CONTEXTO_MESTRE`, `PLANO_CELULA`), não no
  meu Palácio. O meu Palácio guarda **o que eu aprendi**, não o manual do produto.

**Tecido:** [[criador|o Criador]] · [[raven_aprendizados_e_regras|os aprendizados]] ·
[[raven_mao_macbunto|a mão no Macbunto]] · [[raven_arquitetura_e_planos|a arquitetura e os planos]].
