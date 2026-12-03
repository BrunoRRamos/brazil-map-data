-- Divisas das UFs (malha do IBGE, qualidade intermediária): escritas pelo Dagster, lidas pelo backend.
-- Idempotente: o `make db` reaplica este arquivo em volumes já existentes.

CREATE TABLE IF NOT EXISTS state_geometry (
    code        VARCHAR(2) PRIMARY KEY, -- código IBGE da UF (ex.: 35 = SP)
    geometry    JSONB NOT NULL,         -- geometria GeoJSON (Polygon ou MultiPolygon), lng/lat
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
