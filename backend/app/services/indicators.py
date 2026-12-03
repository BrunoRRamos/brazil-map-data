from collections import defaultdict
from statistics import fmean

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.indicators import INDICATORS, IndicatorDef, IndicatorKey
from app.core.states import BY_NAME, BY_UF
from app.schemas.indicators import (
    IndicatorDetail,
    IndicatorMeta,
    Point,
    SeriesStats,
    StateIndicator,
    StateIndicatorProfile,
    StateProfile,
)


async def load_series(session: AsyncSession, ind: IndicatorDef) -> dict[str, list[Point]]:
    """Série histórica do indicador por sigla de UF, em ordem de ano."""
    model = ind.model
    rows = await session.execute(
        select(model.state_name, model.year, ind.value).order_by(model.state_name, model.year)
    )
    series: dict[str, list[Point]] = defaultdict(list)
    for name, year, value in rows:
        state = BY_NAME.get(name)
        if state is None:  # nome fora da tabela de UFs: ignora em vez de expor dado sem sigla
            continue
        series[state.uf].append(Point(year=year, value=float(value) * ind.scale))
    return dict(series)


def _ranks(values: dict[str, float]) -> dict[str, int]:
    ordered = sorted(values, key=values.__getitem__, reverse=True)
    return {uf: i + 1 for i, uf in enumerate(ordered)}


def compute_stats(series: dict[str, list[Point]]) -> dict[str, SeriesStats]:
    latest = {uf: pts[-1].value for uf, pts in series.items() if pts}
    means = {uf: fmean(p.value for p in pts) for uf, pts in series.items() if pts}
    rank_latest, rank_mean = _ranks(latest), _ranks(means)

    stats: dict[str, SeriesStats] = {}
    for uf, pts in series.items():
        if not pts:
            continue
        first, last = pts[0], pts[-1]
        stats[uf] = SeriesStats(
            mean=means[uf],
            min=min(pts, key=lambda p: p.value),
            max=max(pts, key=lambda p: p.value),
            first=first,
            latest=last,
            change_pct=(last.value / first.value - 1) * 100 if first.value else None,
            rank_latest=rank_latest[uf],
            rank_mean=rank_mean[uf],
        )
    return stats


def states_average(series: dict[str, list[Point]]) -> list[Point]:
    by_year: dict[int, list[float]] = defaultdict(list)
    for pts in series.values():
        for p in pts:
            by_year[p.year].append(p.value)
    return [Point(year=y, value=fmean(v)) for y, v in sorted(by_year.items())]


def meta(ind: IndicatorDef, series: dict[str, list[Point]]) -> IndicatorMeta:
    years = sorted({p.year for pts in series.values() for p in pts})
    return IndicatorMeta(
        key=ind.key,
        label=ind.label,
        unit=ind.unit,
        description=ind.description,
        source=ind.source,
        years=years,
    )


async def indicator_detail(session: AsyncSession, key: IndicatorKey) -> IndicatorDetail:
    ind = INDICATORS[key]
    series = await load_series(session, ind)
    stats = compute_stats(series)
    states = [
        StateIndicator(**BY_UF[uf]._asdict(), **stats[uf].model_dump(), series=series[uf])
        for uf in sorted(stats, key=lambda uf: stats[uf].rank_latest)
    ]
    return IndicatorDetail(
        **meta(ind, series).model_dump(),
        states=states,
        states_average=states_average(series),
    )


async def all_indicators_meta(session: AsyncSession) -> list[IndicatorMeta]:
    return [meta(ind, await load_series(session, ind)) for ind in INDICATORS.values()]


async def state_profile(session: AsyncSession, uf: str) -> StateProfile:
    state = BY_UF[uf]
    indicators: list[StateIndicatorProfile] = []
    for ind in INDICATORS.values():
        series = await load_series(session, ind)
        stats = compute_stats(series)
        if uf not in stats:
            continue
        indicators.append(
            StateIndicatorProfile(
                **meta(ind, series).model_dump(),
                **stats[uf].model_dump(),
                series=series[uf],
                states_average=states_average(series),
                states_count=len(stats),
            )
        )
    return StateProfile(**state._asdict(), indicators=indicators)
