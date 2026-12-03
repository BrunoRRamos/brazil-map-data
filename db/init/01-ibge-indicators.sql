-- Indicadores estaduais do IBGE: escritos pelo Dagster (assets do grupo "Load"), lidos pelo backend.
-- Executado apenas na primeira inicialização do volume do Postgres; num volume já existente,
-- rode este arquivo manualmente (ver README do pipeline).

-- PIB a preços correntes, em mil reais (agregado 5938, variável 37)
CREATE TABLE IF NOT EXISTS state_pib (
    state_name  VARCHAR(100) NOT NULL,
    year        INTEGER NOT NULL,
    pib         BIGINT NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (state_name, year)
);

-- População residente estimada (agregado 6579, variável 9324)
CREATE TABLE IF NOT EXISTS state_population (
    state_name  VARCHAR(100) NOT NULL,
    year        INTEGER NOT NULL,
    population  BIGINT NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (state_name, year)
);

-- Rendimento médio mensal real domiciliar per capita, em reais (agregado 7395, variável 4196)
CREATE TABLE IF NOT EXISTS state_income (
    state_name         VARCHAR(100) NOT NULL,
    year               INTEGER NOT NULL,
    income_per_capita  INTEGER NOT NULL,
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (state_name, year)
);

-- Média de anos de estudo, 25 anos ou mais (agregado 7126, variável 3593)
CREATE TABLE IF NOT EXISTS state_education (
    state_name      VARCHAR(100) NOT NULL,
    year            INTEGER NOT NULL,
    years_of_study  NUMERIC(4, 1) NOT NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (state_name, year)
);
