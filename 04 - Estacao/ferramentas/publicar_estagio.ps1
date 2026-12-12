<#
.SYNOPSIS
    Publica uma micro-aplicação / build do Sandbox diretamente para a Forja do Macbunto.
.DESCRIPTION
    Transfere o bundle estático para ~/raven/apps/<app-id>/ e atualiza o catalogo.json.
.EXAMPLE
    .\publicar_estagio.ps1 -AppId "combate-sandbox" -Nome "Simulador de Combate" -OrigemPath ".\apps\combate-sandbox"
#>
param(
    [Parameter(Mandatory = $true)]
    [string]$AppId,

    [Parameter(Mandatory = $false)]
    [string]$Nome = "",

    [Parameter(Mandatory = $false)]
    [string]$Descricao = "",

    [Parameter(Mandatory = $false)]
    [ValidateSet("sandbox", "testado", "consagrado")]
    [string]$Status = "sandbox",

    [Parameter(Mandatory = $false)]
    [string]$Icone = "[APP]",

    [Parameter(Mandatory = $false)]
    [string[]]$Tags = @("Sandbox", "Raven"),

    [Parameter(Mandatory = $true)]
    [string]$OrigemPath,

    [Parameter(Mandatory = $false)]
    [string]$MacbuntoHost = "192.168.15.42",

    [Parameter(Mandatory = $false)]
    [string]$ChaveSsh = "$env:USERPROFILE\.ssh\raven_node_ed25519"
)

$ErrorActionPreference = "Stop"

Write-Host "─── PUBLICAR ESTÁGIO: A FORJA DO MACBUNTO ───" -ForegroundColor Cyan

if (-not (Test-Path $OrigemPath)) {
    Write-Error "Pasta de origem não encontrada: $OrigemPath"
    exit 1
}

$idSanitizado = ($AppId.ToLower() -replace '[^a-z0-9_-]', '-')

if (-not $Nome) {
    $Nome = $idSanitizado
}

Write-Host "App ID: $idSanitizado"
Write-Host "Nome:   $Nome"
Write-Host "Status: $Status"
Write-Host "Destino: desktop@$($MacbuntoHost):~/raven/apps/$idSanitizado/"

# 1. Garantir pasta remota no Macbunto
Write-Host "→ A criar diretoria remota..." -ForegroundColor Yellow
& ssh.exe -n -i $ChaveSsh -o BatchMode=yes "desktop@$MacbuntoHost" "mkdir -p ~/raven/apps/$idSanitizado"

# 2. Copiar ficheiros via SCP
Write-Host "→ A transferir ficheiros da build via SCP..." -ForegroundColor Yellow
$origemGlob = Join-Path $OrigemPath "*"
& scp.exe -i $ChaveSsh -r "$origemGlob" "desktop@${MacbuntoHost}:/home/desktop/raven/apps/$idSanitizado/"

if ($LASTEXITCODE -ne 0) {
    Write-Error "Falha ao copiar ficheiros via SCP (ExitCode: $LASTEXITCODE)"
    exit 1
}

# 3. Atualizar o catalogo.json remoto via Node.js
Write-Host "→ A registar aplicação no catálogo do Hub..." -ForegroundColor Yellow

$tagsJson = (ConvertTo-Json -InputObject @($Tags) -Compress)

$scriptNode = @"
const fs = require('fs');
const path = require('path');
const catPath = '/home/desktop/raven/apps/catalogo.json';
let cat = { atualizado_em: new Date().toISOString(), apps: [] };
try {
  if (fs.existsSync(catPath)) cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
} catch (e) {}

const novo = {
  id: '$idSanitizado',
  nome: '$Nome',
  descricao: '$Descricao',
  versao: '1.0.0',
  status: '$Status',
  icone: '$Icone',
  autor: 'Raven (Forja Autónomo)',
  criado_em: new Date().toISOString(),
  rota: '/apps/$idSanitizado/',
  tags: $tagsJson
};

const idx = cat.apps.findIndex(a => a.id === '$idSanitizado');
if (idx >= 0) {
  cat.apps[idx] = Object.assign({}, cat.apps[idx], novo);
} else {
  cat.apps.unshift(novo);
}
cat.atualizado_em = new Date().toISOString();
fs.writeFileSync(catPath, JSON.stringify(cat, null, 2), { mode: 0o644 });
console.log('OK: ' + novo.id);
"@

$scriptNode | & ssh.exe -i $ChaveSsh -o BatchMode=yes "desktop@$MacbuntoHost" "node -"

Write-Host "✓ APLICAÇÃO PUBLICADA COM SUCESSO!" -ForegroundColor Green
Write-Host "URL Direta:  http://${MacbuntoHost}:8080/apps/$idSanitizado/" -ForegroundColor Cyan
Write-Host "Hub Mobile:  http://${MacbuntoHost}:8080/gaveta" -ForegroundColor Cyan
