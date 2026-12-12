// Kunang-Kunang: Lantern Labyrinth — hand-in program (Node 22, stdlib only).
// Copies this repository's game/ and screenshots/ to the output directory
// (MAKEFUN_OUTPUT_DIR locally, /output in the grader) and writes
// dossier.json with the vendored make.fun library, byte for byte as the
// scorer rebuilds it.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function copyEntryTree(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
  mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  const shotsSource = join(repoRoot, "screenshots");
  if (existsSync(shotsSource)) {
    cpSync(shotsSource, join(outputDir, "screenshots"), { recursive: true });
  }
}

// The scorer's caps: 160 KiB of dossier text, at most 4 screenshots of
// 256 KiB each, and room left in /output for dossier.json itself.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function writeDossierOrReport(): void {
  try {
    writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, scorerCaps));
    console.log("Kunang-Kunang: game/, screenshots/ and dossier.json written to " + outputDir);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error("Kunang-Kunang: no dossier.json written: " + err.message);
    process.exitCode = 1;
  }
}

copyEntryTree();
writeDossierOrReport();
