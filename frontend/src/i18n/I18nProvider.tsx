"use client";

import { createContext, useContext, useMemo } from "react";

import { createFormatters, type Formatters } from "@/lib/format";

import { intlLocale, type Locale } from "./config";
import { getDictionary, type Dictionary } from "./dictionaries";

type I18n = { locale: Locale; t: Dictionary; fmt: Formatters };

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const value = useMemo<I18n>(() => {
    const t = getDictionary(locale);
    return { locale, t, fmt: createFormatters(intlLocale[locale], t) };
  }, [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n precisa estar dentro de <I18nProvider>");
  return ctx;
}
