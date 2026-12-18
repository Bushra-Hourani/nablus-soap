param([int]$DebugPort=0)
# Dedicated, visible local presentation browser. Personal browser settings are untouched.
# This launch option permits audible autoplay for this local presentation profile;
# ordinary visitors still follow their own browser's autoplay policy.
$ErrorActionPreference='Stop'
$appPreviewUrl='http://127.0.0.1:8109/'
$appPreviewResponse=Invoke-WebRequest -Uri $appPreviewUrl -UseBasicParsing -TimeoutSec 8
if ($appPreviewResponse.StatusCode -ne 200) { throw 'Local preview is unavailable.' }
$appWorkspace=Split-Path -Parent $PSScriptRoot
$appBrowserPaths=@('C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','C:\Program Files\Microsoft\Edge\Application\msedge.exe','C:\Program Files\Google\Chrome\Application\chrome.exe')
$appBrowser=$appBrowserPaths | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $appBrowser) { throw 'Microsoft Edge or Google Chrome is required for the local presentation.' }
$appPreviewProfile=Join-Path $appWorkspace '.browser-local-presentation-audio'
$appBrowserArguments=@('--new-window','--no-first-run','--autoplay-policy=no-user-gesture-required','--disable-features=CalculateNativeWinOcclusion',('--user-data-dir="'+$appPreviewProfile+'"'),$appPreviewUrl)
if ($DebugPort -gt 0) { $appBrowserArguments+=@('--remote-debugging-address=127.0.0.1',"--remote-debugging-port=$DebugPort") }
Start-Process -FilePath $appBrowser -ArgumentList $appBrowserArguments -WindowStyle Normal
Write-Output 'Local presentation opened in the desktop browser with audible autoplay enabled for its dedicated profile.'
