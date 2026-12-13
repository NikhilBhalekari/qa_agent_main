# QA Agent Setup Guide (Windows)

This guide explains how to install, configure, and start QA Agent on Windows.

## 1. Prerequisites

Install or confirm the following:

- Node.js 18+ and pnpm
- Python 3.12+ and uv
- PostgreSQL 15+
- Chrome or Chromium
- An API key for at least one supported LLM provider to run AI-powered browser tests

Check the installed tools in PowerShell:

```powershell
node --version
pnpm --version
python --version
uv --version
```

## 2. Open the Project Folder

Open PowerShell and change to the repository root:

```powershell
cd "C:\Users\Admin\OneDrive\Desktop\qa-agent-main"
```

If you cloned the repository elsewhere, use that location instead.

## 3. Install Dependencies

From the project root, install the frontend and backend dependencies:

```powershell
pnpm install:all
```

This runs pnpm installation for the workspace and syncs the Python dependencies with uv.

## 4. Configure the Backend Environment

The backend reads configuration from `backend\.env`. Confirm that it contains a valid PostgreSQL connection string and at least one supported LLM provider credential.

Example:

```dotenv
DATABASE_URL=postgresql+psycopg://username:password@localhost:5432/qa_agent
ENV=local
OPENAI_API_KEY=
AZURE_OPENAI_API_KEY=
AZURE_OPENAI_ENDPOINT=
ANTHROPIC_API_KEY=
GOOGLE_API_KEY=
BROWSER_HEADLESS=true
MAX_CONCURRENT_RUNS=3
```

Set only the provider credentials you intend to use. The provider is selected based on the model name:

- `gemini-*` uses Google Gemini.
- `claude-*` uses Anthropic.
- Other model names use Azure OpenAI when configured, otherwise OpenAI.

If `backend\.env` does not exist, copy the example and edit the new file:

```powershell
Copy-Item backend\.env.example backend\.env
```

Keep `backend\.env` private. Do not commit API keys or share them in chat.

## 5. Prepare the Database

Start PostgreSQL and create the database named in `DATABASE_URL` if it does not already exist. Then run the database migrations:

```powershell
cd "C:\Users\Admin\OneDrive\Desktop\qa-agent-main\backend"
uv run alembic upgrade head
cd ..
```

## 6. Start the Application

From the repository root, start both servers:

```powershell
pnpm dev
```

Keep the terminal open while using the application. The development servers are available at:

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- Interactive API documentation: http://localhost:8000/docs
- Backend health check: http://localhost:8000/api/health

The frontend development server proxies API and artifact requests to the backend, so both servers need to be running for all features.

## 7. Start the Servers Separately (Optional)

If you prefer separate terminals, start the backend in the first PowerShell terminal:

```powershell
cd "C:\Users\Admin\OneDrive\Desktop\qa-agent-main\backend"
uv run uvicorn app.main:app --loop app.uvicorn_loop:loop_factory --reload --host 0.0.0.0 --port 8000
```

Start the frontend in a second PowerShell terminal:

```powershell
cd "C:\Users\Admin\OneDrive\Desktop\qa-agent-main"
pnpm dev:frontend
```

## 8. Run a Test

1. Open http://localhost:5173.
2. Create a product for the application you want to test.
3. Create a suite under that product.
4. Add a test case with ordered natural-language steps and evaluation criteria.
5. Select a model whose provider is configured in `backend\.env`.
6. Start the test or suite run.
7. Review execution status, progress, reports, and any captured screenshots or GIFs.

The browser agent must be able to reach the target application's URL. Use a test site and safe test data.

## 9. Useful Validation Commands

Run the frontend production build:

```powershell
pnpm build
```

Run backend tests:

```powershell
pnpm test:backend
```

Run frontend Playwright tests:

```powershell
pnpm --filter frontend test:e2e
```

If Playwright reports that its Chromium browser is missing, install it with:

```powershell
pnpm --filter frontend exec playwright install chromium
```

## 10. Troubleshooting

- **Backend reports `DATABASE_URL` is not set:** Confirm `backend\.env` exists and contains `DATABASE_URL`.
- **Database connection fails:** Confirm PostgreSQL is running, the database exists, and the URL credentials are correct.
- **Provider is not configured:** Add the required provider key and restart the backend.
- **Frontend cannot reach the API:** Confirm both frontend and backend servers are running.
- **Browser test cannot reach the target:** Open the target URL in a browser on the same machine and check the URL in the test steps.
- **Port is already in use:** Stop the other process using port `5173` or `8000`, or configure an available port.
