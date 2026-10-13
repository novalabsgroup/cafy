"use client";

import { getBrowserSupabase } from "@/lib/supabase/browser";
import { MEDIA_BUCKET } from "@/lib/env";

// Images are resized and re-encoded in the browser before upload, which keeps
// phone photos (often 5-12 MB) small without a server-side image pipeline.
// The bucket itself enforces type and size limits (see the storage migration).

export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_INPUT_BYTES = 20 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type UploadFolder = "products" | "categories" | "gallery" | "branding" | "pages";

export class UploadError extends Error {}

async function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Downscale to `maxSize` on the long edge and encode as WebP (keeps transparency). */
export async function compressImage(file: File, maxSize: number): Promise<Blob> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new UploadError("نوع الملف غير مدعوم. استخدم JPG أو PNG أو WebP.");
  }
  if (file.size > MAX_INPUT_BYTES) throw new UploadError("الصورة كبيرة جداً (الحد 20 ميغابايت قبل الضغط).");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UploadError("تعذّرت قراءة الصورة. جرّب ملفاً آخر.");
  }

  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new UploadError("المتصفح لا يدعم معالجة الصور.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  let blob = await encode(canvas, "image/webp", 0.86);
  // Very old Safari can't encode WebP and silently returns PNG.
  if (!blob || blob.type !== "image/webp") blob = await encode(canvas, "image/jpeg", 0.86);
  if (!blob) throw new UploadError("تعذّر ضغط الصورة.");

  // Already-small originals sometimes beat the re-encode; keep whichever is smaller.
  if (scale === 1 && file.size < blob.size && file.size <= MAX_UPLOAD_BYTES) return file;
  if (blob.size > MAX_UPLOAD_BYTES) throw new UploadError("الصورة ما زالت أكبر من 5 ميغابايت بعد الضغط.");
  return blob;
}

const EXT: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/avif": "avif" };

/** Uploads under a unique, unguessable name and returns the storage path. */
export async function uploadImage(file: File, folder: UploadFolder, maxSize = 1600): Promise<string> {
  const blob = await compressImage(file, maxSize);
  const ext = EXT[blob.type] ?? "webp";
  const path = `${folder}/${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;

  const { error } = await getBrowserSupabase()
    .storage.from(MEDIA_BUCKET)
    .upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("row-level security") || msg.includes("unauthorized")) {
      throw new UploadError("لا تملك صلاحية رفع الصور. سجّل الدخول بحساب مدير.");
    }
    if (msg.includes("size")) throw new UploadError("حجم الصورة أكبر من المسموح.");
    if (msg.includes("mime") || msg.includes("type")) throw new UploadError("نوع الملف غير مدعوم.");
    throw new UploadError("تعذّر رفع الصورة. تحقق من الاتصال وحاول مجدداً.");
  }
  return path;
}

/** Removes an upload that was never saved to a record (best effort). */
export async function discardUpload(path: string) {
  await getBrowserSupabase().storage.from(MEDIA_BUCKET).remove([path]);
}
