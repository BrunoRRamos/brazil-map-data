"use client";

import { useI18n } from "@/i18n/I18nProvider";
import { INDICATOR_ORDER, type IndicatorKey } from "@/lib/api";
import { yearRange } from "@/lib/format";

export type Period = number | "mean";

type ControlsProps = {
  indicator: IndicatorKey;
  onIndicatorChange: (key: IndicatorKey) => void;
  years: number[];
  period: Period;
  onPeriodChange: (period: Period) => void;
  heatmap: boolean;
  onHeatmapChange: (on: boolean) => void;
};

export default function Controls({
  indicator,
  onIndicatorChange,
  years,
  period,
  onPeriodChange,
  heatmap,
  onHeatmapChange,
}: ControlsProps) {
  const { t } = useI18n();
  const isMean = period === "mean";
  const yearIndex = isMean ? years.length - 1 : Math.max(0, years.indexOf(period));

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-hairline bg-surface px-6 py-3">
      <Field label={t.controls.indicator}>
        <div role="radiogroup" aria-label={t.controls.indicator} className="flex rounded-lg bg-plane p-0.5 ring-1 ring-hairline">
          {INDICATOR_ORDER.map((key) => {
            const active = key === indicator;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onIndicatorChange(key)}
                className={`rounded-md px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors ${
                  active ? "bg-ink font-medium text-white shadow-sm" : "text-ink-2 hover:text-ink"
                }`}
              >
                {t.indicators[key].label}
              </button>
            );
          })}
        </div>
      </Field>

      <Field label={t.controls.period}>
        <div className="flex items-center gap-4">
          <div className="flex rounded-lg bg-plane p-0.5 ring-1 ring-hairline">
            <PeriodTab active={!isMean} onClick={() => onPeriodChange(years[yearIndex] ?? "mean")}>
              {t.controls.year}
            </PeriodTab>
            <PeriodTab active={isMean} onClick={() => onPeriodChange("mean")}>
              {t.controls.historicalMean}
            </PeriodTab>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-9 text-right text-xs text-ink-3 tabular-nums">{years[0] ?? ""}</span>
            <input
              type="range"
              className="year-slider w-40 sm:w-56"
              min={0}
              max={Math.max(0, years.length - 1)}
              step={1}
              value={yearIndex}
              disabled={isMean || years.length < 2}
              aria-label={t.controls.year}
              aria-valuetext={isMean ? t.periodMean(yearRange(years)) : String(period)}
              onChange={(e) => onPeriodChange(years[Number(e.target.value)])}
            />
            <span className="w-9 text-xs text-ink-3 tabular-nums">{years[years.length - 1] ?? ""}</span>
            <span className="min-w-[4.5rem] rounded-md bg-plane px-2 py-1 text-center text-[13px] font-semibold tabular-nums ring-1 ring-hairline">
              {isMean ? yearRange(years) : period}
            </span>
          </div>
        </div>
      </Field>

      <label className="ml-auto flex cursor-pointer items-center gap-3 select-none">
        <span className="text-[13px] text-ink-2">{t.controls.heatmap}</span>
        <button
          type="button"
          role="switch"
          aria-checked={heatmap}
          aria-label={t.controls.heatmap}
          onClick={() => onHeatmapChange(!heatmap)}
          className={`relative h-5 w-9 rounded-full transition-colors ${heatmap ? "bg-ink" : "bg-[#d4d1c9]"}`}
        >
          <span
            className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
              heatmap ? "translate-x-4" : ""
            }`}
          />
        </button>
      </label>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-[11px] font-medium tracking-[0.08em] text-ink-3 uppercase">{label}</span>
      {children}
    </div>
  );
}

function PeriodTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-md px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors ${
        active ? "bg-surface font-medium text-ink shadow-sm ring-1 ring-hairline" : "text-ink-2 hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
