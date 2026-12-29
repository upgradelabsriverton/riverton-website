// Loads the selected center + brand mode and builds the token table used everywhere.
// CENTER=<slug> picks data/centers/<slug>.json. BRAND_MODE=branded|unbranded overrides the file.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));

let cached;
// A center's own copy (made by scripts/handover-export.mjs) has data/handover.json naming its
// center and brand mode, so the host needs no CENTER setting.
export const handover = existsSync(join(root, "data/handover.json")) ? readJson("data/handover.json") : null;
export function listCenters() {
  return readdirSync(join(root, "data/centers")).filter((f) => f.endsWith(".json") && !f.startsWith("_")).map((f) => f.replace(/\.json$/, ""));
}


// Design tokens (data/design-tokens.json): the brand values the site may use, from the Upgrade Labs
// Design System. designTokens() returns the CSS variables; a brand colour written as "{name}" in
// data/brand.json is looked up here, so each colour is stored in one place only.
// The tags a center has turned on, as the small settings object src/assets/tracking.js reads.
// An older center file may still have google_analytics_id at the top level; it keeps working.
export const TRACKING_TOOLS = [
  // key, label shown to visitors and in the privacy policy, what it is for, format check, where to find it
  { key: "google_analytics_id", name: "Google Analytics", purpose: "to count visits and see which pages people use", re: /^G-[A-Z0-9]{4,}$/, hint: "It starts with G- (Google Analytics → Admin → Data streams → your stream)." },
  { key: "google_tag_manager_id", name: "Google Tag Manager", purpose: "to load other measurement and ad tools the center sets up there", re: /^GTM-[A-Z0-9]{4,}$/, hint: "It starts with GTM- (shown at the top of your Tag Manager workspace)." },
  { key: "google_ads_id", name: "Google Ads", purpose: "to measure which Google ads lead to bookings and to show ads to past visitors", re: /^(AW-)?\d{6,}$/, hint: "It is a number, sometimes shown with AW- in front (Google Ads → Goals → Conversions → Summary → your conversion → Tag setup → Use Google Tag Manager → Conversion ID)." },
  { key: "meta_pixel_id", name: "Meta Pixel (Facebook and Instagram)", purpose: "to measure which Facebook and Instagram ads lead to bookings and to show ads to past visitors", re: /^\d{10,20}$/, hint: "It is a long number only (Meta Events Manager → your dataset → Settings)." },
  { key: "tiktok_pixel_id", name: "TikTok Pixel", purpose: "to measure which TikTok ads lead to bookings and to show ads to past visitors", re: /^[A-Z0-9]{12,30}$/, hint: "It is a code of capital letters and numbers (TikTok Ads Manager → Tools → Events → Data sources → your pixel)." },
  { key: "microsoft_uet_id", name: "Microsoft Advertising (Bing)", purpose: "to measure which Bing ads lead to bookings", re: /^\d{4,12}$/, hint: "It is a number only (Microsoft Advertising → Conversions → UET → Tag ID column)." },
];
export function trackingConfig(center) {
  const t = { ...(center.tracking || {}) };
  if (!t.google_analytics_id && center.google_analytics_id) t.google_analytics_id = center.google_analytics_id;
  const ids = {};
  for (const tool of TRACKING_TOOLS) if (String(t[tool.key] || "").trim()) ids[tool.key] = String(t[tool.key]).trim();
  if (ids.google_ads_id && !ids.google_ads_id.startsWith("AW-")) ids.google_ads_id = "AW-" + ids.google_ads_id;
  if (ids.google_ads_id && String(t.google_ads_conversion_label || "").trim()) ids.google_ads_conversion_label = String(t.google_ads_conversion_label).trim();
  const tools = TRACKING_TOOLS.filter((x) => ids[x.key]).map(({ name, purpose }) => ({ name, purpose }));
  return { on: tools.length > 0, consent: t.consent === "notice" ? "notice" : "ask", ids, tools };
}

export function designTokens() {
  const t = readJson("data/design-tokens.json");
  const colors = { ...t.color, ...Object.fromEntries(Object.entries(t.site?.color || {}).map(([k, v]) => [`site-${k}`, v])) };
  const vars = [];
  for (const [k, v] of Object.entries(colors)) vars.push([`--ul-${k}`, v]);
  for (const [k, f] of Object.entries(t.font)) vars.push([`--ul-font-${k}`, `"${f.family}", ${f.fallback}`]);
  for (const group of ["weight", "size", "line", "space", "radius", "shadow"])
    for (const [k, v] of Object.entries(t[group] || {})) vars.push([`--ul-${group}-${k}`, v]);
  for (const [k, v] of Object.entries(t.site?.radius || {})) vars.push([`--ul-radius-site-${k}`, v]);
  return { colors, vars, raw: t };
}
export function resolveColor(value, colors) {
  const m = /^\{([a-z0-9-]+)\}$/.exec(String(value).trim());
  if (!m) return value;
  if (!colors[m[1]]) throw new Error(`data/brand.json uses the colour "{${m[1]}}", which is not in data/design-tokens.json`);
  return colors[m[1]];
}

export function loadSite() {
  const key = `${process.env.CENTER}|${process.env.BRAND_MODE}|${process.env.SITE_URL}`;
  if (cached?.key === key) return cached.site;

  const slug = process.env.CENTER || handover?.center || listCenters()[0];
  const center = readJson(`data/centers/${slug}.json`);
  const brand = readJson("data/brand.json");
  const mode = process.env.BRAND_MODE || center.brand_mode || "unbranded";
  if (!brand.modes[mode]) throw new Error(`Unknown brand_mode "${mode}" (use "branded" or "unbranded")`);
  const b = structuredClone(brand.modes[mode]);
  if (mode === "unbranded" && center.unbranded) {
    // A center can override its own unbranded logo/colors without touching shared files.
    if (center.unbranded.logo) Object.assign(b, { logo: center.unbranded.logo, logo_is_text: false, logo_alt: center.unbranded_name });
    Object.assign(b.colors, center.unbranded.colors || {});
  }
  const design = designTokens();
  for (const k of Object.keys(b.colors)) b.colors[k] = resolveColor(b.colors[k], design.colors);

  const name = mode === "branded" ? center.display_name : center.unbranded_name;
  const a = center.address || {};
  const tokens = {
    ...b.terms,
    brand_name: mode === "branded" ? b.terms.brand_name : center.unbranded_name,
    center_name: name,
    city: a.city,
    region: a.region,
    short_location: center.short_location,
    address_one_line: [a.street, a.city, [a.region, a.postal_code].filter(Boolean).join(" ")].filter(Boolean).join(", "),
    phone: center.phone,
    email: center.email,
    legal_entity: center.legal_entity,
    legal_entity_state: center.legal_entity_state,
    legal_address: center.legal_address || "",
    booking_url: center.booking_url,
    site_url: process.env.SITE_URL || center.site_url,
    year: String(new Date().getFullYear()),
    policy_effective_date: center.policy_effective_date || "",
  };

  const site = {
    slug,
    mode,
    branded: mode === "branded",
    name,
    url: (process.env.SITE_URL || center.site_url || "https://example.com").replace(/\/$/, ""),
    center,
    brand: b,
    tokens,
    // CSS variables from data/design-tokens.json, written into every page by templates/layouts/base.njk.
    designVars: design.vars,
    // Tracking only renders when a center adds its own IDs in the editor (My center → Tracking and ads).
    // Nothing is shipped by default, and nothing loads before the visitor agrees (see src/assets/tracking.js).
    tracking: trackingConfig(center),
  };
  cached = { key, site };
  return site;
}
