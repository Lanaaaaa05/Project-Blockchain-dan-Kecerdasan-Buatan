<#
.SYNOPSIS
    Mengemas proyek KonservaBorneo ke folder pengumpulan bersih sesuai aturan AGENTS.md.
.DESCRIPTION
    Menyalin seluruh isi proyek ke folder:
    ProyekTerpadu_AI_Blockchain_TIM5A_Kelompok10_KonservaBorneo
    dengan mengecualikan direktori build/dependensi dan berkas sensitif (.env).
    Berkas .env.example tetap disertakan sebagai template konfigurasi.
#>

param(
    [string]$SourceRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path,
    [string]$PackageName = "ProyekTerpadu_AI_Blockchain_TIM5A_Kelompok10_KonservaBorneo"
)

$ErrorActionPreference = "Stop"

$ParentDir = Split-Path $SourceRoot -Parent
$DestDir = Join-Path $ParentDir $PackageName

# Direktori dan file yang wajib dikecualikan dari paket pengumpulan
$ExcludeDirs = @(
    "node_modules",
    ".venv",
    "artifacts",
    "cache",
    "coverage",
    "dist",
    ".pytest_cache",
    "__pycache__",
    ".git"
)

$ExcludeFiles = @(
    ".env"
)

if (Test-Path $DestDir) {
    Write-Host "Menghapus paket lama di: $DestDir"
    Remove-Item -Path $DestDir -Recurse -Force
}

New-Item -ItemType Directory -Path $DestDir -Force | Out-Null

Write-Host "Menyalin dari $SourceRoot -> $DestDir ..."

# Gunakan robocopy untuk penyalinan cepat & pengecualian direktori/file secara presisi
$robocopyArgs = @(
    $SourceRoot,
    $DestDir,
    "/E",
    "/NFL", "/NDL", "/NJH", "/NJS", "/NC", "/NS",
    "/XD"
) + $ExcludeDirs + @(
    "/XF"
) + $ExcludeFiles

& robocopy @robocopyArgs | Out-Null
# Robocopy mengembalikan exit code 0-7 untuk sukses (bitmask status copy)
if ($LASTEXITCODE -ge 8) {
    throw "Robocopy gagal dengan exit code $LASTEXITCODE"
}

# Verifikasi keamanan: pastikan tidak ada .env atau folder terlarang yang lolos
$leakedDirs = Get-ChildItem -Path $DestDir -Recurse -Directory -Force |
    Where-Object { $ExcludeDirs -contains $_.Name }
$leakedEnv = Get-ChildItem -Path $DestDir -Recurse -File -Force |
    Where-Object { $_.Name -eq ".env" }

if ($leakedDirs.Count -gt 0) {
    throw "Ditemukan direktori terlarang di paket: $($leakedDirs.FullName -join ', ')"
}
if ($leakedEnv.Count -gt 0) {
    throw "Ditemukan file .env di paket: $($leakedEnv.FullName -join ', ')"
}

$totalFiles = (Get-ChildItem -Path $DestDir -Recurse -File).Count
$envExamples = (Get-ChildItem -Path $DestDir -Recurse -File -Filter ".env.example").Count

Write-Host "Paket bersih berhasil dibuat di: $DestDir"
Write-Host "Total berkas tersalin: $totalFiles (.env.example ditemukan: $envExamples)"
