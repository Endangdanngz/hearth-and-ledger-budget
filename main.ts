// main.ts — Hearth & Ledger's hand-in program (Node 22, standard library
// only). The site itself is the static app/ folder beside this file; this
// program delivers it: it copies app/ and screenshots/ into the output
// directory and writes dossier.json there with the kit's vendored
// buildDossier, byte for byte the way the scorer rebuilds it.
// MAKEFUN_OUTPUT_DIR stands in for /output outside the grader:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function refuse(message: string): never {
  throw new Error(`hearth-and-ledger: ${message}`);
}

// Guard the caps the gate enforces, so a bad hand-in fails here with a
// plain reason instead of failing silently at the scorer.
function checkInputs(): void {
  const appDir = join(repoDir, 'app');
  if (!existsSync(join(appDir, 'index.html'))) refuse('app/index.html is missing');
  let entries = 0;
  let bytes = 0;
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      const st = statSync(p);
      entries += 1;
      if (st.isDirectory()) walk(p);
      else bytes += st.size;
    }
  };
  walk(appDir);
  if (entries > 993) refuse(`app/ holds ${entries} entries, over the 993 cap`);
  if (bytes > 16 * 1024 * 1024) refuse(`app/ is ${bytes} bytes, over the 16 MiB cap`);
  const shotsDir = join(repoDir, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((n) => !n.startsWith('.')) : [];
  if (shots.length < 3 || shots.length > 4) refuse(`screenshots/ must hold 3 or 4 images, found ${shots.length}`);
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > 256 * 1024) refuse(`screenshots/${name} is ${size} bytes, over the 256 KiB cap`);
  }
}

checkInputs();

mkdirSync(outDir, { recursive: true });
cpSync(join(repoDir, 'app'), join(outDir, 'app'), { recursive: true });
cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

// Read the dossier back and confirm it parses and carries the site's
// images and text, so a truncated write can never pass as a finished run.
const written = JSON.parse(Buffer.from(dossier).toString('utf8')) as { images?: unknown; text?: unknown };
if (!written || typeof written !== 'object' || !Array.isArray(written.images) || typeof written.text !== 'string') {
  refuse('dossier.json came back without its images or text section');
}
const shotCount = readdirSync(join(repoDir, 'screenshots')).filter((n) => !n.startsWith('.')).length;
if (written.images.length !== shotCount) {
  refuse(`dossier holds ${written.images.length} images but screenshots/ holds ${shotCount}`);
}
if (!written.text.includes('app/index.html')) {
  refuse('dossier text does not describe app/index.html');
}
