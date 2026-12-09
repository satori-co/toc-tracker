#!/usr/bin/env node
// Make a private claim link for every unclaimed page and print a CSV: page, name, link.
//
// Each link works once, for 30 days, for one page. Making a new link for a page cancels any
// older unused link for that page, so running this again replaces links already sent.
//
// Usage:
//   TOC_SESSION=<value of your toc_session cookie> \
//     node scripts/make_claim_links.mjs --base http://localhost:8099 > links.csv
//
// Options:
//   --base <url>        Server to talk to. Required, no default.
//   --only a,b,c        Only these page handles.
//   --dry-run           List the pages that would get links. Makes nothing.
//   --yes               Needed for any https:// server (that means the live site).
//
// The session must belong to an admin (an X handle listed in ADMIN_X_HANDLES on the server).
// Links are printed once and not stored anywhere else; the server keeps only their hashes.

const args = process.argv.slice(2);
function flag(name) {
  return args.includes(name);
}
function option(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

const base = option('--base')?.replace(/\/+$/, '');
const only = option('--only')
  ?.split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);
const dryRun = flag('--dry-run');
const session = process.env.TOC_SESSION?.trim();

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

if (!base) fail('Missing --base. Example: --base http://localhost:8099');
if (base.startsWith('https://') && !flag('--yes') && !dryRun) {
  fail(`${base} looks like the live site. Links made there are real and replace older ones. Add --yes to go ahead.`);
}
if (!session && !dryRun) fail('Missing TOC_SESSION (the toc_session cookie of an admin sign-in).');

const headers = {
  'Content-Type': 'application/json',
  ...(session ? { Cookie: `toc_session=${session}` } : {}),
};

async function request(method, path, body) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${text}`);
  return JSON.parse(text);
}

function csv(value) {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const pages = (await request('GET', '/api/v1/actors?status=community_draft'))
  .filter((a) => !only || only.includes(a.handle.toLowerCase()))
  .sort((a, b) => a.handle.localeCompare(b.handle));

if (only) {
  const found = new Set(pages.map((p) => p.handle.toLowerCase()));
  const missing = only.filter((h) => !found.has(h));
  if (missing.length) console.error(`Not unclaimed drafts (skipped): ${missing.join(', ')}`);
}

if (!dryRun) {
  // Check the session is an admin before making anything.
  const me = await request('GET', '/api/v1/me');
  if (!me.authenticated) fail('TOC_SESSION is not signed in (or has expired).');
  if (!me.is_admin) fail('TOC_SESSION is signed in, but not as an admin.');
}

console.log('page,name,link');
let made = 0;
for (const page of pages) {
  if (dryRun) {
    console.log([page.handle, page.display_name, ''].map(csv).join(','));
    continue;
  }
  try {
    const link = await request('POST', `/api/v1/admin/actors/${encodeURIComponent(page.handle)}/claim-link`, {});
    console.log([page.handle, page.display_name, link.url].map(csv).join(','));
    made += 1;
  } catch (e) {
    console.error(`Skipped ${page.handle}: ${e.message}`);
  }
}
console.error(dryRun ? `${pages.length} unclaimed pages (dry run, nothing made).` : `Made ${made} of ${pages.length} links.`);
