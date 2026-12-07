$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$repo = "C:\dsync\android\patched-maven"
$cache = Join-Path $env:USERPROFILE ".gradle\caches\modules-2\files-2.1"
if (Test-Path $repo) { Remove-Item $repo -Recurse -Force }
New-Item -ItemType Directory -Force -Path $repo | Out-Null

function Strip-BarColors([string]$xml) {
    return [regex]::Replace(
        $xml,
        '<item name="android:(statusBarColor|navigationBarColor|navigationBarDividerColor)">[\s\S]*?</item>\s*',
        ""
    )
}

function Write-PatchedAar([string]$source, [string]$dest, [bool]$stripXml) {
    $removed = 0
    $inputZip = [System.IO.Compression.ZipFile]::OpenRead($source)
    $outputZip = [System.IO.Compression.ZipFile]::Open($dest, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($entry in $inputZip.Entries) {
            $created = $outputZip.CreateEntry($entry.FullName, [System.IO.Compression.CompressionLevel]::Optimal)
            if ($entry.Length -eq 0 -and $entry.FullName.EndsWith("/")) { continue }
            $sourceStream = $entry.Open()
            $targetStream = $created.Open()
            try {
                if ($stripXml -and $entry.FullName.StartsWith("res/") -and $entry.FullName.EndsWith(".xml")) {
                    $memory = New-Object System.IO.MemoryStream
                    $sourceStream.CopyTo($memory)
                    $sourceStream.Close()
                    $sourceStream = $null
                    $text = [System.Text.Encoding]::UTF8.GetString($memory.ToArray())
                    $next = Strip-BarColors $text
                    $removed += ([regex]::Matches($text, 'android:(statusBarColor|navigationBarColor|navigationBarDividerColor)')).Count
                    $removed -= ([regex]::Matches($next, 'android:(statusBarColor|navigationBarColor|navigationBarDividerColor)')).Count
                    $bytes = [System.Text.Encoding]::UTF8.GetBytes($next)
                    $targetStream.Write($bytes, 0, $bytes.Length)
                } else {
                    $sourceStream.CopyTo($targetStream)
                }
            } finally {
                if ($sourceStream) { $sourceStream.Dispose() }
                $targetStream.Dispose()
            }
        }
    } finally {
        $outputZip.Dispose()
        $inputZip.Dispose()
    }
    Write-Output ("stripped $removed attrs -> " + (Split-Path $dest -Leaf))
}

function Write-AarPom([string]$url, [string]$dest) {
    $temp = Join-Path $env:TEMP ("pom-" + [guid]::NewGuid().ToString() + ".xml")
    & curl.exe -fsSL $url -o $temp
    if ($LASTEXITCODE -ne 0) { throw "Could not download $url" }
    $pom = [System.Text.Encoding]::UTF8.GetString([System.IO.File]::ReadAllBytes($temp))
    Remove-Item $temp
    $pom = $pom -replace "<packaging>pom</packaging>", "<packaging>aar</packaging>"
    $pom = $pom -replace "(?m)^\s*<!-- do_not_remove: published-with-gradle-metadata -->\s*\r?\n", ""
    if ($pom -notmatch "<packaging>") {
        $pom = $pom -replace "<modelVersion>4.0.0</modelVersion>", "<modelVersion>4.0.0</modelVersion>`r`n  <packaging>aar</packaging>"
    }
    $utf8 = New-Object System.Text.UTF8Encoding $false
    [System.IO.File]::WriteAllBytes($dest, $utf8.GetBytes($pom))
}

$artifacts = @(
    @{
        Source = Join-Path $cache "com.facebook.react\react-android\0.81.5\8de270a2394cba16d10053186f09af98c9cb8308\react-android-0.81.5-release.aar"
        Dir = "com\facebook\react\react-android\0.81.5"
        Name = "react-android-0.81.5"
        Pom = "https://repo1.maven.org/maven2/com/facebook/react/react-android/0.81.5/react-android-0.81.5.pom"
        Strip = $true
    },
    @{
        Source = Join-Path $cache "com.facebook.react\hermes-android\0.81.5\1ce2d3960429d0548da72dbe260bd758b78e9212\hermes-android-0.81.5-release.aar"
        Dir = "com\facebook\react\hermes-android\0.81.5"
        Name = "hermes-android-0.81.5"
        Pom = "https://repo1.maven.org/maven2/com/facebook/react/hermes-android/0.81.5/hermes-android-0.81.5.pom"
        Strip = $false
    },
    @{
        Source = Join-Path $cache "com.google.android.material\material\1.12.0\e493b7ac7fc4b8ca48527e0199f9961652711ac3\material-1.12.0.aar"
        Dir = "com\google\android\material\material\1.12.0"
        Name = "material-1.12.0"
        Pom = "https://dl.google.com/dl/android/maven2/com/google/android/material/material/1.12.0/material-1.12.0.pom"
        Strip = $true
    },
    @{
        Source = Join-Path $cache "androidx.core\core-splashscreen\1.2.0-alpha02\687b3ef6dfe3b8d76cb780ed066e202cc28624f2\core-splashscreen-1.2.0-alpha02.aar"
        Dir = "androidx\core\core-splashscreen\1.2.0-alpha02"
        Name = "core-splashscreen-1.2.0-alpha02"
        Pom = "https://dl.google.com/dl/android/maven2/androidx/core/core-splashscreen/1.2.0-alpha02/core-splashscreen-1.2.0-alpha02.pom"
        Strip = $true
    }
)

foreach ($artifact in $artifacts) {
    if (-not (Test-Path $artifact.Source)) { throw "Missing $($artifact.Source)" }
    $dir = Join-Path $repo $artifact.Dir
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    Write-PatchedAar $artifact.Source (Join-Path $dir ($artifact.Name + ".aar")) ([bool]$artifact.Strip)
    Write-AarPom $artifact.Pom (Join-Path $dir ($artifact.Name + ".pom"))
}

Write-Output "patched maven ready"
