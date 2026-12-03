import { notFound } from "next/navigation";

import Dashboard from "@/components/dashboard/Dashboard";
import { hasLocale } from "@/i18n/config";
import { I18nProvider } from "@/i18n/I18nProvider";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  return (
    <I18nProvider locale={lang}>
      <Dashboard />
    </I18nProvider>
  );
}
