// Outbound links we are willing to render. Mirrors private.is_safe_url() in
// the database so a bad value is rejected before it is ever stored.
export function isSafeHttpUrl(value: string) {
  if (value.length > 2048 || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export function safeHref(value: string | null | undefined) {
  return value && isSafeHttpUrl(value) ? value : null;
}

/** "+90 500 000 00 00" → "https://wa.me/905000000000" */
export function whatsappHref(phone: string | null | undefined) {
  const digits = phone?.replace(/\D/g, "");
  return digits && digits.length >= 6 ? `https://wa.me/${digits}` : null;
}

export function telHref(phone: string | null | undefined) {
  const cleaned = phone?.replace(/[^\d+]/g, "");
  return cleaned && cleaned.length >= 5 ? `tel:${cleaned}` : null;
}

/** Only allow same-site relative redirects (e.g. ?next=/admin/products). */
export function safeNextPath(value: string | null | undefined, fallback = "/admin") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
