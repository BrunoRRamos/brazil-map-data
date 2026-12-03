import re
from collections.abc import Iterator, Sequence
from dataclasses import asdict

import requests
from sqlalchemy import Engine, text

# O IBGE usa marcadores como "-", "..", "..." ou "X" quando não há valor numérico.
_NUMERIC_VALUE = re.compile(r"^\d+(\.\d+)?$")


def fetch_api_data(url: str, timeout: int = 30) -> list[dict] | dict:
    response = requests.get(url, timeout=timeout)
    response.raise_for_status()
    return response.json()


def iter_ibge_series(payload: list[dict]) -> Iterator[tuple[str, int, str]]:
    """Percorre a resposta da API de agregados do IBGE (v3) e gera (localidade, ano, valor).

    Valores não numéricos são ignorados; o valor é devolvido como string para cada
    chamador converter para int ou float.
    """
    for variavel in payload:
        for resultado in variavel["resultados"]:
            for serie in resultado["series"]:
                name = serie["localidade"]["nome"]
                for year, value in serie["serie"].items():
                    if _NUMERIC_VALUE.match(value):
                        yield name, int(year), value


def upsert_state_rows(engine: Engine, table: str, rows: Sequence[object]) -> int:
    """Faz upsert de dataclasses (com state_name e year) na tabela, pela chave (state_name, year).

    `table` e os nomes de coluna vêm do código (nome da tabela e campos do model), nunca de entrada externa.
    """
    if not rows:
        return 0
    records = [asdict(row) for row in rows]
    columns = list(records[0])
    value_columns = [c for c in columns if c not in ("state_name", "year")]
    stmt = text(
        f"""
        INSERT INTO {table} ({", ".join(columns)})
        VALUES ({", ".join(f":{c}" for c in columns)})
        ON CONFLICT (state_name, year) DO UPDATE
        SET {", ".join(f"{c} = EXCLUDED.{c}" for c in value_columns)},
            updated_at = now()
        """
    )
    with engine.begin() as conn:
        conn.execute(stmt, records)
    return len(records)
