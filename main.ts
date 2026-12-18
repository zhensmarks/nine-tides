// Hands Nine Tides in: game/ and screenshots/ travel to the output directory and
// vendor/makefun-game.ts writes the dossier the judge reads from what landed there.
// MAKEFUN_OUTPUT_DIR is /output in the grader and a local directory anywhere else:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const target = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the sealed scorer holds this bounty to: 160 KiB of source text in the
// dossier, at most four screenshots of 256 KiB, and a game/ inside 993 entries and
// 48 MiB with no path over 1,000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(join(target, 'screenshots'), { recursive: true });
cpSync(join(root, 'game'), join(target, 'game'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(target, 'screenshots'), { recursive: true });
}

// buildDossier refuses the first thing it finds over a cap; a refusal here is the same
// refusal the scorer would make, so it exits non-zero and says what it was.
writeFileSync(join(target, 'dossier.json'), buildDossier(target, caps));

const tally = buildDossier(target, caps).length;
console.log(`handed in ${target}: dossier.json holds ${tally} bytes`);
