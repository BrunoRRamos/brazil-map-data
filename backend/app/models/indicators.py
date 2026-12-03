from datetime import datetime

from sqlalchemy import BigInteger, DateTime, Integer, Numeric, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class _StateYear:
    """Colunas comuns às tabelas de db/init/02-ibge-indicators.sql (populadas pelo Dagster)."""

    state_name: Mapped[str] = mapped_column(String(100), primary_key=True)
    year: Mapped[int] = mapped_column(Integer, primary_key=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class StatePib(_StateYear, Base):
    __tablename__ = "state_pib"
    pib: Mapped[int] = mapped_column(BigInteger)


class StatePopulation(_StateYear, Base):
    __tablename__ = "state_population"
    population: Mapped[int] = mapped_column(BigInteger)


class StateIncome(_StateYear, Base):
    __tablename__ = "state_income"
    income_per_capita: Mapped[int] = mapped_column(Integer)


class StateEducation(_StateYear, Base):
    __tablename__ = "state_education"
    years_of_study: Mapped[float] = mapped_column(Numeric(4, 1, asdecimal=False))


class StateGeometry(Base):
    """Divisas das UFs (malha do IBGE), em db/init/02-ibge-geometry.sql, populadas pelo Dagster."""

    __tablename__ = "state_geometry"
    code: Mapped[str] = mapped_column(String(2), primary_key=True)
    geometry: Mapped[dict] = mapped_column(JSONB)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
