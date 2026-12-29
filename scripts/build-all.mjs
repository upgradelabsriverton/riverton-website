// One command (`npm run build`): builds every center in data/centers/ in BOTH brand modes,
// into dist/<center>-<mode>/, then runs the link/redirect checks.
// For a real deployment use `npm run build:site` with CENTER=<slug> (see docs/HANDOVER.md).
import { spawnSync } from "node:child_process";
import { writeFileSync, rmSync, mkdirSync } from "node:fs";
import { listCenters, handover } from "./site.mjs";

// In a center's own copy, build just that center in its own mode.
const centers = handover ? [handover.center] : process.env.CENTERS ? process.env.CENTERS.split(",") : listCenters();
const modes = handover ? [handover.mode] : ["branded", "unbranded"];
const v = spawnSync(process.execPath, ["scripts/validate.mjs"], { stdio: "inherit" });
if (v.status !== 0) process.exit(v.status ?? 1);
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
const built = [];
for (const center of centers) {
  for (const mode of modes) {
    const out = `dist/${center}-${mode}`;
    const host = `${center}-${mode}.localhost:8080`;
    console.log(`\n▶ ${center} (${mode}) → ${out}`);
    const r = spawnSync(process.execPath, ["node_modules/@11ty/eleventy/cmd.cjs", "--quiet"], {
      stdio: "inherit",
      env: { ...process.env, CENTER: center, BRAND_MODE: mode, ELEVENTY_OUTPUT: out, SITE_URL: `http://${host}` },
    });
    if (r.status !== 0) process.exit(r.status ?? 1);
    built.push({ center, mode, host });
  }
}
writeFileSync("dist/index.html", `<!doctype html><meta charset="utf-8"><title>Center site previews</title>
<style>body{font:16px/1.5 system-ui;margin:40px auto;max-width:640px;padding:0 16px}</style>
<h1>Center site previews</h1><p>Run <code>npm run preview</code>, then open:</p><ul>
${built.map((b) => `<li><a href="http://${b.host}/">${b.center} (${b.mode})</a></li>`).join("\n")}</ul>`);
console.log("\nBuilt:", built.map((b) => `${b.center}-${b.mode}`).join(", "));
const chk = spawnSync(process.execPath, ["scripts/check-links.mjs"], { stdio: "inherit" });
process.exit(chk.status ?? 0);
