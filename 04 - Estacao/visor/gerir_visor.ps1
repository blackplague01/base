# ============================================================
#   GERIR A ESTACAO DA RAVEN - o mordomo exterior
#
#   O problema: cada arranque do `servidor.py` cria um processo novo. No
#   Windows, dois processos conseguem ligar-se AMBOS a 127.0.0.1:8770
#   (SO_REUSEADDR), e o browser fala com um ao acaso - uns com codigo velho,
#   outros com o novo. Foi isso que fez o nervo responder 400.
#
#   Este gestor identifica TODOS os servidores da estacao (pelo command line:
#   `servidor.py` = o HUB, `tts_server.py` = a VOZ) e deixa-te ver / parar /
#   arrancar UM so limpo. A voz tambem e' vigiada: a estacao sobe inteira, e o
#   `Reboot Mordomo` ja nao te deixa muda.
#
#   Regra: antes de arrancar, mata os antigos. Nunca dois.
#
#   DOIS MODOS:
#     - interativo (sem -Acao): o menu, como sempre.
#     - de uma vez (-Acao listar|parar|arrancar|reiniciar): a consola chama-o
#       pelo hub. E' lancado DESTACADO, por isso sobrevive a morte do hub que o
#       pediu - e' assim que "a consola nunca se mata a si mesma".
# ============================================================

param(
  [ValidateSet('', 'listar', 'parar', 'arrancar', 'reiniciar', 'voz', 'muse',
               'reiniciar_agente', 'parar_agente')]
  [string]$Acao = '',
  # A LAN: sobe o hub em 0.0.0.0 (alcancavel pelos outros nos). Decisao explicita
  # do Criador — por omissao o hub fica privado (127.0.0.1). ==A leitura pode ser
  # aberta na LAN; a escrita so' com o token.==
  [switch]$Lan
)

$ErrorActionPreference = 'SilentlyContinue'
$Pasta = Split-Path -Parent $MyInvocation.MyCommand.Path
$Porta = 8770

# A VOZ vive na propria Estacao (<RAVEN_HOME>/04 - Estacao/tts_bridge), com fallback
# para o caminho antigo no abismo caso necessario.
$EstacaoDir = Split-Path -Parent $Pasta
$RavenHome = Split-Path -Parent $EstacaoDir
$AbismoRoot = if ($env:ABISMO_HOME) { $env:ABISMO_HOME } else { Join-Path $HOME 'Documents\abismo' }
$PastaVoz = Join-Path $EstacaoDir 'tts_bridge'
$PastaConsola = Join-Path $EstacaoDir 'consola'
# Voz emancipada em 04 - Estacao\tts_bridge
$PortaVoz = 8123
$PortaConsola = 5173
$PortaMuse = 8776
$PastaAtendimento = Join-Path $Pasta 'atendimento'

function Get-PontesMuse {
  Get-CimInstance Win32_Process -Filter "Name = 'python.exe' OR Name = 'pythonw.exe'" |
    Where-Object { $_.CommandLine -match 'ponte_muse' }
}

function Show-PonteMuse {
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$PortaMuse/muse/health" -UseBasicParsing -TimeoutSec 2
    Write-Host ('  muse: viva (porta {0} -> Tailscale Funnel /muse)' -f $PortaMuse) -ForegroundColor Yellow
  } catch {
    Write-Host '  muse: (parada)' -ForegroundColor DarkGray
  }
}

function Stop-PonteMuse {
  $m = @(Get-PontesMuse)
  if ($m.Count -eq 0) { return }
  foreach ($p in $m) {
    Stop-Process -Id $p.ProcessId -Force
    Write-Host ('  parei ponte_muse pid ' + $p.ProcessId)
  }
  Start-Sleep -Seconds 1
}

function Start-PonteMuse {
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$PortaMuse/muse/health" -UseBasicParsing -TimeoutSec 2
    Write-Host '  ponte_muse ja responde - mantida.' -ForegroundColor DarkGray
    return
  } catch { }
  Stop-PonteMuse
  $scriptMuse = Join-Path $PastaAtendimento 'ponte_muse.py'
  if (-not (Test-Path -LiteralPath $scriptMuse)) { return }
  $pyExe = Get-Python
  $cmdLine = "`"$pyExe`" -m atendimento.ponte_muse --porta $PortaMuse"
  Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
    CommandLine = $cmdLine
    CurrentDirectory = $Pasta
  } | Out-Null
  Start-Sleep -Seconds 2
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$PortaMuse/muse/health" -UseBasicParsing -TimeoutSec 4
    Write-Host ('  ponte_muse arrancou - health: ' + $r.StatusCode) -ForegroundColor Green
  } catch {
    Write-Host '  ponte_muse arrancou mas o health nao respondeu.' -ForegroundColor Red
  }
}

function Start-Consola {
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$PortaConsola/" -UseBasicParsing -TimeoutSec 2
    Write-Host '  consola ja responde - mantida.' -ForegroundColor DarkGray
    return
  } catch { }
  if (Test-Path -LiteralPath (Join-Path $PastaConsola 'package.json')) {
    Start-Process -FilePath 'cmd.exe' -ArgumentList @('/k', 'npm run dev') -WorkingDirectory $PastaConsola -WindowStyle Minimized
    Write-Host '  consola (5173) a arrancar em segundo plano...' -ForegroundColor Green
  }
}

function Get-Hubs {
  Get-CimInstance Win32_Process -Filter "Name = 'python.exe' OR Name = 'pythonw.exe'" |
    Where-Object { $_.CommandLine -match 'servidor\.py' }
}

function Get-Vozes {
  Get-CimInstance Win32_Process -Filter "Name = 'python.exe' OR Name = 'pythonw.exe'" |
    Where-Object { $_.CommandLine -match 'tts_server\.py' }
}

function Show-Voz {
  # A voz conta-se pela SAUDE, nao pelos processos: o python do venv deixa um
  # launcher + o interprete real (dois PID, uma so voz).
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$PortaVoz/health" -UseBasicParsing -TimeoutSec 2
    $j = $r.Content | ConvertFrom-Json
    Write-Host ('  voz : viva (porta {0}, padrao {1}/{2})' -f $PortaVoz, $j.default, $j.backend_default) -ForegroundColor Yellow
  } catch {
    Write-Host '  voz : (morta - a boca fala, mas sem som)' -ForegroundColor DarkGray
  }
}

function Show-Servidores {
  $h = @(Get-Hubs)
  if ($h.Count -eq 0) {
    Write-Host '  hub : (nenhum a correr)' -ForegroundColor DarkGray
  } else {
    foreach ($p in $h) {
      $quando = ''
      if ($p.CreationDate) { $quando = $p.CreationDate.ToString('HH:mm:ss') }
      Write-Host ('  hub : pid {0}   desde {1}' -f $p.ProcessId, $quando) -ForegroundColor Yellow
    }
  }
  Show-Voz
  Show-PonteMuse
}

function Stop-Hubs {
  $h = @(Get-Hubs)
  if ($h.Count -eq 0) { Write-Host '  hub : nada para parar.'; return }
  foreach ($p in $h) {
    Stop-Process -Id $p.ProcessId -Force
    Write-Host ('  parei hub pid ' + $p.ProcessId)
  }
  Start-Sleep -Seconds 2
}

function Stop-Voz {
  $v = @(Get-Vozes)
  if ($v.Count -eq 0) { return }
  foreach ($p in $v) {
    Stop-Process -Id $p.ProcessId -Force
    Write-Host ('  parei voz pid ' + $p.ProcessId)
  }
  Start-Sleep -Seconds 1
}

function Stop-Tudo {
  Stop-Hubs
  Stop-Voz
  Stop-PonteMuse
}

function Get-Python {
  # `python` pode resolver para o alias da Microsoft Store (WindowsApps), que
  # re-executa o interprete real — deixando DOIS processos por servidor (o
  # mordomo via-os como "duplicados"). Preferimos sempre o interprete a serio.
  $cmd = Get-Command python -All -ErrorAction SilentlyContinue |
    Where-Object { $_.Source -and ($_.Source -notlike '*WindowsApps*') } |
    Select-Object -First 1
  if ($cmd) { return $cmd.Source }
  return 'python'
}

function Start-Hub {
  param([switch]$Abrir)
  # ==O HUB DECIDE-SE PELA SAUDE==: se ja responde, mantem-se. Sem isto, um
  # `arrancar` subia um SEGUNDO hub - e dois hubs a partilhar 8770 (SO_REUSEADDR)
  # e' precisamente o mal que este mordomo existe para evitar.
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$Porta/health" -UseBasicParsing -TimeoutSec 2
    Write-Host '  hub ja responde - mantido.' -ForegroundColor DarkGray
    return
  } catch { }
  $argumentos = @('servidor.py', '--porta', "$Porta")
  if ($Abrir) { $argumentos += '--abrir' }
  if ($Lan) { $argumentos += '--host'; $argumentos += '0.0.0.0' }
  $pyExe = Get-Python
  $argStr = ($argumentos -join ' ')
  $si = New-CimInstance -ClassName Win32_ProcessStartup -Property @{ ShowWindow = [uint16]0 } -ClientOnly
  Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
    CommandLine = "`"$pyExe`" $argStr"
    CurrentDirectory = $Pasta
    ProcessStartupInformation = $si
  } | Out-Null
  Start-Sleep -Seconds 3
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$Porta/health" -UseBasicParsing -TimeoutSec 5
    Write-Host ('  hub arrancou - health: ' + $r.StatusCode) -ForegroundColor Green
  } catch {
    Write-Host '  hub arrancou mas o health nao respondeu (verifica o Python).' -ForegroundColor Red
  }
}

function Start-Voz {
  # ==A VOZ DECIDE-SE PELA SAUDE, nao pelo processo.== Havia aqui um processo
  # preso (tts_server vivo mas sem servir 8123) que fazia isto dizer «ja a correr
  # - mantida» para sempre: a boca ficava sem som e ninguem dava por isso. Se a
  # saude responde, mantem-se (nao se recarregam ~300 MB do Kokoro a toa); se
  # nao responde, mata-se o preso e sobe-se um limpo.
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$PortaVoz/health" -UseBasicParsing -TimeoutSec 2
    Write-Host '  voz ja responde - mantida.' -ForegroundColor DarkGray
    return
  } catch { }
  # Ha processos mas sem saude: pode estar a CARREGAR (o Kokoro leva dezenas de
  # segundos). ==Da-se-lhe tempo antes de o matar - nunca se mata o que ainda
  # cresce.== So se ele nunca acordar e' que se substitui.
  if (@(Get-Vozes).Count -gt 0) {
    for ($i = 0; $i -lt 45; $i++) {
      Start-Sleep -Seconds 2
      try {
        $r = Invoke-WebRequest -Uri "http://127.0.0.1:$PortaVoz/health" -UseBasicParsing -TimeoutSec 3
        Write-Host '  voz carregou - viva.' -ForegroundColor Green
        return
      } catch { }
    }
    Write-Host '  voz sem saude ao fim de 90s - a substituir a presa.' -ForegroundColor Yellow
  }
  Stop-Voz
  $py = Join-Path $PastaVoz '.venv\Scripts\python.exe'
  if (-not (Test-Path -LiteralPath $py)) {
    Write-Host '  voz sem venv - rode 04 - Estacao\tts_bridge\instalar.ps1 (a boca fala, mas sem som).' -ForegroundColor Red
    return
  }
  $si = New-CimInstance -ClassName Win32_ProcessStartup -Property @{ ShowWindow = [uint16]0 } -ClientOnly
  Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
    CommandLine = "`"$py`" tts_server.py --port $PortaVoz"
    CurrentDirectory = $PastaVoz
    ProcessStartupInformation = $si
  } | Out-Null
  Write-Host '  voz a arrancar (pre-aquecendo o Kokoro)...' -ForegroundColor DarkGray
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Seconds 2
    try {
      $r = Invoke-WebRequest -Uri "http://127.0.0.1:$PortaVoz/health" -UseBasicParsing -TimeoutSec 3
      Write-Host ('  voz pronta - health: ' + $r.StatusCode) -ForegroundColor Green
      return
    } catch { }
  }
  Write-Host '  voz ainda a carregar (fica em segundo plano).' -ForegroundColor Yellow
}

# ── O AGENTE (opencode) — a VOZ que carrega o plugin ────────────────────────
# O plugin `.opencode\plugin\visor_raven.ts` so' carrega no ARRANQUE do opencode.
# Mexer no plugin exige, por isso, reiniciar o AGENTE — e a consola pede-o aqui,
# em vez de o Criador o fazer a mao. ==O mordomo e' o unico que mata processos;
# a consola so' pede.== O agente nasce minimizado, como nos launchers.
function Get-Agentes {
  # ==SO' OS DESTA CASA:== um agente aberto noutro produto (abismo/addon) nao se
  # mata por causa da consola da Raven. A casa vai no `CommandLine` (Start-Agente
  # passa-a sempre), por isso o filtro e' o caminho, nao o nome.
  $casa = [regex]::Escape($RavenHome)
  Get-CimInstance Win32_Process -Filter "Name = 'opencode.exe'" |
    Where-Object { $_.CommandLine -match '--agent' -and $_.CommandLine -match $casa }
}

function Stop-Agentes {
  $a = @(Get-Agentes)
  if ($a.Count -eq 0) {
    Write-Host '  agente : (nao estava a correr)' -ForegroundColor DarkGray
    return
  }
  foreach ($p in $a) {
    Write-Host ('  parei agente pid {0}' -f $p.ProcessId) -ForegroundColor DarkGray
    Stop-Process -Id $p.ProcessId -Force
  }
}

function Start-Agente {
  # ==`--dir` E' EXPLICITO:== o projecto do agente e' RAVEN_HOME. Sem isto, o TUI
  # podia retomar a ultima conversa e abrir o projecto ANTIGO — e a consola lia o
  # fio de uma sessao que ja' nao existe ("falas 0" ao lado de um agente vivo).
  Start-Process -FilePath 'cmd.exe' -ArgumentList @('/k', "opencode `"$RavenHome`" --agent raven") -WorkingDirectory $RavenHome -WindowStyle Minimized
  Write-Host '  agente (opencode) a arrancar em RAVEN_HOME, minimizado.' -ForegroundColor Green
}

# -- Modo de uma vez (a consola chama) --------------------------------------
if ($Acao) {
  switch ($Acao) {
    'listar'           { Show-Servidores; Write-Host ('  agente : {0} a correr' -f @(Get-Agentes).Count) -ForegroundColor DarkGray }
    'parar'            { Stop-Tudo }
    'arrancar'         { Start-Consola; Start-Hub; Start-Voz; Start-PonteMuse }
    'reiniciar'        { Start-Consola; Stop-Hubs; Stop-PonteMuse; Start-Hub; Start-Voz; Start-PonteMuse }
    'voz'              { Start-Voz }
    'muse'             { Stop-PonteMuse; Start-PonteMuse }
    'parar_agente'     { Stop-Agentes }
    'reiniciar_agente' { Stop-Agentes; Start-Sleep -Milliseconds 800; Start-Agente }
  }
  exit 0
}

# -- Modo interativo (o menu de sempre) -------------------------------------
while ($true) {
  Clear-Host
  Write-Host '==========================================================' -ForegroundColor Cyan
  Write-Host '   GERIR A ESTACAO DA RAVEN' -ForegroundColor Cyan
  Write-Host '==========================================================' -ForegroundColor Cyan
  Write-Host ''
  Write-Host '  Servidores a correr:' -ForegroundColor White
  Show-Servidores
  Write-Host ''
  Write-Host '   [1] Arrancar limpo  (mata os hubs antigos, abre UM + garante a voz)'
  Write-Host '   [2] Parar todos     (hub + voz)'
  Write-Host '   [3] Reiniciar'
  Write-Host '   [4] Sair'
  Write-Host ''
  $op = Read-Host '  Escolhe'

  switch ($op) {
    '1' { Stop-Hubs; Start-Hub -Abrir; Start-Voz; Read-Host '  Enter para continuar' | Out-Null }
    '2' { Stop-Tudo; Read-Host '  Enter para continuar' | Out-Null }
    '3' { Stop-Hubs; Start-Hub -Abrir; Start-Voz; Read-Host '  Enter para continuar' | Out-Null }
    '4' { break }
  }
  if ($op -eq '4') { break }
}
