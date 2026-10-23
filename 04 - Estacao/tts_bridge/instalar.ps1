# Instala o ambiente TTS isolado dentro desta propria pasta.
# Backends: Kokoro (ONNX, voz feminina pt-BR) + Piper (fallback) + SAPI (Windows).
# Simetrico ao desinstalar.ps1: apagar a pasta remove 100% do que este script cria.
#
# Uso: .\instalar.ps1
#      .\instalar.ps1 -Voices pt_BR-faber-medium
#      .\instalar.ps1 -SemKokoro        (pula os ~340 MB do modelo Kokoro)

param(
    [string[]]$Voices = @("pt_BR-faber-medium", "pt_BR-edresson-low"),
    [switch]$SemKokoro
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$venv = Join-Path $root ".venv"
$py = Join-Path $venv "Scripts\python.exe"
$models = Join-Path $root "models"
$kokoroBase = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0"

Write-Host "[1/5] Criando venv isolado em $venv"
python -m venv $venv

Write-Host "[2/5] Instalando piper-tts (sem tocar no Python global)"
& $py -m pip install --upgrade pip -q
& $py -m pip install piper-tts

if (-not $SemKokoro) {
    Write-Host "[3/5] Instalando Kokoro (ONNX, sem PyTorch) + espeak-ng portatil"
    & $py -m pip install kokoro-onnx espeakng-loader soundfile
} else {
    Write-Host "[3/5] Kokoro ignorado (-SemKokoro)"
}

Write-Host "[4/5] Baixando vozes Piper em $models"
New-Item -ItemType Directory -Path $models -Force | Out-Null
& $py -m piper.download_voices --download-dir $models @Voices

if (-not $SemKokoro) {
    Write-Host "[5/5] Baixando modelo Kokoro (~340 MB) em $models"
    foreach ($f in @("kokoro-v1.0.onnx", "voices-v1.0.bin")) {
        $dest = Join-Path $models $f
        if (-not (Test-Path -LiteralPath $dest)) {
            curl.exe -L --fail --show-error -o $dest "$kokoroBase/$f"
        } else {
            Write-Host "  $f ja existe"
        }
    }
} else {
    Write-Host "[5/5] Modelo Kokoro ignorado"
}

Write-Host "[verificacao]"
& $py -c "import piper, onnxruntime; print('  piper-tts OK')"
if (-not $SemKokoro) {
    & $py -c "import kokoro_onnx, espeakng_loader, soundfile; print('  kokoro-onnx OK')"
    & $py -c "import sys; sys.path.insert(0, r'$root'); import tts_server as t; print('  vozes ativas:', list(t.VOICES))"
}

Write-Host ""
Write-Host "Pronto. Para subir o servidor:"
Write-Host "  .\iniciar.ps1"
Write-Host "Para remover tudo:"
Write-Host "  .\desinstalar.ps1"
