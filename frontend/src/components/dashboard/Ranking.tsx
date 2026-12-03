"use client";

import { useI18n } from "@/i18n/I18nProvider";
import type { IndicatorDetail } from "@/lib/api";
import { HEAT_FILL_OPACITY } from "@/lib/scale";

export type RankedState = { uf: string; name: string; value: number };

type RankingProps = {
  detail: IndicatorDetail | undefined;
  ranked: RankedState[];
  periodLabel: string;
  heatmap: boolean;
  colorFor?: (value: number) => string;
  onSelect: (uf: string) => void;
};

/** Ranking das UFs no período escolhido: também é a versão em tabela do mapa. */
export default function Ranking({ detail, ranked, periodLabel, heatmap, colorFor, onSelect }: RankingProps) {
  const { t, fmt } = useI18n();
  if (!detail) {
    return <div className="p-6 text-sm text-ink-3">{t.ranking.loading}</div>;
  }
  const label = t.indicators[detail.key].label;

  const max = ranked[0]?.value ?? 1;
  const avg = ranked.reduce((acc, s) => acc + s.value, 0) / (ranked.length || 1);
  const top = ranked[0];
  const bottom = ranked[ranked.length - 1];

  return (
    <div className="flex flex-col">
      <div className="border-b border-hairline px-6 pt-5 pb-4">
        <p className="text-[11px] font-medium tracking-[0.08em] text-ink-3 uppercase">{t.ranking.overview}</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">
          {label} <span className="font-normal text-ink-3">· {periodLabel}</span>
        </h2>
        <p className="mt-1 text-[13px] text-ink-2">{t.ranking.hint}</p>

        <dl className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-lg bg-hairline ring-1 ring-hairline">
          <Stat label={t.ranking.highest} value={top && fmt.value(detail.key, top.value)} hint={top?.name} />
          <Stat label={t.ranking.lowest} value={bottom && fmt.value(detail.key, bottom.value)} hint={bottom?.name} />
          <Stat
            label={t.common.statesAverage}
            value={fmt.value(detail.key, avg)}
            hint={t.common.statesCount(ranked.length)}
          />
        </dl>
      </div>

      <ol className="px-3 py-2" aria-label={t.ranking.ariaLabel(label, periodLabel)}>
        {ranked.map((s, i) => (
          <li key={s.uf}>
            <button
              type="button"
              onClick={() => onSelect(s.uf)}
              className="group grid w-full grid-cols-[1.75rem_minmax(0,9.5rem)_1fr] items-center gap-3 rounded-md px-3 py-[7px] text-left hover:bg-plane focus-visible:bg-plane focus-visible:outline-none"
            >
              <span className="text-xs text-ink-3 tabular-nums">{fmt.ordinal(i + 1)}</span>
              <span className="flex items-center gap-2 truncate text-[13px]">
                {heatmap && colorFor && (
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: colorFor(s.value), opacity: HEAT_FILL_OPACITY }} />
                )}
                <span className="truncate group-hover:text-ink">{s.name}</span>
              </span>
              <span className="flex items-center gap-2">
                <span className="relative h-1.5 flex-1 rounded-full bg-plane">
                  <span
                    className="absolute inset-y-0 left-0 rounded-full bg-series"
                    style={{ width: `${Math.max(1.5, (s.value / max) * 100)}%` }}
                  />
                </span>
                <span className="w-[5.5rem] text-right text-xs font-medium tabular-nums">
                  {fmt.value(detail.key, s.value)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value?: string; hint?: string }) {
  return (
    <div className="bg-surface px-3 py-2.5">
      <dt className="text-[11px] text-ink-3">{label}</dt>
      <dd className="mt-0.5 text-[15px] font-semibold tracking-tight">{value ?? "—"}</dd>
      {hint && <dd className="truncate text-[11px] text-ink-3">{hint}</dd>}
    </div>
  );
}
