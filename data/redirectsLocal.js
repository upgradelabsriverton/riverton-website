// Path changes inside a center site (old corporate path -> new path on the center's own domain).
// The corporate site only needs one rule per center: /<center>/*  ->  https://<center-domain>/:splat
// and these rules catch every old path that no longer exists. Rendered into /_redirects.
import { loadSite } from "../scripts/site.mjs";
import { readdirSync } from "node:fs";

export default function () {
  const site = loadSite();
  const allTech = readdirSync("content/technologies").filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3));
  const rules = [
    ["/intro-offer/", "/free-first-visit/"],
    ["/locations/", "/location/"],
    ["/locations", "/location/"],
    ["/technology-category/*", "/technologies/"],
    ["/ug-quiz/", "/technologies/"],
    ["/ulq-quiz-result/", "/technologies/"],
    ["/ulq-combo-result/", "/technologies/"],
    ["/waiver-form/", "/booking/"],
    ["/careers/", "/contact/"],
    ["/press/*", "/blog/"],
    ["/franchise/", "/"],
    ["/opt-out-preferences/", "/privacy-policy/"],
    // Center offer pages on the old site (Riverton, Boulder, Lake Nona, Oakville)
    ["/big-squeeze-offer/", "/technologies/big-squeeze/"],
    ["/cryotherapy-offer/", "/technologies/cryotherapy/"],
    ["/energy-protocol/", "/free-first-visit/"],
    ["/winter-sports-recovery-protocol/", "/free-first-visit/"],
    ["/grand-opening/", "/"],
    ["/specials/", "/free-first-visit/"],
    ["/privacy-statement-*", "/privacy-policy/"],
    ["/cookie-policy-*", "/privacy-policy/"],
  ];
  // Technologies this center does not offer go to the technologies overview.
  for (const t of allTech) if (!site.center.services_offered.includes(t)) rules.push([`/technologies/${t}/`, "/technologies/"]);
  // Posts this center hides
  for (const p of site.center.hidden_posts || []) rules.push([`/blog/${p}/`, "/blog/"]);
  return rules.map(([from, to]) => ({ from, to }));
}
