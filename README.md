# Map Data · Brazilian States Atlas

An interactive atlas of socioeconomic indicators for Brazil's 27 federative units (states + Federal District), built on official historical series from IBGE, Brazil's national statistics institute.

- **Heatmap** over an OpenStreetMap base map: every state is filled by GDP, population, per capita income or years of schooling, by year or by historical average, and labeled with its two-letter code. It can be switched on and off (outlines stay).
- **Click a state** to zoom in and see the historical series of all four indicators, compared with the average across states.
- **Ranking** of all states for the selected indicator and period.
- **Bilingual UI**: Portuguese (`/pt`) and English (`/en`).

## Architecture

```
IBGE API ──▶ Dagster (pipeline/) ──▶ Postgres ──▶ FastAPI (backend/) ──▶ Next.js (frontend/)
             extract + load jobs      (Docker)      series & stats API      map, charts, ranking
```

| Directory   | Stack                                                       | Port |
|-------------|-------------------------------------------------------------|------|
| `frontend/` | Next.js 16, React 19, Leaflet / react-leaflet, Tailwind 4   | 3000 |
| `backend/`  | FastAPI, SQLAlchemy (async), asyncpg                        | 8000 |
| `pipeline/` | Dagster: fetches IBGE series and loads them into Postgres   | 3001 |
| `db/`       | Postgres init scripts (indicator tables)                    | 5432 |

## Quick start

Requirements: **Docker** (running), **[uv](https://docs.astral.sh/uv/)**, **Node.js 20+** and **[pnpm](https://pnpm.io/)**.

```bash
make all
```

This creates the `.env` files, installs dependencies, starts Postgres, runs the Dagster job that loads the IBGE data, and starts every service:

| Service     | URL                          |
|-------------|------------------------------|
| Frontend    | http://localhost:3000        |
| API docs    | http://localhost:8000/docs   |
| Dagster UI  | http://localhost:3001        |

Press `Ctrl+C` to stop the services. Postgres keeps running in Docker until `make stop`.

## Make targets

| Command         | What it does                                                                 |
|-----------------|------------------------------------------------------------------------------|
| `make all`      | Everything from scratch: setup, database, data load and all services         |
| `make setup`    | Create missing `.env` files and install backend, pipeline and frontend deps  |
| `make db`       | Start Postgres and create the `dagster` database and indicator tables if missing |
| `make ingest`   | **Trigger the Dagster job `ibge_job`**: fetch the IBGE series and upsert them into Postgres |
| `make dev`      | Run API, frontend and Dagster UI together                                    |
| `make api` / `make web` / `make dagster` | Run a single service                                |
| `make test`     | Backend and pipeline tests                                                   |
| `make lint`     | Ruff (backend), ESLint and TypeScript (frontend)                             |
| `make stop`     | Stop Postgres (data is kept)                                                 |
| `make reset-db` | Delete the Postgres volume and recreate it (asks for confirmation)           |

Run `make` with no arguments to list them all. Ports can be overridden, e.g. `make dev WEB_PORT=4000`.

## Data pipeline

The job `ibge_job` runs two asset groups:

- **Extract**: calls the IBGE aggregates API (v3) for every state and year.
- **Load**: upserts the results into Postgres, keyed by `(state_name, year)`, so re-running the job is safe.

| Indicator           | IBGE table / variable | Years      | Missing years          | Table              |
|---------------------|-----------------------|------------|------------------------|--------------------|
| GDP (current prices)| 5938 / v37            | 2002–2023  | none                   | `state_pib`        |
| Population estimate | 6579 / v9324          | 2001–2026  | 2007, 2010, 2022, 2023 | `state_population` |
| Income per capita   | 7395 / v4196          | 2016–2025  | 2020                   | `state_income`     |
| Years of schooling (25+) | 7126 / v3593     | 2016–2025  | 2020, 2021             | `state_education`  |
| State boundaries    | Mesh API v4 (intermediate quality) | – | –            | `state_geometry`   |

There are two ways to run it:

- **CLI:** `make ingest`.
- **UI:** in the Dagster UI, open **Jobs → ibge_job → Materialize all**.

Both record the run in the same Postgres-backed Dagster instance (`pipeline/dagster_home`), so CLI runs also show up in the UI. The job has no schedule, because IBGE updates these series at most once a year.

## API

| Route                    | Returns |
|--------------------------|---------|
| `GET /indicators`        | Available indicators with unit, source and the years present in the database |
| `GET /indicators/{key}`  | For `pib`, `population`, `income` or `education`: the series of every state with mean, min, max, change since the first year and rank, plus the year-by-year average across states |
| `GET /states`            | All states: code, name, region, label point (`center`) and mainland bounding box (`bounds`) used by the map |
| `GET /states/geometry`   | State boundaries (IBGE mesh loaded by the pipeline) as a GeoJSON FeatureCollection |
| `GET /states/{uf}`       | Series and statistics of all four indicators for one state, e.g. `/states/SP` |

GDP is returned in reais; the database stores it in thousands of reais, as published by IBGE. Interactive docs are at http://localhost:8000/docs.

## Notes

- **Translations** live in `frontend/src/i18n/dictionaries.ts`. Visiting `/` redirects to `/pt` or `/en` based on the browser language (default: Portuguese).
- **Map**: base tiles come from OpenStreetMap (attribution shown on the map; see the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) before heavy or production use). State boundaries come from IBGE's mesh API through the pipeline and are served by `GET /states/geometry`; label positions come from `GET /states`. The frontend ships no boundary file. In the national view, the labels of RN, PB, AL and SE move into the ocean with a leader line so they don't overlap.
- **Heatmap colors**: a single blue scale split into quintiles. GDP and population are highly concentrated (São Paulo's GDP is ~137× Roraima's), so a linear scale would paint almost every state the same color.
- **TypeScript types from the API**: with the backend running, `pnpm gen:api` in `frontend/` generates `src/lib/api-types.ts` from FastAPI's OpenAPI schema.
- **Database schema**: Postgres runs `db/init/*.sql` only when the volume is first created. `make db` applies those scripts again on every run, and they are idempotent, so existing volumes stay up to date.
