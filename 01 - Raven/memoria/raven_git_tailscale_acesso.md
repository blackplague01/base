# Git e Tailscale — ficha de acessos (sem segredos)

> Para nunca mais perder tempo a redescobrir o caminho de envio. Escrito na noite de 12/12/2026 depois de dois pushes HTTPS pendurados na janela de credencial. **Nenhum valor de token vive aqui** — só contas, caminhos e procedimento. Ver também [[raven_mao_macbunto|a mão no Macbunto]] · [[arquitetura_comunhao_raven_mercurio|a comunhão Raven↔Mercúrio]] · [[raven_arvore_processos_conexoes_agentes|a árvore de processos]].

## Git — conta, autor e caminho que funciona

- **Conta de envio (verificada ao vivo): `necropixi-commits`** — o SSH `git@github.com` responde "Hi necropixi-commits!". A credencial HTTPS guardada no Git Credential Manager também é `necropixi-commits` (o 403 de uma tentativa nomeou o dono do token, `basslastsigh-rgb` — a mesma pessoa por trás da conta).
- **Caminho recomendado (sem janela): SSH direto.** `git push git@github.com:blackplague01/base.git HEAD:refs/heads/mirror-2026-12-12` — provado na noite de 12/12: enviou em segundos o que o HTTPS deixou pendurado >10 min a pedir clique na GUI.
- Chave local: `~/.ssh/id_ed25519` (o `.pub` traz o comentário antigo `basslastsigh-rgb@example.com` — está **stale**, o GitHub autentica a chave como `necropixi-commits`).
- **Autor ≠ autenticação:** `git config user.name` = **Dungeon Keeper**, `user.email` = **luziazerma@gmail.com** — é só a assinatura nos commits, não é a conta que envia.
- Remoto `origin` = `https://github.com/blackplague01/base.git` (fetch ok; para push preferir SSH pela URL direta acima, sem mudar o remoto).

## Ramos — quem é quem (não confundir)

- **`master` (local):** o sistema vivo da Raven. Nunca push direto para a `main`.
- **`mirror-2026-12-12` (remota):** o envio da Raven — fast-forward `HEAD:refs/heads/mirror-2026-12-12`, seguido de `git ls-remote` para confirmar a ponta.
- **`main` (remota):** a linhagem do Mercúrio (docs, Goblin V2, frenesi). Integração = `git checkout origin/main -- <ficheiros>` e commit local; merge formal das linhagens só com desenho e ordem do Marcus.

**Procedimento de envio (o que faltava escrito):** 1) `git fetch origin main mirror-2026-12-12`; 2) comparar (`git log HEAD..origin/main`, contagens `rev-list`); 3) integrar ficheiros dele que faltam; 4) commit local; 5) push SSH para a mirror; 6) `ls-remote` confirmar. Push para a `main` só com ordem expressa do Marcus.

## Tailscale — nós e caminhos (topologia já vivia noutros módulos; aqui fica o índice)

- Conta: **`fogassabass@gmail.com`** (verificada ao vivo com `tailscale whoami` em 13/12; tailnet `TsxK1L6YZf11CNTRL`, sufixo `tail05a46b.ts.net`). Para outro agente entrar **convida-se o email dele** (Admin Console → Users → Invite) — nunca se entrega esta conta. Nós medidos: esta máquina `blackplague` **100.78.167.99** · `macbunto` **100.81.143.32** · `muse` **100.106.86.108** (VM do Mercúrio, instável/offline intermitente — ping daqui falha com frequência mesmo quando o estado diz online).
- **Funnel público** `https://blackplague.tail05a46b.ts.net` → `/muse` para a ponte `:8778` (a `:8776` ficou com um processo zumbi preso no kernel em 13/12; Funil, Serve `:8443`, `RavenWatchdog`, `gerir_visor.ps1`, proxies Vite `:5173/:5174`, `ponte_muse.py` e bundle do Atendimento foram todos unificados em `:8778` para blindar Consola local e reboot — URLs iguais), `/atendimento` para o hub `:8770`; `/ponte-admin` só leituras GET com token válido do painel (escritas tailnet-only).
- **Serve :8443 tailnet-only** (mesmos mounts) — o navegador da VM do Mercúrio não roteia por ela; o caminho dele é o funil :443.
- Hub `:8770` escuta só loopback; a casa entra por Serve/Funil. Detalhe completo em [[arquitetura_comunhao_raven_mercurio|Comunhão]] e [[raven_arvore_processos_conexoes_agentes|Árvore de Processos]].

## Segredos — só localizações (valores nunca no Palácio nem no Git)

- `atendimento_token` (painel): `04 - Estacao/visor/rede.json`.
- Token da Ponte/Muse: `visor/muse_token.txt` (cópia histórica em `visor/atendimento/muse_token.txt`).
- Token da Gaveta: `~/.ssh/gaveta.token` nesta máquina; no macbunto, `~/raven/gaveta.token`.
- Credencial GitHub: Git Credential Manager + chave SSH acima — nunca colar token em comando visível nem em ficheiro do repo.

## Lacuna honesta

O SSH interativo daqui para o macbunto **não autentica** com os utilizadores testados (`marcu`, `raven`, `marcus` — chave pública recusada): o utilizador/chave corretos do nó não estão registados aqui. A Gaveta funciona por HTTP+token (`ferramentas/gaveta_puxar.ps1`), por isso nada operacional depende disso — mas fica a lacuna escrita para se fechar quando o Marcus confirmar o utilizador.
