# ============================================================
#   PROVA E2E DA ESTACAO (Raven)
#
#   Mede o ciclo que o Criador pede: a consola abre, fala com o hub, o registo
#   das conversas aponta para a casa CERTA (RAVEN_HOME) e o fio da conversa viva
#   existe e tem mensagens.
#
#   ==Nao inventa: cada linha e' um pedido HTTP real.== Se algo falhar, diz onde.
#
#   Uso:  powershell -File verificar_e2e.ps1
#   Saida: verificacao_e2e.json (ao lado deste ficheiro)
# ============================================================

$ErrorActionPreference = 'SilentlyContinue'
$Pasta = Split-Path -Parent $MyInvocation.MyCommand.Path
$Saida = Join-Path $Pasta 'verificacao_e2e.json'
$Consola = 'http://127.0.0.1:5173'
$Hub = 'http://127.0.0.1:8770'
$Casa = Split-Path -Parent (Split-Path -Parent $Pasta)

function Ler($url) {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 10
    if ($r.StatusCode -ne 200) { return @{ ok = $false; erro = "HTTP $($r.StatusCode)"; dados = $null } }
    $dados = $null
    try { $dados = ($r.Content | ConvertFrom-Json) } catch { $dados = $null }
    return @{ ok = $true; erro = ''; dados = $dados }
  } catch {
    return @{ ok = $false; erro = $_.Exception.Message; dados = $null }
  }
}

$linhas = [ordered]@{
  ts         = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
  casa       = $Casa
  hub        = (Ler "$Hub/health").ok
  consola    = (Ler "$Consola/").ok
  proxy_api  = (Ler "$Consola/api/sessoes").ok
}

$reg = Ler "$Consola/api/sessoes"
if ($reg.ok -and $reg.dados) {
  $linhas.registo  = $true
  $linhas.viva     = [string]$reg.dados.viva
  $linhas.sessoes  = @($reg.dados.sessoes).Count
  $viva = @($reg.dados.sessoes) | Where-Object { $_.id -eq $reg.dados.viva } | Select-Object -First 1
  $linhas.viva_pasta = if ($viva) { [string]$viva.pasta } else { '' }
  # ==A CASA CERTA:== a conversa viva tem de morar em RAVEN_HOME, nao na pasta antiga.
  $linhas.viva_na_casa = (($linhas.viva_pasta -replace '/', '\') -ieq $Casa)
  if ($linhas.viva) {
    $fio = Ler "$Consola/api/sessao/$($linhas.viva)/fio"
    $linhas.fio_ok = [bool]($fio.ok -and $fio.dados -and $fio.dados.disponivel)
    $linhas.fio_mensagens = if ($linhas.fio_ok) { @($fio.dados.mensagens).Count } else { 0 }
  } else {
    $linhas.fio_ok = $false
    $linhas.fio_mensagens = 0
  }
} else {
  $linhas.registo = $false
  $linhas.viva = ''
  $linhas.sessoes = 0
  $linhas.viva_pasta = ''
  $linhas.viva_na_casa = $false
  $linhas.fio_ok = $false
  $linhas.fio_mensagens = 0
}

# O diagnostico do plugin (se o fio falhou, a razao esta' escrita).
$diag = Join-Path $Pasta 'diagnostico_fio.json'
$linhas.diagnostico_fio = if (Test-Path -LiteralPath $diag) { Get-Content -LiteralPath $diag -Raw } else { '' }

$linhas.ok = [bool](
  $linhas.hub -and $linhas.consola -and $linhas.proxy_api -and $linhas.registo -and
  $linhas.viva_na_casa -and $linhas.fio_ok -and ($linhas.fio_mensagens -gt 0)
)

$linhas | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $Saida -Encoding UTF8
Write-Host ("E2E: {0} | viva={1} | casa={2} | fio={3} msgs={4}" -f `
  $(if ($linhas.ok) { 'OK' } else { 'FALHOU' }), $linhas.viva, $linhas.viva_na_casa, $linhas.fio_ok, $linhas.fio_mensagens)
