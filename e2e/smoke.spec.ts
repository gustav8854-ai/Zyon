import { test, expect } from '@playwright/test'
import { _electron as electron } from 'playwright'

// Smoke: o app builda, abre uma janela e renderiza o #root.
// Requer build prévio (npm run build). Roda via `npm run test:e2e`.
test('app sobe e renderiza a UI', async () => {
  const app = await electron.launch({ args: ['.'] })
  const window = await app.firstWindow()
  await window.waitForSelector('#root', { timeout: 30_000 })
  const hasBrand = await window.locator('.z-glyph, .brand-name, .logo-mark').first().count()
  expect(hasBrand).toBeGreaterThan(0)
  await app.close()
})
