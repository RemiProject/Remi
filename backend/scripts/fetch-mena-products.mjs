// Downloads the most-scanned packaged foods sold in Egypt and the wider Middle East from Open Food Facts,
// keeping only products whose label gives energy per 100 g. Writes a raw snapshot for review:
//   node scripts/fetch-mena-products.mjs            -> data/sources/off-mena-raw.json
// Open Food Facts data is under the Open Database License (ODbL): https://world.openfoodfacts.org/data
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'data', 'sources', 'off-mena-raw.json');
// Open Food Facts asks every client to identify itself: AppName/Version (contact).
const USER_AGENT = 'Remi/3.0 (Remi kitchen app catalogue import; https://world.openfoodfacts.org/data)';
const COUNTRIES = { egypt: 4, 'saudi-arabia': 2, 'united-arab-emirates': 2, jordan: 1, lebanon: 1, kuwait: 1, qatar: 1, bahrain: 1, oman: 1 };
const FIELDS = ['code', 'product_name', 'product_name_en', 'product_name_ar', 'generic_name', 'brands', 'quantity', 'product_quantity', 'product_quantity_unit',
  'serving_quantity', 'categories_tags', 'countries_tags', 'nutrition_data_per', 'nutriments', 'unique_scans_n'].join(',');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Re-running keeps earlier results, so a busy server (503) can be retried later without losing data.
const previous = await readFile(out, 'utf8').then(JSON.parse, () => ({ products: [] }));
const products = new Map(previous.products.map(p => [p.code, p]));
const only = process.argv.slice(2);
for (const [country, pages] of Object.entries(COUNTRIES).filter(([c]) => !only.length || only.includes(c))) {
  for (let page = 1; page <= pages; page++) {
    const url = `https://world.openfoodfacts.org/api/v2/search?countries_tags_en=${country}&fields=${FIELDS}&sort_by=unique_scans_n&page_size=100&page=${page}`;
    let response;
    for (let attempt = 1; attempt <= 4; attempt++) {
      response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
      if (response.ok || response.status !== 503) break;
      await sleep(15000 * attempt);
    }
    if (!response.ok) { console.error(country, page, response.status); await sleep(8000); continue; }
    const body = await response.json();
    let kept = 0;
    for (const p of body.products ?? []) {
      const kcal = p.nutriments?.['energy-kcal_100g'];
      if (!/^\d{8,14}$/.test(p.code ?? '') || typeof kcal !== 'number' || !(p.product_name || p.product_name_en)) continue;
      if (!products.has(p.code)) { products.set(p.code, { ...p, country }); kept++; }
    }
    console.log(`${country} p${page}: ${body.products?.length ?? 0} fetched, ${kept} new with nutrition`);
    // Search is limited to about 10 requests a minute per client.
    await sleep(7000);
  }
}
await mkdir(dirname(out), { recursive: true });
await writeFile(out, JSON.stringify({ fetchedAt: new Date().toISOString(), source: 'https://world.openfoodfacts.org', license: 'ODbL 1.0', products: [...products.values()] }, null, 1));
console.log(`wrote ${products.size} products to ${out}`);
