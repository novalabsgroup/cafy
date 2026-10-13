import { MEDIA_BUCKET, SUPABASE_URL } from "@/lib/env";

// Image fields hold either a path inside the public site-media bucket
// ("products/2026/…webp") or an absolute https URL (seed photos).
export function mediaUrl(ref: string | null | undefined): string | null {
  if (!ref) return null;
  if (/^https:\/\//i.test(ref)) return ref;
  if (!SUPABASE_URL) return null;
  return `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${ref.split("/").map(encodeURIComponent).join("/")}`;
}

/** True for paths we uploaded ourselves (and may therefore delete). */
export function isStoragePath(ref: string | null | undefined): ref is string {
  return Boolean(ref) && !/^https?:\/\//i.test(ref!);
}
