# Espelho noturno do Palacio de Memorias para o macbunto (192.168.15.42).
# Fecha um tar dos modulos vivos, empurra por SSH, verifica o SHA256 dos dois
# lados e so entao apaga o temporario local. Poda espelhos com mais de 30 dias.

$ErrorActionPreference = 'Stop'

$Chave    = Join-Path $env:USERPROFILE '.ssh\raven_node_ed25519'
# Casa primeiro (mais depressa), tailnet depois (funciona de qualquer lugar).
$Alvos    = @('192.168.15.42', '100.81.143.32')
$Origem   = 'C:\Users\marcu\Raven'
$Pastas   = @('01 - Raven', '02 - ArtOfBlackPlague', '05 - Raven-Addon')
$Remoto   = '~/raven/espelhos'
$Dias     = 30
$Log      = Join-Path $PSScriptRoot 'espelho.log'

function Escrever($texto) {
    $linha = "[{0}] {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $texto
    Write-Output $linha
    Add-Content -Path $Log -Value $linha -Encoding UTF8
}

try {
    $Ip = $null
    foreach ($alvo in $Alvos) {
        if (Test-NetConnection -ComputerName $alvo -Port 22 -InformationLevel Quiet -WarningAction SilentlyContinue) {
            $Ip = $alvo
            break
        }
    }
    if (-not $Ip) {
        Escrever 'macbunto inacessivel (nem casa nem tailnet) - espelho adiado'
        exit 1
    }
    $Maquina = "desktop@$Ip"
    Escrever "alvo: $Ip"

    $stamp = Get-Date -Format 'yyyy-MM-dd_HHmm'
    $tmp   = Join-Path $env:TEMP "palacio_$stamp.tar.gz"
    $nome  = Split-Path $tmp -Leaf

    Remove-Item $tmp -ErrorAction SilentlyContinue
    $args = @('-czf', $tmp, '-C', $Origem) + $Pastas
    & tar @args
    if ($LASTEXITCODE -ne 0) { throw "tar falhou (codigo $LASTEXITCODE)" }

    $hashLocal = (Get-FileHash $tmp -Algorithm SHA256).Hash.ToLower()
    $tamanho   = [math]::Round((Get-Item $tmp).Length / 1MB, 2)

    & ssh -i $Chave -o BatchMode=yes -o ConnectTimeout=15 $Maquina "mkdir -p $Remoto"
    if ($LASTEXITCODE -ne 0) { throw 'nao consegui preparar a pasta remota' }

    & scp -i $Chave -o BatchMode=yes $tmp "${Maquina}:$Remoto/"
    if ($LASTEXITCODE -ne 0) { throw 'scp falhou' }

    $hashRemoto = (& ssh -i $Chave -o BatchMode=yes $Maquina "sha256sum $Remoto/$nome | cut -d' ' -f1").Trim()

    if ($hashRemoto -ne $hashLocal) {
        throw "hash diferente (local $hashLocal / remoto $hashRemoto)"
    }

    Remove-Item $tmp -Force
    Escrever "espelho OK  $nome  ${tamanho}MB  sha256=$($hashLocal.Substring(0,16))..."

    & ssh -i $Chave -o BatchMode=yes $Maquina "find $Remoto -name 'palacio_*.tar.gz' -mtime +$Dias -delete"
    $restantes = (& ssh -i $Chave -o BatchMode=yes $Maquina "ls -1 $Remoto | wc -l").Trim()
    Escrever "espelhos guardados: $restantes (poda a $Dias dias)"

    # Refresh da copia de LEITURA publicada no macbunto (docs) - [2026-12-08]
    # Extrai para docs.novo, retira o privado do Marcus, e so entao troca por mv.
    # Best-effort: se falhar, o espelho continua OK e o erro fica no log.
    try {
        $privados = @(
            'backups', 'memoria/entrada',
            'memoria/criador.md', 'memoria/raven_diario.md',
            'memoria/raven_primeira_pagina.md', 'memoria/raven_sabedoria_intimidade.md',
            'memoria/raven_fio_sexo_fps_estudio.md', 'memoria/raven_diario_de_elias.md',
            'memoria/sigilos_de_spare.md', 'memoria/marcus_trajetoria_academica_fap_salgado.md'
        ) -join ' '
        $cmd = "rm -rf ~/raven/docs.novo && mkdir -p ~/raven/docs.novo && " +
               "tar -xzf $Remoto/$nome -C ~/raven/docs.novo --strip-components=1 '01 - Raven' && " +
               "cd ~/raven/docs.novo && rm -rf $privados && cd ~ && " +
               "rm -rf ~/raven/docs.velho && mv ~/raven/docs ~/raven/docs.velho && " +
               "mv ~/raven/docs.novo ~/raven/docs && rm -rf ~/raven/docs.velho && " +
               "find ~/raven/docs -name '*.md' | wc -l"
        $docsInfo = (& ssh -i $Chave -o BatchMode=yes $Maquina $cmd).Trim()
        Escrever "docs publicados no macbunto: $docsInfo ficheiros .md"
    }
    catch {
        Escrever "AVISO: copia docs nao atualizada ($($_.Exception.Message))"
    }
}
catch {
    Escrever "ERRO: $($_.Exception.Message)"
    exit 1
}
