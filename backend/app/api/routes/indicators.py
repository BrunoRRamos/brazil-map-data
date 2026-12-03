from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.indicators import IndicatorKey
from app.core.states import BY_CODE, BY_UF, STATES
from app.db.session import get_session
from app.models.indicators import StateGeometry
from app.schemas.indicators import (
    IndicatorDetail,
    IndicatorMeta,
    StateFeature,
    StateOut,
    StateProfile,
    StatesGeometry,
)
from app.services import indicators as service

Session = Annotated[AsyncSession, Depends(get_session)]

indicators_router = APIRouter(prefix="/indicators", tags=["indicators"])
states_router = APIRouter(prefix="/states", tags=["states"])


@indicators_router.get("", response_model=list[IndicatorMeta])
async def list_indicators(session: Session) -> list[IndicatorMeta]:
    """Indicadores disponíveis, com unidade, fonte e anos presentes no banco."""
    return await service.all_indicators_meta(session)


@indicators_router.get("/{key}", response_model=IndicatorDetail)
async def get_indicator(key: IndicatorKey, session: Session) -> IndicatorDetail:
    """Série histórica de todas as UFs para um indicador, com média, mínimo, máximo,
    variação e ranking de cada UF, além da média entre UFs ano a ano."""
    return await service.indicator_detail(session, key)


@states_router.get("", response_model=list[StateOut])
async def list_states() -> list[StateOut]:
    return [StateOut(**s._asdict()) for s in STATES]


# Declarada antes de "/{uf}" para "geometry" não ser lido como sigla.
@states_router.get("/geometry", response_model=StatesGeometry)
async def get_states_geometry(session: Session) -> StatesGeometry:
    """Divisas das UFs (malha do IBGE carregada pelo pipeline) como GeoJSON FeatureCollection."""
    rows = await session.scalars(select(StateGeometry).order_by(StateGeometry.code))
    features = [
        StateFeature(properties=StateOut(**BY_CODE[row.code]._asdict()), geometry=row.geometry)
        for row in rows
        if row.code in BY_CODE
    ]
    return StatesGeometry(features=features)


@states_router.get("/{uf}", response_model=StateProfile)
async def get_state(
    uf: Annotated[str, Path(min_length=2, max_length=2, description="Sigla da UF, ex.: SP")],
    session: Session,
) -> StateProfile:
    """Séries históricas e estatísticas dos quatro indicadores para uma UF."""
    uf = uf.upper()
    if uf not in BY_UF:
        raise HTTPException(status_code=404, detail=f"UF desconhecida: {uf}")
    return await service.state_profile(session, uf)
