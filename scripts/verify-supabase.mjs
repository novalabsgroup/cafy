// End-to-end security check against the real Supabase project, through the same
// public API the browser uses. Creates two throwaway accounts (one plain user,
// one admin) with random passwords, runs the checks, then deletes the accounts
// and every row/file it created.
//
//   npm run verify:supabase
//
// Needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and
// SUPABASE_SECRET_KEY in .env.local. Safe to run on a live site: it never
// touches existing content.

import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !publishable || !secret) {
  console.error("✗ Missing Supabase variables in .env.local");
  process.exit(1);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, secret, opts);
const anon = createClient(url, publishable, opts);
const BUCKET = "site-media";
const tag = randomBytes(4).toString("hex");
const results = [];
let failures = 0;

function check(label, ok, detail = "") {
  if (!ok) failures++;
  results.push(`${ok ? "✓" : "✗"} ${label}${ok ? "" : `  →  ${detail}`}`);
}

async function makeUser(kind) {
  const email = `verify-${kind}-${tag}@example.com`;
  const password = randomBytes(18).toString("base64url");
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw new Error(`create ${kind}: ${error.message}`);
  const client = createClient(url, publishable, opts);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`sign in ${kind}: ${signIn.error.message}`);
  return { id: data.user.id, client };
}

const cleanup = { users: [], categories: [], files: [] };

try {
  // A hidden category with one published product, created with the service role.
  const { data: hiddenCat } = await service
    .from("categories")
    .insert({ name: `verify hidden ${tag}`, is_visible: false, sort_order: 99990 })
    .select("id")
    .single();
  cleanup.categories.push(hiddenCat.id);
  await service.from("products").insert({
    category_id: hiddenCat.id,
    name: `verify secret product ${tag}`,
    price_minor: 100,
    status: "published",
  });

  // ------------------------------------------------------------ visitor
  {
    const { data } = await anon.from("products").select("id, status, category_id");
    check("visitor sees only published products", data.every((p) => p.status === "published"), JSON.stringify(data?.slice(0, 2)));
    check("visitor can't see products of a hidden category", !data.some((p) => p.category_id === hiddenCat.id));
    const cats = await anon.from("categories").select("id").eq("id", hiddenCat.id);
    check("visitor can't see a hidden category", cats.data.length === 0);

    const ins = await anon.from("products").insert({ category_id: hiddenCat.id, name: "x", price_minor: 1 });
    check("visitor insert is rejected", Boolean(ins.error), "insert succeeded");
    const upd = await anon.from("site_settings").update({ cafe_name: "hacked" }).neq("cafe_name", "").select();
    check("visitor update is rejected", Boolean(upd.error) || upd.data.length === 0, "update succeeded");
    const del = await anon.from("categories").delete().eq("id", hiddenCat.id).select();
    check("visitor delete is rejected", Boolean(del.error) || del.data.length === 0, "delete succeeded");
    const members = await anon.from("admin_members").select("*");
    check("visitor can't read admin_members", Boolean(members.error) || members.data.length === 0);
    const rpc = await anon.rpc("reorder_items", { p_table: "categories", p_ids: [hiddenCat.id] });
    check("visitor can't call admin functions", Boolean(rpc.error), "rpc succeeded");
    const up = await anon.storage.from(BUCKET).upload(`verify/${tag}.webp`, new Blob(["x"], { type: "image/webp" }));
    check("visitor can't upload images", Boolean(up.error), "upload succeeded");
    if (!up.error) cleanup.files.push(`verify/${tag}.webp`);
  }

  // ------------------------------------------------------------ signed-in, not admin
  {
    const user = await makeUser("user");
    cleanup.users.push(user.id);
    const c = user.client;

    const upd = await c.from("products").update({ price_minor: 1 }).neq("id", randomUUID()).select();
    check("non-admin update changes nothing", !upd.error && upd.data.length === 0, upd.error?.message ?? `${upd.data.length} rows`);
    const ins = await c.from("categories").insert({ name: "x" });
    check("non-admin insert is rejected", Boolean(ins.error), "insert succeeded");
    const self = await c.from("admin_members").insert({ user_id: user.id, role: "owner" });
    check("non-admin can't make themself admin", Boolean(self.error), "self-promotion succeeded");
    const meta = await c.auth.updateUser({ data: { role: "admin", is_admin: true } });
    const afterMeta = await c.from("products").update({ price_minor: 1 }).eq("category_id", hiddenCat.id).select();
    check("editing user_metadata grants nothing", !meta.error && afterMeta.data.length === 0, `${afterMeta.data?.length} rows`);
    const rpc = await c.rpc("reorder_items", { p_table: "categories", p_ids: [hiddenCat.id] });
    check("non-admin admin-function call is refused", Boolean(rpc.error), "rpc succeeded");
    const up = await c.storage.from(BUCKET).upload(`verify/${tag}-u.webp`, new Blob(["x"], { type: "image/webp" }));
    check("non-admin can't upload images", Boolean(up.error), "upload succeeded");
    if (!up.error) cleanup.files.push(`verify/${tag}-u.webp`);
    const hidden = await c.from("products").select("id").eq("category_id", hiddenCat.id);
    check("non-admin can't read hidden content", hidden.data.length === 0);
  }

  // ------------------------------------------------------------ admin
  {
    const admin = await makeUser("admin");
    cleanup.users.push(admin.id);
    await service.from("admin_members").insert({ user_id: admin.id, role: "admin" });
    const c = admin.client;

    const hidden = await c.from("products").select("id").eq("category_id", hiddenCat.id);
    check("admin sees hidden content", hidden.data.length === 1, JSON.stringify(hidden));
    const cat = await c.from("categories").insert({ name: `verify admin ${tag}`, sort_order: 99991 }).select("id").single();
    check("admin can insert", !cat.error, cat.error?.message);
    if (cat.data) cleanup.categories.push(cat.data.id);
    const upd = await c.from("categories").update({ description: "ok" }).eq("id", cat.data?.id).select();
    check("admin can update", !upd.error && upd.data.length === 1, upd.error?.message);
    const bad = await c.from("products").insert({ category_id: cat.data?.id, name: "x", price_minor: 100, sale_price_minor: 200 });
    check("database rejects sale price above price", Boolean(bad.error));
    const badUrl = await c.from("site_settings").update({ instagram_url: "javascript:alert(1)" }).neq("cafe_name", "");
    check("database rejects javascript: links", Boolean(badUrl.error));
    const rpc = await c.rpc("reorder_items", { p_table: "categories", p_ids: [cat.data?.id, hiddenCat.id] });
    check("admin can reorder", !rpc.error, rpc.error?.message);
    const promote = await c.from("admin_members").update({ role: "owner" }).eq("user_id", admin.id).select();
    check("admin can't change roles through the API", Boolean(promote.error) || promote.data.length === 0);

    const path = `verify/${tag}.webp`;
    const png = Uint8Array.from(Buffer.from("UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=", "base64"));
    const up = await c.storage.from(BUCKET).upload(path, new Blob([png], { type: "image/webp" }));
    check("admin can upload an image", !up.error, up.error?.message);
    if (!up.error) cleanup.files.push(path);
    const pdf = await c.storage.from(BUCKET).upload(`verify/${tag}.pdf`, new Blob(["%PDF"], { type: "application/pdf" }));
    check("bucket rejects non-image files", Boolean(pdf.error), "pdf accepted");
    if (!pdf.error) cleanup.files.push(`verify/${tag}.pdf`);
    const pub = await fetch(`${url}/storage/v1/object/public/${BUCKET}/${path}`);
    check("uploaded image is publicly readable", pub.ok, `HTTP ${pub.status}`);
    const rm = await c.storage.from(BUCKET).remove([path]);
    check("admin can delete an image", !rm.error && rm.data?.length === 1, rm.error?.message);
    if (!rm.error) cleanup.files = cleanup.files.filter((f) => f !== path);

    const delCat = await c.rpc("delete_category", { p_id: hiddenCat.id, p_products_action: "none" });
    check("deleting a category with products needs an explicit choice", Boolean(delCat.error));
  }
} catch (e) {
  failures++;
  results.push(`✗ aborted: ${e.message}`);
} finally {
  for (const id of cleanup.categories) {
    await service.from("products").delete().eq("category_id", id);
    await service.from("categories").delete().eq("id", id);
  }
  if (cleanup.files.length) await service.storage.from(BUCKET).remove(cleanup.files);
  for (const id of cleanup.users) {
    await service.from("admin_members").delete().eq("user_id", id);
    await service.auth.admin.deleteUser(id);
  }
}

console.log(results.join("\n"));
console.log(`\n${results.length - failures}/${results.length} checks passed (temporary accounts and data removed)`);
process.exit(failures ? 1 : 0);
