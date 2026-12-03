"use client";

import { useEffect, useState } from "react";

import LineChart from "@/components/charts/LineChart";
import { useI18n } from "@/i18n/I18nProvider";
import {
  INDICATOR_ORDER,
  fetchStateProfile,
  type IndicatorKey,
  type StateIndicatorProfile,
  type StateProfile,
} from "@/lib/api";
import { yearRange } from "@/lib/format";

type StatePanelProps = {
  uf: string;
  activeIndicator: IndicatorKey;
  onIndicatorChange: (key: IndicatorKey) => void;
  onClose: () => void;
};

export default function StatePanel({ uf, activeIndicator, onIndicatorChange, onClose }: StatePanelProps) {
  const { t } = useI18n();
  const [profile, setProfile] = useState<StateProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchStateProfile(uf, controller.signal)
      .then((p) => {
        setProfile(p);
        setError(null);
      })
      .catch((err) => {
        if (err.name !== "AbortError") setError(String(err.message ?? err));
      });
    return () => controller.abort();
  }, [uf]);

  // Ao trocar de UF, mantém o perfil anterior esmaecido até o novo chegar (sem salto de layout).
  const loading = profile?.uf !== uf;
  const indicators = profile
    ? INDICATOR_ORDER.map((k) => profile.indicators.find((i) => i.key === k)).filter(
        (i): i is StateIndicatorProfile => i != null,
      )
    : [];

  return (
    <div className="flex flex-col">
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-hairline bg-surface/95 px-6 pt-5 pb-4 backdrop-blur">
        <div>
          <p className="text-[11px] font-medium tracking-[0.08em] text-ink-3 uppercase">
            {profile && !loading ? (t.regions[profile.region] ?? profile.region) : t.state.federativeUnit}
          </p>
          <h2 className="mt-1 flex items-center gap-2.5 text-xl font-semibold tracking-tight">
            {profile && !loading ? profile.name : t.common.loading}
            <span className="rounded-md bg-plane px-1.5 py-0.5 text-xs font-semibold text-ink-2 ring-1 ring-hairline">
              {uf}
            </span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-1 rounded-md px-2.5 py-1.5 text-[13px] text-ink-2 ring-1 ring-hairline hover:bg-plane hover:text-ink"
        >
          {t.state.back}
        </button>
      </div>

      {error && <p className="px-6 py-4 text-sm text-ink-2">{t.state.error(error)}</p>}

      <div className={`flex flex-col gap-3 p-4 transition-opacity ${loading ? "opacity-50" : ""}`}>
        {indicators.map((ind) => (
          <IndicatorCard
            key={ind.key}
            uf={uf}
            indicator={ind}
            active={ind.key === activeIndicator}
            onActivate={() => onIndicatorChange(ind.key)}
          />
        ))}
      </div>
    </div>
  );
}

function IndicatorCard({
  uf,
  indicator: ind,
  active,
  onActivate,
}: {
  uf: string;
  indicator: StateIndicatorProfile;
  active: boolean;
  onActivate: () => void;
}) {
  const { t, fmt: f } = useI18n();
  const text = t.indicators[ind.key];
  const fmt = (v: number) => f.value(ind.key, v);
  const byYearAvg = new Map(ind.states_average.map((p) => [p.year, p.value]));

  return (
    <article
      className={`rounded-xl border bg-surface p-4 transition-shadow ${
        active ? "border-ink/25 shadow-[0_8px_28px_-16px_rgba(25,25,25,0.35)]" : "border-hairline"
      }`}
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[13px] font-semibold">{text.label}</h3>
          <p className="text-[11px] text-ink-3">{text.description}</p>
        </div>
        <button
          type="button"
          onClick={onActivate}
          aria-pressed={active}
          className={`shrink-0 rounded-md px-2 py-1 text-[11px] ring-1 transition-colors ${
            active ? "bg-ink text-white ring-ink" : "text-ink-2 ring-hairline hover:bg-plane hover:text-ink"
          }`}
        >
          {active ? t.state.onMap : t.state.showOnMap}
        </button>
      </header>

      <div className="mt-3 flex items-end justify-between gap-4">
        <div>
          <p className="text-[26px] leading-none font-semibold tracking-tight">{fmt(ind.latest.value)}</p>
          <p className="mt-1.5 text-xs text-ink-3">
            {ind.latest.year} · {t.common.rankOf(f.ordinal(ind.rank_latest), ind.states_count)}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-5 gap-y-1 text-right">
          <dt className="text-[11px] text-ink-3">{t.state.historicalMean}</dt>
          <dt className="text-[11px] text-ink-3">{t.state.since(ind.first.year)}</dt>
          <dd className="text-[13px] font-medium">{fmt(ind.mean)}</dd>
          <dd className="text-[13px] font-medium">{f.pct(ind.change_pct)}</dd>
        </dl>
      </div>

      <div className="mt-4">
        <LineChart
          series={ind.series}
          reference={ind.states_average}
          seriesLabel={uf}
          referenceLabel={t.common.statesAverage}
          formatValue={fmt}
          formatTick={(v) => f.tick(ind.key, v)}
        />
      </div>

      <details className="group mt-2">
        <summary className="cursor-pointer list-none text-[11px] text-ink-3 hover:text-ink-2">
          <span className="group-open:hidden">{t.state.showData(yearRange(ind.series.map((p) => p.year)))}</span>
          <span className="hidden group-open:inline">{t.state.hideData}</span>
        </summary>
        <table className="mt-2 w-full text-xs tabular-nums">
          <thead>
            <tr className="text-ink-3">
              <th className="py-1 text-left font-normal">{t.state.year}</th>
              <th className="py-1 text-right font-normal">{uf}</th>
              <th className="py-1 text-right font-normal">{t.common.statesAverage}</th>
            </tr>
          </thead>
          <tbody>
            {[...ind.series].reverse().map((p) => (
              <tr key={p.year} className="border-t border-hairline">
                <td className="py-1">{p.year}</td>
                <td className="py-1 text-right font-medium">{f.full(ind.key, p.value)}</td>
                <td className="py-1 text-right text-ink-2">
                  {byYearAvg.has(p.year) ? f.full(ind.key, byYearAvg.get(p.year)!) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[10px] text-ink-3">{text.source}</p>
      </details>
    </article>
  );
}
