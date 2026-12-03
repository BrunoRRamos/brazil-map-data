import dagster as dg

from models.state_income_model import state_income
from pipeline.utils import fetch_api_data, iter_ibge_series

# Agregado 7395, variável 4196: rendimento médio mensal real domiciliar per capita (R$),
# 2016–2025, todas as UFs. Não há dado para 2020.
IBGE_STATE_INCOME_URL = (
    "https://servicodados.ibge.gov.br/api/v3/agregados/7395/periodos/2016-2025/variaveis/4196"
    "?localidades=N3[all]"
)


def parse_state_income(payload: list[dict]) -> list[state_income]:
    return [
        state_income(state_name=name, year=year, income_per_capita=int(value))
        for name, year, value in iter_ibge_series(payload)
    ]


@dg.asset(group_name="Extract")
def extract_state_income(context: dg.AssetExecutionContext) -> list[state_income]:
    """Renda domiciliar per capita (R$/mês) por UF, de 2016 a 2025 (sem 2020)."""
    incomes = parse_state_income(fetch_api_data(IBGE_STATE_INCOME_URL))
    context.log.info(f"{len(incomes)} registros de renda estadual extraídos")
    return incomes
