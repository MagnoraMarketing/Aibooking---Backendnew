import { isLocale, type Locale } from "@/lib/i18n/locales";

// What a voice agent needs to know at the start of every call and can't work
// out on its own: today's date, and the language the visitor's page is in.
//
// A language model has no clock. Without the date in its context it guessed
// one ("mandag den 13. januar") and booked against that, so a customer who
// said "på mandag" got a Monday in the wrong month. The booking tools also
// state the date (see availabilityFrom in lib/vapi/booking-tools.ts), but
// only once a tool has been called — this puts it in front of the agent
// from its very first answer.
//
// Sent to Vapi as assistantOverrides.variableValues, read by the agent's
// prompt as {{today}}, {{upcoming_days}} and so on (see DATE_AND_LANGUAGE_BLOCK
// below). The date is worked out here on the server, never in the browser,
// whose clock and time zone are the visitor's.

export const DEFAULT_CALL_TIME_ZONE = "Europe/Copenhagen";

const INTL_LOCALES: Record<Locale, string> = {
  da: "da-DK",
  en: "en-GB",
  es: "es-ES",
  fr: "fr-FR",
  pt: "pt-PT",
  de: "de-DE",
};

const LANGUAGE_NAMES: Record<Locale, string> = {
  da: "dansk",
  en: "English",
  es: "español",
  fr: "français",
  pt: "português",
  de: "Deutsch",
};

// Danish is held to clear, natural Danish on purpose: a Danish page should
// never get an answer that drifts into English stock phrases. Every other
// language follows the visitor, because a visitor on the English page who
// answers in Danish is better served in Danish.
const LANGUAGE_INSTRUCTIONS: Record<Locale, string> = {
  da: "Tal tydeligt, naturligt og korrekt dansk hele samtalen, også i korte bekræftelser som “et øjeblik”. Brug danske datoer og klokkeslæt, fx “mandag den 14. december kl. 10”. Skift kun sprog, hvis kunden selv tydeligt taler et andet sprog.",
  en: "Speak clear, natural English for the whole conversation. If the customer clearly speaks another language, switch to theirs.",
  es: "Habla un español claro y natural durante toda la conversación. Si el cliente habla claramente otro idioma, cambia al suyo.",
  fr: "Parlez un français clair et naturel pendant toute la conversation. Si le client parle clairement une autre langue, passez à la sienne.",
  pt: "Fale um português claro e natural durante toda a conversa. Se o cliente falar claramente outro idioma, mude para o dele.",
  de: "Sprechen Sie während des gesamten Gesprächs klares, natürliches Deutsch. Wenn der Kunde eindeutig eine andere Sprache spricht, wechseln Sie in seine.",
};

// Spoken before any reasoning happens, so it must already be in the page's
// language — and it says up front that this is an AI (EU AI Act art. 50).
const GREETINGS: Record<Locale, string> = {
  da: "Hej! Jeg er en AI-assistent. Hvordan kan jeg hjælpe dig i dag?",
  en: "Hi! I'm an AI assistant. How can I help you today?",
  es: "¡Hola! Soy un asistente de IA. ¿En qué puedo ayudarte hoy?",
  fr: "Bonjour ! Je suis un assistant IA. Comment puis-je vous aider aujourd'hui ?",
  pt: "Olá! Sou um assistente de IA. Como posso ajudar hoje?",
  de: "Hallo! Ich bin ein KI-Assistent. Wie kann ich Ihnen heute helfen?",
};

// Deepgram Nova 3's language codes for the site's languages.
const TRANSCRIBER_LANGUAGES: Record<Locale, string> = {
  da: "da",
  en: "en",
  es: "es",
  fr: "fr",
  pt: "pt",
  de: "de",
};

// "da-DK", "en_US", "PT" → a site locale; anything else → null.
export function normalizeCallLanguage(raw: string | null | undefined): Locale | null {
  if (typeof raw !== "string") return null;
  const code = raw.trim().toLowerCase().slice(0, 2);
  return isLocale(code) ? code : null;
}

function isoDateInZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function spokenDate(date: Date, locale: Locale, timeZone: string, withYear: boolean): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(withYear ? { year: "numeric" as const } : {}),
  }).format(date);
}

function clockTime(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("da-DK", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false })
    .format(date)
    .replace(".", ":");
}

// The next seven days, each with its weekday and ISO date, so "på mandag" or
// "next Thursday" is a lookup rather than date arithmetic the model can get
// wrong. Noon UTC steps clear of daylight-saving changes.
export function upcomingDays(now: Date, locale: Locale, timeZone: string = DEFAULT_CALL_TIME_ZONE): string {
  const todayIso = isoDateInZone(now, timeZone);
  const base = new Date(`${todayIso}T12:00:00.000Z`);
  const days: string[] = [];
  for (let offset = 1; offset <= 7; offset++) {
    const day = new Date(base.getTime() + offset * 24 * 60 * 60 * 1000);
    days.push(`${spokenDate(day, locale, "UTC", false)} = ${isoDateInZone(day, "UTC")}`);
  }
  return days.join("; ");
}

export type CallContext = {
  language: Locale;
  greeting: string;
  transcriberLanguage: string;
  variableValues: Record<string, string>;
};

export function buildCallContext(
  language: Locale,
  now: Date = new Date(),
  timeZone: string = DEFAULT_CALL_TIME_ZONE
): CallContext {
  return {
    language,
    greeting: GREETINGS[language],
    transcriberLanguage: TRANSCRIBER_LANGUAGES[language],
    variableValues: {
      today: spokenDate(now, language, timeZone, true),
      today_iso: isoDateInZone(now, timeZone),
      now_time: clockTime(now, timeZone),
      time_zone: timeZone,
      upcoming_days: upcomingDays(now, language, timeZone),
      language: language,
      language_name: LANGUAGE_NAMES[language],
      language_instruction: LANGUAGE_INSTRUCTIONS[language],
    },
  };
}

// One line for prompts this platform builds itself (realtime widgets, the
// text chat): the same facts as the variables above, already filled in.
export function dateAndLanguageLine(language: Locale, now: Date = new Date(), timeZone: string = DEFAULT_CALL_TIME_ZONE): string {
  const { variableValues: v } = buildCallContext(language, now, timeZone);
  return (
    `I dag er ${spokenDate(now, "da", timeZone, true)} (${v.today_iso}), klokken er ${v.now_time} (${timeZone}). ` +
    `De kommende dage: ${upcomingDays(now, "da", timeZone)}. ` +
    "Når kunden nævner en dag (“på mandag”, “i morgen”, “næste torsdag”, “den 3.”), så regn den konkrete dato ud herfra, sig den højt med ugedag og dato, og få den bekræftet, før du søger tider eller booker. Foreslå aldrig en dato, der er passeret."
  );
}
