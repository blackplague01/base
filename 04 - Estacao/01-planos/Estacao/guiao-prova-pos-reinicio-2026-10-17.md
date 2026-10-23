# Guião — a prova depois do reinício (17/10/2026)

> [!quote] ==A janela de reinício é uma só:== carrega o plugin novo (F0+F2), o `snapshot: true` do projecto, a permissão **v2** viva e o canal **órfão** fechado. Este guião diz **o que olhar, em que ordem, e o que se espera ver** — para a prova não ser opinião.

**Estado antes do reinício (já verificado):** hub **8770** ✓ · voz **8123** ✓ · consola **5173** ✓ · fixtures removidos ✓ · `canal_pergunta.json`/`resposta_pergunta.json` = `{}` ✓ · consola: build limpo, plugin `tsc` 0 erros.

---

## 0. O instante do reinício

O que **muda** (só a camada do plugin corria código velho):

| canal | antes | depois |
|---|---|---|
| `visor/canal_sessoes.json` | ausente | o **registo** (nome, datas, ficheiros, filhas) |
| `visor/sessoes/<ses>/fio.json` | ausente | a **conversa** lida da fonte (até 6 sessões recentes) |
| `visor/sessoes/<ses>/stats.json` | ausente | tokens/custo **por conversa** |
| `config` `snapshot` | global `false` | projecto `true` |

## 1. A prova-mãe — «reiniciar **não** é perder» (F0)

1. O plugin arranca e publica o registo em ~15 s.
2. Abre a consola e **recarrega a página** (F5).
3. **Esperado:**
   * a barra de abas mostra as **conversas reais** (a `ses_eb5f43c66ffeqHP0eLVbqGmYKg` — **a mesma** desta conversa — entre elas);
   * o fio desta conversa aparece **lido da fonte**, ==sem depender do `localStorage`== (prova: numa janela anónima, onde não há cache, o fio aparece igual);
   * o **ponto ciano** está na viva.
   * ==O id é o MESMO de antes do reinício: eis a prova de que a conversa é o artefacto e o processo só o corpo.==

**Checagem rápida (linha de comandos):**
```powershell
(Invoke-WebRequest http://127.0.0.1:8770/api/sessoes -UseBasicParsing).Content
# esperado: {"disponivel": true, "viva": "ses_...", "sessoes": [ ... ]}
(Invoke-WebRequest "http://127.0.0.1:8770/api/sessao/ses_eb5f43c66ffeqHP0eLVbqGmYKg/fio" -UseBasicParsing).Content
# esperado: {"disponivel": true, "mensagens": [ ... ]}
```

## 2. As abas (F2)

* A coluna mostra, por aba: **selo** (activa / a resumir / arquivada), **idade em palavras**, **tokens→**, **cache**, **custo**, **ficheiros (+/−)** e as **filhas**.
* **Cada aba mostra os SEUS números** — trocar de aba e ver que os tokens mudam.
* **O cartão é da aba:** se a espera for de outra conversa, aparece o aviso *«há uma espera noutra conversa»* com o atalho — ==e não se responde por engano.==

## 3. A permissão v2 viva (o que nunca provámos)

**A provocação** (basta uma): escrever/ler **fora** do projecto — ex.: eu escrevo em `C:\Users\marcu\Documents\` (o `external_directory` é `ask` por omissão).

1. O opencode **para** e espera.
2. **Esperado na consola:** o cartão abre-se **na aba certa** com `Permitir uma vez` · `Permitir sempre` · `Rejeitar`.
3. Clicar numa opção → o cartão diz **«resposta enviada · a entregar ao opencode…»** e **fecha** (a permissão real foi entregue pela rota **v2** `/permission/{requestID}/reply`).
4. O trabalho **retoma** (a ferramenta corre).
5. **Se falhar:** ao fim de **6 s** aparece o aviso *«a resposta não foi entregue — o opencode continua à espera»* e as opções **reabrem** (==não se finge que acabou==).

## 4. O canal órfão (o cartão que não fechava)

* Fechar a consola **com um pedido aberto** e voltar a abrir: o cartão **não** deve ficar preso — o dono morto (PID) fecha-o.

## 5. Se algo vier frio

| sintoma | onde olhar |
|---|---|
| abas vazias | `visor/canal_sessoes.json` existe? O plugin arrancou? (`/api/sessoes`) |
| fio frio | `visor/sessoes/<ses>/fio.json` existe? (a chamada `session.messages` pode ter falhado em silêncio) |
| tokens de outra conversa | `/api/sessao/<ses>/stats.json` |
| cartão não aparece | `/api/pergunta` e `visor/canal_pergunta.json` |

==Nada disto derruba o resto: cada camada degrada para o frio e di-lo.==

## 6. O que fica por fazer

**F3** — governar (nova · compactar · partilhar · arquivar · apagar · reverter · duplicar) · **F4** — tectos de ficheiro e auditoria.
