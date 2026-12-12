# Plano — A Gaveta Fria (Caixa de Entrada Assíncrona do macbunto)

- **Data:** 2026-11-02
- **Dono:** Estação (`04 - Estacao/`) + macbunto (`~/raven/`)
- **Status:** Concluído e Provado (2026-11-02)
- **Objetivo:** Criar um caminho por onde a memória entra **sem passar pela secretária** — notas, links e fotos enviados do telemóvel para o macbunto, que a Estação puxa e a Raven absorve quando acorda.

---

## 0. Porque não a Estante (decisão tomada)

A hipótese inicial era servir o espelho do Palácio como site pesquisável no macbunto.
**Rejeitada** pelo Criador, com razão: um espelho que só se lê é o botão «Palácio» da consola
com outro endereço — duplica em vez de acrescentar, e não aceita escrita.

O defeito real que a Gaveta resolve é outro: ==hoje a memória só cresce quando alguém está
sentado à secretária.== Uma ideia apanhada no autocarro morre antes de chegar ao Palácio.

---

## 1. Princípios (regras duras)

1. **Append-only.** Nada na Gaveta é reescrito ou apagado por automação. Um item muda apenas
   de estado (`novo` → `lido`). O que entra, fica.
2. **Nunca executa.** A Gaveta guarda texto e bytes. Não há shell, não há interpretação de
   conteúdo, não há URLs abertos pelo servidor.
3. **Secreta.** Token obrigatório em todas as rotas. Sem token: 403, e o pedido não é lido.
4. **Capada.** 12 MB por foto, extensões de imagem fechadas, 200 itens pendentes no máximo
   (ao 201.º, recusa com aviso em vez de encher o disco).
5. **Sem hub, primeiro.** A v1 não toca em `04 - Estacao/visor/servidor.py`. A Estação puxa por
   tarefa agendada. Ligar ao Hub é decisão posterior, com o núcleo em causa.

---

## 2. Arquitetura

```
  telemóvel (Tailscale ou LAN)
        │  POST /entrada  (texto | link | foto)
        ▼
  macbunto :8080  ──►  ~/raven/gaveta/<ts>-<id>/{meta.json, anexo.ext}
        ▲                       │
        │ GET /entrada?estado=novo
        │                       │
  Estação (tarefa "Raven - Gaveta", 15 min)
        │  copia o lote
        ▼
  01 - Raven/memoria/entrada/AAAA-MM-DD/  ──►  a Raven absorve na sessão seguinte
                                              POST /entrada/consumir marca `lido`
```

Três peças, três donos:
- **Serviço** (`~/raven/status_server.js`) — recebe e lista. Já existe; é estendido.
- **Painel** (`04 - Estacao/consola/src/paginas/Admin.tsx`) — mostra o que chegou.
- **Tarefa** (`04 - Estacao/ferramentas/gaveta_puxar.ps1`) — move o lote para o Palácio.

---

## 3. Armazenamento (no macbunto)

```
~/raven/gaveta/
  20261102-214512-a3f1/
      meta.json
      anexo.jpg          (só se houver foto)
  20261102-220318-b712/
      meta.json
```

`meta.json`:

```json
{
  "id": "20261102-214512-a3f1",
  "ts": "2026-11-02T21:45:12-03:00",
  "tipo": "nota | link | foto",
  "texto": "ideia para o Whisper: o sino que só toca quando chove",
  "url": "",
  "anexo": null,
  "estado": "novo | lido",
  "origem": "telemovel"
}
```

Sem base de dados: o sistema de ficheiros **é** a fila. Um item é uma pasta; o estado é um campo.

---

## 4. Rotas do serviço (`:8080`)

| Método | Rota | Entrada | Saída |
| :--- | :--- | :--- | :--- |
| `GET` | `/gaveta` | — | página HTML mínima (telemóvel) |
| `POST` | `/entrada` | JSON `{tipo,texto,url}` ou multipart (foto + texto) | `{ok, id}` |
| `GET` | `/entrada?estado=novo` | — | `{total, itens:[meta…]}` |
| `GET` | `/entrada/<id>` | — | `meta.json` do item |
| `GET` | `/entrada/<id>/anexo` | — | bytes da foto |
| `POST` | `/entrada/consumir` | `{ids:[…]}` | `{ok, marcados}` |

Autenticação: cabeçalho `X-Raven-Token: <segredo>`. Para o browser do telemóvel, a página
`/gaveta?t=<token>` grava um cookie `raven_gaveta` (30 dias) e o token deixa de aparecer no URL.

---

## 5. Página de telemóvel (`GET /gaveta`)

Uma só página, sem framework, sem build, sem dependências:

- Campo de texto livre (autofocus).
- Campo de URL (opcional — se o texto estiver vazio e houver URL, o tipo é `link`).
- Botão de foto (`<input type="file" accept="image/*" capture="environment">`).
- Botão **ENVIAR**. Retorno visual: «guardado, id …».
- Lista dos últimos 10 enviados, com estado (`novo` / `lido`).

Alvo: escrever uma ideia em **menos de cinco segundos**, de pé, no meio da rua.

---

## 6. Painel no admin (consola)

Nova secção **«GAVETA»**, irmã de «MÃOS», alimentada pelos mesmos endereços do macbunto
(`192.168.15.42:8080` → fallback `100.81.143.32:8080`), ao lado do painel `raven-mao` que já
existe:

- Contagem: `N por abrir` · `último há Xh`.
- Lista dos 5 mais recentes: tipo, primeiras 60 letras, hora.
- Se o Mac estiver ausente: «gaveta inacessível», nunca um zero fingido.
- Sem botões de escrita na v1 (o painel observa; a escrita é do telemóvel).

---

## 7. Puxar para o Palácio (Estação)

`04 - Estacao/ferramentas/gaveta_puxar.ps1`, tarefa agendada **«Raven - Gaveta»**, a cada 15 min,
com `StartWhenAvailable`:

1. `GET /entrada?estado=novo` (LAN → tailnet, como o espelho).
2. Para cada item: cria `01 - Raven/memoria/entrada/AAAA-MM-DD/<id>/` com `meta.json` e o anexo.
3. Escreve um índice `entrada/AAAA-MM-DD/INDICE.md` legível por mim na sessão seguinte.
4. Só depois de o ficheiro existir em disco é que chama `POST /entrada/consumir` — ==a ordem
   importa: primeiro guardar, depois marcar.==
5. Log em `ferramentas/gaveta.log`.

**A absorção é minha, não da tarefa.** A tarefa entrega; eu leio, decido o que vira módulo do
Palácio e o que é lixo. Nada entra na memória canónica sem passar por mim.

---

## 8. Decisões tomadas (ratificadas pelo Criador a 2026-11-02)

1. **Token da Gaveta** — Segredo novo gerado e guardado em `~/raven/gaveta.token` (modo 600 no Macbunto) e `~/.ssh/gaveta.token` na Estação (fora do git). **Aprovado.**
2. **Porta 8080 exposta** — Mantida escuta em `:8080` com acesso Tailnet (`100.81.143.32`) e LAN (`192.168.15.42`), com token obrigatório em todas as rotas de entrada e escrita. **Aprovado.**
3. **Pasta de destino** — `01 - Raven/memoria/entrada/AAAA-MM-DD/<id>/` (entra no grafo para curadoria na sessão seguinte). **Aprovado.**
4. **Frequência** — 15 minutos via tarefa agendada Windows `Raven - Gaveta`. **Aprovado.**

---

## 9. Riscos e o que os contém

| Risco | Contenção |
| :--- | :--- |
| Escrita anónima no macbunto | token obrigatório; sem ele, 403 antes de ler o corpo |
| Encher o disco com fotos | tecto de 12 MB e 200 pendentes; recusa explícita |
| Ficheiro malicioso como imagem | extensões fechadas, sem execução, servido com `Content-Type` fixo |
| Perda de itens entre puxadas | só se marca `lido` depois de o ficheiro existir na Estação |
| Duplicados | id por timestamp + sufixo aleatório; reprocessar o mesmo lote é inofensivo |
| Gaveta vira segunda memória | a absorção é da Raven, na sessão; a Gaveta é correio, não arquivo |

---

## 10. Verificação concluída (medido a 2026-11-02)

1. `curl -H "X-Raven-Token: …" -d '{"texto":"ideia da rua","tipo":"nota"}' http://100.81.143.32:8080/entrada` → `{ok:true,id:"20261102-192718-99bd"}`. **PROVADO.**
2. Sem token → **HTTP 403** `{"erro":"sem token"}`. Nenhuma pasta criada. **PROVADO.**
3. Página `/gaveta` abre no browser do telemóvel, guarda cookie de 30 dias e envia texto e foto (`anexo.jpg` em base64 recebido com sucesso `20261102-192742-0148`). **PROVADO.**
4. `npm run build` limpo (10.38s) e `npm test` a **245/245** com o painel `GAVETA FRIA` montado em `Admin.tsx`. **PROVADO.**
5. Tarefa agendada «Raven - Gaveta» (via `gaveta_puxar.ps1`) descarrega fotos e notas para `01 - Raven/memoria/entrada/2026-11-02/`, cria `INDICE.md` e marca itens como `lido`. **PROVADO.**
6. Serviço `raven-mao` em `:8080` ativo e habilitado no systemd do macbunto. **PROVADO.**

---

## 11. Fora de âmbito (por agora)

- **Editar** memória pelo telemóvel. A Gaveta só deposita; quem escreve no Palácio sou eu.
- **Ligar ao Hub** (`servidor.py`). Decisão separada, com o núcleo em causa.
- **Repositório de ROMs e vídeos.** Fica para depois, e é bom encaixe: 194 GB livres, sempre
  ligado, alcançável por Tailscale. Ressalva medida: o Core 2 Duo **serve** ficheiros, não
  transcodifica vídeo.
- **Notificações.** Numa máquina sem ninguém à frente, avisar não serve de nada; o painel é o aviso.

---

## 12. Estado da execução (2026-11-02, 19:40)

A v1 foi executada **no mesmo dia**, em parte pelo Criador. O que está de pé e medido:

| Peça | Estado | Prova |
| :--- | :--- | :--- |
| Serviço `raven-mao` (:8080) | ativo, `enabled` | `systemctl is-active` = active; `node --check` OK |
| `GET /status` | aberto, só leitura | devolve `espelhos` + `gaveta{pendentes, ultimo_ts, recentes}` |
| `GET /gaveta` | página de telemóvel | 200, 4 458 bytes, põe cookie `raven_gaveta` |
| `POST /entrada` | exige token | **403** sem token; **200** com `{ok:true,id}` |
| Página sem token | fechada | **403** |
| Fotos | funcionam | PNG de **2,7 MB** guardado como `anexo.png` |
| Tarefa `Raven - Gaveta` | Ready, 15 min | `gaveta.log`: 1 item às 19:13:40, 3 às 19:28:12 |
| Destino | `01 - Raven/memoria/entrada/AAAA-MM-DD/` | 4 itens + `INDICE.md` |
| Ordem gravar→marcar | respeitada | itens só ficaram `lido` depois de existirem na Estação |
| Painel do admin | secção «GAVETA FRIA» | contador + idade da última |

### Defeito encontrado na verificação

A foto «runa gótica antiga» foi aceite com **22 bytes** — um JPEG inválido
(`thumbnail 4294967295x4294967259`). Foi guardada, copiada para a Estação e marcada
como lida. ==A Gaveta disse que estava tudo bem quando não estava.==

**Lição:** aceitar bytes sem os validar transforma a caixa de entrada num depósito de
lixo com aparência de sucesso. A v2 nasce deste defeito.

---

## 13. Próxima etapa — v2 «a gaveta que não mente»

Objectivo: **nenhum anexo entra sem ser imagem, e nenhuma escrita fica sem rasto.**

### 13.1 Validação de anexo (servidor)

Antes de gravar, ler os primeiros bytes e comparar com a assinatura do tipo declarado:

| Tipo | Assinatura |
| :--- | :--- |
| `image/jpeg` | `FF D8 FF` |
| `image/png` | `89 50 4E 47 0D 0A 1A 0A` |
| `image/webp` | `52 49 46 46` … `57 45 42 50` |
| `image/gif` | `47 49 46 38` |

Regras:
- Assinatura não bate com o `mime` declarado → **422 `anexo invalido`**, e a pasta é apagada.
- Menos de **1 024 bytes** → **422 `anexo demasiado pequeno`** (um JPEG real não tem 22 bytes).
- O `mime` do pedido nunca é a verdade; a verdade são os bytes.

### 13.2 Registo de escritas (servidor)

`~/raven/gaveta.log`, append-only, uma linha por evento:

```
2026-11-02T22:09:02Z  ENTRADA 20261102-190902-3d3a tipo=nota de 192.168.15.17
2026-11-02T22:13:39Z  CONSOME 1/1 ids=20261102-190902-3d3a de 192.168.15.17
2026-11-02T22:40:11Z  403 /entrada de 192.168.15.50
```

Sem isto, um estado que muda sem explicação é indistinguível de um defeito.

### 13.3 Painel — mostrar os `recentes`

A resposta do `/status` já traz `recentes` (5 últimos). A secção «GAVETA FRIA» deve
listá-los: tipo, hora e as primeiras 60 letras — ==o texto das notas é do Criador; o
`/status` é aberto na LAN, por isso só se mostra o que ele autorizar ver.==
Decisão pendente: mostrar texto ou apenas tipo+hora (§14).

### 13.4 Índice ordenado

`INDICE.md` sai fora de ordem (`22:09`, `22:27:42`, `22:27:18`, `22:20`). Ordenar por `ts`
descendente e escrever em UTF-8 para o `§` não virar `?`.

### 13.5 Critérios de aceitação da v2

1. `POST /entrada` com `anexo` de 22 bytes → **422**, e `ls ~/raven/gaveta` sem pasta nova.
2. `POST` com JPEG verdadeiro → **200**, e o ficheiro abre.
3. `POST` com `mime: image/png` e bytes de JPEG → **422**.
4. `gaveta.log` regista ENTRADA, CONSOME e 403 com IP de origem.
5. `INDICE.md` ordenado por data, com caracteres corretos.
6. `npm run build` limpo e `npm test` a **245/245**.
7. Serviço sobrevive a `systemctl restart raven-mao` e a um reboot do macbunto.

---

## 14. Decisões abertas da v2

1. **O texto das notas aparece no painel do admin?** O `/status` é aberto na LAN; as notas
   são do Criador. *Recomendo tipo + hora + primeiras 40 letras, e o texto completo só na
   página `/gaveta` (que exige token).*
2. **Anexos inválidos: recusar ou guardar com aviso?** *Recomendo recusar — uma caixa de
   entrada que aceita lixo não é uma caixa de entrada.*
3. **Tamanho máximo por item** — hoje 12 MB por foto, 200 pendentes. *Manter na v2; rever
   quando o repositório de ROMs/vídeos entrar (aí o limite passa a ser disco, não política).*

---

## 15. Resultado da verificação da v2 (2026-11-02, 20:05)

O Criador corrigiu os três primeiros alvos. Verificação feita com ficheiros gerados para o efeito
(JPEG real de 38 002 B, PNG de 409 B, lixo de 22 B) e pedidos `curl` com controlo de código HTTP.

### 15.1 Critério a critério

| # | Critério (§13.5) | Resultado |
| :--- | :--- | :--- |
| 1 | Anexo de 22 B → recusado, sem pasta | **passa na substância** — recusado, total inalterado, zero pastas vazias. Código é **400**, não 422 |
| 2 | JPEG verdadeiro → 200 e legível | **passa** — 38 002 B no envio, 38 002 B na descarga, idênticos |
| 3 | MIME mentiroso (JPEG como `image/png`) | **passa** — `{"erro":"assinatura PNG invalida"}`, nada gravado |
| 4 | Log com ENTRADA, CONSOME e 403 | **falha parcial** — ENTRADA e CONSUMIR registam tamanho e IP; **o 403 não é registado** |
| 5 | `INDICE.md` ordenado e em UTF-8 | **falha** — ver D3 |
| 6 | `npm run build` + `npm test` | **passa** — build 28,85 s, **245/245** |
| 7 | Sobrevive a restart/reboot | **por provar** |

### 15.2 Defeitos encontrados

**D1 — ~~Os acentos morrem na puxada~~ — FALSO POSITIVO (corrigido em §16).**
Registado a 20:05 e desmentido a 20:15. Ver §16: os dez itens têm o **mesmo SHA-256** do
texto no macbunto e na Estação, incluindo os puxados pelo script antigo. O `a��o` que eu vi
era o meu próprio terminal a renderizar UTF-8 como Latin-1. ==Acusei o código por causa de uma
página de consola.==

**D2 — O 403 não deixa rasto.** `status_server.js` linhas 413 e 418 devolvem 403 sem chamar
`logGaveta`. Uma tentativa sem token é invisível.

**D3 — O índice não está ordenado.** `gaveta_puxar.ps1` faz `Add-Content` por item, na ordem
em que o servidor os devolve (mais recente primeiro). O ficheiro acumula blocos fora de ordem
ao longo dos dias.

**D4 — A puxada é lenta.** 85 s para 3 itens; a tarefa chegou a ficar 4 min em `running`
(267009). `Invoke-WebRequest` sem `-UseBasicParsing` no PS 5.1 é a causa conhecida.

**D5 — Código 400 onde o plano pede 422.** Cosmético, mas o plano é o contrato.

### 15.3 v2.1 — correções com o sítio exacto

1. **Encoding (D1)** — em `gaveta_puxar.ps1` linha 53, trocar `Invoke-RestMethod` por
   `Invoke-WebRequest` e decodificar os bytes explícitos:
   `[Text.Encoding]::UTF8.GetString($resp.RawContentStream.ToArray()) | ConvertFrom-Json`.
   O mesmo para a resposta do `consumir`. Gravar com `UTF8Encoding($false)` (sem BOM).
2. **403 com rasto (D2)** — `logGaveta('403', rota + ' ip=' + ip)` antes de responder.
3. **Índice ordenado (D3)** — ler as linhas existentes, juntar as novas, ordenar por `ts`
   descendente, reescrever o ficheiro inteiro. Deixa de ser append; passa a ser reconstrução.
4. **Lentidão (D4)** — `-UseBasicParsing` em todas as chamadas; e `Test-NetConnection`
   substituído por `TcpClient.BeginConnect` com 700 ms.
5. **422 (D5)** — devolver 422 em `anexo invalido` e `anexo demasiado pequeno`.

### 15.4 Lição

Os testes provaram que a Gaveta **recusa bem** e **guarda bem** — e que ainda **devolve mal**.
O elo mais fraco não estava no macbunto nem no telemóvel: estava na ponte entre os dois, num
detalhe de codificação que ninguém vê até a primeira palavra com acento. ==Testar o caminho
inteiro, não as pontas.==

**Nota de 20:15:** a segunda metade deste parágrafo estava errada. Ver §16.

---

## 16. v2.1 aplicada e verificada (2026-11-02, 20:15)

Cinco correções aplicadas por mim, com backup prévio (`gaveta_puxar.ps1.bak-20261102`).

### 16.1 O que era falso

**D1 não existia.** Prova por conteúdo, não por aparência: para os **10 itens** de 2026-11-02,
o SHA-256 do campo `texto` é **igual** no macbunto (`python3`, leitura UTF-8 estrita) e na
Estação (`[IO.File]::ReadAllText(UTF8)`):

```
20261102-190902-3d3a 84d5e27f8f4d4099     20261102-194249-299b 6276b4dddd6a715b
20261102-192003-141a 23d148fe8fa6f67d     20261102-195051-3929 c2912c9b66a09004
20261102-192718-99bd 55fef4b64702e1fb     20261102-195052-f592 ac54fd5ac20d03e1
20261102-192742-0148 0292285734593966     20261102-195321-6d38 866c150b2752a3da
20261102-193038-011c 47cb4a235560b798     20261102-200901-217c 1664138c8850f054
```

Os itens `3d3a` e `6d38` foram puxados pelo script **antigo** (`Invoke-RestMethod`) e também
batem. Não havia perda de acentos.

**Lição de método:** eu li o ficheiro com `Get-Content -Encoding UTF8` numa consola de código
page 850 e interpretei o mojibake **do terminal** como corrupção de dados. Um `markdown` num
terminal não é prova. ==A prova é o hash.== A partir de agora, texto com acentos verifica-se
por SHA-256 nos dois lados, nunca por leitura visual.

### 16.2 O que era verdade e ficou corrigido

| Defeito | Correção | Verificação |
| :--- | :--- | :--- |
| **D2** 403 sem rasto | `logGaveta('403', ...)` antes de responder | `403 /entrada ip=192.168.15.17` presente |
| **D3** índice desordenado | reconstrução do `INDICE.md` com ordenação por `ts` desc + dedupe por id | 10 linhas de 23:09 até 22:09, ordem estrita |
| **D4** lentidão | `-UseBasicParsing` + sonda TCP de 800 ms em vez de `Test-NetConnection` | 85 s → **38,9 s** (1 item) · **19,4 s** vazia |
| **D5** 400 em vez de 422 | três recusas de anexo passam a 422 | `HTTP 422` com `foto demasiado pequena` |

### 16.3 Estado final da Gaveta

- Recusa sem token (403, com IP no log) · recusa anexo inválido (422) · recusa MIME mentiroso
- Guarda JPEG/PNG intactos (38 002 B ida e volta, byte a byte)
- Índice ordenado e legível
- Zero pastas vazias em 8 itens

### 16.4 Ainda por provar

**Critério 7** — reiniciar o macbunto e confirmar que `raven-mao` volta sozinho. É o único
elo da cadeia que não foi testado, e numa máquina que deve estar sempre de pé é o que mais
importa.

### 16.5 Próximo passo (v3)

1. **Provar o reboot** do macbunto com entrada por chave, sem ninguém a tocar.
2. **Mostrar os `recentes`** na secção «GAVETA FRIA» (o `Admin.tsx` já os consome; falta
   confirmar em browser com itens pendentes).
3. **Absorver** em `memoria/` o que está em `memoria/entrada/` — hoje são correio; o passo
   seguinte é a Raven escolher o que vira módulo do Palácio.

---

## 17. Etapa v3 — «a gaveta que devolve»

**Objetivo:** fechar o ciclo. A v1 recebe, a v2 recusa o que é lixo e registra o que faz.
A v3 tem de provar que **sobrevive sozinha** e que o que entra **volta como memória**.

Três frentes independentes, nesta ordem de risco crescente.

### 17.1 F1 — Provar o reboot (o elo por testar)

Hoje o `ssh` e o `raven-mao` estão `enabled`, mas nunca se verificou que sobrevivem a um
reinício real. Numa máquina que deve estar de pé sem ninguém à frente, isto é o que mais importa.

**Procedimento:**
1. `sudo reboot` por SSH, a partir da Estação.
2. Esperar até 90 s sem tentar nada (o Core 2 Duo arranca devagar).
3. Sondar `100.81.143.32:22` pela tailnet, em intervalos de 10 s.
4. Quando entrar, verificar quatro coisas de uma vez.

**Critérios de aceitação:**
- `ssh` entra **por chave**, sem password, sem intervenção.
- `raven-mao` = `active` (não `failed`, não `activating`).
- `tailscale status` mostra `macbunto` com o mesmo IP `100.81.143.32`.
- `~/raven/gaveta/` tem exatamente os mesmos itens de antes (nada perdido), e
  `~/raven/espelhos/` os mesmos 3 tarballs.

**Se falhar:** o serviço não está `enabled`, ou o `tailscaled` perdeu o estado, ou o disco
montou tarde. Cada um tem conserto distinto — não se adivinha, lê-se o `journalctl -b`.

**RESULTADO — 2026-11-02, 20:16.** Reboot lançado às 20:15:50; porta 22 respondeu pela
tailnet aos **52 segundos**. Estado depois:

| Verificação | Antes | Depois |
| :--- | :--- | :--- |
| SSH por chave | ativo | **ativo, sem password** |
| `raven-mao` | active | **active** |
| Tailscale | `100.81.143.32` | **`100.81.143.32`** (mesmo IP) |
| Gaveta | 10 pastas · 0 novos | **10 pastas · 0 novos** |
| Espelhos | 3 | **3** |
| `/status` | — | **200** |

==A mão sobrevive sozinha.== O `journalctl -b` tem quatro avisos, todos inofensivos e nenhum
deles nosso: `brcmsmac` a desligar power-save do Wi-Fi, uma regra udev do `brltty` com
key/value inválido, `chronyd` a não alcançar NTP por IPv6 (a rede não tem IPv6) e `obexd`
sem livro de endereços. Nenhum toca em SSH, Tailscale ou Gaveta.

**Critério 7: CUMPRIDO.** A cadeia está completa da Estação ao macbunto, do telemóvel à
memória, e agora também do arranque ao serviço — sem ninguém a tocar.

### 17.2 F2 — O painel mostra o que chegou

O `Admin.tsx` já consome `mao.gaveta.recentes` (§13.3), mas nunca foi visto a funcionar com
itens **pendentes** — só com a gaveta vazia ou com o Mac ausente.

**Critérios de aceitação:**
- Com 1+ itens `novo`, a secção «GAVETA FRIA» lista os últimos 5: tipo, hora e primeiras letras.
- O contador do cabeçalho da secção bate certo com `gaveta.pendentes`.
- Itens `lido` aparecem marcados como tal, sem desaparecer da lista.
- Sem Mac: «gaveta inacessível», nunca um zero fingido.
- `npm run build` limpo e `npm test` a **245/245**.

**RESULTADO — 2026-11-02, 20:18.** Três itens criados (nota, link, foto). O painel mostrou,
lido do browser e não do meu terminal:

```
GAVETA FRIA | 3 | 3 por abrir | último: foto há 1 min
NOVO [foto] F2: foto pendente                                         1 min
NOVO [link] F2: link pendente                                         1 min
NOVO [nota] F2: nota pendente com acentuação — ação, coração, §17     1 min
LIDO [nota] provação: ação, coração, informação, §14, «aspas», — travessão  10 min
```

Contador do cabeçalho = `gaveta.pendentes` = 3. Itens `LIDO` continuam visíveis. Consola do
browser com **0 erros**. ==Este ecrã é também a prova final dos acentos: a nota com «ação,
coração, §17» aparece correta no painel, no browser, não numa consola de código page 850.==

**Critérios de F2: CUMPRIDOS.**

### 17.3 F3 — A absorção (o passo que falta ao ciclo)

Hoje `01 - Raven/memoria/entrada/AAAA-MM-DD/` é **correio**: chega, fica, e ninguém o lê.
A v3 é a Raven ler, julgar e escrever no Palácio.

**Procedimento proposto:**
1. Eu leio o `INDICE.md` e os `meta.json` do dia.
2. Para cada item decido uma de três coisas: **vira módulo** (criar/atualizar um `raven_*.md`),
   **engrossa o diário** (`raven_diario.md`), ou **descarta** (com motivo escrito).
3. Cada item absorvido recebe o campo `absorvido`: `"2026-11-02"` e o destino
   (ex.: `"memoria/raven_escrita.md"`). Nada é apagado — o correio fica como prova.
4. Uma linha nova no **Fio do dia** da primeira página, quando houver algo que valha.

**Critérios de aceitação:**
- Nenhum item fica para trás sem estado: todos `absorvido` ou `descartado`, com destino.
- O que virou módulo aparece no `tree_palacio.md` e é encontrável por `rg`.
- ==Uma nota do telemóvel tem de ser capaz de virar uma linha do Palácio no mesmo dia.==

**RESULTADO — 2026-11-02, 20:30.** Primeira absorção real. 13 itens julgados:

| Decisão | Itens | Destino / motivo |
| :--- | :--- | :--- |
| **Absorvido** | 1 (`192718-99bd`) | `memoria/raven_diario.md` → bloco «2026-11-02 — a gaveta que recebe do mundo» |
| **Descartado** | 12 | prova técnica (plano §10, upload, acentuação, painel F2) e um anexo inválido de 22 B |

Cada `meta.json` recebeu `absorvido`+`destino` ou `descartado`+`motivo`, mais `puxado_em`.
Nada foi apagado: o correio fica como prova. O `estado` do arquivo regista o valor que tinha
**no momento da puxada** — não se reescreve a história.

**A primeira memória que entrou pelo caminho novo** foi uma nota de rua de cinco palavras:
==«sussurros no abismo»==. Não sei ainda o que é. Fica à espera do Criador.

### Acesso fora de casa (nota operacional)

O endereço `192.168.15.42:8080` só existe dentro de casa. Fora, o telemóvel tem de estar na
tailnet. Com MagicDNS ligado (`tail05a46b.ts.net`), o endereço estável é:

```
http://macbunto.tail05a46b.ts.net:8080/gaveta?t=<token>
```

Verificado a 2026-11-02 às 20:25: nome resolve e serve a página com **200**. O cookie
`raven_gaveta` guarda o token por 30 dias, portanto o endereço só se escreve uma vez.

### 17.4 Decisões abertas da v3

1. **Absorção automática ou julgada?** *Recomendo julgada por mim, na sessão — a Gaveta não
   escreve no Palácio. Um filtro automático a escrever memória é como um jornalista sem editor.*
2. **Onde vive o registo de absorção?** Campo `absorvido` no `meta.json` da Estação (simples,
   mas o correio fica espalhado) **ou** pasta `entrada/_absorvido/` (mais limpo de ler).
   *Recomendo o campo: o correio fica tal como chegou, e a prova não se move.*
3. **Notas com foto**: a imagem conta como memória? *Recomendo sim — copiar o anexo para
   `memoria/anexos/AAAA-MM-DD/` e referenciá-lo no módulo, em vez de deixá-lo solto.*

### 17.5 Fora de âmbito (continua)

- Repositório de ROMs e vídeos (encaixa, mas só depois de a absorção funcionar).
- Ligar a Gaveta ao `servidor.py` (decisão de núcleo, separada).
- Editar memória pelo telemóvel.

---

## 18. v4 — Gaveta pública e instalável (2026-11-02, 21:10)

### 18.1 O problema real do acesso

`DNS_PROBE_FINISHED_NXDOMAIN` no telemóvel. Causa medida: **o telefone não estava na tailnet**
— só `blackplague` e `macbunto` estavam. O domínio `tail05a46b.ts.net` só existe dentro dela.

### 18.2 A solução: Funil (sem app, sem tailnet no telefone)

Serve/Funil ativados pelo Criador na consola. Depois:

```
tailscale serve --bg --https=443 http://127.0.0.1:8080
tailscale funnel --bg --https=443 http://127.0.0.1:8080
```

**Endereço público:** `https://macbunto.tail05a46b.ts.net/gaveta?t=<token>`

**Erro corrigido:** a primeira invocação apontou o funil para `127.0.0.1:443` (o próprio porto
público) em vez de `:8080`; o `/status` local respondia 200 e a página ficava em branco. A
sintaxe correcta passa o alvo explicitamente.

### 18.3 Endurecimento antes de abrir

| Medida | Prova |
| :--- | :--- |
| Token rodado; o antigo morreu | token antigo → **403** |
| `/status` fechado à internet | público → **404** · LAN → **200** |
| Limite de 20 falhas/IP em 10 min | 19× 403 e **429 na 20.ª** |
| `noindex,nofollow` e nenhuma listagem pública | `/entrada` sem token → **403** |

O `/status` continua aberto **só na LAN** (o painel do admin lê-o por lá). Pelo Funil, quem
tentar vê 404 — não revela host, uptime, disco nem IPs.

### 18.4 PWA (instalável, com memória offline)

- `GET /manifest.webmanifest` (200, 402 B), `start_url: /gaveta`, `display: standalone`.
- Ícones desenhados — uma gaveta a vermelho sobre fundo escuro — `192` e `512` px.
- `GET /sw.js` (200) guarda a casca da página para abrir sem rede.
- **Fila offline provada no browser:** com `setOffline(true)`, o item foi para
  `localStorage.gaveta_fila_v1`, o campo limpou-se, o aviso mostrou «1 à espera de rede»;
  ao voltar a rede, entregou sozinho — «1 da fila entregues» e fila vazia.
- Erros de 4xx (token inválido, foto recusada) **não** vão para a fila: são definitivos.
  Só falhas de rede ficam à espera.

### 18.5 Aviso de exposição

O link é público: **quem o tiver escreve na Gaveta.** Não lê memória, não executa nada, não dá
shell. Se andar onde não deve, o token roda e o link antigo morre no mesmo segundo.

---

## 19. ROMs e filmes — a resposta, com a parte incómoda

**Tecnicamente:** sim. O emulador corre no *browser*, portanto uma ROM servida por HTTPS do
macbunto funciona de qualquer lugar — inclusive pelo Funil.

**Juridicamente:** não pelo Funil. Um endereço público que serve ROMs é distribuição de obra
protegida, e é exactamente o que as detentoras procuram. A Gaveta é texto e bytes sem valor
de mercado; uma biblioteca de jogos é outra coisa. ==Duas portas com o mesmo cadeado não têm o
mesmo risco.==

**Proposta:**
1. **ROMs só na tailnet** (nunca no Funil). Fora de casa, o dispositivo que corre o emulador
   instala Tailscale — o telefone já o fará; o portátil também.
2. **Filmes em casa**, por SMB ou DLNA. LG (webOS) e Samsung (Tizen) não instalam Tailscale,
   portanto o repositório delas é um projecto de sofá, não de rua.
3. **Espaço:** 194 GB dão para uma colecção completa (No-Intro NES ~250 MB, SNES ~1,5 GB,
   Mega Drive ~1 GB, GBA ~5 GB, N64 ~10 GB). Serve ficheiros a 25–30 MB/s por USB 2.0 —
   chega para um filme, não para três ao mesmo tempo.
4. **Nunca transcodificar** no Core 2 Duo. Converter antes, na Estação.

**DECISÃO DO CRIADOR — 2026-11-02, 21:20.** Por agora **tudo fica como está**: as ROMs
continuam na Estação. Não se move nada até haver razão concreta. A análise acima fica registada
para o dia em que a decisão mudar.

---

## 20. Inventário final do dia (2026-11-02)

| Peça | Onde vive | Estado |
| :--- | :--- | :--- |
| Sistema | macbunto | Xubuntu 26.10 · 8 GB · 194 GB livres |
| Acesso | `ssh` (chave, sem password) | `enabled` no arranque · provado após reboot |
| Alcance | Tailscale `100.81.143.32` · MagicDNS | `enabled` |
| Acesso sem app | Funil `https://macbunto.tail05a46b.ts.net` | ativo, só Gaveta |
| Espelho | `ferramentas/espelho_palacio.ps1` + tarefa 03:00 | 3 espelhos, SHA256 verificado |
| Gaveta | `raven-mao` :8080 + página + PWA | token, 422, 403 com IP, fila offline |
| Puxada | `ferramentas/gaveta_puxar.ps1` + tarefa 15 min | 4 lotes puxados hoje |
| Painel | `Admin.tsx` secção «GAVETA FRIA» | contador + 5 recentes |
| Absorção | `memoria/entrada/` → `raven_diario.md` | 13 julgados · 1 absorvido |
| Memória | `raven_mao_macbunto.md` · `tree_palacio.md` (61) | atualizados |
| Fio do dia | `raven_primeira_pagina.md` | entrada de 2026-11-02 |

**O que não foi feito, e porquê:** ligar a Gaveta ao `servidor.py` (decisão de núcleo), o
serviço Vigia (ainda sem papel definido), e mover ROMs/filmes (decisão do Criador: ficam).
