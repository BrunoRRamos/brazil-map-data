from models.state_education_model import state_education
from models.state_pib_model import state_budget
from pipeline.defs.extract.extract_state_education import parse_state_education
from pipeline.defs.extract.extract_state_pib import parse_state_pib
from pipeline.utils import iter_ibge_series


def _payload(series: dict[str, dict[str, str]]) -> list[dict]:
    """Resposta mínima da API de agregados do IBGE (v3): {UF: {ano: valor}}."""
    return [
        {
            "id": "37",
            "resultados": [
                {
                    "classificacoes": [],
                    "series": [
                        {"localidade": {"id": str(i), "nome": name}, "serie": values}
                        for i, (name, values) in enumerate(series.items())
                    ],
                }
            ],
        }
    ]


def test_iter_ibge_series_skips_missing_markers():
    payload = _payload({"Acre": {"2021": "10", "2022": "-", "2023": "...", "2024": "X", "2025": "9.5"}})
    assert list(iter_ibge_series(payload)) == [("Acre", 2021, "10"), ("Acre", 2025, "9.5")]


def test_parse_state_pib_returns_int_values():
    payload = _payload({"São Paulo": {"2022": "3000", "2023": "3444814033"}})
    assert parse_state_pib(payload) == [
        state_budget(state_name="São Paulo", year=2022, pib=3000),
        state_budget(state_name="São Paulo", year=2023, pib=3444814033),
    ]


def test_parse_state_education_keeps_decimals():
    payload = _payload({"Rondônia": {"2025": "9.2"}})
    assert parse_state_education(payload) == [
        state_education(state_name="Rondônia", year=2025, years_of_study=9.2)
    ]


def test_parse_state_geometry_keeps_code_and_geometry():
    from models.state_geometry_model import state_geometry
    from pipeline.defs.extract.extract_state_geometry import parse_state_geometry

    polygon = {"type": "Polygon", "coordinates": [[[-46.0, -23.0], [-45.0, -23.0], [-45.0, -22.0], [-46.0, -23.0]]]}
    payload = {"type": "FeatureCollection", "features": [{"properties": {"codarea": "35"}, "geometry": polygon}]}
    assert parse_state_geometry(payload) == [state_geometry(code="35", geometry=polygon)]
