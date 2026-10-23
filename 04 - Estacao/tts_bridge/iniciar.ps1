# Sobe o servidor TTS local (Piper).
# Uso: .\iniciar.ps1            (porta padrao 8123)
#      .\iniciar.ps1 -Port 9000
param([int]$Port = 8123)

$root = $PSScriptRoot
$py = Join-Path $root ".venv\Scripts\python.exe"

if (-not (Test-Path -LiteralPath $py)) {
    Write-Error "Venvi nao encontrado. Rode a instalacao primeiro."
    exit 1
}

& $py (Join-Path $root "tts_server.py") --port $Port
