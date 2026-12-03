import dagster as dg

from models.state_population_model import state_population
from pipeline.utils import fetch_api_data, iter_ibge_series

# Agregado 6579, variável 9324: população residente estimada (Pessoas), 2001–2026, todas as UFs.
# A API não retorna estimativa para 2007, 2010, 2022 e 2023.
IBGE_STATE_POPULATION_URL = (
    "https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/2001-2026/variaveis/9324"
    "?localidades=N3[all]"
)


def parse_state_population(payload: list[dict]) -> list[state_population]:
    return [
        state_population(state_name=name, year=year, population=int(value))
        for name, year, value in iter_ibge_series(payload)
    ]


@dg.asset(group_name="Extract")
def extract_state_population(context: dg.AssetExecutionContext) -> list[state_population]:
    """População residente estimada por UF, de 2001 a 2026 (sem 2007, 2010, 2022 e 2023)."""
    populations = parse_state_population(fetch_api_data(IBGE_STATE_POPULATION_URL))
    context.log.info(f"{len(populations)} registros de população estadual extraídos")
    return populations
