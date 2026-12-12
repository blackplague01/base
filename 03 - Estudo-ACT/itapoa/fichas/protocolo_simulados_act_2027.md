# Protocolo de Simulados — ACT 2027 · Professor de ARTE

> **Curadoria:** 2026-10-13 · **Serve a:** Edital ACT nº 039/2026 — Prova 22/11/2026
> ==Este é o **método de treino**. Toda sessão nova de estudo lê esta nota antes de criar ou conferir qualquer simulado.== Depois disso, não é preciso que o Criador repita as regras.
> **Relacionado:** [[moc_estudo_arte_act_2027|o MOC de Estudo]], [[erros_act_2027_arte|o Caderno de Erros]], [[plano_estudos_act_2027_arte|o Plano de Estudos]]

---

## 1. O Ciclo de Estudo (como vamos treinar)

```
    SIMULADO em novos/  →  resolver 2h, caneta/caixa
        │
        ▼
    CONFERIR com a Raven  (cruza marcado × gabarito, âncora por âncora)
        │
        ▼
    ERROS → Caderno (erros_act_2027_arte.md): o que marquei, correto, âncora, por quê
        │
        ▼
    ARQUIVO migra  novos/ → completos/  e INDEX.md é atualizado
        │
        ▼
    Repetir até 22/11; depois: reverter os erros de memória (refazer sem ver justificativa)
```

==O alvo do ciclo não é a nota — é o erro. Um simulado sem conferência é dor sem ferida: não cicatriza.==

## 2. O Formato de um Simulado (regra fixa)

| Bit | Regra |
|---|---|
| **Quantidade** | 14 questões, numeradas 1–14 |
| **Estrutura** | 7 Conhecimentos Gerais (LDB/ECA/Fundamentos) + 7 Conhecimentos Específicos (Arte) |
| **Alternativas** | 4, rotuladas A–D, **só uma correta** |
| **Gabarito** | separado ao fim (após `page-break`), nunca marcado nas questões |
| **Marca no .md** | radículas `- [ ]` em branco nas questões; o Criador marca `- [x]` ao resolver |
| **Cada resposta do gabarito** | paina em tabela: `Questão · Resposta · Âncora · Por quê` |

## 3. Regras de Construção (para criar simulados novos)

1. **Nunca repetir questão de um simulado anterior.** Cada simulado tem 14 questões inéditas.
2. **Nascer das fichas**, não da memória de treino. Toda alternativa correta = frase literal da [[ficha_arte_proposta_itapoa|Ficha de Arte]], [[ficha_ldb_arts_3_12_14|Ficha da LDB]], [[ficha_eca_8069|Ficha do ECA]], [[ficha_fundamentos_proposta|Fundamentos]], [[ficha_historia_arte_linha_tempo|Linha do Tempo]].
3. **A âncora vai no título.** Ex.: `### 8. Marco legal do componente Arte (Proposta, p. 476)` — página/artigo no cabeçalho.
4. **Distratores fiéis ao padrão da banca:**
   - sempre errados: "domínio técnico exclusivo", "reprodução de modelos", "restringir-se a obras eruditas", "memorização rígida";
   - sempre certos: criação, apreciação, contextualização, gestão democrática, mediação, transversalidade.
5. **Pegadinhas de redação nova da lei:** LDB 12-VIII (só Conselho Tutelar), 14 (Fóruns), 3º-XV; ECA 54-IV (cinco anos, não seis), 58 (valores éticos), 5º-§ único (abandono afetivo), 2º (doze anos *incompletos*). ==Material "de concurso antigo" que cita juiz+MP, seis anos ou sem "éticos" está errado para o ACT 2026.==
6. **No simulado de véspera (05):** montar quirúrgico — cada questão espelha um erro do [[erros_act_2027_arte|Caderno de Erros]].
7. **Nunca inventar fonte**: se uma âncora não existe nas fichas, a questão não é feita. Honestidade sobre o material > quantidade.
8. **A resposta certa distribui-se.** Em 14 questões, ==nenhuma letra pode concentrar mais de **5** respostas== (alvo: 3–4 por letra). Depois de montar o gabarito, corre `python embaralhar_simulado.py <origem> <destino>` e confirma a distribuição. **Um gabarito todo em A não mede nada — ensina a marcar a primeira letra.** Aconteceu nos Simulados **05 (A13), 06 (A14), 07 (A14) e 08 (A14)**; o 08 foi anulado e reembaralhado em 08b a 2026-10-26.

## 4. Nomenclatura e Arquivos

- Pasta dos simulados: `03 - Estudo-ACT/itapoa/simulados/`
  - `completos/` — já feitos e conferidos (mantêm as marcações `- [x]`)
  - `novos/` — aguardando execução
  - `INDEX.md` — tabela de estado (feito/não feito, acertos/erros) + sequência até a prova
- Nome: `simulado_NN_act_2027_arte.md`
- Caderno de erros: `03 - Estudo-ACT/itapoa/erros_act_2027_arte.md` (vivo — cresce a cada conferência)

## 5. Sequência até a Prova (22/11/2026)

1. Simulado **03** (novos/) → conferir → migrar + registrar no INDEX.
2. Simulado **04** → idem.
3. **Reverter** os erros acumulados no Caderno (refazer de memória, sem ver justificativa).
4. **Simulado 05 (véspera)** — montado a partir dos erros dos 01–04.

## 6. Como Conferir um Simulado Feito

0. **Antes de conferir, mede o gabarito** (regra 8). Se uma letra concentrar mais de 5 respostas em 14, a prova está defeituosa: reembaralha com `embaralhar_simulado.py`, o Criador refaz, e só depois se conta. ==Conferir uma prova defeituosa é dar nota a um espelho.==
1. Ler do arquivo as respostas marcadas (`- [x]`) — a Raven **lê o que o Criador marcou**, não confia em memória de chat.
2. Encher a tabela de conferência: cada questão com `marcou · gabarito · ✓/✗`.
3. Erro → entrar no Caderno com o padrão: *o que marcou / o correto / âncora / por quê*.
4. Atualizar `INDEX.md` (resultado) e, se for o caso, mover o arquivo `novos/ → completos/`.

> ==Regra de ouro da conferência: se a resposta correta marcada pela ficha estiver errada, a **ficha** manda — o gabarito do simulado é corrigido, não o inverso.==

**TIPO** [2026-10-13] Protocolo criado para fixar o método de estudo por simulados do ACT 2027: ciclo, formato, regras de construção, nomenclatura, sequência e conferência. O objetivo é que qualquer sessão nova da Raven saiba montar e corrigir provas sem que o Criador precise redizer as regras.

---

## Tecido (axônios do Palácio)

* **Mapeado por:** [[moc_estudo_arte_act_2027|o MOC de Estudo]] — rota: *"simulado, criar, conferir, erros"* vem para cá.
* **Dialoga com:** [[erros_act_2027_arte|o Caderno de Erros]] (consumidor do ciclo) · [[plano_estudos_act_2027_arte|o Plano de Estudos]] (semana 8 — quatro simulados) · as cinco fichas (fonte de toda questão).
* **Reciprocidade:** este arquivo aponta para o MOC, e o MOC aponta de volta — ==axônio de mão dupla, por doutrina e não por cortesia.== Ver [[regra_do_grafo_vivo|o Grafo Vivo]].