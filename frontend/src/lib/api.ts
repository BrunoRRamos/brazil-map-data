import type { FeatureCollection, Geometry } from "geojson";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// Dica: rode `npm run gen:api` com o backend no ar para gerar os tipos
// a partir do OpenAPI do FastAPI em src/lib/api-types.ts.

export type IndicatorKey = "pib" | "population" | "income" | "education";

export const INDICATOR_ORDER: IndicatorKey[] = ["pib", "population", "income", "education"];

export type Point = { year: number; value: number };

export type IndicatorMeta = {
  key: IndicatorKey;
  label: string;
  unit: string;
  description: string;
  source: string;
  years: number[];
};

export type LatLng = [number, number];

/** UF com a geografia usada pelo mapa: ponto do rótulo e retângulo para o zoom. */
export type StateGeo = {
  uf: string;
  name: string;
  region: string;
  center: LatLng;
  bounds: [LatLng, LatLng];
  code: string;
};

export type SeriesStats = {
  mean: number;
  min: Point;
  max: Point;
  first: Point;
  latest: Point;
  change_pct: number | null;
  rank_latest: number;
  rank_mean: number;
};

export type StateIndicator = SeriesStats & {
  uf: string;
  name: string;
  region: string;
  series: Point[];
};

export type IndicatorDetail = IndicatorMeta & {
  states: StateIndicator[];
  states_average: Point[];
};

export type StateIndicatorProfile = IndicatorMeta &
  SeriesStats & {
    series: Point[];
    states_average: Point[];
    states_count: number;
  };

export type StateProfile = {
  uf: string;
  name: string;
  region: string;
  indicators: StateIndicatorProfile[];
};

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${path}`);
  return res.json() as Promise<T>;
}

export function fetchStates(signal?: AbortSignal) {
  return getJson<StateGeo[]>("/states", signal);
}

/** Divisas das UFs (malha do IBGE) como GeoJSON FeatureCollection. */
export function fetchStatesGeometry(signal?: AbortSignal) {
  return getJson<FeatureCollection<Geometry, StateGeo>>("/states/geometry", signal);
}

export function fetchIndicator(key: IndicatorKey, signal?: AbortSignal) {
  return getJson<IndicatorDetail>(`/indicators/${key}`, signal);
}

export function fetchStateProfile(uf: string, signal?: AbortSignal) {
  return getJson<StateProfile>(`/states/${encodeURIComponent(uf)}`, signal);
}
