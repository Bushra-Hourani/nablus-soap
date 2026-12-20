param([int]$DebugPort=0,[string]$ProjectRoot='',[int]$WebPort=0,[switch]$NoBrowser)
# Open the active project's current Expo source, not an older dist export.
$ErrorActionPreference='Stop'
$appWorkspace=Split-Path -Parent $PSScriptRoot
$appConfigPath=Join-Path $appWorkspace '.tools\active-project.json'
$appConfig=if(Test-Path -LiteralPath $appConfigPath){Get-Content -LiteralPath $appConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json}else{$null}
if(-not $ProjectRoot){$ProjectRoot=if($appConfig -and $appConfig.projectRoot){$appConfig.projectRoot}else{$appWorkspace}}
$ProjectRoot=(Resolve-Path -LiteralPath $ProjectRoot -ErrorAction Stop).Path.TrimEnd('\')
if(-not (Test-Path -LiteralPath (Join-Path $ProjectRoot 'package.json'))){throw 'The active project has no package.json. Update .tools/active-project.json.'}
if(-not $WebPort){$WebPort=if($appConfig -and $appConfig.webPort){[int]$appConfig.webPort}else{8081}}
if($WebPort -lt 1024 -or $WebPort -gt 65525){throw 'Choose a web port between 1024 and 65525.'}

# The private admin requires its API even when Expo itself is already running.
$appLogDirectory=Join-Path $appWorkspace 'artifacts'
New-Item -ItemType Directory -Force -Path $appLogDirectory | Out-Null
$appApiPort=8000
$appApiServer=$null
for($appApiAttempt=0;$appApiAttempt -lt 10;$appApiAttempt++){
 $appApiConnection=Get-NetTCPConnection -State Listen -LocalPort $appApiPort -ErrorAction SilentlyContinue | Select-Object -First 1
 if(-not $appApiConnection){break}
 $appApiOwner=Get-CimInstance Win32_Process -Filter "ProcessId=$($appApiConnection.OwningProcess)"
 if($appApiOwner.CommandLine -like '*start-local-api.py*' -and $appApiOwner.CommandLine.IndexOf($ProjectRoot,[StringComparison]::OrdinalIgnoreCase) -ge 0){$appApiServer=$appApiOwner;break}
 $appApiPort++
}
if($appApiAttempt -eq 10){throw 'No local API port was available.'}
if(-not $appApiServer){
 $appPython=Join-Path $ProjectRoot '.venv\Scripts\python.exe'
 if(-not (Test-Path -LiteralPath $appPython) -and $appConfig -and $appConfig.pythonPath){$appPython=$appConfig.pythonPath}
 if(-not (Test-Path -LiteralPath $appPython)){$appPython=Join-Path $appWorkspace '.venv\Scripts\python.exe'}
 if(-not (Test-Path -LiteralPath $appPython)){throw 'Install the Python backend dependencies in .venv before running the complete app.'}
 $appApiRunner=Join-Path $PSScriptRoot 'start-local-api.py'
 $appApiArguments=@(('"'+$appApiRunner+'"'),('"'+$ProjectRoot+'"'),"$appApiPort")
 if($appConfig -and $appConfig.seedDatabasePath){$appApiArguments+=('"'+$appConfig.seedDatabasePath+'"')}
 $appApiServer=Start-Process -FilePath $appPython -ArgumentList $appApiArguments -WorkingDirectory $ProjectRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $appLogDirectory "local-api-$appApiPort.log") -RedirectStandardError (Join-Path $appLogDirectory "local-api-$appApiPort-error.log")
}
$appApiUrl="http://localhost:$appApiPort"
$appApiReady=$false
for($appApiWait=0;$appApiWait -lt 100;$appApiWait++){
 try{$appApiHealth=Invoke-RestMethod -Uri ("http://127.0.0.1:$appApiPort/api/health") -TimeoutSec 2;if($appApiHealth.status -eq 'ok'){$appApiReady=$true;break}}catch{}
 Start-Sleep -Milliseconds 400
}
if(-not $appApiReady){throw "Local admin API did not start. Check artifacts/local-api-$appApiPort-error.log."}
$appPublicEnv=Join-Path $ProjectRoot '.env.local'
$appPublicText=if(Test-Path -LiteralPath $appPublicEnv){[IO.File]::ReadAllText($appPublicEnv)}else{''}
$appPublicSetting="EXPO_PUBLIC_API_URL=$appApiUrl"
if($appPublicText -match '(?m)^EXPO_PUBLIC_API_URL=.*$'){$appUpdatedPublic=[regex]::Replace($appPublicText,'(?m)^EXPO_PUBLIC_API_URL=.*$',$appPublicSetting)}else{$appUpdatedPublic=$appPublicText.TrimEnd()+[Environment]::NewLine+$appPublicSetting+[Environment]::NewLine}
if($appUpdatedPublic -ne $appPublicText){[IO.File]::WriteAllText($appPublicEnv,$appUpdatedPublic,[Text.UTF8Encoding]::new($false))}
Write-Output "Local admin API: $appApiUrl (SQLite)"

# A healthy server on a port is not enough: it must belong to the active project.
$appServer=$null
for($appPortAttempt=0;$appPortAttempt -lt 10;$appPortAttempt++){
 $appConnection=Get-NetTCPConnection -State Listen -LocalPort $WebPort -ErrorAction SilentlyContinue | Select-Object -First 1
 if(-not $appConnection){break}
 $appOwner=Get-CimInstance Win32_Process -Filter "ProcessId=$($appConnection.OwningProcess)" -ErrorAction Stop
 $appOwnsProject=$appOwner.Name -eq 'node.exe' -and $appOwner.CommandLine -and $appOwner.CommandLine.IndexOf($ProjectRoot,[StringComparison]::OrdinalIgnoreCase) -ge 0
 $appIsExpo=$appOwner.CommandLine -match 'expo[\\/]+bin[\\/]+cli|start-web-preview\.cjs'
 if($appOwnsProject -and $appIsExpo){$appServer=$appOwner;break}
 Write-Output "Port $WebPort belongs to another process; checking the next port."
 $WebPort++
}
if($appPortAttempt -eq 10){throw 'No suitable Expo port was found. Existing servers were left running.'}
$appPreviewUrl="http://localhost:$WebPort/"
$appLogDirectory=Join-Path $appWorkspace 'artifacts'
New-Item -ItemType Directory -Force -Path $appLogDirectory | Out-Null
if(-not $appServer){
 $appExpoCli=Join-Path $ProjectRoot 'node_modules\expo\bin\cli'
 if(-not (Test-Path -LiteralPath $appExpoCli)){throw "Run npm install in the active project first: $ProjectRoot"}
 $appNode=(Get-Command node -ErrorAction Stop).Source
 $appRunner=Join-Path $PSScriptRoot 'start-web-preview.cjs'
 $appServer=Start-Process -FilePath $appNode -ArgumentList @(('"'+$appRunner+'"'),('"'+$ProjectRoot+'"'),"$WebPort") -WorkingDirectory $ProjectRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $appLogDirectory "expo-$WebPort.log") -RedirectStandardError (Join-Path $appLogDirectory "expo-$WebPort-error.log")
}
$appReady=$false
for($appAttempt=0;$appAttempt -lt 100;$appAttempt++){
 try{
  $appStatus=Invoke-WebRequest -Uri ($appPreviewUrl+'status') -UseBasicParsing -TimeoutSec 2
  $appStatusText=if($appStatus.Content -is [byte[]]){[Text.Encoding]::UTF8.GetString($appStatus.Content)}else{[string]$appStatus.Content}
  if($appStatusText -match 'packager-status:running'){$appReady=$true;break}
 }catch{}
 Start-Sleep -Milliseconds 500
}
if(-not $appReady){throw "Expo did not become ready. Check artifacts/expo-$WebPort-error.log."}
New-Item -ItemType Directory -Force -Path (Join-Path $appWorkspace '.tools') | Out-Null
@{projectRoot=$ProjectRoot;url=$appPreviewUrl;webPort=$WebPort;apiUrl=$appApiUrl;apiPid=if($appApiServer.ProcessId){$appApiServer.ProcessId}else{$appApiServer.Id};serverPid=if($appServer.ProcessId){$appServer.ProcessId}else{$appServer.Id};mode='expo-source'} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $appWorkspace '.tools\active-web-runtime.json') -Encoding UTF8
Write-Output "Active project: $ProjectRoot"
Write-Output "Current Expo source: $appPreviewUrl"
if($NoBrowser){return}
$appBrowserPaths=@('C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','C:\Program Files\Microsoft\Edge\Application\msedge.exe','C:\Program Files\Google\Chrome\Application\chrome.exe')
$appBrowser=$appBrowserPaths | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $appBrowser) { throw 'Microsoft Edge or Google Chrome is required for the local preview.' }
$appPreviewProfile=Join-Path $appWorkspace '.browser-local-presentation-audio'
$appBrowserArguments=@('--new-window','--no-first-run','--autoplay-policy=no-user-gesture-required','--disable-features=CalculateNativeWinOcclusion',('--user-data-dir="'+$appPreviewProfile+'"'),$appPreviewUrl)
if ($DebugPort -gt 0) { $appBrowserArguments+=@('--remote-debugging-address=127.0.0.1',"--remote-debugging-port=$DebugPort") }
Start-Process -FilePath $appBrowser -ArgumentList $appBrowserArguments -WindowStyle Normal
Write-Output 'The active project is open in the external browser, with live updates from its source files.'
