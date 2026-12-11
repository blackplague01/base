<#
.SYNOPSIS
  Limpa bundles hashed antigos do Atendimento, mantendo as geracoes recentes.

.DESCRIPTION
  O vite.config do atendimento usa emptyOutDir=false (abas abertas referenciam
  chunks com hash antigo), por isso cada build acumula uma geracao nova em
  visor/atendimento_web/assets e nunca apaga as anteriores.

  Este script mantem, por familia (index, Dia, Mesa, Mercurio, Clientes,
  Palco, Sistema, api): os ficheiros referenciados no index.html atual + as
  N geracoes mais recentes por LastWriteTime (padrao 2). O resto e candidato
  a apagar.

  Sem -Aplicar apenas LISTA (dry-run). Com -Aplicar apaga os candidatos.

.EXAMPLE
  powershell -File limpar_bundles_atendimento.ps1            # so mostra
  powershell -File limpar_bundles_atendimento.ps1 -Aplicar   # apaga
#>
[CmdletBinding()]
param(
    [switch]$Aplicar,
    [int]$ManterGeracoes = 2
)

$ErrorActionPreference = 'Stop'
$web = Join-Path $PSScriptRoot '..\visor\atendimento_web'
$assets = Join-Path $web 'assets'
if (-not (Test-Path -LiteralPath $assets)) { throw "pasta nao encontrada: $assets" }

$referenciados = @{}
$indexHtml = Join-Path $web 'index.html'
if (Test-Path -LiteralPath $indexHtml) {
    $html = Get-Content -LiteralPath $indexHtml -Raw
    foreach ($m in [regex]::Matches($html, 'assets/([^"]+)')) { $referenciados[$m.Groups[1].Value] = $true }
}

$hashed = @(Get-ChildItem -LiteralPath $assets -File | Where-Object { $_.Name -match '-[A-Za-z0-9_-]{8}\.(js|css)$' })
$guardar = @{}
foreach ($nome in $referenciados.Keys) { $guardar[$nome] = $true }
$hashed | Group-Object { $_.Name -replace '-[A-Za-z0-9_-]{8}\.', '.' } | ForEach-Object {
    $_.Group | Sort-Object LastWriteTime -Descending | Select-Object -First $ManterGeracoes | ForEach-Object { $guardar[$_.Name] = $true }
}

$candidatos = @($hashed | Where-Object { -not $guardar.ContainsKey($_.Name) })
$totalMB = [math]::Round((($candidatos | Measure-Object Length -Sum).Sum) / 1MB, 2)
Write-Host ("assets hashed: {0} | mantidos: {1} | candidatos a apagar: {2} ({3} MB)" -f $hashed.Count, $guardar.Count, $candidatos.Count, $totalMB)

if ($Aplicar) {
    foreach ($f in $candidatos) { Remove-Item -LiteralPath $f.FullName -Force }
    Write-Host "apagados $($candidatos.Count) bundles antigos ($totalMB MB libertados)."
} else {
    $candidatos | Sort-Object FullName | ForEach-Object { Write-Host "  $($_.Name)  $($_.LastWriteTime)" }
    Write-Host 'dry-run: nada apagado. Para aplicar: -Aplicar'
}
