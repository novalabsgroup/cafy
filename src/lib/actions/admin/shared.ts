import "server-only";
import { refresh, updateTag } from "next/cache";
import { CONTENT_TAG } from "@/lib/data/public";
import { isStoragePath } from "@/lib/media";
import { MEDIA_BUCKET } from "@/lib/env";
import type { AdminContext } from "@/lib/auth";

/** After any successful write: expire the public cache and refresh the admin view. */
export function publishChanges() {
  updateTag(CONTENT_TAG);
  refresh();
}

/**
 * Deletes uploaded files that no row references any more. Called only after the
 * new reference has been saved, so a failed save never loses the old image.
 * External URLs (seed photos) are never touched.
 */
export async function removeUnusedMedia(ctx: AdminContext, refs: (string | null | undefined)[]) {
  const candidates = [...new Set(refs.filter(isStoragePath))];
  const removable: string[] = [];
  for (const path of candidates) {
    const { data: inUse, error } = await ctx.supabase.rpc("media_path_in_use", { p_path: path });
    if (!error && inUse === false) removable.push(path);
  }
  if (removable.length) {
    const { error } = await ctx.supabase.storage.from(MEDIA_BUCKET).remove(removable);
    if (error) console.error("[media] cleanup failed", error.message);
  }
}
