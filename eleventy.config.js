// Eleventy config: renders the shared content package for ONE center.
// Which center: env CENTER (slug of a file in data/centers/). Brand mode comes from
// that file, or env BRAND_MODE overrides it (used for previews).
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import { applyTokens, fillBlanks } from "./scripts/tokens.mjs";
import { loadSite } from "./scripts/site.mjs";
import markdownIt from "markdown-it";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import markdownItAttrs from "markdown-it-attrs";

export default function (eleventyConfig) {
  const pathPrefix = process.env.PATH_PREFIX || "/";

  eleventyConfig.ignores.add("node_modules/**");
  eleventyConfig.ignores.add("docs/**");
  eleventyConfig.ignores.add("dist/**");
  eleventyConfig.ignores.add("handover/**");
  eleventyConfig.ignores.add("README.md");
  eleventyConfig.ignores.add("CLAUDE.md");
  eleventyConfig.ignores.add("PRODUCT.md");
  eleventyConfig.ignores.add("DESIGN.md");
  eleventyConfig.ignores.add(".impeccable/**");
  eleventyConfig.ignores.add("CHANGELOG.md");
  eleventyConfig.ignores.add("content/README.md");
  eleventyConfig.ignores.add("media/README.md");
  eleventyConfig.watchIgnores.add("dist/**");
  eleventyConfig.watchIgnores.add("handover/**");

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "media/brand": "media/brand" });

  // Responsive, lazy-loaded images (AVIF/WebP + width/height) for every <img>.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["avif", "webp", "auto"],
    widths: [480, 960, 1600],
    urlPath: "/media/img/",
    outputDir: (process.env.ELEVENTY_OUTPUT || "dist/site") + "/media/img/",
    htmlOptions: {
      imgAttributes: { loading: "lazy", decoding: "async", sizes: "(min-width: 960px) 960px, 100vw" },
      pictureAttributes: {},
    },
    failOnError: false,
  });

  // Markdown with {.class} attributes, e.g. [Book now](...){.button} or a paragraph ending {.branded-only}
  eleventyConfig.setLibrary("md", markdownIt({ html: true, linkify: false, typographer: false }).use(markdownItAttrs, { allowedAttributes: ["class", "id"] }));

  // Brand-conditional blocks: drop .branded-only in unbranded mode and .unbranded-only in branded mode.
  eleventyConfig.addTransform("brandBlocks", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    const drop = loadSite().branded ? "unbranded-only" : "branded-only";
    const re = new RegExp(`<(p|h[1-6]|li|blockquote|div|section)\\b[^>]*class="[^"]*\\b${drop}\\b[^"]*"[^>]*>[\\s\\S]*?<\\/\\1>`, "g");
    return content.replace(re, "");
  });

  // In page text (layouts apply it to {{ content }}), a paragraph that is nothing but a link is shown
  // as a button. Owners never need {.button}: a link on its own line becomes a button.
  // The center's own page text (content/centers/<slug>.md), shown on /location/.
  eleventyConfig.addFilter("centerPage", (all, slug) => (all || []).find((p) => p.data && p.data.center_slug === slug && String(p.inputPath).includes("/content/centers/")));
  eleventyConfig.addFilter("autoButtons", (html) =>
    String(html ?? "").replace(/<p>\s*<a (?![^>]*\bclass=)([^>]*)>((?:(?!<\/a>)[\s\S])*?)<\/a>\s*<\/p>/g, '<p><a class="button" $1>$2</a></p>'));

  // Links to a technology this center doesn't offer (or a post it hides) point to the overview instead.
  eleventyConfig.addTransform("centerLinks", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    const c = loadSite().center;
    return content
      .replace(/href="\/technologies\/([a-z0-9-]+)\/"/g, (m, k) => (c.services_offered.includes(k) ? m : 'href="/technologies/"'))
      .replace(/href="\/blog\/([a-z0-9-]+)\/"/g, (m, k) => ((c.hidden_posts || []).includes(k) ? 'href="/blog/"' : m));
  });

  // [[token]] replacement for brand terms and center fields, applied to rendered HTML/XML.
  eleventyConfig.addTransform("tokens", function (content) {
    const out = this.page.outputPath || "";
    if (!/\.(html|xml|txt)$/.test(out) && !out.endsWith("_redirects")) return content;
    const t = loadSite().tokens, html = out.endsWith(".html");
    return fillBlanks(applyTokens(content, t, { html }), t, { html });
  });

  // Filters
  eleventyConfig.addFilter("tokens", (s, site) => applyTokens(String(s ?? ""), site.tokens, { html: false }));
  // Goal picker (data/goals.json): a goal's technologies, in its order, limited to what this center offers.
  eleventyConfig.addFilter("goalTechs", (techs, keys, max) =>
    (keys || []).map((k) => (techs || []).find((t) => t.data.technology_key === k)).filter(Boolean).slice(0, max || undefined));
  eleventyConfig.addFilter("goalsWith", (goals, techs) =>
    (goals || []).filter((g) => (g.technologies || []).some((k) => (techs || []).some((t) => t.data.technology_key === k))));
  // Turns a Markdown page body into bands: one section per H2, alternating backgrounds.
  // A section titled "...Questions..." turns its H3s into open/close rows; a section with 3+ H3s
  // becomes a two-column list. A trailing button paragraph stays below the list or rows.
  // Split a page body into bands, one per h2 (see DESIGN.md, "Page bands").
  // Text before the first h2 joins the first band; an h2 that repeats the page title is dropped.
  eleventyConfig.addFilter("sectionize", (html, title) => {
    const plain = (x) => String(x || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().toLowerCase();
    const splitTrailingButton = (rest) => {
      const m = rest.match(/(<p>(?:(?!<p>)[\s\S])*class="button[^"]*"[\s\S]*?<\/p>\s*)$/);
      return m ? [rest.slice(0, m.index), m[1]] : [rest, ""];
    };
    const groups = (part) => {
      const i = part.search(/<h3[\s>]/);
      const head = i < 0 ? part : part.slice(0, i);
      const items = i < 0 ? [] : part.slice(i).split(/(?=<h3[\s>])/).filter((x) => x.trim());
      let tail = "";
      if (items.length) { const [a, b] = splitTrailingButton(items[items.length - 1]); items[items.length - 1] = a; tail = b; }
      return { head, items, tail };
    };
    const parts = String(html || "").split(/(?=<h2[\s>])/).filter((x) => x.trim());
    if (parts.length > 1 && !/^\s*<h2[\s>]/.test(parts[0])) {
      const lead = parts.shift();
      parts[0] = parts[0].replace(/^(<h2[^>]*>[\s\S]*?<\/h2>)/, (m) => m + lead);
    }
    return parts.map((part, n) => {
      const hm = part.match(/^<h2[^>]*>([\s\S]*?)<\/h2>/);
      const h2 = hm ? plain(hm[1]) : "";
      if (hm && title && h2 === plain(title)) part = part.slice(hm[0].length);
      const h3count = (part.match(/<h3[\s>]/g) || []).length;
      let body = part, kind = "";
      if (/question|\bfaq\b/i.test(h2) && h3count) {
        const g = groups(part); kind = " band-faq";
        body = g.head + '<div class="faq-list">' + g.items.map((it) => {
          const q = it.match(/^<h3[^>]*>([\s\S]*?)<\/h3>/);
          return `<details class="faq-item"><summary>${q ? q[1] : ""}</summary><div class="faq-a">${q ? it.slice(q[0].length) : it}</div></details>`;
        }).join("") + "</div>" + g.tail;
      } else if (h3count >= 3) {
        const g = groups(part); kind = " band-features";
        body = '<div class="band-head">' + g.head + '</div><div class="features">' + g.items.map((it) => `<div class="feature">${it}</div>`).join("") + "</div>" + g.tail;
      }
      // Every other band with a heading uses the full page width: heading on the left, text on the right at desktop.
      if (kind !== " band-features") {
        const h = body.match(/^<h2[^>]*>[\s\S]*?<\/h2>/);
        if (h) { kind += " band-split"; body = '<div class="band-head">' + h[0] + '</div><div class="band-body">' + body.slice(h[0].length) + "</div>"; }
        // No heading (it repeated the page title), but other bands follow: line the text up with their text column.
        else if (parts.length > 1) { kind += " band-split band-offset"; body = '<div class="band-body">' + body + "</div>"; }
      }
      const alt = n % 2 ? " band-alt" : "";
      const wide = / band-(features|split)/.test(kind);
      return `<section class="band${kind}${alt}"><div class="wrap${wide ? "" : " narrow"} prose">${body}</div></section>`;
    }).join("\n");
  });
  // Technology pages show their first photo in the hero, so drop it from the body.
  eleventyConfig.addFilter("dropLeadImage", (html) =>
    String(html || "").replace(/^\s*<p>\s*(?:<img[^>]*>|<picture>[\s\S]*?<\/picture>)\s*<\/p>/, ""));
  eleventyConfig.addFilter("offered", (items, site) =>
    (items || []).filter((p) => !p.data.technology_key || site.center.services_offered.includes(p.data.technology_key)));
  eleventyConfig.addFilter("published", (items) => (items || []).filter((p) => p.data.publish !== false));
  eleventyConfig.addFilter("byCategory", (items, cat) => (items || []).filter((p) => p.data.category === cat));
  eleventyConfig.addFilter("priceSplit", (s) => {
    const m = String(s || "").match(/^(\$[\d,.]+)\s*(.*)$/);
    return m ? [m[1], m[2]] : [String(s || ""), ""];
  });
  // Short content hash for asset URLs (/assets/site.css?v=…), so browsers fetch new styles as soon as they change
  // instead of reusing a cached copy for up to a week.
  eleventyConfig.addFilter("assetVersion", (path) =>
    createHash("sha256").update(readFileSync("src" + path)).digest("hex").slice(0, 10));
  eleventyConfig.addFilter("dateIso", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("dateHuman", (d) =>
    new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }));
  eleventyConfig.addFilter("absolute", (path, base) => new URL(path, base).href);
  eleventyConfig.addFilter("telHref", (s) => "tel:" + String(s || "").replace(/[^\d+]/g, ""));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  eleventyConfig.addFilter("localBusinessJsonLd", (site) => {
    const c = site.center, a = c.address || {};
    return JSON.stringify({
      "@context": "https://schema.org",
      "@type": "HealthClub",
      name: site.name,
      url: site.url + "/",
      telephone: c.phone || undefined,
      email: c.email || undefined,
      address: { "@type": "PostalAddress", streetAddress: a.street, addressLocality: a.city, addressRegion: a.region, postalCode: a.postal_code, addressCountry: a.country_code },
      openingHours: c.schema_opening_hours || undefined,
      sameAs: [...Object.values(c.social || {}), c.google_business_url].filter(Boolean),
    }).replace(/</g, "\\u003c");
  });

  eleventyConfig.addCollection("technologies", (api) =>
    {
    const t = loadSite().tokens, name = (p) => applyTokens(p.data.title, t, { html: false });
    return api.getFilteredByGlob("content/technologies/*.md").sort((a, b) => name(a).localeCompare(name(b)));
  });
  eleventyConfig.addCollection("blog", (api) =>
    api.getFilteredByGlob("content/blog/*.md").filter((p) => p.url).sort((a, b) => b.date - a.date));

  return {
    pathPrefix,
    dir: { input: ".", includes: "templates", data: "data", output: process.env.ELEVENTY_OUTPUT || "dist/site" },
    templateFormats: ["md", "njk"],
    markdownTemplateEngine: false, // content is plain Markdown; tokens handled by the transform
    htmlTemplateEngine: "njk",
  };
}
