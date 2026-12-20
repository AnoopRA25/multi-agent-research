# ResearchAI

Ask a question, follow five research agents, and save the resulting Markdown report. FastAPI serves a React workspace and stores runs, source snippets, agent timings and available token counts in local SQLite.

![ResearchAI dashboard with a research question box and two sample reports](docs/dashboard.jpg)

*Dashboard preview with sample history.*

## Configure Gemini before your first run

1. Sign in to [Google AI Studio](https://aistudio.google.com/apikey). Choose **Create API key**, select a project and copy the key. If you already have a working key, reuse it.
2. Note the exact model ID that works with your account. For free use, choose a model with free quota on a project without billing. See [Google's key setup guide](https://ai.google.dev/gemini-api/docs/api-key).
3. Choose **one** setup below. The EXE and the source checkout read different files.

### Option A • Windows EXE

Close ResearchAI. In PowerShell, run these commands to open the private settings file. They preserve an existing file.

```powershell
$folder = Join-Path $env:LOCALAPPDATA 'ResearchAI'
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$file = Join-Path $folder '.env'
if (!(Test-Path $file)) { New-Item -ItemType File -Path $file | Out-Null }
notepad.exe $file
```

In Notepad, add or update the following two lines. Replace both placeholders with your own values. Save with **Ctrl+S**.

```dotenv
GEMINI_API_KEY=your_actual_api_key
LLM_MODEL=your_working_model_id
```

The exact path is `%LOCALAPPDATA%\ResearchAI\.env`. Check that the name is `.env`, not `.env.txt`. Existing Windows environment variables take precedence. Restart the EXE after edits.

> This file stores the key in plain text. Keep it private. Never upload it, commit it or share screenshots of it. On a shared computer, skip this file and enter the key at the hidden prompt each session. Research questions and snippets are sent to external services.

#### Launch the executable

Download the ResearchAI-Windows-x64 artifact from a successful [Windows executable build](https://github.com/AnoopRA25/multi-agent-research/actions/workflows/windows.yml). Extract the ZIP and double-click ResearchAI.exe. The executable is unsigned. Check its SHA-256 against the build log with `Get-FileHash .\ResearchAI.exe`.

With both settings saved, the app skips the prompts. Otherwise, enter the missing values when asked.

Keep the console open. The workspace opens at http://127.0.0.1:8055/workspace. Press Ctrl+C in the console to stop it after jobs finish. Use one instance at a time.

The executable uses %LOCALAPPDATA%\ResearchAI\data\research.db. It does not alter the source checkout's database. To migrate old history, stop both servers, back up both databases, and copy backend\data\research.db into the new data folder only if the destination has no history you need. This is a replacement, not a merge.


### Option B • Run from source

Use Python 3.11, Node.js 24 with npm, and PowerShell. Run commands from the repository root. No Docker, Redis, or WSL is required.

1. Copy the example configuration only when you do not have one.

   ```powershell
   if (!(Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
   notepad backend\.env
   ```

2. Set the same two values shown above in `backend\.env`. To stay within free usage, use a project without billing and check your Gemini quota. Keep this file private. Research questions and snippets go to external providers.

3. Build and run the UI and API together.

   ```powershell
   .\Start-Research.ps1
   ```

4. Open [the workspace](http://127.0.0.1:8000/workspace). Select **Cloud computing**, then **Start research**. After completion, check the source cards, score and timeline. Use **Save .md** to download the report. Open **History** to find it again.

Stop with Ctrl+C after active runs finish. On later starts with unchanged dependencies and frontend assets, use the shorter command below.

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app
```

## Manual setup and development

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm ci --prefix frontend
npm run build --prefix frontend
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload
```

For frontend development, run `npm run dev --prefix frontend` in another terminal and open http://localhost:5173. Development defaults to http://127.0.0.1:8000. Production uses the same origin by default. Set VITE_API_BASE_URL during build to override it. Rebuild and restart the API after changing the production UI.

## How research works

LangGraph runs a planner, researcher, analyst, writer and critic. The researcher searches via DDGS and normalizes and deduplicates HTTP(S) links. The analyst processes the synthesis alongside retrieved snippets. A critic can request one rewrite and a final review. A normal run makes five generation requests and a revision adds two.

[Interactive API](http://127.0.0.1:8000/docs)

| Endpoint | Purpose |
| --- | --- |
| POST /query | Submit a JSON object with a query string and receive a run_id |
| GET /runs | Last 20 full runs |
| GET /runs?summary=true | Searchable history without report bodies |
| GET /runs/{id} | Status, report, critique and latency |
| GET /runs/{id}/executions | Agent activity and available usage |
| GET /runs/{id}/sources | Saved source links and snippets |
| POST /evaluate/{id} | Score a matching saved report |
| GET /evaluate/{id} | Fetch its stored score |
| GET /evaluate/summary | Aggregate scores |
| GET /health | Configuration status without a live provider request |

The 20 questions in evaluation/datasets/research_questions.json have matching rubrics. Evaluation ignores case and surrounding whitespace. Other questions still produce reports. The scores measure keyword coverage and language patterns. They cannot verify factual accuracy, and the regression fixtures use synthetic text. Check the original sources yourself.

## Verification

```powershell
.\.venv\Scripts\python.exe -m pytest backend\tests -q
npm run build --prefix frontend
```

Tests use a temporary database and simulated provider responses. A live run needs network access and a valid model and key.

## Local operation

Keep the app on loopback. It has no user authentication. Back up backend/data/research.db while the server is stopped. Older reports may lack stored sources. Background tasks run inside the server process. Run only one server process per database. On startup, interrupted jobs are marked failed. Use Retry as new run to resubmit the question. This consumes quota. Gemini requests use a 60-second timeout and up to two attempts for transient server errors. Use Print / PDF and select Save as PDF to export a report with source links. Check the server terminal on failures and submit again only when needed. If no sources are available, try a narrower question or check network access.
