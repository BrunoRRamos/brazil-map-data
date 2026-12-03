import json

import dagster as dg
from sqlalchemy import text

from models.state_education_model import state_education
from models.state_geometry_model import state_geometry
from models.state_income_model import state_income
from models.state_pib_model import state_budget
from models.state_population_model import state_population
from pipeline.resources import PostgresResource
from pipeline.utils import upsert_state_rows


def _load(context: dg.AssetExecutionContext, postgres: PostgresResource, table: str, rows: list) -> dg.MaterializeResult:
    count = upsert_state_rows(postgres.get_engine(), table, rows)
    context.log.info(f"{count} registros carregados em {table}")
    return dg.MaterializeResult(metadata={"row_count": count, "table": table})


@dg.asset(group_name="Load", kinds={"postgres"})
def load_state_pib(
    context: dg.AssetExecutionContext,
    extract_state_pib: list[state_budget],
    postgres: PostgresResource,
) -> dg.MaterializeResult:
    """Carrega o PIB estadual na tabela `state_pib` (upsert por UF e ano)."""
    return _load(context, postgres, "state_pib", extract_state_pib)


@dg.asset(group_name="Load", kinds={"postgres"})
def load_state_population(
    context: dg.AssetExecutionContext,
    extract_state_population: list[state_population],
    postgres: PostgresResource,
) -> dg.MaterializeResult:
    """Carrega a população estadual na tabela `state_population` (upsert por UF e ano)."""
    return _load(context, postgres, "state_population", extract_state_population)


@dg.asset(group_name="Load", kinds={"postgres"})
def load_state_income(
    context: dg.AssetExecutionContext,
    extract_state_income: list[state_income],
    postgres: PostgresResource,
) -> dg.MaterializeResult:
    """Carrega a renda per capita estadual na tabela `state_income` (upsert por UF e ano)."""
    return _load(context, postgres, "state_income", extract_state_income)


@dg.asset(group_name="Load", kinds={"postgres"})
def load_state_education(
    context: dg.AssetExecutionContext,
    extract_state_education: list[state_education],
    postgres: PostgresResource,
) -> dg.MaterializeResult:
    """Carrega a média de anos de estudo estadual na tabela `state_education` (upsert por UF e ano)."""
    return _load(context, postgres, "state_education", extract_state_education)


# Sem schedule: os dados do IBGE mudam no máximo uma vez por ano; execute pela UI quando quiser atualizar.
ibge_job = dg.define_asset_job(
    "ibge_job",
    selection=dg.AssetSelection.groups("Extract", "Load"),
)


@dg.asset(group_name="Load", kinds={"postgres"})
def load_state_geometry(
    context: dg.AssetExecutionContext,
    extract_state_geometry: list[state_geometry],
    postgres: PostgresResource,
) -> dg.MaterializeResult:
    """Carrega as divisas das UFs na tabela `state_geometry` (upsert pelo código IBGE)."""
    stmt = text(
        """
        INSERT INTO state_geometry (code, geometry)
        VALUES (:code, CAST(:geometry AS jsonb))
        ON CONFLICT (code) DO UPDATE
        SET geometry = EXCLUDED.geometry,
            updated_at = now()
        """
    )
    records = [{"code": g.code, "geometry": json.dumps(g.geometry)} for g in extract_state_geometry]
    with postgres.get_engine().begin() as conn:
        conn.execute(stmt, records)
    context.log.info(f"{len(records)} geometrias carregadas em state_geometry")
    return dg.MaterializeResult(metadata={"row_count": len(records), "table": "state_geometry"})
