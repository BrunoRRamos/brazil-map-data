"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

import { useI18n } from "@/i18n/I18nProvider";
import type { Point } from "@/lib/api";

type LineChartProps = {
  series: Point[];
  reference: Point[];
  seriesLabel: string;
  referenceLabel: string;
  formatValue: (v: number) => string;
  formatTick: (v: number) => string;
  height?: number;
};

const M = { top: 12, right: 14, bottom: 26, left: 58 };

function niceTicks(min: number, max: number, count = 3): number[] {
  if (min === max) {
    const pad = Math.abs(min) * 0.1 || 1;
    min -= pad;
    max += pad;
  }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm > 5 ? 10 : norm > 2 ? 5 : norm > 1 ? 2 : 1) * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Number(v.toPrecision(12)));
  return ticks;
}

function yearTicks(years: number[], maxLabels: number): number[] {
  if (years.length <= maxLabels) return years;
  const first = years[0];
  const last = years[years.length - 1];
  const span = last - first;
  const step = [1, 2, 4, 5, 10].find((s) => span / s <= maxLabels - 1) ?? 10;
  const ticks = years.filter((y) => (y - first) % step === 0 && last - y >= step / 2);
  return [...ticks, last];
}

export default function LineChart({
  series,
  reference,
  seriesLabel,
  referenceLabel,
  formatValue,
  formatTick,
  height = 156,
}: LineChartProps) {
  const { t } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const titleId = useId();

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const model = useMemo(() => {
    const years = [...new Set([...series, ...reference].map((p) => p.year))].sort((a, b) => a - b);
    const values = [...series, ...reference].map((p) => p.value);
    const ticks = niceTicks(Math.min(...values), Math.max(...values));
    const bySeries = new Map(series.map((p) => [p.year, p.value]));
    const byRef = new Map(reference.map((p) => [p.year, p.value]));
    return { years, ticks, bySeries, byRef };
  }, [series, reference]);

  const { years, ticks, bySeries, byRef } = model;
  const innerW = Math.max(0, width - M.left - M.right);
  const innerH = height - M.top - M.bottom;
  const x0 = years[0];
  const x1 = years[years.length - 1];
  const y0 = ticks[0];
  const y1 = ticks[ticks.length - 1];
  const x = (year: number) => M.left + (x1 === x0 ? innerW / 2 : ((year - x0) / (x1 - x0)) * innerW);
  const y = (v: number) => M.top + innerH - ((v - y0) / (y1 - y0 || 1)) * innerH;
  const path = (pts: Point[]) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.year)},${y(p.value)}`).join("");

  const hoverYear = hoverIndex == null ? null : years[hoverIndex];
  const last = series[series.length - 1];

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    let best = 0;
    years.forEach((yr, i) => {
      if (Math.abs(x(yr) - px) < Math.abs(x(years[best]) - px)) best = i;
    });
    setHoverIndex(best);
  };

  const onKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setHoverIndex((i) => {
      const start = i ?? years.length - 1;
      return Math.min(years.length - 1, Math.max(0, start + (e.key === "ArrowRight" ? 1 : -1)));
    });
  };

  const tooltipLeft = hoverYear == null ? 0 : x(hoverYear);
  const flip = tooltipLeft > width * 0.6;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-4 text-[11px] text-ink-2">
        <LegendKey color="var(--series)" label={seriesLabel} />
        <LegendKey color="var(--reference)" label={referenceLabel} />
      </div>

      <div ref={wrapRef} className="relative w-full" style={{ height }}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            role="img"
            aria-labelledby={titleId}
            tabIndex={0}
            onPointerMove={onPointerMove}
            onPointerLeave={() => setHoverIndex(null)}
            onKeyDown={onKeyDown}
            onFocus={() => setHoverIndex(years.length - 1)}
            onBlur={() => setHoverIndex(null)}
            className="block touch-none rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
          >
            <title id={titleId}>
              {t.chart.summary(
                seriesLabel,
                formatValue(series[0]?.value ?? 0),
                series[0]?.year ?? 0,
                formatValue(last?.value ?? 0),
                last?.year ?? 0,
              )}
            </title>

            {ticks.map((t) => (
              <g key={t}>
                <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} />
                <text
                  x={M.left - 8}
                  y={y(t)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-ink-3 text-[10px] tabular-nums"
                >
                  {formatTick(t)}
                </text>
              </g>
            ))}

            {yearTicks(years, Math.max(2, Math.floor(innerW / 56))).map((yr) => (
              <text
                key={yr}
                x={x(yr)}
                y={height - 8}
                textAnchor="middle"
                className="fill-ink-3 text-[10px] tabular-nums"
              >
                {yr}
              </text>
            ))}

            <path
              d={path(reference)}
              fill="none"
              stroke="var(--reference)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <path
              d={path(series)}
              fill="none"
              stroke="var(--series)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {hoverYear == null && last && (
              <circle cx={x(last.year)} cy={y(last.value)} r={4} fill="var(--series)" stroke="var(--surface)" strokeWidth={2} />
            )}

            {hoverYear != null && (
              <g pointerEvents="none">
                <line
                  x1={x(hoverYear)}
                  x2={x(hoverYear)}
                  y1={M.top}
                  y2={M.top + innerH}
                  stroke="var(--axis)"
                  strokeWidth={1}
                />
                {byRef.has(hoverYear) && (
                  <circle cx={x(hoverYear)} cy={y(byRef.get(hoverYear)!)} r={4} fill="var(--reference)" stroke="var(--surface)" strokeWidth={2} />
                )}
                {bySeries.has(hoverYear) && (
                  <circle cx={x(hoverYear)} cy={y(bySeries.get(hoverYear)!)} r={4.5} fill="var(--series)" stroke="var(--surface)" strokeWidth={2} />
                )}
              </g>
            )}
          </svg>
        )}

        {hoverYear != null && (
          <div
            className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-lg border border-hairline bg-surface px-3 py-2 shadow-[0_6px_24px_-8px_rgba(25,25,25,0.25)]"
            style={flip ? { right: width - tooltipLeft + 10 } : { left: tooltipLeft + 10 }}
          >
            <div className="mb-1 text-[11px] font-medium text-ink-3 tabular-nums">{hoverYear}</div>
            <TooltipRow color="var(--series)" label={seriesLabel} value={bySeries.get(hoverYear)} format={formatValue} noData={t.chart.noData} />
            <TooltipRow color="var(--reference)" label={referenceLabel} value={byRef.get(hoverYear)} format={formatValue} noData={t.chart.noData} />
          </div>
        )}
      </div>
    </div>
  );
}

function LegendKey({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block h-0.5 w-3.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function TooltipRow({
  color,
  label,
  value,
  format,
  noData,
}: {
  color: string;
  label: string;
  value: number | undefined;
  format: (v: number) => string;
  noData: string;
}) {
  return (
    <div className="flex items-center gap-2 py-0.5 text-xs whitespace-nowrap">
      <span className="inline-block h-0.5 w-3 shrink-0 rounded-full" style={{ background: color }} />
      <span className="font-semibold text-ink">{value == null ? noData : format(value)}</span>
      <span className="text-ink-3">{label}</span>
    </div>
  );
}
