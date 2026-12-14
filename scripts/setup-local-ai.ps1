param([string]$Model='qwen3:4b-instruct')
$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
$executable=Join-Path $env:LOCALAPPDATA 'NablusSoapAI\runtime\ollama.exe'
if (-not (Test-Path -LiteralPath $executable)) {
    & (Join-Path $projectRoot '.venv\Scripts\python.exe') (Join-Path $PSScriptRoot 'install-local-runtime.py')
    if ($LASTEXITCODE -ne 0) {throw 'Local runtime download failed.'}
}
& (Join-Path $PSScriptRoot 'start-local-ai.ps1') -Model $Model
$env:OLLAMA_HOST='127.0.0.1:11434'
& $executable pull $Model
if ($LASTEXITCODE -ne 0) {throw 'Local model download failed.'}
