import dagster as dg

from models.state_geometry_model import state_geometry
from pipeline.utils import fetch_api_data

# Malha das UFs na API de malhas do IBGE (v4): um polígono por UF, qualidade intermediária
# (~290 KB), suficiente para a visão nacional e o zoom em cada estado.
IBGE_STATE_GEOMETRY_URL = (
    "https://servicodados.ibge.gov.br/api/v4/malhas/paises/BR"
    "?formato=application/vnd.geo+json&qualidade=intermediaria&intrarregiao=UF"
)


def parse_state_geometry(payload: dict) -> list[state_geometry]:
    return [
        state_geometry(code=f["properties"]["codarea"], geometry=f["geometry"])
        for f in payload["features"]
    ]


@dg.asset(group_name="Extract")
def extract_state_geometry(context: dg.AssetExecutionContext) -> list[state_geometry]:
    """Divisas das 27 UFs (malha do IBGE)."""
    geometries = parse_state_geometry(fetch_api_data(IBGE_STATE_GEOMETRY_URL, timeout=120))
    context.log.info(f"{len(geometries)} geometrias de UF extraídas")
    return geometries
