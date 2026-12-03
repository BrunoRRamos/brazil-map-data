"use client";

import { useI18n } from "@/i18n/I18nProvider";
import type { IndicatorKey } from "@/lib/api";
import { HEAT_FILL_OPACITY, HEAT_RAMP, type HeatScale } from "@/lib/scale";

type LegendProps = {
  indicator: IndicatorKey;
  scale: HeatScale;
  hasNoData: boolean;
};

/** Uma linha por classe, da maior para a menor, com a faixa de valores de cada quintil. */
export default function Legend({ indicator, scale, hasNoData }: LegendProps) {
  const { t, fmt } = useI18n();
  const bounds = [scale.min, ...scale.breaks, scale.max];
  const rows = HEAT_RAMP.map((color, i) => ({ color, from: bounds[i], to: bounds[i + 1] })).reverse();

  return (
    <div className="rounded-xl border border-hairline bg-surface/95 px-4 py-3 shadow-[0_6px_24px_-12px_rgba(25,25,25,0.25)] backdrop-blur">
      <p className="text-[11px] font-medium tracking-[0.08em] text-ink-3 uppercase">{t.legend.title}</p>
      <ul className="mt-2 flex flex-col gap-1">
        {rows.map((row) => (
          <li key={row.color} className="flex items-center gap-2.5 text-[11px] text-ink-2 tabular-nums">
            <span className="h-3 w-5 rounded-[3px]" style={{ background: row.color, opacity: HEAT_FILL_OPACITY }} />
            {fmt.tick(indicator, row.from)} – {fmt.tick(indicator, row.to)}
          </li>
        ))}
        {hasNoData && (
          <li className="flex items-center gap-2.5 text-[11px] text-ink-3">
            <span className="h-3 w-5 rounded-[3px] bg-[#ebe8e1] ring-1 ring-hairline" />
            {t.legend.noData}
          </li>
        )}
      </ul>
    </div>
  );
}
