import { defineConfig } from '@playwright/test';
// The UI suite provides its own scraper responses and uses temporary profiles.
process.env.SITELEAD_TEST_MANUAL_SCRAPER = '1';
export default defineConfig({ testDir: './e2e', timeout: 30000, workers: 1, reporter: 'list' });
