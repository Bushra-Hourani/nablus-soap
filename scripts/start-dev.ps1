param([int]$WebPort=8081,[int]$ApiPort=8000,[switch]$Offline)
$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot
$pythonPath=Join-Path $projectRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $pythonPath)) { throw 'Create the Python environment first: py -m venv .venv, then install backend/requirements.txt.' }
$envPath=Join-Path $projectRoot 'backend\.env'
if (-not (Test-Path -LiteralPath $envPath)) {
    $adminSecret=[guid]::NewGuid().ToString('N')
    $envLines=@("ADMIN_PASSWORD=$adminSecret",'SOAP_CHAT_PROVIDER=ollama','OLLAMA_BASE_URL=http://127.0.0.1:11434','OLLAMA_MODEL=qwen3:4b-instruct','AI_API_KEY=',"ALLOWED_ORIGINS=http://localhost:$WebPort,http://127.0.0.1:$WebPort")
    [System.IO.File]::WriteAllLines($envPath,$envLines,[System.Text.UTF8Encoding]::new($false))
    Write-Host 'Created backend/.env. Your generated admin password is in that local file.'
}
$localChat=Select-String -LiteralPath $envPath -Pattern '^\s*SOAP_CHAT_PROVIDER\s*=\s*ollama\s*$' -Quiet
if ($localChat) {
    $modelLine=Select-String -LiteralPath $envPath -Pattern '^\s*OLLAMA_MODEL\s*=\s*(.+?)\s*$' | Select-Object -First 1
    $localModel=if($modelLine){$modelLine.Matches[0].Groups[1].Value}else{'qwen3:4b-instruct'}
    $env:SOAP_CHAT_PROVIDER='ollama'
    $env:OLLAMA_MODEL=$localModel
    & (Join-Path $PSScriptRoot 'start-local-ai.ps1') -Model $localModel
}
$logDir=Join-Path $projectRoot 'backend\data'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$apiProcess=Start-Process -FilePath $pythonPath -ArgumentList @('-m','uvicorn','backend.main:app','--host','127.0.0.1','--port',"$ApiPort",'--env-file','backend/.env') -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDir 'api.log') -RedirectStandardError (Join-Path $logDir 'api-error.log')
try {
    for($attempt=0;$attempt -lt 30;$attempt++) {
        if($apiProcess.HasExited) { throw 'The API exited. Read backend/data/api-error.log.' }
        try { $health=Invoke-RestMethod -Uri "http://127.0.0.1:$ApiPort/api/health"; if($health.status -eq 'ok'){break} } catch { Start-Sleep -Milliseconds 300 }
    }
    $env:EXPO_PUBLIC_API_URL="http://localhost:$ApiPort"
    $env:EXPO_PUBLIC_SITE_URL="http://localhost:$WebPort"
    Write-Host "Website: http://localhost:$WebPort | API docs: http://localhost:$ApiPort/docs"
    Write-Host 'Admin: use ADMIN_PASSWORD from backend/.env. Soap chat provider is configured in that local file.'
    # Browser QA profiles create rapidly changing paths; disable Metro file watching.
    $env:CI='1'
    if ($Offline) { npm run web -- --port $WebPort --max-workers 1 --offline } else { npm run web -- --port $WebPort --max-workers 1 }
}
finally { if (-not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id -ErrorAction SilentlyContinue } }
