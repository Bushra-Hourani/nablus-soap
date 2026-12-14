param([string]$Model='qwen3:4b-instruct')
$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
$runtimeRoot=Join-Path $env:LOCALAPPDATA 'NablusSoapAI'
$executable=Join-Path $runtimeRoot 'runtime\ollama.exe'
if (-not (Test-Path -LiteralPath $executable)) {throw 'The local Ollama runtime is missing. Install the official portable runtime in LocalAppData\NablusSoapAI\runtime first.'}
$healthy=$false
try {$tags=Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 2;$healthy=$true} catch {}
if (-not $healthy) {
    $listener=Get-NetTCPConnection -State Listen -LocalPort 11434 -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($listener) {throw 'Port 11434 is already used by another service.'}
    $env:OLLAMA_HOST='127.0.0.1:11434'
    $env:OLLAMA_MODELS=Join-Path $runtimeRoot 'models'
    $env:OLLAMA_NO_CLOUD='1'
    $env:OLLAMA_NUM_PARALLEL='1'
    $env:OLLAMA_MAX_LOADED_MODELS='1'
    $env:OLLAMA_CONTEXT_LENGTH='4096'
    $env:OLLAMA_KEEP_ALIVE='30m'
    # CPU mode avoids CUDA initialization failures on this project's 2GB MX250.
    $env:CUDA_VISIBLE_DEVICES='-1'
    $env:OLLAMA_VULKAN='0'
    New-Item -ItemType Directory -Force -Path (Join-Path $projectRoot '.tools') | Out-Null
    Start-Process -FilePath $executable -ArgumentList @('serve') -WorkingDirectory $runtimeRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $projectRoot '.tools\ollama.log') -RedirectStandardError (Join-Path $projectRoot '.tools\ollama-error.log') | Out-Null
    for($attempt=0;$attempt -lt 25;$attempt++) {
        try {$tags=Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 2;$healthy=$true;break} catch {Start-Sleep -Milliseconds 300}
    }
}
if (-not $healthy) {throw 'Ollama did not start. See .tools/ollama-error.log.'}
if (-not ($tags.models | Where-Object {$_.name -eq $Model -or $_.model -eq $Model})) {throw "Local model $Model is missing. Run scripts/setup-local-ai.ps1 once."}
$loaded=Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/ps' -TimeoutSec 3
if (-not ($loaded.models | Where-Object {$_.name -eq $Model -or $_.model -eq $Model})) {
    Write-Output "Warming local soap model: $Model ..."
    $body=@{model=$Model;prompt='';stream=$false;keep_alive='30m';options=@{num_ctx=4096;num_batch=128}} | ConvertTo-Json -Depth 4
    Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/generate' -Method Post -ContentType 'application/json' -Body $body -TimeoutSec 120 | Out-Null
}
Write-Output "Local soap model ready: $Model on http://127.0.0.1:11434"
