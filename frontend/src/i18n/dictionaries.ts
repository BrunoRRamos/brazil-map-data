import type { IndicatorKey } from "@/lib/api";

import type { Locale } from "./config";

type IndicatorText = { label: string; description: string; source: string };

const pt = {
  meta: {
    title: "Atlas das UFs · Indicadores socioeconômicos",
    description:
      "PIB, população, renda per capita e escolaridade das Unidades da Federação, com séries históricas do IBGE.",
  },
  header: {
    title: "Atlas das UFs",
    subtitle: "Indicadores socioeconômicos das Unidades da Federação",
    source: "Fonte: IBGE · séries históricas por UF",
    language: "Idioma",
  },
  indicators: {
    pib: {
      label: "PIB",
      description: "Produto Interno Bruto a preços correntes",
      source: "IBGE · Contas Regionais (agregado 5938)",
    },
    population: {
      label: "População",
      description: "População residente estimada",
      source: "IBGE · Estimativas de população (agregado 6579)",
    },
    income: {
      label: "Renda per capita",
      description: "Rendimento médio mensal real domiciliar per capita",
      source: "IBGE · PNAD Contínua (agregado 7395)",
    },
    education: {
      label: "Escolaridade",
      description: "Média de anos de estudo das pessoas de 25 anos ou mais",
      source: "IBGE · PNAD Contínua (agregado 7126)",
    },
  } satisfies Record<IndicatorKey, IndicatorText>,
  regions: {
    Norte: "Região Norte",
    Nordeste: "Região Nordeste",
    Sudeste: "Região Sudeste",
    Sul: "Região Sul",
    "Centro-Oeste": "Região Centro-Oeste",
  } as Record<string, string>,
  controls: {
    indicator: "Indicador",
    period: "Período",
    year: "Ano",
    historicalMean: "Média histórica",
    heatmap: "Mapa de calor",
  },
  periodMean: (range: string) => `média ${range}`,
  common: {
    loading: "Carregando…",
    statesAverage: "Média das UFs",
    statesCount: (n: number) => `${n} UFs`,
    rankOf: (rank: string, n: number) => `${rank} de ${n} UFs`,
  },
  map: {
    ariaLabel: "Mapa das UFs",
    tooltipRank: (rank: string, n: number) => `${rank} de ${n} UFs · clique para ver a série`,
    noData: (period: string) => `Sem dado para ${period}`,
    loadingData: "Carregando dados…",
    errorTitle: "Não foi possível carregar os dados",
    errorBody: (url: string) => [
      "Verifique se a API está no ar em ",
      url,
      " e se o pipeline do IBGE já foi executado.",
    ],
  },
  legend: {
    title: "Quintis entre as UFs",
    noData: "Sem dado no período",
  },
  ranking: {
    loading: "Carregando indicadores…",
    overview: "Visão geral",
    hint: "Clique em uma UF no mapa ou na lista para ver as séries históricas.",
    highest: "Maior",
    lowest: "Menor",
    ariaLabel: (indicator: string, period: string) => `Ranking das UFs por ${indicator}, ${period}`,
  },
  state: {
    federativeUnit: "Unidade da Federação",
    back: "← Visão geral",
    error: (msg: string) => `Não foi possível carregar a UF (${msg}).`,
    onMap: "No mapa",
    showOnMap: "Ver no mapa",
    historicalMean: "Média histórica",
    since: (year: number) => `Desde ${year}`,
    showData: (range: string) => `Ver dados (${range})`,
    hideData: "Ocultar dados",
    year: "Ano",
  },
  chart: {
    noData: "sem dado",
    summary: (label: string, from: string, fromYear: number, to: string, toYear: number) =>
      `${label}: de ${from} em ${fromYear} a ${to} em ${toYear}. Use as setas para percorrer os anos.`,
  },
  units: {
    years: (value: string) => `${value} anos`,
  },
};

export type Dictionary = typeof pt;

const en: Dictionary = {
  meta: {
    title: "Brazilian States Atlas · Socioeconomic indicators",
    description:
      "GDP, population, per capita income and schooling for Brazil's 27 federative units, with IBGE historical series.",
  },
  header: {
    title: "Brazilian States Atlas",
    subtitle: "Socioeconomic indicators for Brazil's federative units",
    source: "Source: IBGE · historical series by state",
    language: "Language",
  },
  indicators: {
    pib: {
      label: "GDP",
      description: "Gross Domestic Product at current prices",
      source: "IBGE · Regional Accounts (table 5938)",
    },
    population: {
      label: "Population",
      description: "Estimated resident population",
      source: "IBGE · Population estimates (table 6579)",
    },
    income: {
      label: "Income per capita",
      description: "Average real monthly household income per capita",
      source: "IBGE · Continuous PNAD (table 7395)",
    },
    education: {
      label: "Schooling",
      description: "Average years of schooling, people aged 25 or older",
      source: "IBGE · Continuous PNAD (table 7126)",
    },
  },
  regions: {
    Norte: "North region",
    Nordeste: "Northeast region",
    Sudeste: "Southeast region",
    Sul: "South region",
    "Centro-Oeste": "Central-West region",
  },
  controls: {
    indicator: "Indicator",
    period: "Period",
    year: "Year",
    historicalMean: "Historical average",
    heatmap: "Heatmap",
  },
  periodMean: (range) => `${range} average`,
  common: {
    loading: "Loading…",
    statesAverage: "States average",
    statesCount: (n) => `${n} states`,
    rankOf: (rank, n) => `${rank} of ${n} states`,
  },
  map: {
    ariaLabel: "Map of Brazilian states",
    tooltipRank: (rank, n) => `${rank} of ${n} states · click to see the series`,
    noData: (period) => `No data for ${period}`,
    loadingData: "Loading data…",
    errorTitle: "Could not load the data",
    errorBody: (url) => [
      "Check that the API is running at ",
      url,
      " and that the IBGE pipeline has been run.",
    ],
  },
  legend: {
    title: "Quintiles across states",
    noData: "No data for the period",
  },
  ranking: {
    loading: "Loading indicators…",
    overview: "Overview",
    hint: "Click a state on the map or in the list to see its historical series.",
    highest: "Highest",
    lowest: "Lowest",
    ariaLabel: (indicator, period) => `States ranked by ${indicator}, ${period}`,
  },
  state: {
    federativeUnit: "Federative unit",
    back: "← Overview",
    error: (msg) => `Could not load the state (${msg}).`,
    onMap: "On map",
    showOnMap: "Show on map",
    historicalMean: "Historical average",
    since: (year) => `Since ${year}`,
    showData: (range) => `Show data (${range})`,
    hideData: "Hide data",
    year: "Year",
  },
  chart: {
    noData: "no data",
    summary: (label, from, fromYear, to, toYear) =>
      `${label}: from ${from} in ${fromYear} to ${to} in ${toYear}. Use the arrow keys to move through the years.`,
  },
  units: {
    years: (value) => `${value} years`,
  },
};

const dictionaries: Record<Locale, Dictionary> = { pt, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
