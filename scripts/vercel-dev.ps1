# Levanta el proyecto (Vite + FastAPI) con la CLI de Vercel, sin desplegar.
# Uso, desde cualquier cwd:
#   powershell -File dashboard/scripts/vercel-dev.ps1
# Requiere Node para `npx` y Python 3.12. Secretos: dashboard/backend/.env (no se imprimen).

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

$EnvFile = Join-Path $Root "backend\.env"
if (-not (Test-Path $EnvFile)) {
    Write-Error "Falta backend/.env. Copiá backend/.env.example y completá DATABASE_URL, AUTH_USER, AUTH_PASSWORD_HASH y SESSION_SECRET."
}

Get-Content $EnvFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -eq "" -or $line.StartsWith("#")) { return }
    $idx = $line.IndexOf("=")
    if ($idx -lt 1) { return }
    $name = $line.Substring(0, $idx).Trim()
    $value = $line.Substring($idx + 1).Trim()
    if (
        ($value.StartsWith('"') -and $value.EndsWith('"')) -or
        ($value.StartsWith("'") -and $value.EndsWith("'"))
    ) {
        $value = $value.Substring(1, $value.Length - 2)
    }
    Set-Item -Path "Env:$name" -Value $value
}

if (-not $env:AUTH_USER -and $env:AUTH_USERNAME) {
    $env:AUTH_USER = $env:AUTH_USERNAME
}

foreach ($required in @("DATABASE_URL", "AUTH_USER", "AUTH_PASSWORD_HASH", "SESSION_SECRET")) {
    $current = [Environment]::GetEnvironmentVariable($required, "Process")
    if ([string]::IsNullOrWhiteSpace($current)) {
        Write-Error "backend/.env no define $required."
    }
}

# HTTP local: con Secure=true el navegador descarta la cookie.
$env:COOKIE_SECURE = "false"
$env:COOKIE_SAMESITE = "lax"

Write-Host "vercel dev --local en http://127.0.0.1:3000 (no despliega)"
npx --yes vercel@latest dev --local --listen 127.0.0.1:3000
