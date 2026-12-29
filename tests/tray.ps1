# Load the verified standalone release against a new profile without starting a second tray.
param([Parameter(Mandatory=$true)][string]$ReleaseDir,
      [Parameter(Mandatory=$true)][string]$WorkDir)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security,System.Net.Http,System.Windows.Forms
$exe = Join-Path $ReleaseDir 'BatteryTray.exe'
if ((Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash -ne '790735b46d160e78a19fc52d67f216076b98cc114ed9a38a262e3481f2b99f78') {
    throw 'Unexpected BatteryTray v0.6.0 binary'
}
New-Item -Path $WorkDir -ItemType Directory | Out-Null
$assembly = [Reflection.Assembly]::Load([IO.File]::ReadAllBytes($exe))
$profile = $assembly.GetType('Profile',$true)
$initial = $profile::Load($WorkDir,$WorkDir)
if ($initial.Token -or $initial.Query() -notmatch 'inverter_battery') { throw 'Unexpected default profile' }
Copy-Item -LiteralPath (Join-Path $ReleaseDir 'settings.example.ini') -Destination (Join-Path $WorkDir 'settings.ini')
$p = $profile::Load($WorkDir,$WorkDir)
if ($p.Query() -ne $initial.Query()) { throw 'Release settings differ from defaults' }
if ($env:FIXTURE_URL) {
    if ($env:FIXTURE_URL -notmatch '^http://127[.]0[.]0[.]1:[0-9]+$') { throw 'Only a loopback test server is accepted' }
    $p.Server = $env:FIXTURE_URL
    $p.Token = $env:FIXTURE_TOKEN
    $client = $p.Client()
    try {
        $body = [Net.Http.StringContent]::new($p.Query(),[Text.Encoding]::UTF8,'application/json')
        $res = $client.PostAsync($p.Server + '/api/template',$body).GetAwaiter().GetResult()
        if (!$res.IsSuccessStatusCode) { throw 'Test request failed' }
        $readings = $res.Content.ReadAsStringAsync().GetAwaiter().GetResult().Trim()
    } finally { $client.Dispose() }
} else {
    $readings = 'on|76|12.34|61|-3800|On since 16:25'
}
$profile::CheckReadings($readings)
$parts = $readings.Split('|')
if ($parts.Length -ne 6 -or $parts[0] -ne 'on' -or $parts[1] -ne '76' -or $parts[3] -ne '61') {
    throw 'Unexpected readings'
}
$format = $assembly.GetType('TrayApp',$true).GetMethod('FormatTip',[Reflection.BindingFlags]'Static,NonPublic')
$params = [object[]]::new(4)
$params[0] = $parts
$params[1] = $parts[0]
$params[2] = [int]$parts[1]
$params[3] = [DateTime]::UtcNow
$tip = $format.Invoke($null,$params)
if ($tip -notmatch '76%' -or $tip -notmatch '3.8 kW') { throw 'Unexpected tooltip' }
Write-Host 'PASS clean BatteryTray profile, release defaults, readings and tooltip'
