# pipeline

## Getting started

### Installing dependencies

**Option 1: uv**

Ensure [`uv`](https://docs.astral.sh/uv/) is installed following their [official documentation](https://docs.astral.sh/uv/getting-started/installation/).

Create a virtual environment, and install the required dependencies using _sync_:

```bash
uv sync
```

Then, activate the virtual environment:

| OS | Command |
| --- | --- |
| MacOS | ```source .venv/bin/activate``` |
| Windows | ```.venv\Scripts\activate``` |

**Option 2: pip**

Install the python dependencies with [pip](https://pypi.org/project/pip/):

```bash
python3 -m venv .venv
```

Then activate the virtual environment:

| OS | Command |
| --- | --- |
| MacOS | ```source .venv/bin/activate``` |
| Windows | ```.venv\Scripts\activate``` |

Install the required dependencies:

```bash
pip install -e ".[dev]"
```

### Running Dagster

Start the Dagster UI web server:

```bash
dg dev
```

Open http://localhost:3000 in your browser to see the project.

### Indicadores do IBGE

O job `ibge_job` materializa os grupos `Extract` (busca PIB, população, renda per capita e anos de
estudo por UF na API do IBGE) e `Load` (upsert nas tabelas `state_pib`, `state_population`,
`state_income` e `state_education`). Não há schedule.

Na raiz do repositório:

```bash
make db       # sobe o Postgres e cria o banco "dagster" e as tabelas, se faltarem
make ingest   # dispara o ibge_job (equivale a: uv run dg launch --job ibge_job)
```

Também dá para rodar pela UI (`make dagster`, depois Jobs → ibge_job → Materialize all).

## Learn more

To learn more about this template and Dagster in general:

- [Dagster Documentation](https://docs.dagster.io/)
- [Dagster University](https://courses.dagster.io/)
- [Dagster Slack Community](https://dagster.io/slack)
