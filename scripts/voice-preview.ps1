param([ValidateSet('start','code')][string]$Action='start',[string]$Computer,[string]$IPad)
$ErrorActionPreference='Stop'
$root=Join-Path $env:LOCALAPPDATA 'SmartNoteVoicePreview'
$file=Join-Path $root 'pairing.dpapi'
if ($Action -eq 'code') {
    $secure=Get-Content -LiteralPath $file | ConvertTo-SecureString
    $code=[Net.NetworkCredential]::new('', $secure).Password
    Add-Type -AssemblyName System.Windows.Forms
    $groups=$code -replace '(.{4})(?=.)','$1 '
    [void][Windows.Forms.MessageBox]::Show($groups,'Expo Go voice pairing - keep private')
    return
}
if (!$Computer -or !$IPad) {throw 'Provide -Computer and -IPad IPv4 addresses.'}
if ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | Where-Object Port -eq 58479) {throw 'Preview port already in use.'}
$base=Split-Path $PSScriptRoot
$worker=Join-Path $base 'services/speech-engine'
$env:SPEECH_HOST='127.0.0.1'
$env:SPEECH_PORT='8001'
$env:ENABLE_PREVIEW_TTS='1'
$env:SPEECH_SERVICE_URL='http://127.0.0.1:8001'
if (!([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | Where-Object Port -eq 8001)) {
    Start-Process -WindowStyle Hidden -WorkingDirectory $worker -FilePath "$worker/.venv/Scripts/python.exe" -ArgumentList '-m','app.main'
}
$ready=$false
for($i=0;$i -lt 45;$i++){
    try { $ready=(Invoke-RestMethod 'http://127.0.0.1:8001/health/ready' -TimeoutSec 3).ready } catch {}
    if ($ready) { break }
    Start-Sleep -Seconds 1
}
if (!$ready) {throw 'Speech engine unavailable.'}
New-Item -ItemType Directory -Path $root -Force | Out-Null
$random=[Security.Cryptography.RandomNumberGenerator]::Create()
$bytes=New-Object byte[] 16
try { $random.GetBytes($bytes) } finally { $random.Dispose() }
$env:VOICE_PREVIEW_KEY=[BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant()
ConvertTo-SecureString $env:VOICE_PREVIEW_KEY -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $file
$env:DEV_PHONE_IP=$IPad
$env:DEV_API_IP=$Computer
$env:NODE_ENV='development'
Set-Location (Join-Path $base 'apps/api')
Write-Host 'Voice preview runs for up to eight hours. Use pnpm.cmd voice:code on this PC to view the pairing code.'
node scripts/preview-voice.cjs
