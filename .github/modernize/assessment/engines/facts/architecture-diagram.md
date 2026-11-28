# Architecture Diagram

QA Agent is a web application for authoring and executing natural-language browser tests. The diagrams show its application layers and the main component interactions, including the external website under test.

## Application Architecture

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
~~~mermaid
flowchart TD
    subgraph ClientLayer["Client Layer"]
        Browser["Web browser"]
        ReactUI["React and TypeScript UI"]
    end
    subgraph ApplicationLayer["Application Layer"]
        FastAPI["FastAPI REST and SSE"]
        Runner["Async run coordinator"]
        Agent["browser-use agent"]
    end
    subgraph DataLayer["Data and Artifacts"]
        ORM["SQLAlchemy and Alembic"]
        Postgres[("PostgreSQL")]
        Files["Local screenshot and GIF files"]
    end
    subgraph ExternalLayer["External Services"]
        LLM["OpenAI, Azure, Anthropic, or Google"]
        Website["Website under test"]
    end

    Browser -->|"uses"| ReactUI
    ReactUI -->|"REST and SSE"| FastAPI
    FastAPI -->|"queries and updates"| ORM
    ORM -->|"SQL"| Postgres
    FastAPI -->|"queues run"| Runner
    Runner -->|"creates browser task"| Agent
    Agent -->|"model requests"| LLM
    Agent -->|"browser actions"| Website
    Agent -->|"captures evidence"| Files
    Runner -->|"persists results"| Postgres
    FastAPI -->|"serves evidence"| Browser
~~~

### Technology Stack Summary

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Frontend | React, TypeScript, Vite | React 19, TypeScript 5, Vite 6 | User interface and frontend build |
| API | FastAPI, Python | FastAPI 0.116 or newer; Python 3.11 or newer declared | REST endpoints, health check, and run-event streaming |
| Persistence | PostgreSQL, SQLAlchemy, Alembic | PostgreSQL 15 or newer in setup docs; SQLAlchemy 2.x | Relational test and run data, schema migrations |
| Browser automation | browser-use | 0.5.12 or newer declared | Natural-language browser task execution |
| Model integration | LangChain OpenAI, Anthropic, Google adapters | Versions managed by `uv.lock` | Connect configured LLM providers |
| Package management | pnpm, uv | Workspace lockfiles present | Install and resolve JavaScript and Python dependencies |

Versions above reflect the project manifests and setup documentation. The lockfiles resolve concrete package versions for a given installation.

### Data Storage & External Services

PostgreSQL stores products, suites, test cases, ordered test steps, browser runs, suite runs, and artifact metadata. Alembic manages schema migrations. Screenshot and GIF files are written to the backend's local artifacts directory and exposed through the artifacts route. During a run, the browser agent calls the configured LLM provider and interacts with the target website. The website is supplied as test input; it is not owned by QA Agent.

### Key Architectural Decisions

- Products contain suites; suites contain test cases; test cases contain ordered steps and evaluation criteria.
- FastAPI creates asynchronous browser runs, while a semaphore limits simultaneous browser executions. Suite runs create child runs for the suite's test cases.
- The frontend uses REST for operations and Server-Sent Events for live progress; run results and artifact links remain available for later review.

## Component Relationships

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
~~~mermaid
flowchart LR
    subgraph PresentationLayer["Presentation"]
        cReact["React pages and components"]
        cApiClient["Typed API client"]
    end
    subgraph ApiLayer["API and Orchestration"]
        cRouters["FastAPI resource routers"]
        cRunner["Run service"]
        cState["Async task and event state"]
    end
    subgraph DataAccessLayer["Data Access"]
        cModels["SQLAlchemy models"]
        cSchemas["Pydantic schemas"]
        cMigrations["Alembic migrations"]
        cDatabase[("PostgreSQL")]
    end
    subgraph ExecutionLayer["Execution and Evidence"]
        cBrowser["browser-use agent"]
        cArtifacts["Artifact service"]
        cFiles["Local artifact files"]
    end
    subgraph IntegrationLayer["External Integrations"]
        cProvider["LLM provider"]
        cTarget["Target website"]
    end

    cReact -->|"calls"| cApiClient
    cApiClient -->|"HTTP and SSE"| cRouters
    cRouters -->|"validates payloads"| cSchemas
    cRouters -->|"creates and queries"| cModels
    cModels -->|"database sessions"| cDatabase
    cMigrations -->|"updates schema"| cDatabase
    cRouters -->|"starts background work"| cRunner
    cRunner -->|"tracks tasks and events"| cState
    cRunner -->|"runs browser task"| cBrowser
    cBrowser -->|"uses model"| cProvider
    cBrowser -->|"interacts with"| cTarget
    cRunner -->|"saves screenshots and GIFs"| cArtifacts
    cArtifacts -->|"writes files"| cFiles
    cArtifacts -->|"stores metadata"| cModels
    cRouters -->|"serves artifact URLs"| cReact
~~~

### Component Inventory

| Component | Layer | Type | Responsibility |
|---|---|---|---|
| React pages and components | Presentation | React UI | Manage products, suites, tests, runs, and reports |
| Typed API client | Presentation | Frontend service | Make typed HTTP requests and subscribe to run events |
| FastAPI resource routers | API | Route handlers | Validate and serve product, suite, test, run, and report operations |
| Run service | API and orchestration | Async service | Build test tasks, create run records, launch agents, and finalize suite runs |
| Async task and event state | API and orchestration | In-memory state | Track asyncio tasks, event queues, and browser concurrency |
| Pydantic schemas | Data boundary | Request and response models | Validate API payloads and serialize results |
| SQLAlchemy models | Data access | ORM models | Represent test definitions, run state, and artifact metadata |
| Alembic migrations | Data access | Migration system | Apply database schema changes |
| PostgreSQL | Data access | Relational database | Persist product, test, run, and artifact metadata |
| browser-use agent | Execution | Browser automation | Execute natural-language tasks in a browser |
| Artifact service | Execution and evidence | File and metadata service | Save screenshots and GIFs and associate them with runs |
| LLM provider | External integration | Model API | Interpret the task and guide browser actions |
| Target website | External integration | Test system | Application against which the browser journey is executed |
