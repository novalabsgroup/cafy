// Grants dashboard access to an account. Run it on your own machine; it needs
// the Supabase *secret* (service_role) key, which must never be deployed to the
// browser or stored in a NEXT_PUBLIC_ variable.
//
//   node --env-file=.env.local scripts/create-admin.mjs owner@example.com
//   node --env-file=.env.local scripts/create-admin.mjs owner@example.com --invite
//   node --env-file=.env.local scripts/create-admin.mjs someone@example.com --remove
//
// Without --invite you are asked for a password (input hidden). With --invite,
// Supabase emails a link and the person chooses their own password.

import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

const args = process.argv.slice(2);
const email = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase();
const invite = args.includes("--invite");
const remove = args.includes("--remove");

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

if (!url || !secret) fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Usage: create-admin.mjs <email> [--invite | --remove]");

const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(address) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`Could not list users: ${error.message}`);
    const hit = data.users.find((u) => u.email?.toLowerCase() === address);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

let user = await findUser(email);

if (remove) {
  if (!user) fail("No account with that email.");
  const { error } = await supabase.from("admin_members").delete().eq("user_id", user.id);
  if (error) fail(error.message);
  console.log(`✓ ${email} is no longer an admin (the account itself still exists).`);
  process.exit(0);
}

if (!user) {
  if (invite) {
    const { data, error } = await supabase.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${siteUrl}/auth/confirm?next=/admin/reset-password`,
    });
    if (error) fail(`Invite failed: ${error.message}`);
    user = data.user;
    console.log(`✓ Invitation sent to ${email}.`);
  } else {
    const password = await askHidden("Password for the new admin (min 10 characters): ");
    if (password.length < 10) fail("Password must be at least 10 characters.");
    const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) fail(`Could not create the account: ${error.message}`);
    user = data.user;
    console.log(`✓ Account created for ${email}.`);
  }
} else {
  console.log(`• Account ${email} already exists; granting admin access.`);
}

const { error } = await supabase
  .from("admin_members")
  .upsert({ user_id: user.id, role: "owner" }, { onConflict: "user_id" });
if (error) fail(`Could not grant admin access: ${error.message}`);

console.log(`✓ ${email} can now sign in at ${siteUrl}/admin`);
