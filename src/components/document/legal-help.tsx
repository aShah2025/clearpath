import { InterpreterCard } from "@/components/language/interpreter-card";
import { languageDirection } from "@/lib/ai/languages";
import { interfaceCopy } from "@/lib/i18n/copy";

export function LegalHelp({ languageTag = "en" }: { languageTag?: string }) {
  const { locale, t } = interfaceCopy(languageTag);
  const resources = [
    { name: t.immigrationHelp, href: "https://www.justice.gov/eoir/list-pro-bono-legal-service-providers", source: "U.S. Department of Justice" },
    { name: t.accreditedHelp, href: "https://www.justice.gov/eoir/page/file/942301/download", source: "U.S. Department of Justice" },
    { name: t.scams, href: locale === "es" ? "https://consumidor.ftc.gov/articulos/como-evitar-las-estafas-de-inmigracion-y-obtener-ayuda-real" : "https://consumer.ftc.gov/articles/how-avoid-immigration-scams-and-get-real-help", source: "Federal Trade Commission" },
    { name: "LawHelp.org", href: "https://www.lawhelp.org", source: "Legal aid by state", lang: "en" },
    { name: "Legal Services Corporation", href: "https://www.lsc.gov/about-lsc/what-legal-aid/get-legal-help", source: "Local legal aid directory", lang: "en" },
    { name: "211", href: "https://www.211.org", source: "Rent, food, and bills", lang: "en" },
  ];
  return (
    <div lang={locale} dir={languageDirection(locale)} className="space-y-4">
      <InterpreterCard key={languageTag} languageTag={languageTag} />
      <section aria-labelledby="legal-help-heading" className="rounded-lg border bg-muted p-4">
        <h2 id="legal-help-heading" className="text-lg font-semibold">{t.help}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {resources.map((resource) => (
            <li key={resource.href}>
              <a href={resource.href} target="_blank" rel="noreferrer" className="block h-full rounded-md border bg-background p-3 hover:bg-accent">
                <span lang={resource.lang} className="block font-semibold text-primary underline underline-offset-4">{resource.name}</span>
                <span lang="en" dir="ltr" className="mt-1 block text-sm text-muted-foreground">{resource.source}</span>
                <span lang="en" className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
