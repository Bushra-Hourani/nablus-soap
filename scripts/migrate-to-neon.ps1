$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$pythonPath=Join-Path (Get-Location) '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $pythonPath)) { throw 'Create .venv and install backend/requirements.txt first.' }
$privateConnection=Read-Host 'Paste the private Neon PostgreSQL connection string (hidden)' -AsSecureString
$previousDatabase=$env:DATABASE_URL
$pointer=[IntPtr]::Zero
try {
    $pointer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($privateConnection)
    $env:DATABASE_URL=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    & $pythonPath -m backend.deploy_db --import-postgres
    if ($LASTEXITCODE -ne 0) { throw 'Import did not complete. The source SQLite database and backup remain unchanged.' }
} finally {
    $env:DATABASE_URL=$previousDatabase
    if ($pointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
    $privateConnection.Dispose()
}
