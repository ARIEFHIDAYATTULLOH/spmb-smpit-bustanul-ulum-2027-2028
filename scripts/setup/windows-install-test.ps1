param(
  [ValidateSet('Doctor', 'Bootstrap', 'Verify')]
  [string]$Mode = 'Doctor'
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
Set-Location $ProjectRoot

function Invoke-NpmStep([string[]]$Arguments, [string]$Label) {
  Write-Host "`n=== $Label ===" -ForegroundColor Cyan
  & npm @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "$Label gagal dengan exit code $LASTEXITCODE. Perbaiki pesan error sebelum melanjutkan."
  }
}

function Test-LocalPrerequisites {
  if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
    throw 'Skrip ini khusus Windows 10/11.'
  }
  $node = (& node --version 2>$null)
  if ($LASTEXITCODE -ne 0) { throw 'Node.js tidak ditemukan. Pasang Node.js 22 LTS atau lebih baru.' }
  $nodeMajor = [int](($node.Trim() -replace '^v','').Split('.')[0])
  if ($nodeMajor -lt 22) { throw "Node.js $node terdeteksi. Minimal Node.js 22 diperlukan." }

  $npmVersion = (& npm --version 2>$null)
  if ($LASTEXITCODE -ne 0) { throw 'npm tidak ditemukan. Periksa instalasi Node.js.' }
  $npmMajor = [int]($npmVersion.Trim().Split('.')[0])
  if ($npmMajor -lt 10) { throw "npm $npmVersion terdeteksi. Minimal npm 10 diperlukan." }

  Write-Host "Windows: $([Environment]::OSVersion.VersionString)" -ForegroundColor Green
  Write-Host "Node.js: $node | npm: $npmVersion" -ForegroundColor Green
  Write-Host "Folder proyek: $ProjectRoot"
  Write-Host "package-lock.json: $(Test-Path (Join-Path $ProjectRoot 'package-lock.json'))"
  Write-Host "node_modules: $(Test-Path (Join-Path $ProjectRoot 'node_modules'))"
  Write-Host "Prisma CLI lokal: $(Test-Path (Join-Path $ProjectRoot 'node_modules/prisma/build/index.js'))"
}

try {
  Test-LocalPrerequisites
  switch ($Mode) {
    'Doctor' {
      Write-Host "`nDOCTOR selesai. Mode ini hanya membaca kondisi komputer dan file." -ForegroundColor Green
      Write-Host 'Jika package-lock belum ada, gunakan Mode Bootstrap pada komputer dengan akses npm registry.'
    }
    'Bootstrap' {
      Write-Host "`nBootstrap akan membuat lockfile bila perlu dan memasang dependency dengan npm ci." -ForegroundColor Yellow
      Write-Host 'Bootstrap tidak menjalankan migrasi PostgreSQL atau membuat database.'
      Invoke-NpmStep @('run','setup:bootstrap') 'Dependency bootstrap dan Prisma preflight'
      Write-Host "`nBOOTSTRAP PASS. Lanjutkan dengan Mode Verify." -ForegroundColor Green
    }
    'Verify' {
      Invoke-NpmStep @('run','setup:prisma:verify') 'Validasi schema Prisma dan generate client'
      Invoke-NpmStep @('run','qa:schema') 'Audit struktur schema dan migrasi'
      Invoke-NpmStep @('run','qa:preinstall') 'Audit kesiapan pra-instalasi'
      Invoke-NpmStep @('run','test:all') 'Pengujian otomatis'
      Invoke-NpmStep @('run','qa:auth-audit') 'Audit guard API admin'
      Invoke-NpmStep @('run','qa:quality') 'TypeScript, ESLint, dan production build'
      Write-Host "`nWINDOWS INSTALLATION VERIFY PASS." -ForegroundColor Green
      Write-Host 'Catatan: verifikasi ini tidak menguji koneksi PostgreSQL, migrasi, R2, atau browser E2E.'
    }
  }
} catch {
  Write-Error $_
  exit 1
}
