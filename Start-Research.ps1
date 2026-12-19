$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
try {
    $python = ".\.venv\Scripts\python.exe"
    if (!(Test-Path $python)) {
        py -3.11 -m venv .venv
        if ($LASTEXITCODE) { throw "Install Python 3.11 and try again." }
    }
    if (!(Test-Path backend\.env) -and !$env:GEMINI_API_KEY) {
        Copy-Item backend\.env.example backend\.env
    }
    if (!$env:GEMINI_API_KEY -and (Select-String -Quiet -Path backend\.env -Pattern '^GEMINI_API_KEY=your_gemini_api_key_here')) {
        notepad.exe backend\.env
        throw "Save your Gemini key and available model in backend\.env, then run this command again."
    }
    & $python -m pip install -r backend\requirements.txt
    if ($LASTEXITCODE) { throw "Python setup failed." }
    npm.cmd ci --prefix frontend --no-audit --no-fund
    if ($LASTEXITCODE) { throw "Frontend setup failed. Check Node.js and npm." }
    npm.cmd run build --prefix frontend
    if ($LASTEXITCODE) { throw "Frontend build failed." }
    Write-Host "After startup, open http://127.0.0.1:8000/workspace"
    & $python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
    if ($LASTEXITCODE) { throw "Backend stopped with an error." }
} finally {
    Pop-Location
}
