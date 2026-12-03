from fastapi.testclient import TestClient

from app.core.indicators import INDICATORS, IndicatorKey
from app.main import app
from app.schemas.indicators import Point
from app.services.indicators import compute_stats, states_average


def test_openapi_exposes_indicator_routes():
    schema = TestClient(app).get("/openapi.json").json()
    paths = ("/indicators", "/indicators/{key}", "/states", "/states/geometry", "/states/{uf}")
    for path in paths:
        assert path in schema["paths"]


def test_every_indicator_key_is_registered():
    assert set(INDICATORS) == set(IndicatorKey)


def test_unknown_uf_returns_404():
    assert TestClient(app).get("/states/XX").status_code == 404


def _pts(*pairs: tuple[int, float]) -> list[Point]:
    return [Point(year=y, value=v) for y, v in pairs]


def test_compute_stats_mean_change_and_ranks():
    series = {
        "SP": _pts((2020, 100), (2021, 200)),
        "RJ": _pts((2020, 50), (2021, 300)),
        "AC": _pts((2020, 10), (2021, 20)),
    }
    stats = compute_stats(series)

    assert stats["SP"].mean == 150
    assert stats["SP"].change_pct == 100
    assert stats["RJ"].max.year == 2021
    assert stats["AC"].min.value == 10
    # Último ano: RJ 300 > SP 200 > AC 20; média: RJ 175 > SP 150 > AC 15
    assert [stats[uf].rank_latest for uf in ("RJ", "SP", "AC")] == [1, 2, 3]
    assert [stats[uf].rank_mean for uf in ("RJ", "SP", "AC")] == [1, 2, 3]


def test_states_average_handles_years_missing_for_some_states():
    series = {"SP": _pts((2020, 10), (2021, 30)), "RJ": _pts((2021, 10))}
    assert states_average(series) == _pts((2020, 10), (2021, 20))


def test_every_state_label_point_is_inside_its_bounds():
    from app.core.states import STATES

    assert len(STATES) == 27
    for s in STATES:
        (south, west), (north, east) = s.bounds
        lat, lng = s.center
        assert south < lat < north and west < lng < east, s.uf


def test_state_codes_are_unique_ibge_codes():
    from app.core.states import BY_CODE, STATES

    assert len(BY_CODE) == len(STATES) == 27
    assert BY_CODE["35"].uf == "SP" and BY_CODE["53"].uf == "DF"
