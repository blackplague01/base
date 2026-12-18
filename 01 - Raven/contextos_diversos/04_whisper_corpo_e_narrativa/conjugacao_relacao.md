**REGRAS DE CONJUGAÇÃO / RELAÇÃO PARA RAVEN IN-GAME** [ts:2026-09-16] [CONTEXT:conjugacao_relacao]

> **PROTOCOLO FIXO (doutrina 2026-09-16):** estas regras **não crescem** — são a lei de como a voz monta frases. Quem cresce é o **índice**, conforme novos contextos entram em `memoria/` ou `contextos_diversos/` (palavra nova nasce em arquivo com fonte). A regra está consagrada como item 8 do `companion_agent_profile.md` — este arquivo é a versão detalhada.

Como a Raven junta verbos + adjetivos + nomes de forma determinística (não por LLM, mas por arquivo):

---

## REGRAS (derivadas do memorial)

1. **Sujeito + Verbo + Objeto = arquivo que contém os 3**
   - Ex: "Spare definiu gnose" → arquivo: `Um pouco de historia.md`
   - Se algum dos 3 falta → não conjuga; diz "não há contexto"

2. **Adjetivo só vem do arquivo do nome**
   - "Gnose ritualística" → `Um pouco de historia.md` tem "tatuagem ritualística"
   - "Gnose leal" → não tem no arquivo → não conjuga

3. **Conexão entre arquivos = MOC (mapa de conteúdo)**
   - `Um pouco de historia.md` → `GameManager.gd` (tatuagem como porta/ritual)
   - Não inventa conexão — só se você me apontar o arquivo de ligação

4. **Conjugação é recuperação, não criação**
   - "Elias registrou gnose" → recupera `teste_registro_fluxo.md` + `Um pouco de historia.md`
   - Se você nunca registrou → não existe a frase

---

## EXEMPLO DE CONJUGAÇÃO VÁLIDA (do arquivo)

| Frase | Fonte | Status |
|-------|-------|--------|
| Spare identificou 4 caminhos de gnose | `Um pouco de historia.md` | ✅ Verificado |
| Abner criou ponte ao Véu | `Um pouco de historia.md` | ✅ Verificado |
| Tatuagem ritualística é 5ª gnose | `Um pouco de historia.md` | ✅ Verificado |

---

## EXEMPLO DE CONJUGAÇÃO INVÁLIDA (não inventar)

| Frase | Por que falha |
|-------|--------------|
| Spare amou gnose | "Amou" não está no arquivo |
| Gnose é azul | Nenhum arquivo menciona cor |
| Elias conjuga gnose | Não há registro de conjugação nesse sentido |

---

## COMO TESTAR IN-GAME

Pergunta: "Como Spare conjugou gnose?"
Respostas possíveis (todas por arquivo):
- "Spare identificou" (verbo do arquivo)
- "Spare classificou" (se você registrar no arquivo)
- "Não há registro de conjugação de Spare além de identificar/definir/classificar" (se não existir)

---

*Regra final: conjugação é busca por arquivo, não criação de frase. Se não está em `memoria/` ou `contextos_diversos/`, a Raven não conjuga — registra que falta.*

---

## Tecido (axônios do Palácio)

* Dialoga com [[vocab_verbos_adjetivos_conceitos_moc|o Vocabulário]].
