# QA Agent - Project Overview

## 1. What this project does

QA Agent is an AI-powered end-to-end browser testing platform. It lets users define browser tests in natural language instead of writing and maintaining brittle Selenium or Playwright selectors.

A typical test contains:

- A test name
- Natural-language steps
- Success criteria

Example:

```text
Test: Sign in

Steps:
1. Open https://example.com
2. Click the login button
3. Enter test@example.com
4. Enter the password
5. Submit the form

Evaluation:
The dashboard is visible.
```

The backend sends the test to an LLM. The LLM controls a real browser through `browser-use`, and the application records:

- Pass or failed status
- Browser actions
- Screenshots
- A GIF recording
- Errors and final results

The overall architecture is:

```text
React frontend
    |
    | REST and Server-Sent Events
    v
FastAPI backend
    |
    v
browser-use + selected LLM
    |
    v
Real browser
    |
    v
PostgreSQL + artifact files
```

## 2. Project structure

The repository is a pnpm workspace containing two applications:

- `frontend/` - React interface
- `backend/` - FastAPI API and browser runner
- `Dockerfile` - builds and packages both applications
- `package.json` - workspace commands
- `README.md` - setup and feature overview

```text
qa-agent-main/
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   ├── services/
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── database.py
│   └── alembic/
├── frontend/
│   └── src/
│       ├── components/
│       ├── lib/
│       └── pages/
├── Dockerfile
├── package.json
└── README.md
```

## 3. Data hierarchy

The database model is hierarchical:

```text
Product
└── Suite
    └── TestCase
        └── TestSteps
            |
            v
        BrowserRun
            |
            v
        RunArtifacts
```

### Product

A product represents an application or system being tested. It can contain multiple suites.

It may include:

- Name
- Slug
- Description
- Multiple suites

### Suite

A suite groups related test cases.

Examples:

- Login suite
- Checkout suite
- User registration suite

### Test case

A test case defines one scenario.

It contains:

- A label, such as `Successful login`
- Evaluation criteria
- An ordered list of steps
- An execution order

### Test steps

Each step is plain text:

```text
Navigate to the login page
Click the Sign In button
Enter the email address
Submit the form
Verify the welcome message
```

### Browser run

A browser run records:

- Selected model
- Generated task
- Current status
- Start and finish timestamps
- Final result
- Error message
- Associated product, suite, and test

Possible statuses are:

- `queued`
- `running`
- `passed`
- `failed`
- `canceled`

### Suite run

A suite run represents the execution of multiple test cases.

Each suite run owns several individual browser runs and is finalized only after every child run finishes.

## 4. Backend startup

The backend entry point is `backend/app/main.py`.

It performs these steps:

1. Creates the FastAPI application.
2. Mounts the `/artifacts` directory for screenshots and GIF files.
3. Adds CORS support in local development mode.
4. Registers all API routers.
5. Adds the `/api/health` endpoint.
6. Proxies frontend requests to Vite during local development.
7. Serves the built React application in production.

Local mode:

```text
React:  http://localhost:5173
API:    http://localhost:8000
```

Production mode serves both through port `8000`.

## 5. API organization

Each resource has a dedicated router.

- `backend/app/routers/products.py` - product CRUD
- `backend/app/routers/suites.py` - suite CRUD, import and export
- `backend/app/routers/tests.py` - test CRUD and step editing
- `backend/app/routers/runs.py` - browser runs, cancellation and SSE
- `backend/app/routers/suite_runs.py` - suite executions
- `backend/app/schemas.py` - request and response models
- `backend/app/database.py` - PostgreSQL connection and sessions

Pydantic validates incoming JSON and serializes database models into API responses.

## 6. How a test run works

Running a test starts from the Tests page in the React interface.

The frontend sends:

```http
POST /api/tests/{test_id}/runs
```

The backend then:

1. Loads the test case and its suite.
2. Loads all test steps in step order.
3. Builds one natural-language prompt.
4. Creates a database run record with `queued` status.
5. Starts a background asyncio task.
6. Returns immediately instead of waiting for browser execution.

The prompt has this structure:

```text
Test Case: <label>

Steps:
1. <step one>
2. <step two>
3. <step three>

Evaluation Criteria:
<evaluation>
```

The task prompt creation and browser run logic are implemented in `backend/app/services/runner.py`.

## 7. How the browser agent executes

The browser execution function performs these operations:

1. Loads the run from PostgreSQL.
2. Changes status from `queued` to `running`.
3. Selects an LLM provider.
4. Creates a `browser-use` browser profile.
5. Executes the prompt with an AI agent.
6. Sends every agent step to an SSE queue.
7. Saves screenshots and GIF artifacts.
8. Marks the run `passed` or `failed`.

Provider selection is automatic:

- `gemini-*` uses Google Gemini.
- `claude-*` uses Anthropic.
- GPT and custom model names use Azure OpenAI when Azure credentials exist.
- Otherwise, they use OpenAI.

The browser concurrency limit is defined in `backend/app/state.py`:

```python
BROWSER_SEMAPHORE
```

The default limit is three simultaneous browser runs. It can be changed with `MAX_CONCURRENT_RUNS`.

## 8. Real-time progress

The frontend opens an `EventSource` connection to:

```text
GET /api/browser-use/runs/{run_id}/stream
```

This endpoint is implemented in `backend/app/routers/runs.py`.

Each browser step produces events such as:

```json
{
  "type": "step",
  "step": 3,
  "evaluation": "The login button is visible",
  "memory": "I am entering credentials",
  "next_goal": "Submit the login form",
  "actions": []
}
```

When execution finishes, the backend sends:

```json
{
  "type": "done",
  "status": "passed",
  "result": "The dashboard is visible"
}
```

A `None` sentinel closes the SSE stream.

## 9. How suites run

Starting a suite sends:

```http
POST /api/suites/{suite_id}/runs
```

The suite flow is:

1. Create a `SuiteRun` record.
2. Load all test cases in the suite.
3. Start one browser run for every test.
4. Use `asyncio.gather()` to run test cases concurrently.
5. Wait for all child runs to finish.
6. Mark the suite run:
   - `passed` if every child passed
   - `failed` if any child failed or was canceled

The suite runner is a coordinator around individual test runs rather than an additional browser agent.

## 10. Artifacts

Artifact handling is implemented in `backend/app/services/artifacts.py`.

For every browser step containing a screenshot, a file is written to:

```text
backend/artifacts/{run-id}-step-{number}-screenshot.jpg
```

The runner also tries to generate:

```text
backend/artifacts/{run-id}.gif
```

Each artifact is stored as a `RunArtifactModel` row containing:

- Run ID
- Kind: screenshot or GIF
- Public URL
- Content type
- File size
- Creation timestamp

Files are exposed through:

```text
/artifacts/{filename}
```

## 11. Frontend structure

The navigation and routes are defined in `frontend/src/App.tsx`.

### Dashboard

The dashboard shows:

- Product, suite and test totals
- Total runs
- Today's runs
- Today's failures
- Pass rate
- Active runs

### Products

Create, edit and delete products.

### Suites

Create suites, run a complete suite and export/import suite definitions.

### Tests

Create tests, reorder tests, add natural-language steps, duplicate tests and run an individual test.

### Runs

List individual browser runs and open details about statuses, logs and results.

### Reports

Display final run reports and link to screenshots and GIF artifacts.

The typed frontend API client is in `frontend/src/lib/api.ts`. It mirrors backend Pydantic response types and sends all requests through the native `fetch` API.

## 12. Database and migrations

PostgreSQL is configured in `backend/app/database.py`.

Alembic migrations are stored in `backend/alembic/versions/`:

- `0001_initial_schema.py`
- `0002_add_test_order.py`

A migration upgrades the database schema. The SQLAlchemy models in `backend/app/models.py` represent Python objects for application code.

The database hierarchy is enforced primarily by foreign keys:

- Suites belong to products.
- Tests belong to suites.
- Test steps belong to tests.
- Browser runs reference products, suites, tests and optional suite runs.
- Artifacts belong to browser runs.

Cascade deletion and `SET NULL` foreign-key behavior are defined in `backend/app/models.py`.

## 13. Development workflow

Install everything:

```bash
pnpm install:all
```

Start both servers:

```bash
pnpm dev
```

This starts:

- FastAPI on port `8000`
- Vite on port `5173`

Run the backend tests:

```bash
pnpm test:backend
```

Build the frontend:

```bash
pnpm build
```

Before starting the application, configure `backend/.env` with:

```text
DATABASE_URL
At least one supported LLM provider key
Browser and concurrency settings
```

Supported provider credentials include:

- Azure OpenAI
- OpenAI
- Anthropic
- Google

## 14. Docker workflow

`Dockerfile` uses three stages:

1. Builds the React frontend.
2. Installs backend dependencies with `uv`.
3. Creates a runtime image with:
   - FastAPI
   - Built frontend
   - Chromium
   - Alembic
   - Python virtual environment

`entrypoint.sh` runs database migrations before starting Uvicorn.

In production, FastAPI serves the React SPA and all API routes from the same server.

## 15. Complete request example

To run one test:

```text
1. User selects a test in the React interface.
2. React calls POST /api/tests/{test_id}/runs.
3. FastAPI loads the test and steps.
4. The backend creates a queued run.
5. A background task loads the run and builds an LLM.
6. The browser agent receives the generated task.
7. browser-use controls Chromium.
8. Every step emits an SSE event.
9. The backend saves screenshots and a GIF.
10. PostgreSQL receives the final passed or failed status.
11. The frontend displays live progress and the final report.
```

Useful starting files for code exploration:

- `backend/app/main.py`
- `backend/app/services/runner.py`
- `backend/app/models.py`
- `backend/app/routers/runs.py`
- `frontend/src/App.tsx`
- `frontend/src/lib/api.ts`
