// Money is always handled as an integer count of the currency's minor unit
// (kuruş, cents, fils…). Arithmetic happens on integers only; conversion to a
// decimal string happens once, at display time. This avoids floating point
// errors such as 0.1 + 0.2 !== 0.3 when summing a cart.
//
// Changing the café currency does NOT convert stored prices. 14000 stays 14000
// minor units, so review prices after switching between currencies with a
// different number of decimals (e.g. TRY → KWD).

export type CurrencyCode =
  | "TRY" | "USD" | "EUR" | "GBP" | "SAR" | "AED" | "QAR" | "KWD" | "BHD"
  | "OMR" | "JOD" | "EGP" | "SYP" | "IQD" | "LBP" | "MAD" | "TND";

type CurrencyInfo = { label: string; symbol: string; digits: number };

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  TRY: { label: "ليرة تركية", symbol: "₺", digits: 2 },
  USD: { label: "دولار أمريكي", symbol: "$", digits: 2 },
  EUR: { label: "يورو", symbol: "€", digits: 2 },
  GBP: { label: "جنيه إسترليني", symbol: "£", digits: 2 },
  SAR: { label: "ريال سعودي", symbol: "ر.س", digits: 2 },
  AED: { label: "درهم إماراتي", symbol: "د.إ", digits: 2 },
  QAR: { label: "ريال قطري", symbol: "ر.ق", digits: 2 },
  KWD: { label: "دينار كويتي", symbol: "د.ك", digits: 3 },
  BHD: { label: "دينار بحريني", symbol: "د.ب", digits: 3 },
  OMR: { label: "ريال عماني", symbol: "ر.ع", digits: 3 },
  JOD: { label: "دينار أردني", symbol: "د.أ", digits: 3 },
  EGP: { label: "جنيه مصري", symbol: "ج.م", digits: 2 },
  SYP: { label: "ليرة سورية", symbol: "ل.س", digits: 2 },
  IQD: { label: "دينار عراقي", symbol: "د.ع", digits: 3 },
  LBP: { label: "ليرة لبنانية", symbol: "ل.ل", digits: 2 },
  MAD: { label: "درهم مغربي", symbol: "د.م", digits: 2 },
  TND: { label: "دينار تونسي", symbol: "د.ت", digits: 3 },
};

export const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];

export function isCurrencyCode(value: string): value is CurrencyCode {
  return value in CURRENCIES;
}

export function currencyDigits(currency: string) {
  return isCurrencyCode(currency) ? CURRENCIES[currency].digits : 2;
}

const formatters = new Map<string, Intl.NumberFormat>();

function numberFormatter(digits: number, trim: boolean) {
  const key = `${digits}:${trim}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: trim ? 0 : digits,
      maximumFractionDigits: digits,
      useGrouping: true,
    });
    formatters.set(key, f);
  }
  return f;
}

export function currencySymbol(currency: string) {
  return isCurrencyCode(currency) ? CURRENCIES[currency].symbol : currency;
}

/** 14000, "TRY" → "140 ₺"; 14050 → "140.50 ₺". Western digits for legibility. */
export function formatMoney(minor: number, currency: string) {
  const digits = currencyDigits(currency);
  const factor = 10 ** digits;
  const whole = minor % factor === 0;
  return `${numberFormatter(digits, whole).format(minor / factor)} ${currencySymbol(currency)}`;
}

/** Parses an admin-entered price ("140", "140.5", "١٤٠٫٥") into minor units. */
export function parseMoneyInput(input: string, currency: string): number | null {
  const digits = currencyDigits(currency);
  const normalized = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, ".")
    .replace(/\s+/g, "");

  const pattern = digits > 0 ? new RegExp(`^\\d{1,9}(\\.\\d{1,${digits}})?$`) : /^\d{1,9}$/;
  if (!pattern.test(normalized)) return null;

  const [intPart, fracPart = ""] = normalized.split(".");
  const minor = Number(intPart) * 10 ** digits + Number(fracPart.padEnd(digits, "0") || 0);
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Minor units → plain decimal string for form inputs ("140" or "140.50"). */
export function minorToInput(minor: number | null | undefined, currency: string) {
  if (minor == null) return "";
  const digits = currencyDigits(currency);
  const factor = 10 ** digits;
  if (minor % factor === 0) return String(minor / factor);
  return (minor / factor).toFixed(digits);
}

export type PricedProduct = { price_minor: number; sale_price_minor: number | null };

export function effectivePrice(p: PricedProduct) {
  return p.sale_price_minor ?? p.price_minor;
}

export function hasDiscount(p: PricedProduct) {
  return p.sale_price_minor != null && p.sale_price_minor < p.price_minor;
}
