// Copies every file in the site-media bucket to ./backups/storage/<date>/, or
// uploads such a folder back. Database dumps don't include Storage files, so
// run this alongside the database backup (see README → النسخ الاحتياطي).
//
//   node --env-file=.env.local scripts/storage-backup.mjs backup
//   node --env-file=.env.local scripts/storage-backup.mjs restore backups/storage/2026-10-13

import { createClient } from "@supabase/supabase-js";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";

const BUCKET = "site-media";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  console.error("✗ Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
  process.exit(1);
}
const supabase = createClient(url, secret, { auth: { persistSession: false } });
const [mode, folderArg] = process.argv.slice(2);

async function listAll(prefix = "") {
  const out = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage.from(BUCKET).list(prefix, { limit: 1000, offset });
    if (error) throw error;
    for (const entry of data) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null) out.push(...(await listAll(path))); // folder
      else out.push(path);
    }
    if (data.length < 1000) return out;
  }
}

async function walk(dir) {
  const out = [];
  for (const name of await readdir(dir)) {
    const full = join(dir, name);
    if ((await stat(full)).isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

const TYPES = { webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", avif: "image/avif" };

if (mode === "backup") {
  const target = join("backups", "storage", new Date().toISOString().slice(0, 10));
  const files = await listAll();
  for (const path of files) {
    const { data, error } = await supabase.storage.from(BUCKET).download(path);
    if (error) throw error;
    const dest = join(target, ...path.split("/"));
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, Buffer.from(await data.arrayBuffer()));
  }
  console.log(`✓ ${files.length} files saved to ${target}`);
} else if (mode === "restore" && folderArg) {
  const files = await walk(folderArg);
  for (const file of files) {
    const path = relative(folderArg, file).split(sep).join("/");
    const ext = path.split(".").pop().toLowerCase();
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, await readFile(file), { contentType: TYPES[ext] ?? "application/octet-stream", upsert: true });
    if (error) throw error;
  }
  console.log(`✓ ${files.length} files uploaded to ${BUCKET}`);
} else {
  console.log("Usage: storage-backup.mjs backup | restore <folder>");
  process.exit(1);
}
