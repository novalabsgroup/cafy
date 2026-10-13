// Runs every migration + the seed against an in-memory PostgreSQL (PGlite)
// that imitates the parts of Supabase the security model depends on (roles,
// auth.uid(), default grants, storage tables), then attacks the policies as a
// visitor, as a signed-in non-admin and as an admin.
//
//   npm run test:db
//
// This verifies the SQL itself. It is not a substitute for checking a real
// Supabase project — see README → "التحقق بعد الربط".

import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const db = new PGlite();

const ADMIN = "00000000-0000-4000-8000-00000000a001";
const USER = "00000000-0000-4000-8000-00000000b002";

await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$
    select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;

  create schema storage;
  create table storage.buckets (
    id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets(id),
    name text
  );
  alter table storage.objects enable row level security;
  grant usage on schema storage to anon, authenticated;
  grant all on storage.objects to anon, authenticated;

  -- What Supabase grants on the public schema out of the box.
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

  insert into auth.users values ('${ADMIN}', 'admin@example.com'), ('${USER}', 'user@example.com');
`);

const migrations = readdirSync(join(root, "supabase/migrations")).filter((f) => f.endsWith(".sql")).sort();
for (const file of migrations) {
  await db.exec(readFileSync(join(root, "supabase/migrations", file), "utf8"));
  console.log(`✓ migration ${file}`);
}
await db.exec(readFileSync(join(root, "supabase/seed.sql"), "utf8"));
await db.exec(readFileSync(join(root, "supabase/seed.sql"), "utf8")); // idempotent
console.log("✓ seed (applied twice)");

// The documented first-admin step (README).
await db.exec(`insert into public.admin_members (user_id, role) values ('${ADMIN}', 'owner')`);

let failures = 0;
const results = [];

async function as(who, fn) {
  await db.exec("begin");
  try {
    if (who === "anon") {
      await db.exec(`set local role anon; select set_config('request.jwt.claims', '{"role":"anon"}', true);`);
    } else {
      const sub = who === "admin" ? ADMIN : USER;
      await db.exec(
        `set local role authenticated; select set_config('request.jwt.claims', '{"sub":"${sub}","role":"authenticated"}', true);`
      );
    }
    return await fn();
  } finally {
    await db.exec("rollback");
  }
}

async function expectRows(label, who, sql, check) {
  try {
    const { rows } = await as(who, () => db.query(sql));
    const ok = check(rows);
    record(label, ok, ok ? "" : JSON.stringify(rows).slice(0, 200));
  } catch (e) {
    record(label, false, e.message);
  }
}

async function expectAffected(label, who, sql, expected) {
  try {
    const res = await as(who, () => db.query(sql));
    const n = res.affectedRows ?? res.rows.length;
    record(label, n === expected, `affected ${n}, expected ${expected}`);
  } catch (e) {
    record(label, expected === "error", e.message);
  }
}

async function expectError(label, who, sql, pattern) {
  try {
    await as(who, () => db.query(sql));
    record(label, false, "no error");
  } catch (e) {
    record(label, pattern ? pattern.test(e.message) : true, e.message);
  }
}

function record(label, ok, detail) {
  if (!ok) failures++;
  results.push(`${ok ? "✓" : "✗"} ${label}${ok ? "" : `  →  ${detail}`}`);
}

// ---------------------------------------------------------------- seed shape
await expectRows("seed: 5 categories", "admin", "select * from categories", (r) => r.length === 5);
await expectRows("seed: 20 products", "admin", "select * from products", (r) => r.length === 20);
await expectRows("seed: testimonials are flagged as samples", "admin",
  "select * from testimonials where not is_sample", (r) => r.length === 0);

// ------------------------------------------------------------ visitor reads
await expectRows("anon reads only published products", "anon",
  "select status from products", (r) => r.length === 19 && r.every((x) => x.status === "published"));
await expectRows("anon reads site settings", "anon", "select cafe_name from site_settings", (r) => r.length === 1);
await expectRows("anon sees no admin_members rows", "anon", "select * from admin_members", (r) => r.length === 0);

// Hidden category hides its products from visitors.
await db.exec(`update categories set is_visible = false where id = '0a6b1f3e-1c1a-4a51-9a10-000000000005'`);
await expectRows("hidden category: anon can't see category", "anon",
  "select * from categories where id = '0a6b1f3e-1c1a-4a51-9a10-000000000005'", (r) => r.length === 0);
await expectRows("hidden category: anon can't see its products", "anon",
  "select * from products where category_id = '0a6b1f3e-1c1a-4a51-9a10-000000000005'", (r) => r.length === 0);
await expectRows("hidden category: admin still sees its products", "admin",
  "select * from products where category_id = '0a6b1f3e-1c1a-4a51-9a10-000000000005'", (r) => r.length === 4);
await db.exec(`update categories set is_visible = true where id = '0a6b1f3e-1c1a-4a51-9a10-000000000005'`);

await db.exec(`update testimonials set is_visible = false where sort_order = 10`);
await expectRows("hidden testimonial invisible to anon", "anon", "select * from testimonials", (r) => r.length === 3);
await db.exec(`update testimonials set is_visible = true`);

// ----------------------------------------------------------- visitor writes
await expectError("anon cannot insert products", "anon",
  `insert into products (category_id, name, price_minor) values ('0a6b1f3e-1c1a-4a51-9a10-000000000001', 'x', 100)`,
  /permission denied/);
await expectError("anon cannot update settings", "anon", `update site_settings set cafe_name = 'hacked'`, /permission denied/);
await expectError("anon cannot delete categories", "anon", `delete from categories`, /permission denied/);
await expectError("anon cannot call reorder_items", "anon",
  `select reorder_items('categories', array[]::uuid[])`, /permission denied/);
await expectError("anon cannot call delete_category", "anon",
  `select delete_category('0a6b1f3e-1c1a-4a51-9a10-000000000001')`, /permission denied/);
await expectError("anon cannot upload to storage", "anon",
  `insert into storage.objects (bucket_id, name) values ('site-media', 'x.webp')`, /row-level security/);

// -------------------------------------------- signed-in user without admin
await expectRows("non-admin sees only published products", "user",
  "select * from products", (r) => r.length === 19);
await expectAffected("non-admin update of products changes nothing", "user",
  `update products set price_minor = 1`, 0);
await expectAffected("non-admin update of settings changes nothing", "user",
  `update site_settings set cafe_name = 'hacked'`, 0);
await expectAffected("non-admin delete of categories changes nothing", "user",
  `delete from categories`, 0);
await expectError("non-admin cannot insert products", "user",
  `insert into products (category_id, name, price_minor) values ('0a6b1f3e-1c1a-4a51-9a10-000000000001', 'x', 100)`,
  /row-level security/);
await expectError("non-admin cannot add themself to admin_members", "user",
  `insert into admin_members (user_id) values ('${USER}')`, /permission denied/);
await expectError("admin cannot add members through the API either", "admin",
  `insert into admin_members (user_id) values ('${USER}')`, /permission denied/);
await expectError("admin cannot change own role through the API", "admin",
  `update admin_members set role = 'owner'`, /permission denied/);
await expectRows("non-admin sees no membership rows", "user", "select * from admin_members", (r) => r.length === 0);
await expectRows("admin sees only own membership row", "admin", "select * from admin_members", (r) => r.length === 1);
await expectError("non-admin reorder_items is refused", "user",
  `select reorder_items('categories', array['0a6b1f3e-1c1a-4a51-9a10-000000000001']::uuid[])`, /admin privileges required/);
await expectError("non-admin cannot upload to storage", "user",
  `insert into storage.objects (bucket_id, name) values ('site-media', 'x.webp')`, /row-level security/);
await expectError("is_admin() is not callable by visitors", "anon", `select private.is_admin()`, /permission denied/);
await expectRows("is_admin() false for non-admin", "user", `select private.is_admin() as v`, (r) => r[0].v === false);

// -------------------------------------------------------------- admin path
await expectAffected("admin can update a product", "admin",
  `update products set price_minor = 15500 where name = 'كابتشينو'`, 1);
await expectAffected("admin can insert a category", "admin",
  `insert into categories (name) values ('قسم جديد')`, 1);
await expectAffected("admin can update settings", "admin",
  `update site_settings set phone = '+90 212 111 11 11'`, 1);
await expectAffected("admin can upload to storage", "admin",
  `insert into storage.objects (bucket_id, name) values ('site-media', 'products/x.webp')`, 1);
await expectError("admin cannot upload to another bucket", "admin",
  `insert into storage.objects (bucket_id, name) values ('other', 'x.webp')`);

// ---------------------------------------------------------- data integrity
await expectError("sale price must be below price", "admin",
  `update products set sale_price_minor = price_minor where name = 'لاتيه'`, /products_sale_below_price/);
await expectError("negative price rejected", "admin",
  `update products set price_minor = -1 where name = 'لاتيه'`, /check/);
await expectError("rating outside 1..5 rejected", "admin",
  `update testimonials set rating = 6`, /check/);
await expectError("javascript: URL rejected", "admin",
  `update site_settings set instagram_url = 'javascript:alert(1)'`, /check/);
await expectError("data: URL rejected for maps", "admin",
  `update site_settings set maps_url = 'data:text/html,hi'`, /check/);
await expectAffected("https URL accepted", "admin",
  `update site_settings set instagram_url = 'https://instagram.com/cafe'`, 1);
await expectError("image path traversal rejected", "admin",
  `update products set image_path = 'products/../../x.webp' where name = 'لاتيه'`, /check/);
await expectError("second settings row rejected", "admin",
  `insert into site_settings (cafe_name, hero_title) values ('a', 'b')`, /permission denied/);
await expectError("closed=false without times rejected", "admin",
  `update business_hours set opens_at = null where day_of_week = 1`, /business_hours_times_check/);

// ------------------------------------------------- service role (scripts)
{
  let ok = false, detail = '';
  await db.exec('begin');
  try {
    await db.exec('set local role service_role');
    await db.query("insert into categories (name, image_path) values ('svc', 'categories/x.webp')");
    await db.query("update site_settings set maps_url = 'https://maps.example.com/x'");
    ok = true;
  } catch (e) { detail = e.message; } finally { await db.exec('rollback'); }
  record('service role can write rows with checked columns', ok, detail);
}

// ------------------------------------------------------- RPC behaviour
await expectError("delete_category refuses a non-empty category", "admin",
  `select delete_category('0a6b1f3e-1c1a-4a51-9a10-000000000001')`, /has 5 products/);
{
  // multi-statement RPC checks in one transaction
  const ok = await as("admin", async () => {
    await db.query(`select delete_category('0a6b1f3e-1c1a-4a51-9a10-000000000001', 'move', '0a6b1f3e-1c1a-4a51-9a10-000000000002')`);
    const moved = await db.query(`select count(*)::int as n from products where category_id = '0a6b1f3e-1c1a-4a51-9a10-000000000002'`);
    const gone = await db.query(`select count(*)::int as n from categories where id = '0a6b1f3e-1c1a-4a51-9a10-000000000001'`);
    return moved.rows[0].n === 8 && gone.rows[0].n === 0;
  });
  record("delete_category 'move' moves 5 products and deletes the category", ok, "counts mismatch");
}
{
  const ok = await as("admin", async () => {
    const r = await db.query(`select delete_category('0a6b1f3e-1c1a-4a51-9a10-000000000004', 'delete') as imgs`);
    const left = await db.query(`select count(*)::int as n from products where category_id = '0a6b1f3e-1c1a-4a51-9a10-000000000004'`);
    return r.rows[0].imgs.length === 4 && left.rows[0].n === 0;
  });
  record("delete_category 'delete' removes products and returns their images", ok, "unexpected result");
}
{
  const ok = await as("admin", async () => {
    const ids = (await db.query(`select id from categories order by sort_order desc`)).rows.map((r) => r.id);
    await db.query(`select reorder_items('categories', $1::uuid[])`, [ids]);
    const after = (await db.query(`select id from categories order by sort_order`)).rows.map((r) => r.id);
    return JSON.stringify(after) === JSON.stringify(ids);
  });
  record("reorder_items persists the new order", ok, "order not saved");
}
await expectError("reorder_items rejects unknown tables", "admin",
  `select reorder_items('admin_members', array[]::uuid[])`, /unsupported table/);
{
  const ok = await as("admin", async () => {
    const used = await db.query(`select media_path_in_use('https://images.unsplash.com/photo-1563311977-d285756282dc') as v`);
    const unused = await db.query(`select media_path_in_use('products/unused.webp') as v`);
    return used.rows[0].v === true && unused.rows[0].v === false;
  });
  record("media_path_in_use detects shared images (product + gallery)", ok, "wrong answer");
}

console.log("\n" + results.join("\n"));
console.log(`\n${results.length - failures}/${results.length} checks passed`);
process.exit(failures ? 1 : 0);
