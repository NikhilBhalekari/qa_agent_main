# QA Agent

## Natural-language browser testing, made observable

QA Agent lets a team describe browser checks in plain language, run them against a real website, and inspect what happened through run history and browser artifacts.

> **Presentation summary:** organize tests by product and suite, describe the steps and expected outcome, choose an AI model, run the browser agent, and review the result.

## The problem and the approach

| Traditional end-to-end testing | QA Agent |
|---|---|
| Write and maintain browser automation scripts | Describe browser actions in natural language |
| Selector changes can make scripts brittle | A browser agent interprets the requested task |
| Failures can be hard to reproduce | Run status, step events, and artifacts provide context |
| Test collections are often managed separately | Products group suites; suites group test cases |

QA Agent complements conventional automated tests. It is especially useful for exploratory user journeys and checks where the expected behavior is easier to explain than to encode as selectors.

## How a test is organized

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
~~~mermaid
flowchart TD
    Product["Product"]
    Suite["Test suite"]
    Case["Test case"]
    Steps["Ordered browser steps"]
    Evaluation["Expected outcome"]
    Run["Browser run"]
    Report["Status and artifacts"]

    Product -->|"contains"| Suite
    Suite -->|"contains"| Case
    Case -->|"defines"| Steps
    Case -->|"defines"| Evaluation
    Steps -->|"executed as"| Run
    Evaluation -->|"used to assess"| Run
    Run -->|"produces"| Report
~~~

For example, a product could be **OpenCart local**, a suite **Storefront smoke tests**, and one test case **Homepage shows featured products**.

## What happens when a test runs

1. A user starts a test case or a complete suite from the QA Agent interface.
2. The backend builds a browser task from the case label, ordered steps, and evaluation criteria.
3. The browser agent uses the selected LLM provider and opens a browser to interact with the target website.
4. The backend records run status and streams progress events to the UI.
5. The run result and any generated screenshots or GIFs can be inspected later.

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
~~~mermaid
flowchart LR
    Author["QA engineer"]
    UI["QA Agent web UI"]
    API["FastAPI API"]
    Runner["Browser agent"]
    Target["Local or remote test website"]
    Model["LLM provider"]
    Database[("PostgreSQL")]
    Artifacts["Screenshots and GIFs"]

    Author -->|"creates and starts tests"| UI
    UI -->|"REST requests and SSE updates"| API
    API -->|"stores cases and run state"| Database
    API -->|"starts background run"| Runner
    Runner -->|"interprets task"| Model
    Runner -->|"interacts with pages"| Target
    Runner -->|"saves run evidence"| Artifacts
    Runner -->|"updates result and status"| Database
    Artifacts -->|"shown in run details"| UI
~~~

For the local OpenCart example, the storefront is the **test target**, not a component of QA Agent. The configured browser and operating environment must be able to reach the target URL.

## Example: OpenCart storefront

The local demo target is [Your Store](http://localhost/opencart/upload/). Its homepage displayed featured products when inspected. The following is a **proposed starter suite**, not a report of automated tests already run:

**Product:** OpenCart local

**Suite:** Storefront smoke tests

| Proposed test case | Example evaluation |
|---|---|
| Homepage shows featured products | The storefront home page and Featured product cards are visible. |
| Search finds a product | Searching for `MacBook` displays a matching product. |
| Product details open | The selected product page shows its name and price. |
| Add product to cart | The cart count changes after adding a product. |

### Starter coverage chart

Each bar represents **one proposed test case**. These are sample cases to create, not live coverage or execution metrics.

```text
Homepage       | #
Search         | #
Product detail | #
Cart           | #
```

### Example case to enter in QA Agent

- **Label:** Homepage shows featured products
- **Evaluation criteria:** The Your Store homepage loads, and the Featured section shows product cards.
- **Steps:**

  ```text
  Navigate to http://localhost/opencart/upload/
  Verify the page is titled Your Store
  Verify the Featured section and product cards are visible
  ```

Use the full target URL as the first step so the browser agent knows which website to open. Keep steps concrete and keep the evaluation focused on observable results. Use a disposable test account and safe test data for account or checkout flows; do not place a real order during a demo.

## Technology at a glance

| Area | Technology | Role |
|---|---|---|
| Web interface | React 19, TypeScript, Vite 6 | Test authoring, run controls, dashboards, and reports |
| API | FastAPI, Python | Product, suite, test, run, and report endpoints |
| Persistence | PostgreSQL, SQLAlchemy, Alembic | Store test definitions, run state, and artifact metadata |
| Browser execution | browser-use | Operate a real browser using the natural-language task |
| Model integrations | LangChain provider integrations | Connect supported OpenAI, Azure OpenAI, Anthropic, or Google models |
| Live updates | Server-Sent Events (SSE) | Stream run progress to the frontend |
| Run evidence | Local artifact files | Save screenshots and GIFs for review |

The repository supports a pnpm workspace for the frontend and `uv` for Python dependency management. The database and artifact storage used in the local development setup are not a production deployment architecture.

## Live-demo sequence

1. Open QA Agent at [http://localhost:5173](http://localhost:5173).
2. Create the **OpenCart local** product.
3. Create its **Storefront smoke tests** suite.
4. Add the homepage test above, including the URL, steps, and evaluation criteria.
5. Start the run, then show its status and any captured evidence under **Runs** or **Reports**.

### Before starting the browser run

- Keep the OpenCart site running and confirm `http://localhost/opencart/upload/` opens in a browser.
- Configure a supported provider API key in `backend/.env`; never include the key in slides or source control.
- Ensure the selected provider supports the model name chosen in the run dialog.
- Remember that running a suite starts browser runs for its test cases.

## Key takeaway

QA Agent connects human-readable test intent with real browser execution and reviewable evidence. Teams can start with one product and a handful of high-value user journeys, then expand coverage as the application and test data evolve.

## Supporting architecture detail

See [the architecture diagram](.github/modernize/assessment/engines/facts/architecture-diagram.md) for the application layers, component relationships, and implementation inventory.
