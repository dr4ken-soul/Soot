#!/usr/bin/env node
/**
 * Copies MapLibre's tile worker into public/, so the map can load it from a
 * stable same-origin URL. Bundled into a Next chunk, MapLibre resolves the
 * worker against import.meta.url, which points at the chunk folder where the
 * file does not exist, and the map then draws nothing at all.
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const FROM = 'node_modules/maplibre-gl/dist';
const TO = 'public/maplibre';
const FILES = ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs'];

/**
 * Runs the copy.
 * @returns {void}
 */
function main() {
  mkdirSync(TO, { recursive: true });
  for (const f of FILES) {
    const src = join(FROM, f);
    if (!existsSync(src)) {
      console.error(`copy-map-worker: ${src} is missing. Is maplibre-gl installed?`);
      process.exit(1);
    }
    copyFileSync(src, join(TO, f));
  }
  console.log(`copy-map-worker: copied ${FILES.length} files into ${TO}.`);
}

main();
