param([ValidateSet('start','alpha','beta','ipad')][string]$Action='start')
$ipad=$Action -eq 'ipad'
$port=if ($ipad) { 58478 } else { 58474 }
$pgPort=if ($ipad) { '58477' } else { '58476' }
if ($ipad) {
    if (!$env:DEV_PHONE_IP -or !$env:DEV_API_IP) { throw 'Set DEV_PHONE_IP and DEV_API_IP to the iPad and computer IPv4 addresses.' }
    foreach ($ip in @($env:DEV_PHONE_IP,$env:DEV_API_IP)) {
        if ([ipaddress]::Parse($ip).AddressFamily -ne 'InterNetwork' -or $ip -eq '0.0.0.0') { throw 'Expected a specific IPv4 address.' }
    }
    if (!$env:DEV_TLS_CERT -or !$env:DEV_TLS_KEY) { throw 'Set DEV_TLS_CERT and DEV_TLS_KEY to approved PEM file paths.' }
    foreach ($item in @($env:DEV_TLS_CERT,$env:DEV_TLS_KEY)) {
        if (![IO.Path]::IsPathRooted($item) -or !(Test-Path -LiteralPath $item -PathType Leaf)) { throw 'Use absolute paths to the certificate and key.' }
    }
}
$ErrorActionPreference='Stop'
$root=Join-Path $env:LOCALAPPDATA 'SmartNoteWebTest'
if ($ipad) { $root=Join-Path $env:LOCALAPPDATA 'SmartNoteIPadTest' }
$api=Join-Path $PSScriptRoot '../apps/api'
$data=Join-Path $root 'pg19'
$bin=Join-Path $env:ProgramFiles 'PostgreSQL/19/bin'

function Get-WebTestSecret([string]$Name) {
    $file=Join-Path $root "$Name.dpapi"
    if (!(Test-Path -LiteralPath $file)) {
        if ($Action -in 'alpha','beta') { throw 'Start the local test API first.' }
        $bytes=New-Object byte[] 32
        $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        $hex=[BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant()
        ConvertTo-SecureString $hex -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $file
    }
    $value=Get-Content -LiteralPath $file | ConvertTo-SecureString
    return [Net.NetworkCredential]::new('', $value).Password
}
function Get-WebTestDigest([string]$Name) {
    $sha=[Security.Cryptography.SHA256]::Create()
    try {
        $bytes=[Text.Encoding]::ASCII.GetBytes((Get-WebTestSecret $Name))
        return [BitConverter]::ToString($sha.ComputeHash($bytes)).Replace('-','').ToLowerInvariant()
    } finally { $sha.Dispose() }
}
if ($Action -in 'alpha','beta') {
    Set-Clipboard -Value (Get-WebTestSecret $Action)
    Write-Host "Copied $Action test code. Paste in Test access code, then clear the clipboard."
    return
}
if ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() |
    Where-Object { $_.Port -eq $port }) {
    if ($ipad) { throw 'Port 58478 is in use.' }
    Write-Host 'Port 58474 is already in use. Skipping duplicate startup. Check http://localhost:58474/api/v1/health/ready'
    return
}
New-Item -ItemType Directory -Path $root -Force | Out-Null
$env:PGPASSWORD=Get-WebTestSecret 'database'
$env:PGHOST='127.0.0.1'
$env:PGPORT=$pgPort
$env:PGUSER='postgres'
$env:PGDATABASE='postgres'
if (!(Test-Path "$data/PG_VERSION")) {
    $pwFile=[IO.Path]::GetTempFileName()
    try {
        Set-Content -LiteralPath $pwFile -Value $env:PGPASSWORD -Encoding ASCII
        & "$bin/initdb.exe" -D $data -U postgres -A scram-sha-256 --pwfile=$pwFile -E UTF8 --locale=C
    } finally { Remove-Item -LiteralPath $pwFile }
    if ($LASTEXITCODE) { throw 'Could not initialize isolated PostgreSQL.' }
}
& "$bin/pg_ctl.exe" -D $data status | Out-Null
if ($LASTEXITCODE) {
    & "$bin/pg_ctl.exe" -D $data -l "$root/postgres.log" -o "-h 127.0.0.1 -p $pgPort" start
    if ($LASTEXITCODE) { throw 'Could not start isolated PostgreSQL.' }
}
$actual=& "$bin/psql.exe" -XAtc 'SHOW data_directory'
if ($LASTEXITCODE -or [IO.Path]::GetFullPath($actual) -ne [IO.Path]::GetFullPath($data)) { throw 'Unexpected database cluster.' }
$appPassword=Get-WebTestSecret 'app-role'
$exists=& "$bin/psql.exe" -XAtc "SELECT 1 FROM pg_roles WHERE rolname='sna_web'"
if ($LASTEXITCODE) { throw 'Role check failed.' }
if (!$exists) {
    "CREATE ROLE sna_web LOGIN PASSWORD '$appPassword'" | & "$bin/psql.exe" -X -v ON_ERROR_STOP=1
    if ($LASTEXITCODE) { throw 'Role creation failed.' }
}
$exists=& "$bin/psql.exe" -XAtc "SELECT 1 FROM pg_database WHERE datname='sna_auth_test'"
if ($LASTEXITCODE) { throw 'Database check failed.' }
if (!$exists) {
    & "$bin/createdb.exe" -O sna_web sna_auth_test
    if ($LASTEXITCODE) { throw 'Database creation failed.' }
}
Remove-Item Env:PGPASSWORD
$env:PGUSER='sna_web'
$env:PGDATABASE='sna_auth_test'
$env:DATABASE_URL="postgresql://sna_web:${appPassword}@127.0.0.1:$pgPort/sna_auth_test"
$env:NODE_ENV='development'
$env:API_HOST='127.0.0.1'
$env:API_PORT='58474'
$env:SMART_NOTE_LOCAL_PG='0'
$env:AUTH_WEB_ORIGIN='http://localhost:8081'
$env:CORS_ORIGINS=$env:AUTH_WEB_ORIGIN
$env:AUTH_ACCESS_SECONDS='900'
$env:AUTH_SIGNING_KEY=Get-WebTestSecret 'signing'
if ($ipad) {
    $env:APPLE_ONLY_TEST='1'
    $env:API_HOST=$env:DEV_API_IP
    $env:API_PORT="$port"
    $env:AUTH_WEB_ORIGIN=' '
    $env:AUTH_TEST_ALPHA_SHA256=' '
    $env:AUTH_TEST_BETA_SHA256=' '
    $env:APPLE_DEVELOPMENT_AUDIENCE='host.exp.Exponent'
} else {
$env:AUTH_TEST_ALPHA_SHA256=Get-WebTestDigest 'alpha'
$env:AUTH_TEST_BETA_SHA256=Get-WebTestDigest 'beta'
$env:APPLE_DEVELOPMENT_AUDIENCE=' '
}
Set-Location $api
& ./node_modules/.bin/prisma.cmd migrate deploy
if ($LASTEXITCODE) { throw 'Test migrations failed.' }
& ./node_modules/.bin/tsc.cmd -p tsconfig.json
if ($LASTEXITCODE) { throw 'API build failed.' }
node dist/server.js
