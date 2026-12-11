import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir:'./tests/browser',
  fullyParallel:true,
  workers:2,
  timeout:60000,
  use:{ baseURL:'http://localhost:4173', browserName:'chromium', launchOptions:{args:['--enable-unsafe-swiftshader']}, trace:'retain-on-failure' },
  webServer:[
    { command:'node node_modules/vite/bin/vite.js preview --host localhost --strictPort --bypass-lock', url:'http://localhost:4173', timeout:30000, reuseExistingServer:!process.env.CI },
    { command:'node node_modules/vite/bin/vite.js preview --host localhost --port 4174 --outDir .fixture-dist --strictPort --bypass-lock', url:'http://localhost:4174', timeout:30000, reuseExistingServer:!process.env.CI },
  ],
});