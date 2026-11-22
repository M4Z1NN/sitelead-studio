import { fileURLToPath } from 'node:url';
import { createScraperRuntime } from '../app/src/server/scraper-runtime.mts';

const directory = fileURLToPath(new URL('../.runtime/maps-scraper-windows/', import.meta.url));
const runtime = createScraperRuntime(directory);
const action = process.argv[2];
try {
  if (!Object.hasOwn(runtime, action)) throw new Error('Use start, stop ou logs.');
  await runtime[action]();
  if (action === 'start') console.log('Google Maps Scraper disponível em http://127.0.0.1:3211');
  if (action === 'stop') console.log('Google Maps Scraper deste checkout parado.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
