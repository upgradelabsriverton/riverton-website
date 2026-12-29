// Checks every built site in dist/:
//  1. no dead internal links or missing assets (href/src starting with "/")
//  2. no unresolved [[tokens]]
//  3. counts "[TO COMPLETE: …]" blanks (warning, not failure)
//  4. every crawled old URL in docs/inventory.csv has a row in data/redirects.csv
// Exit code 1 on any error.
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

const errors = [], warnings = [];
const sites = existsSync("dist") ? readdirSync("dist").filter((d) => statSync(join("dist", d)).isDirectory()) : [];
if (!sites.length) { console.error("No built sites in dist/. Run npm run build first."); process.exit(1); }

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const resolve = (root, url) => {
  const p = decodeURIComponent(url.split("#")[0].split("?")[0]);
  const f = join(root, p);
  if (p.endsWith("/")) return existsSync(join(f, "index.html"));
  return existsSync(f) || existsSync(join(f, "index.html"));
};

for (const site of sites) {
  const root = join("dist", site);
  const files = walk(root).filter((f) => f.endsWith(".html"));
  let todo = 0, links = 0;
  const centerFile = join("data/centers", site.replace(/-(branded|unbranded)$/, "") + ".json");
  const zid = existsSync(centerFile) ? JSON.parse(readFileSync(centerFile, "utf8")).zenoti_center_id : null;
  for (const f of files) {
    const html = readFileSync(f, "utf8");
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const m of html.matchAll(/\s(?:href|src|srcset)="([^"]+)"/g)) {
      for (const raw of m[1].split(",").map((s) => s.trim().split(/\s+/)[0])) {
        if (!raw.startsWith("/") || raw.startsWith("//")) {
          if (raw.startsWith("#") && raw.length > 1 && !ids.has(raw.slice(1))) errors.push(`${site}: ${f.slice(root.length)} → missing anchor ${raw}`);
          continue;
        }
        links++;
        if (!resolve(root, raw)) errors.push(`${site}: ${f.slice(root.length)} → dead link ${raw}`);
      }
    }
    // Booking links must point at THIS center's Zenoti account (catches the old Coeur d'Alene → Park City mix-up).
    if (zid) for (const m of html.matchAll(/href="(https:\/\/[a-z]+\.zenoti\.com\/[^"]+)"/g)) {
      const id = m[1].match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/);
      if (id && id[0] !== zid) errors.push(`${site}: ${f.slice(root.length)} → booking link for another center: ${m[1]}`);
    }
    const tok = html.match(/\[\[[a-z0-9_ ]+\]\]/g);
    if (tok) errors.push(`${site}: ${f.slice(root.length)} → unresolved ${[...new Set(tok)].join(", ")}`);
    todo += (html.match(/\[TO COMPLETE:/g) || []).length;
  }
  // Text-message (A2P 10DLC) review: Twilio checks these pages, so they must be indexable and keep the required wording.
  const page = (p) => { const f = join(root, p, "index.html"); return existsSync(f) ? readFileSync(f, "utf8") : ""; };
  for (const p of ["privacy-policy", "terms-of-service", "contact", "free-first-visit"])
    if (/<meta name="robots" content="[^"]*noindex/i.test(page(p))) errors.push(`${site}: /${p}/ is set to noindex; Twilio reviewers must be able to see it.`);
  const plain = (h) => h.replace(/&amp;/g, "&").replace(/\s+/g, " ").toLowerCase();
  const terms = page("terms-of-service"), priv = page("privacy-policy");
  const need = [[terms, "Terms of Service", ["Msg & data rates may apply", "<strong>STOP</strong>", "<strong>HELP</strong>", "Message frequency varies",
      "Carriers are not liable for any delayed or undelivered messages", 'href="/privacy-policy/"']],
    [priv, "Privacy Policy", ["We do not sell or share your SMS opt-in data or personal information with third parties for marketing purposes."]]];
  for (const [html, name, phrases] of need) for (const ph of phrases)
    if (html && !plain(html).includes(ph.toLowerCase()))
      warnings.push(`${site}: ${name} is missing text messaging wording Twilio checks for: "${ph.replace(/<\/?strong>/g, "")}"`);
  console.log(`✓ ${site}: ${files.length} pages, ${links} internal links checked, ${todo} blanks to complete`);
  if (todo) warnings.push(`${site}: ${todo} "[TO COMPLETE: …]" blanks (fill in data/centers/*.json)`);
}

// Old URL coverage
if (existsSync("docs/inventory.csv") && existsSync("data/redirects.csv")) {
  const parse = (t) => t.trim().split("\n").slice(1).map((l) => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"')));
  const inv = parse(readFileSync("docs/inventory.csv", "utf8")).map((r) => r[0]);
  const red = new Set(parse(readFileSync("data/redirects.csv", "utf8")).map((r) => r[0]));
  const missing = inv.filter((u) => !red.has(u));
  if (missing.length) errors.push(`${missing.length} old URLs have no redirect/removed entry, e.g. ${missing.slice(0, 5).join(", ")}`);
  else console.log(`✓ redirects: all ${inv.length} crawled URLs have a redirect or removed entry`);
}

warnings.forEach((w) => console.warn("⚠ " + w));
if (errors.length) { console.error(`\n✗ ${errors.length} problem(s):\n` + errors.slice(0, 60).join("\n")); process.exit(1); }
console.log("\nAll checks passed.");
