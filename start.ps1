# ============================================================
#  MedLab - Automated Development Environment Startup Script
#  start.ps1
# ============================================================

$ErrorActionPreference = "Stop"
$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition

# ============================================================
# ANSI colour helpers (works in modern PowerShell / Windows Terminal)
# ============================================================
function Write-Info  { param($msg) Write-Host "  [INFO]  $msg" -ForegroundColor Cyan }
function Write-Good  { param($msg) Write-Host "  [OK]    $msg" -ForegroundColor Green }
function Write-Warn  { param($msg) Write-Host "  [WARN]  $msg" -ForegroundColor Yellow }
function Write-Fail  { param($msg) Write-Host "  [FAIL]  $msg" -ForegroundColor Red }
function Write-Step  { param($msg) Write-Host "`n========== $msg ==========" -ForegroundColor Magenta }

# ============================================================
# STEP 0 - Validate Prerequisites
# ============================================================
Write-Step "Step 0: Validating Prerequisites"

$prereqs = @("cloudflared", "node", "npm")
foreach ($cmd in $prereqs) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        Write-Fail "Required command '$cmd' not found in PATH. Please install it and retry."
        exit 1
    }
    Write-Good "'$cmd' found."
}

# Validate required project directories
$backendDir  = Join-Path $scriptRoot "medlab-api"
$frontendDir = Join-Path $scriptRoot "medlab-ui"
foreach ($dir in @($backendDir, $frontendDir)) {
    if (-not (Test-Path $dir)) {
        Write-Fail "Directory not found: $dir"
        exit 1
    }
}
Write-Good "Project directories verified."

# ============================================================
# STEP 1 - Kill any stale processes and logs
# ============================================================
Write-Step "Step 1: Cleaning Up Stale Processes and Logs"

Stop-Process -Name "cloudflared" -Force -ErrorAction SilentlyContinue
Write-Info "Stopped any running cloudflared processes."

Stop-Process -Name "ngrok" -Force -ErrorAction SilentlyContinue
Write-Info "Stopped any running ngrok processes."

$logFile = Join-Path $scriptRoot "cf_tunnel.log"
if (Test-Path $logFile) {
    try {
        Remove-Item $logFile -Force -ErrorAction Stop
        Write-Info "Removed old tunnel log."
    } catch {
        Write-Warn "Could not delete cf_tunnel.log (may be in use). Continuing."
    }
}

# ============================================================
# STEP 2 - Start Cloudflare Quick Tunnel in a separate window
# ============================================================
Write-Step "Step 2: Starting Cloudflare Tunnel"

$tunnelCmd = "`$host.UI.RawUI.WindowTitle = 'Cloudflare Tunnel'; cloudflared tunnel --url http://localhost:5000 --loglevel info 2>&1 | Tee-Object -FilePath '$logFile'"
Start-Process powershell.exe -ArgumentList "-NoExit -Command `"$tunnelCmd`"" -WindowStyle Normal

Write-Good "Cloudflare Tunnel window launched. Waiting for public URL..."

# ============================================================
# STEP 3 - Wait for Tunnel URL (up to 60 seconds)
# ============================================================
Write-Step "Step 3: Capturing Tunnel URL"

$tunnelUrl  = $null
$maxWait    = 60
$elapsed    = 0
$urlPattern = "https://[a-zA-Z0-9\-]+\.trycloudflare\.com"

while ($elapsed -lt $maxWait) {
    Start-Sleep -Seconds 1
    $elapsed++

    if (Test-Path $logFile) {
        $logContent = Get-Content $logFile -Raw -ErrorAction SilentlyContinue
        if ($logContent -match $urlPattern) {
            $tunnelUrl = $matches[0]
            break
        }
    }

    if ($elapsed % 5 -eq 0) {
        Write-Info "Still waiting... ($elapsed/$maxWait seconds)"
    }
}

if (-not $tunnelUrl) {
    Write-Fail "Could not capture Cloudflare tunnel URL after $maxWait seconds."
    Write-Fail "Check that cloudflared is installed and http://localhost:5000 is reachable, or inspect cf_tunnel.log."
    exit 1
}

Write-Good "Tunnel URL captured: $tunnelUrl"

# ============================================================
# STEP 4 - Update All Configuration Files
# ============================================================
Write-Step "Step 4: Updating Configuration Files"

# Regex that matches any http/https URL that was previously used as the API base
$oldUrlPattern = "https?://[a-zA-Z0-9\.\-]+(\.trycloudflare\.com|localhost|127\.0\.0\.1)(:\d+)?"

function Update-EnvKey {
    param(
        [string]$FilePath,
        [string]$Key,
        [string]$NewValue
    )

    if (-not (Test-Path $FilePath)) {
        Write-Warn "File not found, skipping: $FilePath"
        return $false
    }

    $content     = Get-Content $FilePath -Raw
    $linePattern = "(?m)^($Key\s*=\s*).*$"

    if ($content -match $linePattern) {
        $updated = $content -replace $linePattern, "`${1}$NewValue"
        [System.IO.File]::WriteAllText($FilePath, $updated, [System.Text.Encoding]::UTF8)
        Write-Good "  Updated '$Key' in: $FilePath"
        return $true
    } else {
        # Key not found - append it
        $updated = $content.TrimEnd() + "`n$Key=$NewValue`n"
        [System.IO.File]::WriteAllText($FilePath, $updated, [System.Text.Encoding]::UTF8)
        Write-Info "  Appended '$Key' to: $FilePath"
        return $true
    }
}

function Update-FilePattern {
    param(
        [string]$FilePath,
        [string]$Pattern,
        [string]$Replacement
    )

    if (-not (Test-Path $FilePath)) {
        Write-Warn "File not found, skipping: $FilePath"
        return $false
    }

    $content = Get-Content $FilePath -Raw
    if ($content -match $Pattern) {
        $updated = $content -replace $Pattern, $Replacement
        [System.IO.File]::WriteAllText($FilePath, $updated, [System.Text.Encoding]::UTF8)
        Write-Good "  Pattern replaced in: $FilePath"
        return $true
    } else {
        Write-Info "  No matching pattern found in: $FilePath (may already be correct)"
        return $false
    }
}

# -- 4a: Backend .env (API_URL)
$backendEnvFile = Join-Path $backendDir ".env"
Update-EnvKey -FilePath $backendEnvFile -Key "API_URL" -NewValue $tunnelUrl

# -- 4b: Frontend .env (EXPO_PUBLIC_API_URL)
$frontendEnvFile = Join-Path $frontendDir ".env"
Update-EnvKey -FilePath $frontendEnvFile -Key "EXPO_PUBLIC_API_URL" -NewValue $tunnelUrl

# -- 4c: app.json - replace any existing tunnel/localhost URL in the JSON
$appJsonFile = Join-Path $frontendDir "app.json"
if (Test-Path $appJsonFile) {
    Update-FilePattern -FilePath $appJsonFile -Pattern $oldUrlPattern -Replacement $tunnelUrl
}

# -- 4d: Scan for any other .env files in both directories and update them
$allEnvFiles = @(
    Get-ChildItem -Path $backendDir  -Filter ".env*" -File -ErrorAction SilentlyContinue
    Get-ChildItem -Path $frontendDir -Filter ".env*" -File -ErrorAction SilentlyContinue
) | Where-Object { $_.FullName -notin @($backendEnvFile, $frontendEnvFile) }

foreach ($envFile in $allEnvFiles) {
    Write-Info "Scanning extra env file: $($envFile.FullName)"
    Update-FilePattern -FilePath $envFile.FullName -Pattern $oldUrlPattern -Replacement $tunnelUrl
}

Write-Good "All configuration files updated."

# ============================================================
# STEP 5 - Start Backend in a separate window
# ============================================================
Write-Step "Step 5: Starting Backend Service"

$backendCmd = "/k cd `"$backendDir`" && npm start"
Start-Process cmd.exe -ArgumentList $backendCmd -WindowStyle Normal

Write-Good "Backend Service window launched. 👉 Look at the *Backend Service* window for API logs."

# ============================================================
# STEP 6 - Wait for Backend Health Check (up to 60 seconds)
# ============================================================
Write-Step "Step 6: Waiting for Backend Health Check"

$healthUrl     = "http://localhost:5000/health"
$maxHealthWait = 60
$healthElapsed = 0
$backendReady  = $false

Write-Info "Polling $healthUrl ..."

while ($healthElapsed -lt $maxHealthWait) {
    Start-Sleep -Seconds 2
    $healthElapsed += 2

    try {
        $response = Invoke-WebRequest -Uri $healthUrl -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            $backendReady = $true
            break
        }
    } catch {
        # Backend not ready yet - keep waiting
    }

    if ($healthElapsed % 10 -eq 0) {
        Write-Info "Still waiting for backend... ($healthElapsed/$maxHealthWait seconds)"
    }
}

if (-not $backendReady) {
    Write-Warn "Backend did not respond within $maxHealthWait seconds."
    Write-Warn "The Expo service will still be launched, but API calls may fail until the backend is ready."
} else {
    Write-Good "Backend is healthy and ready!"
}

# ============================================================
# STEP 7 - Start Expo (Frontend) in a separate window
# ============================================================
Write-Step "Step 7: Starting Expo Development Server"

$expoCmd = "`$host.UI.RawUI.WindowTitle = 'Expo Service'; Set-Location '$frontendDir'; npx expo start"
Start-Process powershell.exe -ArgumentList "-NoExit -Command `"$expoCmd`"" -WindowStyle Normal

Write-Good "Expo Service window launched."

# ============================================================
# DONE
# ============================================================
Write-Step "All Services Started!"
Write-Host ""
Write-Good "Cloudflare Tunnel : $tunnelUrl"
Write-Good "Backend API       : http://localhost:5000"
Write-Good "Backend Health    : $healthUrl"
Write-Host ""
Write-Info "Three separate windows are now open:"
Write-Info "  1. Cloudflare Tunnel  - logs the public tunnel"
Write-Info "  2. Backend Service    - Node.js API (npm start)"
Write-Info "  3. Expo Service       - React Native dev server"
Write-Host ""
Write-Good "The Expo mobile app will use: $tunnelUrl"
Write-Host ""
