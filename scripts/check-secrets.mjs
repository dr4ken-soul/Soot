#!/usr/bin/env node
/**
 * Build output secret check, required by BUILD_GUIDE section 4 and CLAUDE.md
 * section 8. It searches the built output for the value of every server secret
 * and for the prefix of every key kind, then stops the deployment on a match.
 * Public NEXT_PUBLIC_ values are meant to reach the browser, so they are read
 * but never treated as a match.
 */

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const OUT_DIRS = ['.next'];
const SKIP_DIRS = new Set(['cache', 'node_modules', '.git']);

/** The secrets that must never appear in the output, read from the process env. */
const SECRET_NAMES = ['GROQ_API_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];

/**
 * Key shapes that identify a secret even when the value is not in this env: a
 * known prefix followed by a key body. The prefix alone is not a match, because
 * the Supabase client library carries the bare prefix as a literal.
 */
const PATTERNS = [
  { what: 'Groq key (gsk_)', re: /gsk_[A-Za-z0-9]{20,}/ },
  { what: 'Supabase secret key (sb_secret_)', re: /sb_secret_[A-Za-z0-9_-]{16,}/ },
];

/**
 * Finds a legacy Supabase JWT whose payload carries the service_role claim. The
 * anon key is a JWT too and belongs in the browser, so only the role decides.
 * @param {string} text The file contents to search.
 * @returns {boolean} True when a service_role token is present.
 */
function hasServiceRoleJwt(text) {
  const tokens = text.match(/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{8,}/g);
  if (!tokens) return false;
  for (const t of tokens) {
    try {
      const payload = JSON.parse(
        Buffer.from(t.split('.')[1], 'base64url').toString('utf8'),
      );
      if (payload && payload.role === 'service_role') return true;
    } catch {
      continue;
    }
  }
  return false;
}

/**
 * Loads the server secrets from .env.local, so a local run checks the same
 * values a deployment would. Missing file is not an error.
 * @returns {Record<string, string>} The parsed values.
 */
function loadEnvLocal() {
  const out = {};
  if (!existsSync('.env.local')) return out;
  for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i < 1) continue;
    const v = t.slice(i + 1).trim().replace(/^["']|["']$/g, '');
    if (v) out[t.slice(0, i).trim()] = v;
  }
  return out;
}

/**
 * Walks a directory and yields every file path under it, skipping caches.
 * @param {string} dir The directory to walk.
 * @returns {string[]} Absolute or relative file paths.
 */
function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const p = join(dir, entry);
    const s = statSync(p);
    if (s.isDirectory()) files.push(...walk(p));
    else if (s.isFile()) files.push(p);
  }
  return files;
}

/**
 * Runs the check and exits non-zero on the first match, so a deployment stops.
 * @returns {void}
 */
function main() {
  const env = { ...loadEnvLocal(), ...process.env };
  const needles = [];
  for (const name of SECRET_NAMES) {
    const v = env[name];
    if (v && v.length >= 12) needles.push({ what: name, text: v });
  }


  const dirs = OUT_DIRS.filter((d) => existsSync(d));
  if (dirs.length === 0) {
    console.error('check-secrets: no build output found. Run the build first.');
    process.exit(1);
  }

  const hits = [];
  let scanned = 0;
  for (const dir of dirs) {
    for (const file of walk(dir)) {
      let text;
      try {
        text = readFileSync(file, 'utf8');
      } catch {
        continue;
      }
      scanned += 1;
      for (const n of needles) {
        if (text.includes(n.text)) hits.push({ file, what: n.what });
      }
      for (const p of PATTERNS) {
        if (p.re.test(text)) hits.push({ file, what: p.what });
      }
      if (hasServiceRoleJwt(text)) {
        hits.push({ file, what: 'legacy service_role JWT' });
      }
    }
  }

  if (hits.length > 0) {
    console.error('check-secrets: stop. A secret appears in the build output.');
    for (const h of hits) console.error(`  ${h.what} in ${h.file}`);
    process.exit(1);
  }
  console.log(
    `check-secrets: ${scanned} files scanned, ${needles.length + PATTERNS.length + 1} patterns, no match.`,
  );
}

main();
