// Soot ingest: published EOG VIIRS Nightfire summaries -> data/dataset.json + data/manifest.json
// Failure rules follow APP_BLUEPRINT.md section 5.4.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'data', 'source');
const outDir = path.join(root, 'data');

const RELEASE = 'MYC25Q4 v1.0';
const UNIT = 'BCM';

function fail(code, message) {
  console.error(JSON.stringify({ error: { code, message } }));
  process.exit(1);
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function parseCsv(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  const header = lines[0].split(',');
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(',');
    const row = {};
    for (let c = 0; c < header.length; c++) row[header[c]] = cells[c] ?? '';
    rows.push(row);
  }
  return { header, rows };
}

function requireColumns(header, needed, file) {
  for (const col of needed) {
    if (!header.includes(col)) fail('missing_column', `Column ${col} is missing from ${file}.`);
  }
}

function num(v) {
  if (v === '' || v === undefined || v === null || v === 'NaN' || v === 'nan') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// 1. Checksums
const checksumFile = path.join(src, 'CHECKSUMS.sha256');
if (!fs.existsSync(checksumFile)) fail('missing_checksum_file', 'CHECKSUMS.sha256 is missing.');
const checksums = {};
for (const line of fs.readFileSync(checksumFile, 'utf8').split(/\r?\n/)) {
  const m = line.trim().match(/^([0-9a-f]{64})\s+\*?(.+)$/);
  if (!m) continue;
  const file = m[2].trim();
  const found = sha256(path.join(src, file));
  if (found !== m[1]) {
    fail('checksum_mismatch', `${file}: expected ${m[1]}, found ${found}.`);
  }
  checksums[file] = found;
}
if (Object.keys(checksums).length === 0) fail('checksum_mismatch', 'No checksums were read.');

// 2. Units check from the data dictionary
const dict = parseCsv(path.join(src, 'data_dictionary.csv'));
if (dict.rows.length === 0) fail('missing_unit', 'data_dictionary.csv is empty.');
const bcmUnitRow = dict.rows.find((r) => r.column === 'bcm' && /annual_flare_site_records/.test(r.file));
if (!bcmUnitRow || !/BCM/.test(bcmUnitRow.units)) fail('missing_unit', 'The bcm unit is not recorded in data_dictionary.csv.');

// 3. Country names
const codes = parseCsv(path.join(src, 'country_codes.csv'));
const countryName = {};
for (const r of codes.rows) countryName[r.country_iso] = r.country_name;

// 4. Site records
const siteFile = 'annual_flare_site_records.csv';
const sitesCsv = parseCsv(path.join(src, siteFile));
requireColumns(sitesCsv.header, ['flare_id', 'year', 'lat', 'lon', 'country_iso', 'bcm'], siteFile);

const sites = new Map();
const series = {};
const yearSet = new Set();
let annualRows = 0;
let dropped = 0;

for (const r of sitesCsv.rows) {
  const year = Number(r.year);
  const lat = num(r.lat);
  const lng = num(r.lon);
  const volume = num(r.bcm);
  if (!Number.isInteger(year) || year < 2012 || year > 2025) { dropped++; continue; }
  if (lat === null || lng === null || lat < -90 || lat > 90 || lng < -180 || lng > 180) { dropped++; continue; }
  if (volume === null) { dropped++; continue; }
  annualRows++;
  yearSet.add(year);
  const id = `s_${r.flare_id}`;
  if (!sites.has(id)) {
    sites.set(id, {
      id,
      name: `Flare site ${r.flare_id}`,
      country: r.country_iso,
      countryName: countryName[r.country_iso] || r.country_iso,
      lat,
      lng,
    });
    series[id] = {};
  }
  series[id][year] = volume;
}

const yearRange = [Math.min(...yearSet), Math.max(...yearSet)];
if (yearRange[0] !== 2012 || yearRange[1] !== 2025) {
  fail('year_range', `Unexpected year range ${yearRange.join('-')}.`);
}

// 5. Monthly series: global and five countries
const monthly = [];
const mg = parseCsv(path.join(src, 'monthly_global.csv'));
requireColumns(mg.header, ['year', 'month', 'bcm'], 'monthly_global.csv');
for (const r of mg.rows) {
  const v = num(r.bcm);
  if (v === null) continue;
  monthly.push({ scope: 'global', year: Number(r.year), month: Number(r.month), volume: v });
}
const mc = parseCsv(path.join(src, 'monthly_selected_countries.csv'));
requireColumns(mc.header, ['country_iso', 'year', 'month', 'bcm'], 'monthly_selected_countries.csv');
for (const r of mc.rows) {
  const v = num(r.bcm);
  if (v === null) continue;
  monthly.push({ scope: r.country_iso, year: Number(r.year), month: Number(r.month), volume: v });
}

// 6. Totals check against the published annual_global.csv
const ag = parseCsv(path.join(src, 'annual_global.csv'));
requireColumns(ag.header, ['year', 'bcm'], 'annual_global.csv');
const publishedGlobal = {};
for (const r of ag.rows) publishedGlobal[Number(r.year)] = num(r.bcm);
const siteTotal = {};
for (const [id, s] of Object.entries(series)) {
  for (const [y, v] of Object.entries(s)) siteTotal[y] = (siteTotal[y] || 0) + v;
}
for (const y of Object.keys(publishedGlobal)) {
  const pub = publishedGlobal[y];
  const got = siteTotal[y];
  if (pub === null || got === undefined) fail('totals_mismatch', `Year ${y}: published ${pub}, ingest ${got}.`);
  if (Math.abs(pub - got) > 0.01) fail('totals_mismatch', `Year ${y}: published ${pub}, ingest ${got}.`);
}

// 7. Volume range for the flare-point scale (whole dataset, not per year)
let minVolume = Infinity;
let maxVolume = -Infinity;
for (const s of Object.values(series)) {
  for (const v of Object.values(s)) {
    if (v > 0 && v < minVolume) minVolume = v;
    if (v > maxVolume) maxVolume = v;
  }
}

const siteList = [...sites.values()].sort((a, b) => a.id.localeCompare(b.id));
const dataset = {
  release: RELEASE,
  unit: UNIT,
  yearRange,
  minVolume,
  maxVolume,
  sites: siteList,
  series,
  monthly,
};

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'dataset.json'), JSON.stringify(dataset));
const manifest = {
  release: RELEASE,
  unit: UNIT,
  yearRange,
  sites: siteList.length,
  annualRows,
  droppedRows: dropped,
  monthlyRows: monthly.length,
  checksums,
  ingestedAt: new Date().toISOString(),
};
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

console.log(JSON.stringify({
  summary: 'ok',
  sites: siteList.length,
  annualRows,
  monthlyRows: monthly.length,
  dropped,
  yearRange,
  minVolume,
  maxVolume,
  sizeMb: +(fs.statSync(path.join(outDir, 'dataset.json')).size / 1048576).toFixed(1),
}));
