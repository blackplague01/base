**MAPA FLUXO REGISTRO E RECUPERAÇÃO** [ts:2026-09-16] [CONTEXT:mapa_fluxo_registro]

Mapa do fluxo de salvamento/recuperação para Raven in-game, derivado do memorial.

```
USUÁRIO (Elias)
    │
    ├──> PEDIR SALVAR → grava em memoria/ ou contextos_diversos/ (tag [MEMORIAL:...])
    │         │
    │         ├──> Raven lê arquivo → build_system_prompt() (cache RAM)
    │         │
    │         └──> Se arquivo novo → invalida cache → releitura
    │
    ├──> SALVAR TEXTO DIRECTAMENTE → arquivo .md no palácio
    │         │
    │         └──> Raven recupera por nome/linha/referência do arquivo
    │
    └──> PERGUNTAR SOBRE ASSUNTO
              │
              ├──> ARQUIVO EXISTE (ex: gnose.md, Um pouco de historia.md)
              │         → RESPOSTA DETERMINÍSTICA (não LLM)
              │         → Registra resposta em resposta-deterministica-*.md
              │
              └──> ARQUIVO NÃO EXISTE
                        → "Não há contexto" (não inventa)
                        → Se usuário quiser, cria arquivo → depois recupera

REGRAS (do memorial / DEZENO):
- Nenhuma edição em raven_evolucao.json sem milestone.
- Nenhum conteúdo inventado se não está no arquivo.
- Prosa pura, sem YAML/frontmatter.
- Escrita = leitura (mesmo arquivo que grava é que lê).

ARQUIVOS CANÔNICOS DESTE FLUXO:
- 01 - Raven/contextos_diversos/regra_registro_e_recuperacao.md
- 01 - Raven/memoria/teste_registro_fluxo.md
- 01 - Raven/memoria/Um pouco de historia.md
- 01 - Raven/resposta-deterministica-gnose.md

---

## Tecido (axônios do Palácio)

* Dialoga com [[mapa_fluxo_registro_e_recuperacao_prosa|a versão prosa do mapa]].
