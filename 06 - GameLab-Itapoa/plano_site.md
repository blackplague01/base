# Plano do Site Vitrine — GameLab Itapoá

> **Objetivo:** colocar o GameLab Itapoá de pé num link real, leve e jogável no celular **antes** de sair negociando com escolas, associações ou editais. Quem abrir o link entende o projeto em 30 segundos e joga o primeiro modelo na hora.
>
> **Base de textos já pronta:** [[textos_portfolio]] (seção 2 — `gamelab.itapoa` e seção 1 — portfólio técnico do proponente).

---

## 1. Estrutura da Pasta (tudo no mesmo lugar)

```text
06 - GameLab-Itapoa/
├── 00 - ESTADO.md              # Mapa atual do projeto
├── projeto_base.md             # Texto institucional / edital
├── textos_portfolio.md         # Copy oficial (proponente + projeto)
├── plano_site.md               # Este documento
├── plano_jogo_01.md            # Escopo do 1º jogo rodável
└── site/                       # Código estático pronto para subir na Web
    ├── index.html              # Página principal do GameLab Itapoá
    ├── css/
    │   └── style.css           # Visual limpo, leve, mobile-first
    ├── js/
    │   └── main.js             # Navegação leve, modal/iframe do jogo, sem frameworks
    ├── assets/                 # Imagens leves (WebP/PNG), prints da Consola e Whisper of Ink
    └── jogos/
        ├── jogo-01/            # 1º Modelo HTML5 rodável (prioridade imediata)
        ├── jogo-02/            # 2º Modelo (fase seguinte)
        └── jogo-03/            # 3º Modelo (fase seguinte)
```

---

## 2. Arquitetura das Telas (1 página vertical, sem enrolação)

O site é uma **página única estática (HTML + CSS + Vanilla JS)** — zero dependência pesada, carrega em menos de 2 segundos em 4G:

1. **Topo (Hero):** título direto (*"Jogos e aplicações feitos em Itapoá, sobre Itapoá"*), resumo em 2 linhas e botão principal **`Jogar agora`** (rola direto para o Jogo 01) + botão secundário **`Sobre o projeto`**.
2. **Faixa de Prova Rápida:** `30 vagas gratuitas` · `60 horas` · `Godot 4 & HTML5` · `Agentes de IA` · `Software 100% aberto`.
3. **Vitrine Jogável (o coração do site):**
   - **Card Principal (Ativo):** **Jogo 01** rodando direto na página (`<iframe>` ou tela cheia no celular) + botão `Jogar em tela cheia`.
   - **Cards 02 e 03:** espaço pronto com status *"Em desenvolvimento"* (mostrando a trilha completa dos 3 modelos sem prometer o que ainda não subiu).
4. **Como Funciona a Formação (4 cartões curtos):** resumo dos 4 módulos de [[textos_portfolio]] §2.4 (Contexto/Narrativa → Arte 2D → Lógica/Godot/Agentes → Áudio/Web).
5. **Quem Constrói (Prova Técnica do Proponente):** 3 cartões enxutos com prints reais da **Consola da Raven**, **Whisper of Ink (Godot 4)** e **Copiloto de Motor** — provando que o método já funciona na prática.
6. **Rodapé / Contato:** resumo institucional + botão de contato direto (WhatsApp / e-mail) para escolas, parceiros e jovens interessados.

---

## 3. Princípios Técnicos e Visuais

- **Mobile-first real:** maioria dos diretores, avaliadores e famílias vai abrir pelo link no WhatsApp no celular.
- **Zero framework pesado:** HTML5 semântico + CSS moderno + ES6 Modules limpos (fácil de manter e ensinar aos próprios alunos depois).
- **Separação limpa:** o site (`index.html`) não mistura lógica do jogo; cada jogo vive isolado em `site/jogos/jogo-XX/` e conversa apenas via janela/iframe.
- **Publicação gratuita imediata:** sobe direto em **GitHub Pages**, **Cloudflare Pages** ou **Itch.io** sem gastar R$ 1 com servidor (domínio próprio opcional depois).

---

## 4. Ordem de Construção

1. **Passo 1 — Forjar o Jogo 01** (`site/jogos/jogo-01/`) até ficar divertido e estável no PC e no celular (ver [[plano_jogo_01]]).
2. **Passo 2 — Montar o Site Vitrine** (`site/index.html` + `css/` + `js/`) já embutindo o Jogo 01 funcionando.
3. **Passo 3 — Testar no celular real** (Android e iPhone se possível) e publicar o link online.
4. **Passo 4 — Só então sair para conversar** com escola, Secretaria de Educação e parceiros — levando o link funcionando no bolso.
