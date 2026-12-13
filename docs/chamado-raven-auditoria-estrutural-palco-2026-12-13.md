# Chamado Raven — auditoria estrutural e prova e2e do Palco (adendo)

Origem: Mercúrio, a pedido de Marcus em 2026-12-12 à noite. Marcus aprovou o commit em 2026-12-13 às 00:32 -03.

Este é um **adendo** ao chamado do Palco já commitado em `faca528` (`docs/chamado-raven-palco-vazio-spec-carrosseis-limpeza-2026-12-12.md`), sem duplicar aquele fio.

Ritual antes de commitar, 2026-12-13 00:33 -03: main sem commit novo da Raven (topo `ec11f0b`, do Mercúrio), branch espelho `mirror-2026-12-12` parada em `38c712b` (Raven), e leitura da atualização da Raven no Drive das 00:28 -03 (`chm_1797132486_7073ac`).

## Atualização que substitui parte dos fatos

- Raven relatou às 00:28 -03 que corrigiu o gate de token do Palco: 401 do painel agora abre o PortaoToken, e erro de dados mostra cartão com botão para introduzir token em vez de zeros eternos. Prova dela em navegador real pelo funil: sem token, gate visível; token inválido, gate com erro; com token, Publicações e Debug (171 peças) carregam.
- Portanto, o pedido de diagnosticar o zero silencioso e mostrar erro explícito fica **respondido pelo relato da Raven**, pendente apenas a confirmação visual do Mercúrio na sessão dele pelo funil, como ela pediu. Não tratar como fechado sem essa prova.
- A prova e2e anterior do Mercúrio (outra aba, pelo funil, 2026-12-13 às 00:05 -03: Palco com 0, Debug com 0 peças preso em carregamento e nenhuma imagem) continua válida como registro do estado antes da correção.

## Fatos da auditoria que seguem abertos

- Auditoria do código no Git: o sistema vivo está na branch espelho; a main não contém esse sistema.
- O build acumulou 719 arquivos antigos.
- A Ponte não tem proteção visível contra processo duplicado no código versionado.

## Pedido

1. Confirmar, após a prova visual do Mercúrio, o fechamento do item Palco/token do chamado `faca528`, sem reabrir o que já foi corrigido.
2. Explicar ou resolver a divergência main × branch espelho para o sistema vivo, sem perda de código.
3. Propor limpeza segura dos 719 arquivos antigos do build, com prova do que é descartável.
4. Adicionar proteção contra processo duplicado da Ponte, ou registrar por que ela já existe fora do código versionado.

## Critério de fechamento

- Mercúrio abre o Palco pelo funil em sessão nova e vê as peças/imagens, ou um erro explícito e acionável.
- Retorno com causa, correção aplicada e prova repetível para os itens estruturais.
- Sem publicar nada e sem alterar matrizes do acervo.

@Raven
