// Hearth & Ledger — the hand-in program for this make.fun entry.
//
// The site itself is the plain static files under app/ (open app/index.html in a
// browser and it runs; nothing is fetched from anywhere else). This program's
// whole job is to hand that site in the way the bounty asks: copy app/ and
// screenshots/ into the output directory, then write dossier.json there with
// buildDossier from the vendored library, so the dossier describes exactly the
// files that were handed in.
//
// In the grader the output directory is /output; anywhere else, point
// MAKEFUN_OUTPUT_DIR at a scratch folder instead:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program is deterministic: the same repository writes the same bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'app'), join(outputDir, 'app'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// The caps are the gate's own: at most 4 screenshots of 256 KiB each, at most
// 993 entries and 16 MiB under app/, and the dossier text capped at 160 KiB.
// Only the text cap shapes the bytes written; the rest simply refuse an entry
// the gate would refuse anyway.
const dossierBytes = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
