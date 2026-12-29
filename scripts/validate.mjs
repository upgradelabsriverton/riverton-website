// Runs before every build. Finds the mistakes an editor can make (a broken center file, a blog
// post without a date, a technology name typed wrong, a link without https://) and explains each
// one in plain English, so the host's build log says what to fix instead of showing a stack trace.
// Problems stop the build (the live site keeps its previous version). Notices do not.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { TRACKING_TOOLS } from "./site.mjs";

let yaml = null;
try { yaml = (await import("js-yaml")).default; } catch { /* front matter checks skipped */ }

const problems = [], notices = [];
const problem = (file, what, fix) => problems.push(`✗ ${file}\n    Problem: ${what}\n    How to fix: ${fix}`);
const notice = (file, what) => notices.push(`• ${file}: ${what}`);
const handover = existsSync("data/handover.json") ? JSON.parse(readFileSync("data/handover.json", "utf8")) : null;

// ---- Center files ----
const techDir = "content/technologies";
const techKeys = new Map();
const mdFiles = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => join(dir, f)) : []);
const frontMatter = (file) => {
  const text = readFileSync(file, "utf8");
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { data: {}, body: text, missing: true };
  if (!yaml) return { data: {}, body: text.slice(m[0].length) };
  try { return { data: yaml.load(m[1]) || {}, body: text.slice(m[0].length) }; }
  catch (e) { return { error: e.reason || e.message, line: (e.mark?.line ?? 0) + 2, body: "" }; }
};
for (const f of mdFiles(techDir)) {
  const { data } = frontMatter(f);
  techKeys.set(data?.technology_key || f.split("/").pop().replace(/\.md$/, ""), f);
}

const centerFiles = existsSync("data/centers")
  ? readdirSync("data/centers").filter((f) => f.endsWith(".json") && !f.startsWith("_") && (!handover || f === `${handover.center}.json`))
  : [];
if (!centerFiles.length) problem("data/centers/", "there is no center file.", "Copy _template.json to <your-town>.json and fill it in.");
const isUrl = (v) => /^https?:\/\/[^\s]+\.[^\s]+$/.test(v);
for (const f of centerFiles) {
  const file = `data/centers/${f}`, text = readFileSync(file, "utf8");
  let c;
  try { c = JSON.parse(text); }
  catch (e) {
    const pos = Number((e.message.match(/position (\d+)/) || [])[1]);
    const line = Number.isFinite(pos) ? text.slice(0, pos).split("\n").length : null;
    problem(file, `the file is not valid JSON${line ? ` near line ${line}` : ""} (${e.message}).`,
      "Usually a missing comma between two lines, a missing quote, or a comma after the last item in a list. Open the file's History on GitHub and compare with the previous version, or paste it into jsonlint.com.");
    continue;
  }
  const mode = process.env.BRAND_MODE || c.brand_mode;
  if (!["branded", "unbranded"].includes(mode)) problem(file, `brand_mode is "${mode}".`, `Set it to "branded" or "unbranded".`);
  if (!(mode === "unbranded" ? c.unbranded_name : c.display_name)) problem(file, "the center name is empty.", mode === "unbranded" ? "Fill in the business name (unbranded)." : "Fill in the center name.");
  const LINKS = { booking_url: "Online booking link", free_visit_url: "Free first visit link", member_app_url: "Member login / app link", gift_card_url: "Gift card link",
    google_business_url: "Google Business Profile link", map_embed_url: "Google Maps embed link", contact_form_action: "Contact form address" };
  for (const [k, label] of Object.entries(LINKS))
    if (c[k] && !isUrl(c[k])) problem(file, `"${label}" is "${c[k]}", which is not a full web address.`, "Paste the whole link, starting with https://");
  for (const [k, v] of Object.entries(c.social || {}))
    if (v && !isUrl(v)) problem(file, `the ${k} link "${v}" is not a full web address.`, "Paste the whole link, starting with https://");
  if (!c.booking_url) notice(file, "no booking link yet, so Book buttons go to the booking page with your phone number.");
  if (!c.phone) notice(file, "no phone number yet.");
  // Centers leave Zenoti in mid-January 2027: list the links that still point to it.
  const zen = [["Online booking link", c.booking_url], ["Free first visit link", c.free_visit_url], ["Member login / app link", c.member_app_url],
    ["Gift card link", c.gift_card_url], ...(c.memberships || []).map((m) => [`buy link for "${m.name}"`, m.buy_url])]
    .filter(([, v]) => /zenoti\.com/i.test(v || "")).map(([l]) => l);
  if (zen.length) notice(file, `${zen.length} link(s) still go to Zenoti (${zen.join(", ")}). Replace them with your new booking system's links when you switch.`);
  if (mode === "unbranded" && /upgradelabs\.com/i.test(c.free_visit_url || ""))
    notice(file, `the Free first visit link goes to the Upgrade Labs website, but this site is unbranded. Use your own booking link instead.`);
  for (const k of c.services_offered || [])
    if (!techKeys.has(k)) problem(file, `"Technologies you offer" lists "${k}", but there is no technology page with that name.`,
      `Pick from: ${[...techKeys.keys()].join(", ")}.`);
  (c.hours || []).forEach((h, i) => {
    if (!h.days) problem(file, `hours row ${i + 1} has no days.`, `Fill in the days, e.g. "Mon–Fri".`);
    else if (!h.closed && !(h.open && h.close)) problem(file, `hours for "${h.days}" have no opening or closing time.`, `Fill in both times, or switch on "Closed".`);
  });
  (c.memberships || []).forEach((m, i) => {
    if (!m.name) problem(file, `membership ${i + 1} has no name.`, "Give it a name or remove it.");
    if (m.buy_url && !isUrl(m.buy_url)) problem(file, `the buy link for "${m.name}" is not a full web address.`, "Paste the whole link, starting with https://");
  });
  const t = { ...(c.tracking || {}) };
  if (!t.google_analytics_id && c.google_analytics_id) t.google_analytics_id = c.google_analytics_id;
  for (const tool of TRACKING_TOOLS) {
    const v = String(t[tool.key] || "").trim();
    if (v && !tool.re.test(v)) problem(file, `the ${tool.name} ID "${v}" does not look right.`, `${tool.hint} Paste only the ID, or leave it empty.`);
  }
  if (t.google_ads_conversion_label && !/^[A-Za-z0-9_-]{4,}$/.test(String(t.google_ads_conversion_label).trim()))
    problem(file, `the Google Ads conversion label "${t.google_ads_conversion_label}" does not look right.`, "Paste only the part after the slash in send_to (letters, numbers, - and _).");
  if (t.google_ads_conversion_label && !t.google_ads_id)
    problem(file, "there is a Google Ads conversion label but no Google Ads conversion ID.", "Add the ID that starts with AW-, or clear the label.");
  if (t.consent && !["ask", "notice"].includes(t.consent))
    problem(file, `the cookie banner setting "${t.consent}" is not one of the choices.`, "Choose one of the two options in the editor.");
}

// ---- Pages, technologies, blog posts, legal pages ----
const urls = new Map();
const sections = [
  ["content/pages", (d, slug) => d.url_path || `/${slug}/`],
  ["content/technologies", (d, slug) => `/technologies/${slug}/`],
  ["content/blog", (d, slug) => `/blog/${slug}/`],
  ["content/legal", (d, slug) => `/${slug}/`],
  ["content/centers", null],
];
for (const [dir, urlOf] of sections) {
  for (const f of mdFiles(dir)) {
    const fm = frontMatter(f);
    if (fm.error) { problem(f, `the settings block at the top of the file is broken near line ${fm.line} (${fm.error}).`, "Usually a title containing a colon or quote that is not wrapped in quotes. Wrap the value in double quotes, or undo the last change from the file's History."); continue; }
    const d = fm.data;
    if (fm.missing) notice(f, "has no settings block (title, date…) at the top.");
    if (dir !== "content/centers" && !d.title) problem(f, "has no title.", "Give the page a title.");
    if (dir === "content/blog" && d.date !== undefined && Number.isNaN(new Date(d.date).getTime()))
      problem(f, `the date "${d.date}" is not a date.`, "Use the date picker, or write it as 2026-03-01.");
    if (/\{\.[a-z-]+\}/.test(fm.body) && handover)
      notice(f, "contains {.something} markup. It is not needed any more: a link on its own line is shown as a button.");
    if (urlOf && d.publish !== false) {
      const slug = d.slug || f.split("/").pop().replace(/\.md$/, "");
      if (!/^[a-z0-9-]+$/.test(String(slug)))
        problem(f, `the URL name "${slug}" can only use lowercase letters, numbers and dashes.`, `For example "winter-recovery-tips".`);
      const url = urlOf(d, slug);
      if (urls.has(url)) problem(f, `uses the same web address (${url}) as ${urls.get(url)}.`, "Give one of them a different URL name.");
      else urls.set(url, f);
    }
  }
}

// Brand check: colours and fonts come only from data/design-tokens.json (the Upgrade Labs Design System).
{
  const tokFile = "data/design-tokens.json";
  let tok = null;
  try { tok = JSON.parse(readFileSync(tokFile, "utf8")); }
  catch (e) { problem(tokFile, `can't be read (${e.message}).`, "Check commas and quotes near the place it names, or undo the last change to this file from its History on GitHub."); }
  if (tok) {
    const colors = { ...tok.color, ...Object.fromEntries(Object.entries(tok.site?.color || {}).map(([k, v]) => [`site-${k}`, v])) };
    for (const [k, v] of Object.entries(colors))
      if (!/^#[0-9A-Fa-f]{6}$/.test(v)) problem(tokFile, `the colour "${k}" is "${v}", which is not a six-digit colour code.`, `Write it like #221551.`);
    for (const [k, f] of Object.entries(tok.font || {}))
      if (!f.family || !f.fallback) problem(tokFile, `the font "${k}" needs both "family" and "fallback".`, `Copy the shape of the "display" font.`);
    // Branded colours must name a token: {purple}, {gold-100}, …
    const brandFile = "data/brand.json";
    const brandColors = JSON.parse(readFileSync(brandFile, "utf8")).modes?.branded?.colors || {};
    for (const [role, v] of Object.entries(brandColors)) {
      const m = /^\{([a-z0-9-]+)\}$/.exec(String(v));
      if (!m) problem(brandFile, `the branded colour "${role}" is written as "${v}". Branded colours must name a colour from ${tokFile}.`, `Write it as {purple}, {gold} or another name listed under "color" in ${tokFile}.`);
      else if (!colors[m[1]]) problem(brandFile, `the branded colour "${role}" uses {${m[1]}}, which is not in ${tokFile}.`, `Use a name listed under "color" in ${tokFile}, or ask the owner to add it there.`);
    }
    // The stylesheet and templates may not contain colour codes or font names of their own.
    const styleFiles = ["src/assets/site.css", ...["templates", "routes"].flatMap(function walk(dir) {
      return existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith(".njk") ? [join(dir, e.name)] : [])) : [];
    })];
    const families = Object.values(tok.font || {}).map((f) => f.family);
    for (const file of styleFiles) {
      const lines = readFileSync(file, "utf8").split("\n");
      let inComment = false, inFontFace = false;
      lines.forEach((raw, i) => {
        let line = raw;
        // Ignore CSS comments, Nunjucks comments and @font-face blocks (they must name the font file).
        if (inComment) { const end = line.indexOf("*/"); if (end < 0) return; line = line.slice(end + 2); inComment = false; }
        line = line.replace(/\/\*.*?\*\//g, "").replace(/\{#.*?#\}/g, "");
        if (line.includes("/*")) { line = line.slice(0, line.indexOf("/*")); inComment = true; }
        if (/@font-face/.test(line)) inFontFace = true;
        if (inFontFace) { if (line.includes("}")) inFontFace = false; return; }
        const where = `${file}, line ${i + 1}`;
        const isCss = file.endsWith(".css") || /style/i.test(line);
        if (isCss) {
          const code = line.replace(/(?:href|id|for|aria-[a-z]+)="[^"]*"/gi, "").match(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(\s*\d/);
          if (code) problem(where, `uses the colour "${code[0].replace(/\($/, "(…")}" directly.`, `Use a colour variable from ${tokFile} instead, for example var(--ul-purple) or var(--c-primary).`);
          const fam = families.find((f) => line.includes(`"${f}"`) || line.includes(`'${f}'`));
          if (fam) problem(where, `names the font "${fam}" directly.`, `Use var(--font) for headlines or var(--font-body) for text; fonts are set in ${tokFile}.`);
        }
      });
    }
  }
}

notices.forEach((n) => console.log(n));
if (problems.length) {
  console.error(`\nThe site was NOT updated: ${problems.length} thing(s) to fix. The live site still shows the previous version.\n\n${problems.join("\n\n")}\n`);
  process.exit(1);
}
console.log(`✓ Content check passed (${centerFiles.length} center file(s), ${urls.size} pages).`);
