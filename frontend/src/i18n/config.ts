export const locales = ["pt", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "pt";

export const hasLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

/** Locale BCP 47 usado no <html lang> e na formatação com Intl. */
export const intlLocale: Record<Locale, string> = {
  pt: "pt-BR",
  en: "en-US",
};
