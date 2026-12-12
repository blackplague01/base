# gaveta_puxar.ps1 - Puxa itens novos da Gaveta Fria do macbunto para a memoria da Raven.
# Executado periodicamente pela tarefa agendada "Raven - Gaveta" (a cada 15 min).
# Append-only: nada e apagado. A ordem e estrita: primeiro guardar em disco, depois marcar lido.
#
# v2.1 (2026-11-02):
#   D1 - o Invoke-RestMethod do PS 5.1 ignora o charset e decodifica Latin-1. Os bytes
#        passam a ser lidos explicitamente como UTF-8. ==Sem isto, "acao" chega "a??o".==
#   D3 - o INDICE.md e reconstruido e ordenado por ts descendente, sem duplicados.
#   D4 - -UseBasicParsing em todas as chamadas e sonda TCP de 800 ms em vez de Test-NetConnection.

$ErrorActionPreference = 'Stop'

$TokenFicheiro = Join-Path $env:USERPROFILE '.ssh\gaveta.token'
if (-not (Test-Path $TokenFicheiro)) {
    $TokenFicheiro = Join-Path $PSScriptRoot 'gaveta.token'
}

$Alvos  = @('192.168.15.42:8080', '100.81.143.32:8080')
$Base   = 'C:\Users\marcu\Raven'
$DestinoBase = Join-Path $Base '01 - Raven\memoria\entrada'
$Log    = Join-Path $PSScriptRoot 'gaveta.log'

$UTF8 = New-Object System.Text.UTF8Encoding($false)

function Escrever($texto) {
    $linha = "[{0}] {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $texto
    Write-Output $linha
    Add-Content -Path $Log -Value $linha -Encoding UTF8
}

function PortaAberta([string]$ip, [int]$porta) {
    $c = New-Object System.Net.Sockets.TcpClient
    try {
        $r = $c.BeginConnect($ip, $porta, $null, $null)
        if ($r.AsyncWaitHandle.WaitOne(800) -and $c.Connected) { return $true }
        return $false
    } catch {
        return $false
    } finally {
        $c.Close()
    }
}

# Lê o corpo como UTF-8 de verdade. Devolve o objecto JSON ja' descodificado.
function LerJson($resposta) {
    $bytes = $resposta.RawContentStream.ToArray()
    return ([Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json)
}

if (-not (Test-Path $TokenFicheiro)) {
    Escrever 'ERRO: ficheiro gaveta.token nao encontrado em ~/.ssh nem no diretorio local.'
    exit 1
}

$Token = (Get-Content $TokenFicheiro -Raw).Trim()
if (-not $Token) {
    Escrever 'ERRO: gaveta.token esta vazio.'
    exit 1
}

$HostAtivo = $null
foreach ($alvo in $Alvos) {
    $partes = $alvo.Split(':')
    if (PortaAberta $partes[0] ([int]$partes[1])) {
        $HostAtivo = $alvo
        break
    }
}

if (-not $HostAtivo) {
    # Silencioso se estiver offline da rede, apenas sai
    exit 0
}

try {
    $headers = @{ 'X-Raven-Token' = $Token }
    $urlLista = "http://$HostAtivo/entrada?estado=novo"
    $resp = LerJson (Invoke-WebRequest -Uri $urlLista -Headers $headers -TimeoutSec 15 -Method Get -UseBasicParsing)

    if (-not $resp -or -not $resp.itens -or $resp.itens.Count -eq 0) {
        # Nada novo a puxar
        exit 0
    }

    $itens = $resp.itens
    $puxados = @()
    $porDia = @{}

    foreach ($item in $itens) {
        $id = $item.id
        if (-not $id -or -not ($id -match '^[0-9]{8}-[0-9]{6}-[0-9a-f]{4}$')) {
            continue
        }

        # Data extraida do ID (YYYYMMDD)
        $ano = $id.Substring(0, 4)
        $mes = $id.Substring(4, 2)
        $dia = $id.Substring(6, 2)
        $pastaDia = "$ano-$mes-$dia"

        $dirItem = Join-Path $DestinoBase (Join-Path $pastaDia $id)
        if (-not (Test-Path $dirItem)) {
            New-Item -ItemType Directory -Path $dirItem -Force | Out-Null
        }

        # Guardar meta.json (UTF-8 sem BOM)
        $caminhoMeta = Join-Path $dirItem 'meta.json'
        [IO.File]::WriteAllText($caminhoMeta, ($item | ConvertTo-Json -Depth 5), $UTF8)

        # Se houver anexo, descarregar bytes diretamente
        if ($item.anexo) {
            $urlAnexo = "http://$HostAtivo/entrada/$id/anexo"
            $caminhoAnexo = Join-Path $dirItem $item.anexo
            Invoke-WebRequest -Uri $urlAnexo -Headers $headers -OutFile $caminhoAnexo -TimeoutSec 60 -UseBasicParsing
        }

        $textoLimpo = ($item.texto -replace '[\r\n]+', ' ').Trim()
        $linhaIndice = "- **[{0}]** `{1}` ({2}) : {3}" -f $item.ts, $id, $item.tipo, $textoLimpo

        if ($item.url) {
            $linhaIndice = $linhaIndice + " - " + $item.url
        }
        if ($item.anexo) {
            $linhaIndice = $linhaIndice + " - [anexo: " + $item.anexo + "]"
        }

        if (-not $porDia.ContainsKey($pastaDia)) {
            $porDia[$pastaDia] = New-Object System.Collections.ArrayList
        }
        [void]$porDia[$pastaDia].Add($linhaIndice)

        $puxados += $id
    }

    # O INDICE.md e reconstruido: existentes + novos, ordenados por ts descendente,
    # sem duplicados (uma puxada repetida nao escreve a mesma linha duas vezes).
    foreach ($diaPasta in $porDia.Keys) {
        $caminhoIndice = Join-Path (Join-Path $DestinoBase $diaPasta) 'INDICE.md'
        $existentes = @()
        if (Test-Path $caminhoIndice) {
            $existentes = Get-Content $caminhoIndice -Encoding UTF8 | Where-Object { $_ -match '^- \*\*\[' }
        }

        $todas = @($existentes) + @($porDia[$diaPasta])
        $ordenadas = $todas | Sort-Object -Property @{
            Expression = { if ($_ -match '\[([^\]]+)\]') { $Matches[1] } else { '' } }
        } -Descending

        $vistas = @{}
        $final = New-Object System.Collections.ArrayList
        foreach ($linha in $ordenadas) {
            $chave = $linha
            if ($linha -match '`([0-9]{8}-[0-9]{6}-[0-9a-f]{4})`') { $chave = $Matches[1] }
            if (-not $vistas.ContainsKey($chave)) {
                $vistas[$chave] = $true
                [void]$final.Add($linha)
            }
        }

        $cabecalho = "# Entrada da Gaveta - $diaPasta" + "`r`n`r`n> Itens puxados da Gaveta Fria do macbunto." + "`r`n`r`n"
        $textoFinal = $cabecalho + ($final -join "`r`n") + "`r`n"
        [IO.File]::WriteAllText($caminhoIndice, $textoFinal, $UTF8)
    }

    # SO DEPOIS de todos salvos em disco: marcar como lidos no macbunto
    if ($puxados.Count -gt 0) {
        $urlConsumir = "http://$HostAtivo/entrada/consumir"
        $corpoConsumir = @{ ids = $puxados } | ConvertTo-Json
        $respConsumir = LerJson (Invoke-WebRequest -Uri $urlConsumir -Headers $headers -Method Post -Body $corpoConsumir -ContentType 'application/json; charset=utf-8' -TimeoutSec 15 -UseBasicParsing)

        $msg = "Puxados {0} item(ns) da gaveta: {1} (marcados: {2})" -f $puxados.Count, ($puxados -join ', '), $respConsumir.marcados
        Escrever $msg
    }
}
catch {
    Escrever ("ERRO ao puxar gaveta: " + $_.Exception.Message)
    exit 1
}
