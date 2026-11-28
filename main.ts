// Black Friday Beacon: the hand-in program for the make.fun bounty
// "Build the best real Black Friday deal finder" (black-friday-deal-finder-01).
//
// The site is plain static files under app/ (index.html, style.css, ES modules,
// no build step, nothing loaded over the network), and screenshots/ holds real
// renders of it in a browser. This program copies both folders beside this file
// into the output directory and writes output/dossier.json with the vendored
// make.fun library, so the sealed scorer can check the entry exactly as handed
// in. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Node 22, standard library only. It runs twice and writes the same bytes both
// times: the copy is a plain recursive copy and the dossier is a pure function
// of the files copied.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Fail loudly, before copying anything, if the site is not where it should be:
// a run that silently handed in an empty app/ would pass no check at all.
if (!existsSync(join(here, "app", "index.html"))) {
  throw new Error("app/index.html is missing: nothing to hand in");
}
if (!existsSync(join(here, "screenshots"))) {
  throw new Error("screenshots/ is missing: the entry needs 3 or 4 renders");
}

mkdirSync(out, { recursive: true });
cpSync(join(here, "app"), join(out, "app"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's caps: text_max_bytes caps the dossier text; the other limits
// refuse an entry the scorer would refuse (more than 4 screenshots, or one over
// 256 KiB; more than 993 files and directories in app/, or 16 MiB of app files).
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(out, "dossier.json"), dossier);

// Say what was handed in, so a local run shows at a glance that the entry is
// complete: the site, its screenshots, and the dossier the judge reads.
const shots = readdirSync(join(out, "screenshots")).filter((name) =>
  /\.(png|jpe?g)$/i.test(name),
);
console.log(
  `handed in ${out}: app/ + ${shots.length} screenshot(s) + dossier.json (${dossier.length} bytes)`,
);
