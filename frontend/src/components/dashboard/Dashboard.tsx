"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import LeafletMap from "@/components/map";
import type { StatesGeometry } from "@/components/map/StatesLayer";
import {
  API_URL,
  INDICATOR_ORDER,
  fetchIndicator,
  fetchStates,
  fetchStatesGeometry,
  type IndicatorDetail,
  type IndicatorKey,
  type StateGeo,
} from "@/lib/api";
import { locales } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { yearRange } from "@/lib/format";
import { buildHeatScale } from "@/lib/scale";

import Controls, { type Period } from "./Controls";
import Legend from "./Legend";
import Ranking, { type RankedState } from "./Ranking";
import StatePanel from "./StatePanel";

// UF sem dado no período, com o mapa de calor ligado.
const NO_DATA_FILL = "#ebe8e1";

export default function Dashboard() {
  const { locale, t, fmt } = useI18n();
  const [states, setStates] = useState<StateGeo[]>([]);
  const [geometry, setGeometry] = useState<StatesGeometry | null>(null);
  const [details, setDetails] = useState<Partial<Record<IndicatorKey, IndicatorDetail>>>({});
  const [error, setError] = useState<string | null>(null);
  const [indicator, setIndicator] = useState<IndicatorKey>("pib");
  const [periods, setPeriods] = useState<Partial<Record<IndicatorKey, Period>>>({});
  const [heatmap, setHeatmap] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchStates(controller.signal),
      ...INDICATOR_ORDER.map((key) => fetchIndicator(key, controller.signal)),
    ])
      .then(([geo, ...list]) => {
        setStates(geo as StateGeo[]);
        setDetails(Object.fromEntries((list as IndicatorDetail[]).map((d) => [d.key, d])));
      })
      .catch((err) => {
        if (err.name !== "AbortError") setError(String(err.message ?? err));
      });
    // As divisas (~290 KB) carregam à parte: o mapa já funciona com as siglas enquanto chegam.
    fetchStatesGeometry(controller.signal)
      .then(setGeometry)
      .catch((err) => {
        if (err.name !== "AbortError") console.error("Falha ao carregar as divisas das UFs:", err);
      });
    return () => controller.abort();
  }, []);

  const detail = details[indicator];
  const years = useMemo(() => detail?.years ?? [], [detail]);
  const period: Period = periods[indicator] ?? years[years.length - 1] ?? "mean";

  const ranked = useMemo<RankedState[]>(() => {
    if (!detail) return [];
    return detail.states
      .map((s) => ({
        uf: s.uf,
        name: s.name,
        value: period === "mean" ? s.mean : s.series.find((p) => p.year === period)?.value,
      }))
      .filter((s): s is RankedState => s.value != null)
      .sort((a, b) => b.value - a.value);
  }, [detail, period]);

  const valueByUf = useMemo(() => new Map(ranked.map((s, i) => [s.uf, { ...s, rank: i + 1 }])), [ranked]);
  const scale = useMemo(() => buildHeatScale(ranked.map((s) => s.value)), [ranked]);

  const periodLabel = period === "mean" ? t.periodMean(yearRange(years)) : String(period);
  const text = detail ? t.indicators[detail.key] : null;

  const fillFor = useCallback(
    (uf: string): string | null => {
      if (!heatmap || !scale) return null;
      const entry = valueByUf.get(uf);
      return entry ? scale.colorFor(entry.value) : NO_DATA_FILL;
    },
    [heatmap, scale, valueByUf],
  );

  const tooltipFor = useCallback(
    (uf: string, name: string) => {
      const entry = valueByUf.get(uf);
      return (
        <div>
          <div className="text-[13px] font-semibold">{name}</div>
          {detail && entry ? (
            <>
              <div className="mt-0.5 text-xs text-ink-2">
                <span className="font-semibold text-ink">{fmt.value(detail.key, entry.value)}</span>
                {` · ${t.indicators[detail.key].label}, ${periodLabel}`}
              </div>
              <div className="mt-0.5 text-[11px] text-ink-3">
                {t.map.tooltipRank(fmt.ordinal(entry.rank), ranked.length)}
              </div>
            </>
          ) : (
            <div className="mt-0.5 text-xs text-ink-2">
              {detail ? t.map.noData(periodLabel) : t.map.loadingData}
            </div>
          )}
        </div>
      );
    },
    [detail, valueByUf, periodLabel, ranked.length, t, fmt],
  );

  const onSelect = useCallback((uf: string) => setSelected((cur) => (cur === uf ? null : uf)), []);

  return (
    <main className="flex h-screen min-h-0 flex-col">
      <header className="flex items-center justify-between gap-6 border-b border-hairline bg-surface px-6 py-3.5">
        <div className="flex items-center gap-3">
          <BrandMark />
          <div className="leading-tight">
            <h1 className="text-[15px] font-semibold tracking-tight">{t.header.title}</h1>
            <p className="text-xs text-ink-3">{t.header.subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-5">
          <p className="hidden text-xs text-ink-3 md:block">{t.header.source}</p>
          <nav aria-label={t.header.language} className="flex rounded-lg bg-plane p-0.5 ring-1 ring-hairline">
            {locales.map((l) => (
              <Link
                key={l}
                href={`/${l}`}
                hrefLang={l}
                aria-current={l === locale ? "true" : undefined}
                className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors ${
                  l === locale ? "bg-surface text-ink shadow-sm ring-1 ring-hairline" : "text-ink-3 hover:text-ink"
                }`}
              >
                {l}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <Controls
        indicator={indicator}
        onIndicatorChange={setIndicator}
        years={years}
        period={period}
        onPeriodChange={(p) => setPeriods((cur) => ({ ...cur, [indicator]: p }))}
        heatmap={heatmap}
        onHeatmapChange={setHeatmap}
      />

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(360px,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_440px] lg:grid-rows-1">
        <section className="relative min-h-0" aria-label={t.map.ariaLabel}>
          <LeafletMap
            states={states}
            geometry={geometry}
            fillFor={fillFor}
            selected={selected}
            onSelect={onSelect}
            tooltipFor={tooltipFor}
          />

          <div className="pointer-events-none absolute top-4 left-4 z-500 rounded-xl border border-hairline bg-surface/90 px-4 py-3 shadow-[0_6px_24px_-12px_rgba(25,25,25,0.25)] backdrop-blur">
            <p className="text-[11px] font-medium tracking-[0.08em] text-ink-3 uppercase">
              {text ? text.source : t.common.loading}
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight whitespace-nowrap text-ink">
              {text?.label ?? "—"}
              <span className="font-normal text-ink-3"> · {periodLabel}</span>
            </h2>
            {text && <p className="mt-0.5 text-sm text-ink-2">{text.description}</p>}
          </div>

          {heatmap && detail && scale && (
            <div className="absolute bottom-4 left-4 z-500">
              <Legend indicator={detail.key} scale={scale} hasNoData={ranked.length < detail.states.length} />
            </div>
          )}

          {error && (
            <div className="absolute inset-x-6 top-28 z-600 max-w-md rounded-lg border border-hairline bg-surface p-4 text-sm shadow-sm">
              <p className="font-semibold">{t.map.errorTitle}</p>
              <p className="mt-1 text-ink-2">
                {t.map.errorBody(API_URL).map((part, i) =>
                  part === API_URL ? (
                    <code key={i} className="font-mono text-xs">
                      {part}
                    </code>
                  ) : (
                    part
                  ),
                )}{" "}
                ({error})
              </p>
            </div>
          )}
        </section>

        <aside className="min-h-0 overflow-y-auto border-t border-hairline bg-surface lg:border-t-0 lg:border-l">
          {selected ? (
            <StatePanel
              uf={selected}
              activeIndicator={indicator}
              onIndicatorChange={setIndicator}
              onClose={() => setSelected(null)}
            />
          ) : (
            <Ranking
              detail={detail}
              ranked={ranked}
              periodLabel={periodLabel}
              heatmap={heatmap}
              colorFor={scale?.colorFor}
              onSelect={setSelected}
            />
          )}
        </aside>
      </div>
    </main>
  );
}

function BrandMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="7" fill="#191919" />
      <rect x="7" y="15" width="3" height="6" rx="1" fill="#6aabf1" />
      <rect x="12.5" y="11" width="3" height="10" rx="1" fill="#338ced" />
      <rect x="18" y="7" width="3" height="14" rx="1" fill="#ffffff" />
    </svg>
  );
}
