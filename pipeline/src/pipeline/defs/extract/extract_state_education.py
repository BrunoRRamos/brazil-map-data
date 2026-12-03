import dagster as dg

from models.state_education_model import state_education
from pipeline.utils import fetch_api_data, iter_ibge_series

# Agregado 7126, variável 3593: número médio de anos de estudo, 2016–2025 (sem 2020 e 2021), todas as UFs,
# filtrado em Sexo = Total (2[6794]) e Grupo de idade = 25 anos ou mais (58[108866]).
IBGE_STATE_EDUCATION_URL = (
    "https://servicodados.ibge.gov.br/api/v3/agregados/7126/periodos/2016-2025/variaveis/3593"
    "?localidades=N3[all]&classificacao=2[6794]|58[108866]"
)


def parse_state_education(payload: list[dict]) -> list[state_education]:
    return [
        state_education(state_name=name, year=year, years_of_study=float(value))
        for name, year, value in iter_ibge_series(payload)
    ]


@dg.asset(group_name="Extract")
def extract_state_education(context: dg.AssetExecutionContext) -> list[state_education]:
    """Média de anos de estudo (25 anos ou mais) por UF, de 2016 a 2025 (sem 2020 e 2021)."""
    educations = parse_state_education(fetch_api_data(IBGE_STATE_EDUCATION_URL))
    context.log.info(f"{len(educations)} registros de anos de estudo estaduais extraídos")
    return educations
