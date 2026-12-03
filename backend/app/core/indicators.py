"""Catálogo dos indicadores expostos pela API: de onde vem cada série e como descrevê-la."""

from dataclasses import dataclass
from enum import StrEnum

from sqlalchemy.orm import InstrumentedAttribute

from app.models.indicators import StateEducation, StateIncome, StatePib, StatePopulation


class IndicatorKey(StrEnum):
    pib = "pib"
    population = "population"
    income = "income"
    education = "education"


@dataclass(frozen=True)
class IndicatorDef:
    key: IndicatorKey
    label: str
    unit: str
    description: str
    source: str
    model: type
    value: InstrumentedAttribute
    # Multiplica o valor do banco para chegar à unidade exposta (o PIB é gravado em mil reais).
    scale: int = 1


INDICATORS: dict[IndicatorKey, IndicatorDef] = {
    d.key: d
    for d in (
        IndicatorDef(
            key=IndicatorKey.pib,
            label="PIB",
            unit="R$",
            description="Produto Interno Bruto a preços correntes",
            source="IBGE · Contas Regionais (agregado 5938)",
            model=StatePib,
            value=StatePib.pib,
            scale=1000,
        ),
        IndicatorDef(
            key=IndicatorKey.population,
            label="População",
            unit="pessoas",
            description="População residente estimada",
            source="IBGE · Estimativas de população (agregado 6579)",
            model=StatePopulation,
            value=StatePopulation.population,
        ),
        IndicatorDef(
            key=IndicatorKey.income,
            label="Renda per capita",
            unit="R$/mês",
            description="Rendimento médio mensal real domiciliar per capita",
            source="IBGE · PNAD Contínua (agregado 7395)",
            model=StateIncome,
            value=StateIncome.income_per_capita,
        ),
        IndicatorDef(
            key=IndicatorKey.education,
            label="Escolaridade",
            unit="anos",
            description="Média de anos de estudo das pessoas de 25 anos ou mais",
            source="IBGE · PNAD Contínua (agregado 7126)",
            model=StateEducation,
            value=StateEducation.years_of_study,
        ),
    )
}
