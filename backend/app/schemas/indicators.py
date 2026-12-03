from typing import Literal

from pydantic import BaseModel

from app.core.indicators import IndicatorKey


class Point(BaseModel):
    year: int
    value: float


class StateOut(BaseModel):
    uf: str
    name: str
    region: str
    center: tuple[float, float]
    """Ponto do rótulo da UF no mapa: (lat, lng)."""
    bounds: tuple[tuple[float, float], tuple[float, float]]
    """Retângulo da parte continental: ((sul, oeste), (norte, leste))."""
    code: str
    """Código IBGE da UF."""


class IndicatorMeta(BaseModel):
    key: IndicatorKey
    label: str
    unit: str
    description: str
    source: str
    years: list[int]


class SeriesStats(BaseModel):
    """Estatísticas da série histórica de uma UF para um indicador."""

    mean: float
    min: Point
    max: Point
    first: Point
    latest: Point
    change_pct: float | None
    """Variação entre o primeiro e o último ano da série, em %."""
    rank_latest: int
    """Posição da UF no último ano disponível (1 = maior valor)."""
    rank_mean: int
    """Posição da UF pela média histórica (1 = maior valor)."""


class StateIndicator(StateOut, SeriesStats):
    series: list[Point]


class IndicatorDetail(IndicatorMeta):
    states: list[StateIndicator]
    states_average: list[Point]
    """Média simples entre as UFs, ano a ano (referência para comparação)."""


class StateIndicatorProfile(IndicatorMeta, SeriesStats):
    series: list[Point]
    states_average: list[Point]
    states_count: int


class StateProfile(StateOut):
    indicators: list[StateIndicatorProfile]


class StateFeature(BaseModel):
    type: Literal["Feature"] = "Feature"
    properties: StateOut
    geometry: dict


class StatesGeometry(BaseModel):
    """Divisas das UFs como GeoJSON FeatureCollection (coordenadas lng/lat)."""

    type: Literal["FeatureCollection"] = "FeatureCollection"
    features: list[StateFeature]
