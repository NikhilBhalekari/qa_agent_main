# Manual Development Startup (Windows)

This guide explains how to start the QA Agent frontend and backend separately from PowerShell.

## Prerequisites

- Node.js 18+ and pnpm
- Python 3.12+ and uv
- PostgreSQL 15+
- An API key for at least one supported LLM provider to run AI-powered browser tests

## Install dependencies

From the repository root:

```powershell
cd C:\path\to\qa-agent
pnpm install
cd backend
uv sync --all-extras
```

Replace `C:\path\to\qa-agent` with the path where you cloned this repository.

## Configure the backend

Create `backend/.env` and set your PostgreSQL connection string, local environment, and at least one LLM provider credential. For example:

```dotenv
DATABASE_URL=postgresql+psycopg://<user>:<password>@localhost:5432/<database>
ENV=local
GOOGLE_API_KEY=<your-private-key>
BROWSER_HEADLESS=true
```

Replace the placeholders with your own values. You can configure a different provider instead:

- OpenAI: `OPENAI_API_KEY`
- Azure OpenAI: `AZURE_OPENAI_API_KEY` and `AZURE_OPENAI_ENDPOINT`
- Anthropic: `ANTHROPIC_API_KEY`
- Google Gemini: `GOOGLE_API_KEY`

Keep `backend/.env` private. Never commit API keys or paste them into chat.

## Prepare the database

Start PostgreSQL and create the database referenced by `DATABASE_URL`. Then run migrations:

```powershell
cd C:\path\to\qa-agent\backend
uv run alembic upgrade head
```

## Start the backend

Open a PowerShell terminal:

```powershell
cd C:\path\to\qa-agent\backend
uv run uvicorn app.main:app --loop app.uvicorn_loop:loop_factory --reload --host 0.0.0.0 --port 8000
```

The backend API is at http://localhost:8000. Health check: http://localhost:8000/api/health. Interactive API docs: http://localhost:8000/docs.

## Start the frontend

Open a second PowerShell terminal:

```powershell
cd C:\path\to\qa-agent
pnpm dev:frontend
```

Open http://localhost:5173 in your browser. The frontend dev server proxies API and artifact requests to the backend, so both servers need to be running for all app features to work.

## Start both services together

After configuring PostgreSQL and `backend/.env`, you can start both servers from the repository root with:

```powershell
cd C:\path\to\qa-agent
pnpm dev
```

## Useful checks

Run these from the repository root:

```powershell
pnpm build
pnpm test:backend
pnpm --filter frontend test:e2e
```

For browser E2E tests, install Chromium once if needed:

```powershell
pnpm --filter frontend exec playwright install chromium
```
