import type { DocumentOverview, TimelineEntry } from "@/components/document/types";
import type { NoticeFacts } from "@/lib/legal/notice-rules";

/*
 * A made-up notice and hand-written result. No model call or account needed.
 * The dates follow today's date so the example never shows a hearing that
 * has already passed: the notice was served yesterday and the hearing is in
 * two weeks.
 */

export type SampleResult = {
  languageTag: string;
  label: string;
  summary: string;
  overview: DocumentOverview;
  items: TimelineEntry[];
};

export type Sample = {
  notice: string;
  /** YYYY-MM-DD the notice was served, used as the received date. */
  servedDate: string;
  results: SampleResult[];
};

/** Used for the first render, before the browser's date is known. */
export const SAMPLE_FALLBACK_TODAY = "2026-12-08";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The sample names no state, so the demo shows the state picker. */
const SAMPLE_NOTICE_FACTS: NoticeFacts = {
  kind: "PAY_RENT_OR_LEAVE",
  state: "",
  daysGiven: 5,
  dayCount: "NOT_SAID",
  amountStated: true,
};

function addDays(isoDate: string, days: number): Date {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS);
}

function format(date: Date, locale: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(date);
}

/** The sample for a given local date (YYYY-MM-DD). */
export function buildSample(today: string): Sample {
  const served = addDays(today, -1);
  const hearing = addDays(today, 14);
  const servedText = format(served, "en-US", { dateStyle: "long" });
  const hearingText = format(hearing, "en-US", { dateStyle: "long" });
  const rentMonth = format(served, "en-US", { month: "long", year: "numeric" });
  const rentMonthEn = format(served, "en-US", { month: "long" });
  const rentMonthEs = format(served, "es", { month: "long" });

  const notice = `FIVE-DAY NOTICE TO PAY RENT OR QUIT

TO: Jordan Rivera, and all occupants of 1420 Example Street, Apt 3B

YOU ARE HEREBY NOTIFIED that rent in the amount of $1,350.00 is past due for the month of ${rentMonth}. Pursuant to applicable statute, within FIVE (5) DAYS of service of this notice you must pay said amount in full or vacate and surrender possession of the premises. Failure to do so will result in the commencement of unlawful detainer proceedings against you, and Landlord will seek possession, unpaid rent, court costs, and attorney fees.

A hearing on any rental assistance application will be held at the Example County Housing Office on ${hearingText}.

Pay to: Example Property Management, 200 Sample Avenue. Served ${servedText}.`;

  const payQuote =
    "within FIVE (5) DAYS of service of this notice you must pay said amount in full or vacate and surrender possession of the premises.";
  const hearingQuote = `A hearing on any rental assistance application will be held at the Example County Housing Office on ${hearingText}.`;
  const hearingIso = hearing.toISOString();

  const pay = (title: string, description: string, consequence: string): TimelineEntry => ({
    id: "demo-1",
    title,
    description,
    dueDate: null,
    consequence,
    priority: "HIGH",
    isCompleted: false,
    sourceQuote: payQuote,
    deadlineText: "within FIVE (5) DAYS of service",
    deadlineVerified: true,
    relativeDays: 5,
    businessDays: false,
  });
  const hearingStep = (title: string, description: string, consequence: string): TimelineEntry => ({
    id: "demo-2",
    title,
    description,
    dueDate: hearingIso,
    consequence,
    priority: "HIGH",
    isCompleted: false,
    sourceQuote: hearingQuote,
    deadlineText: hearingText,
    deadlineVerified: true,
    relativeDays: null,
    businessDays: false,
  });
  const copies = (title: string, description: string, consequence: string): TimelineEntry => ({
    id: "demo-3",
    title,
    description,
    dueDate: null,
    consequence,
    priority: "MEDIUM",
    isCompleted: false,
    sourceQuote: null,
    deadlineText: null,
    deadlineVerified: true,
    relativeDays: null,
    businessDays: false,
  });

  return {
    notice,
    servedDate: served.toISOString().slice(0, 10),
    results: [
      {
        languageTag: "en",
        label: "English",
        overview: {
          documentType: "Eviction notice: pay rent or move out",
          keyFacts: [
            { label: "Amount owed", value: "$1,350.00" },
            { label: "From", value: "Example Property Management" },
            { label: "Pay at", value: "200 Sample Avenue" },
            { label: "Hearing place", value: "Example County Housing Office" },
          ],
          callScript: `Hi, I got a five-day notice to pay rent or move out. It says I owe $1,350 for ${rentMonthEn}, and it was served on ${servedText}. There is also a rental assistance hearing on ${hearingText}. I can't pay the full amount right now. Can you help me understand my rights and what to do before the deadline?`,
          notice: SAMPLE_NOTICE_FACTS,
        },
        summary: `Your landlord says you owe $1,350 in rent for ${rentMonthEn}. You must pay it or move out within 5 days of getting this notice. This is urgent, but you can get free help and you do not have to move yet.`,
        items: [
          pay(
            "Pay the $1,350 or call for free legal help now",
            "Pay Example Property Management at 200 Sample Avenue and get a receipt. If you can't pay, call legal aid today. Ask about your rights.",
            "Your landlord can start an eviction case (called \"unlawful detainer\") against you.",
          ),
          hearingStep(
            "Go to your rental assistance hearing",
            "Go to the Example County Housing Office. Bring this notice and proof of your income.",
            "You could lose your chance to get help paying this rent.",
          ),
          copies(
            "Keep copies of everything",
            "Take photos of this notice, your receipts, and any messages with your landlord.",
            "It may be harder to prove what you paid or what you were told.",
          ),
        ],
      },
      {
        languageTag: "es",
        label: "Español",
        overview: {
          documentType: "Aviso de desalojo: pague la renta o múdese",
          keyFacts: [
            { label: "Monto que debe", value: "$1,350.00" },
            { label: "De parte de", value: "Example Property Management" },
            { label: "Dónde pagar", value: "200 Sample Avenue" },
            { label: "Lugar de la audiencia", value: "Example County Housing Office" },
          ],
          callScript: `Hola, recibí un aviso de 5 días para pagar la renta o mudarme. Dice que debo $1,350 de ${rentMonthEs} y me lo entregaron el ${format(served, "es", { dateStyle: "long" })}. También hay una audiencia de asistencia para la renta el ${format(hearing, "es", { dateStyle: "long" })}. No puedo pagar todo ahora. ¿Me pueden ayudar a entender mis derechos y qué hacer antes del plazo?`,
          notice: SAMPLE_NOTICE_FACTS,
        },
        summary: `Su arrendador dice que usted debe $1,350 de renta de ${rentMonthEs}. Debe pagar o mudarse dentro de 5 días después de recibir este aviso. Es urgente, pero puede recibir ayuda gratis y todavía no tiene que mudarse.`,
        items: [
          pay(
            "Pague los $1,350 o llame hoy para recibir ayuda legal gratis",
            "Pague a Example Property Management en 200 Sample Avenue y pida un recibo. Si no puede pagar, llame hoy a una oficina de ayuda legal. Pregunte por sus derechos.",
            "Su arrendador puede iniciar un caso de desalojo en su contra.",
          ),
          hearingStep(
            "Vaya a su audiencia de asistencia para la renta",
            "Vaya a la Oficina de Vivienda del Condado de Example. Lleve este aviso y prueba de sus ingresos.",
            "Podría perder la oportunidad de recibir ayuda para pagar esta renta.",
          ),
          copies(
            "Guarde copias de todo",
            "Tome fotos de este aviso, sus recibos y cualquier mensaje con su arrendador.",
            "Puede ser más difícil demostrar lo que pagó o lo que le dijeron.",
          ),
        ],
      },
    ],
  };
}
