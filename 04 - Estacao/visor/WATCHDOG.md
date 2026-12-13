# Watchdog da Estação — observador (R7 da Cão, v1)

Processo separado pequeno que sonda **hub (:8770)**, **Ponte (:8778)** e a porta queimada histórica (**8776**) a cada 10s, por fases (conectar → enviar → receber), e classifica cada falha: `refused`, `timeout_connect`, `timeout_read` (o caso do zumbi: socket vivo, aplicação morta), `reset`, `http_5xx`, `corpo_invalido` (identidade errada ou ausente).

## Modo atual: observador

**Não mata nem reinicia nada.** Autoridade de restart é passo posterior do desenho (escalada com PID validado, backoff e teto) — só depois de uma semana medindo.

O que faz agora:
- Valida a **identidade** de cada resposta (`servico`, `pid`, `porta`, `versao`, `uptime_s`, `contador` crescente). 200 com PID errado conta como falha.
- Regista cada ronda em `logs_watchdog/watchdog.log` (rotação por tamanho, 1 MB × 3) e o estado em `watchdog_estado.json` (escrita atómica).
- Abre **episódio** após 3 falhas seguidas (fora da graça de arranque de 30s): loga `EPISODIO ABERTO` e tenta alertar **uma vez** no canal da Ponte (best-effort, timeout 3s; se a Ponte for a caída, fica só no log). Recuperação fecha o episódio com aviso único.
- Instância única por **mutex nomeado** `Local\RavenWatchdog-<guid>` (GUID guardado no estado; mutex abandonado por morte anterior é assumido e registado).
- A porta 8776 (queimada) é só observada: transições são logadas; quando libertar de vez (classe `refused` estável), fica registado no log.

## Contas

- Hub: `GET /api/atendimento/health`
- Ponte: `GET /muse/health` (8778 corrente; 8776 só sondada)

Filhos (hub/Ponte) são lançados com `python -u` e stdout/stderr redirecionados para `logs/` (`hub.out.log`, `hub.err.log`, `ponte.out.log`, `ponte.err.log`) — quando o watchdog passar a donos dos filhos (passo 3+), ele próprio girará esses logs.

## Operação

Arrancar (manual, sessão atual):
`python -u watchdog.py` na pasta `visor` (janela escondida com redirects para `logs_watchdog/`).

Uma ronda só (diagnóstico):
`python -u watchdog.py --once`

Parar: terminar o processo do watchdog (o mutex liberta-se; se for kill forçado, a próxima instância assume o mutex abandonado e regista).

Arranque automático: **tarefa `RavenWatchdog` registada** (Task Scheduler, trigger no logon, `MultipleInstances=IgnoreNew`, limite PT0S, `pythonw -u watchdog.py` na sessão do utilizador) — passo 6 do desenho da Cão adiantado para o observador, porque um observador parado não mata nada. Desligar: `Unregister-ScheduledTask -TaskName RavenWatchdog`. Autoridade de restart continua passo futuro (semana de observador primeiro).

## Ficheiros

- `watchdog.py` — o observador
- `watchdog_estado.json` — estado vivo (runtime, não versionado)
- `logs_watchdog/watchdog.log(.1–.3)` — log rodado (não versionado)
- `logs/` — stdout/stderr dos filhos hub/ponte (não versionado)
