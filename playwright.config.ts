import { defineConfig, devices } from '@playwright/test'

/** Recorridos de usuario contra la versión compilada (`npm run e2e`). La dirección de cuentas es falsa: ninguna prueba
 *  toca la base real; las que la necesitan simulan sus respuestas. */
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: process.env.CI ? [['github'], ['line']] : 'line',
  use: { baseURL: 'http://localhost:4199', locale: 'es-CL', timezoneId: 'America/Santiago', serviceWorkers: 'block', trace: 'retain-on-failure' },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'] } },
    { name: 'computador', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'npm run build -- --outDir node_modules/.e2e && npm run preview -- --outDir node_modules/.e2e --port 4199 --strictPort',
    url: 'http://localhost:4199',
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
    env: { VITE_SUPABASE_URL: 'https://cuentas.invalid', VITE_SUPABASE_ANON_KEY: 'clave-de-prueba' },
  },
})
