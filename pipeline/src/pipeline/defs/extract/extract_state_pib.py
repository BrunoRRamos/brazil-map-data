import dagster as dg

from models.state_pib_model import state_budget
from pipeline.utils import fetch_api_data, iter_ibge_series

# Agregado 5938, variável 37: PIB a preços correntes (Mil Reais), 2002–2023, todas as UFs.
IBGE_STATE_PIB_URL = (
    "https://servicodados.ibge.gov.br/api/v3/agregados/5938/periodos/2002-2023/variaveis/37"
    "?localidades=N3[all]"
)


def parse_state_pib(payload: list[dict]) -> list[state_budget]:
    return [
        state_budget(state_name=name, year=year, pib=int(value))
        for name, year, value in iter_ibge_series(payload)
    ]


@dg.asset(group_name="Extract")
def extract_state_pib(context: dg.AssetExecutionContext) -> list[state_budget]:
    """PIB a preços correntes (Mil Reais) por UF, de 2002 a 2023."""
    budgets = parse_state_pib(fetch_api_data(IBGE_STATE_PIB_URL))
    context.log.info(f"{len(budgets)} registros de PIB estadual extraídos")
    return budgets
