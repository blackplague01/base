param(
    [switch]$Force
)

# Remove COMPLETAMENTE o ambiente TTS isolado.
# Nao toca em Python global, PATH, registro do Windows nem cache do usuario.

$root = $PSScriptRoot

if (-not (Test-Path -LiteralPath $root)) {
    Write-Host "Pasta ja inexistente: $root"
    exit 0
}

$items = Get-ChildItem -LiteralPath $root -Force -ErrorAction SilentlyContinue
$sizeMB = [math]::Round(($items | Where-Object { -not $_.PSIsContainer } | Measure-Object Length -Sum).Sum / 1MB, 1)
$folders = ($items | Where-Object { $_.PSIsContainer } | Select-Object -ExpandProperty Name) -join ", "

Write-Host "Pasta  : $root"
Write-Host "Conteudo: $($items.Count) itens ($folders)"
Write-Host "Espaco : ~$sizeMB MB (em arquivos) + venv/modelos"

if (-not $Force) {
    $reply = Read-Host "Confirmar remocao total? (s/N)"
    if ($reply -notmatch '^[sS]$') {
        Write-Host "Cancelado."
        exit 0
    }
}

Write-Host "Removendo..."

# Verificacao opcional do cliente Godot (nao removemos arquivos do projeto).
$client = Join-Path (Split-Path -Parent (Split-Path -Parent $root)) "addons\raven_copilot\subsystems\VoiceBankSubsystem.gd"

# Como a pasta contem o proprio script em execucao, delegamos a remocao a um
# processo destacado para nao travar em arquivos abertos.
Start-Process -WindowStyle Hidden -FilePath "cmd.exe" `
    -ArgumentList "/c timeout /t 2 /nobreak >nul & rmdir /s /q `"$root`""

Write-Host ""
Write-Host "OK. A pasta sera removida em instantes."
Write-Host "Se voce alterou scripts do Godot, reverta com: git checkout -- addons/raven_copilot"
Write-Host "Observacao: o cache do HuggingFace NAO foi usado (modelos ficaram em models\)."
