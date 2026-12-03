import type { Dictionary } from "@/i18n/dictionaries";

import type { IndicatorKey } from "./api";

export type Formatters = ReturnType<typeof createFormatters>;

const ORDINAL_SUFFIX_EN: Record<string, string> = { one: "st", two: "nd", few: "rd", other: "th" };

/** Formatadores de número, moeda, porcentagem e ordinal para um locale (pt-BR ou en-US). */
export function createFormatters(locale: string, t: Dictionary) {
  const nf = (options: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, options);

  const brlCompact = nf({ style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 2 });
  const brlCompactShort = nf({ style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });
  const brl = nf({ style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  const intCompact = nf({ notation: "compact", maximumFractionDigits: 1 });
  const int = nf({ maximumFractionDigits: 0 });
  const oneDecimal = nf({ minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const pct = nf({ style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });
  const ordinalRules = new Intl.PluralRules(locale, { type: "ordinal" });

  return {
    /** Valor de destaque (cartões, tooltip, ranking). */
    value(key: IndicatorKey, value: number): string {
      switch (key) {
        case "pib":
          return brlCompact.format(value);
        case "population":
          return intCompact.format(value);
        case "income":
          return brl.format(value);
        case "education":
          return t.units.years(oneDecimal.format(value));
      }
    },

    /** Valor completo, para tabelas. */
    full(key: IndicatorKey, value: number): string {
      switch (key) {
        case "pib":
          return brlCompact.format(value);
        case "population":
          return int.format(value);
        case "income":
          return brl.format(value);
        case "education":
          return oneDecimal.format(value);
      }
    },

    /** Rótulo curto para eixos e legenda. */
    tick(key: IndicatorKey, value: number): string {
      switch (key) {
        case "pib":
          return brlCompactShort.format(value);
        case "population":
          return intCompact.format(value);
        case "income":
          return brl.format(value);
        case "education":
          return oneDecimal.format(value);
      }
    },

    pct(value: number | null): string {
      return value == null ? "—" : pct.format(value / 100);
    },

    ordinal(n: number): string {
      if (locale.startsWith("en")) return `${n}${ORDINAL_SUFFIX_EN[ordinalRules.select(n)] ?? "th"}`;
      return `${n}º`;
    },
  };
}

export function yearRange(years: number[]): string {
  if (years.length === 0) return "";
  return years.length === 1 ? `${years[0]}` : `${years[0]}–${years[years.length - 1]}`;
}
