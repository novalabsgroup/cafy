// Concatenates all migrations (+ optionally the seed) into one file you can
// paste into the Supabase SQL Editor in a single run.
//   npm run sql:bundle            → supabase/dist/setup.sql (migrations + seed)
//   npm run sql:bundle -- --no-seed
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const dir = join(root, "supabase", "migrations");
const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
const parts = [];
for (const f of files) parts.push(`-- >>> ${f}\n${await readFile(join(dir, f), "utf8")}`);
if (!process.argv.includes("--no-seed")) parts.push(`-- >>> seed.sql\n${await readFile(join(root, "supabase", "seed.sql"), "utf8")}`);

await mkdir(join(root, "supabase", "dist"), { recursive: true });
const out = join(root, "supabase", "dist", "setup.sql");
await writeFile(out, `begin;\n\n${parts.join("\n\n")}\n\ncommit;\n`);
console.log(`✓ wrote ${out} (${files.length} migrations${process.argv.includes("--no-seed") ? "" : " + seed"})`);
