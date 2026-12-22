import { expect, test, type Page } from '@playwright/test'

let errores: string[]
test.beforeEach(async ({ page }) => {
  errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  await page.route('https://cuentas.invalid/**', (r) => r.fulfill({ status: 401, json: { message: 'prueba' } }))
  await page.addInitScript(() => {
    if (!localStorage.getItem('prima-lex-ajustes-v1'))
      localStorage.setItem('prima-lex-ajustes-v1', JSON.stringify({ state: { pistasVistas: ['deslizar-articulo'], compartirUso: false }, version: 3 }))
  })
})
test.afterEach(() => expect(errores, 'errores de JavaScript en la página').toEqual([]))

const articulo = (page: Page) => page.locator('article[data-articulo] h1').first()

test('cada sección abre sin caerse', async ({ page }) => {
  for (const ruta of ['/', '/tareas', '/calendario', '/enfoque', '/explorador', '/colecciones', '/practica']) {
    await page.goto(ruta)
    await expect(page.locator('main h1, main h2').first(), ruta).toBeVisible()
    await expect(page.getByRole('button', { name: 'Recargar' }), ruta).toHaveCount(0)
  }
})

test('abre un artículo por enlace y pasa al siguiente y al anterior', async ({ page }) => {
  await page.goto('/explorador?codigo=civ&art=Art.+1545')
  await expect(articulo(page)).toHaveText(/1545/)
  await expect(page.getByText('es una ley para los contratantes').first()).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(articulo(page)).toHaveText(/1546/)
  await page.keyboard.press('ArrowLeft')
  await expect(articulo(page)).toHaveText(/1545/)
})

test('deslizar con el dedo cambia de artículo', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'gesto táctil')
  await page.goto('/explorador?codigo=civ&art=Art.+1438')
  await expect(articulo(page)).toHaveText(/1438/)
  const cdp = await page.context().newCDPSession(page)
  const toque = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 420 }] })
  await toque('touchStart', 330)
  for (let x = 300; x >= 60; x -= 30) await toque('touchMove', x)
  await toque('touchEnd', 0)
  await expect(articulo(page)).toHaveText(/1439/)
})

test('Configuración, el buscador y la cuenta abren y se cierran', async ({ page }) => {
  await page.goto('/configuracion')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.keyboard.press('Control+k')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('si una ventana no se puede descargar, avisa y permite reintentar', async ({ page }) => {
  let cortar = true
  await page.route(/\/assets\/Omnibar-.*\.js/, (r) => (cortar ? r.abort() : r.continue()))
  await page.goto('/')
  await expect(page.locator('main h1').first()).toBeVisible()
  await page.keyboard.press('Control+k')
  await expect(page.getByText('necesita la versión nueva')).toHaveCount(1)
  await expect(page.locator('main h1').first()).toBeVisible()
  cortar = false
  await page.keyboard.press('Control+k')
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('si falla una descarga en segundo plano no molesta con avisos', async ({ page }) => {
  let cortadas = 0
  await page.route(/\/assets\/(Omnibar|ModalConfiguracion|ContenidoModalCuenta|dist)-.*\.js/, (r) => {
    cortadas++
    return r.abort()
  })
  await page.goto('/')
  await expect.poll(() => cortadas, { timeout: 10_000 }).toBeGreaterThanOrEqual(4)
  await page.waitForTimeout(500)
  await expect(page.getByText('necesita la versión nueva')).toHaveCount(0)
})

test('crear una asignatura con horario deja sus clases en el calendario', async ({ page }) => {
  await page.goto('/mis-ramos')
  await page.getByRole('button', { name: 'Agregar asignatura' }).click()
  const ventana = page.getByRole('dialog')
  await ventana.locator('input').first().fill('Derecho Laboral')
  const detalles = ventana.getByRole('button', { name: /detalles/i })
  if (await detalles.count()) await detalles.click()
  await ventana.getByRole('button', { name: 'Agregar bloque' }).click()
  await expect(ventana.getByText(/Se crean \d+ clases/)).toBeVisible()
  await ventana.getByRole('button', { name: 'Crear asignatura' }).click()
  await expect(ventana).toHaveCount(0)
  await expect(page.getByText(/Próxima clase/)).toBeVisible()
})

test('los juegos parten sin conexión a ningún servicio de IA', async ({ page }) => {
  const llamadas: string[] = []
  page.on('request', (r) => /anthropic/.test(r.url()) && llamadas.push(r.url()))
  await page.goto('/practica')
  await page.getByRole('heading', { name: 'Pasapalabra Jurídico' }).click()
  await page.getByText('Civil', { exact: true }).first().click()
  await expect(page.getByPlaceholder(/Tu respuesta/)).toBeVisible()
  await page.goto('/practica')
  await page.getByRole('heading', { name: 'Quiz Jurídico' }).click()
  await page.getByText('Código Civil', { exact: true }).first().click()
  await expect(page.getByText('1 / 10')).toBeVisible()
  expect(llamadas).toEqual([])
})

test('las páginas legales abren por su dirección', async ({ page }) => {
  await page.goto('/privacidad')
  await expect(page.getByRole('heading', { level: 1, name: 'Política de privacidad' })).toBeVisible()
  await page.goto('/terminos')
  await expect(page.getByRole('heading', { level: 1, name: 'Términos de uso' })).toBeVisible()
})

test.describe('cuentas', () => {
  const usuario = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'prueba@example.com', app_metadata: { provider: 'google' }, user_metadata: { full_name: 'Persona de Prueba' }, created_at: '2026-01-01T00:00:00Z' }
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const sesion = () => {
    const exp = Math.floor(Date.now() / 1000) + 3600
    return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: usuario.id, exp, role: 'authenticated' })}.${b64({ f: 1 })}`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r', user: usuario }
  }

  test('al volver de Google se canjea el código y queda la sesión, también al recargar', async ({ page, isMobile }) => {
    let canje = ''
    await page.route('https://cuentas.invalid/auth/v1/token**', (r) => {
      canje = r.request().url() + ' ' + r.request().postData()
      return r.fulfill({ json: sesion() })
    })
    await page.addInitScript(() => localStorage.setItem('sb-cuentas-auth-token-code-verifier', JSON.stringify('verificador')))
    await page.goto('/?code=codigo-de-prueba')
    await expect(page.locator('main h1').first()).toBeVisible()
    expect(canje).toContain('grant_type=pkce')
    expect(canje).toContain('codigo-de-prueba')
    await expect(page).not.toHaveURL(/code=/)
    for (let vez = 0; vez < 2; vez++) {
      if (isMobile) await page.getByRole('button', { name: /^Más/ }).last().click()
      await expect(page.getByRole('button', { name: /Persona de Prueba/ }).first()).toBeVisible()
      if (!vez) await page.goto('/')
    }
  })

  test('sin sesión se puede abrir la ventana para entrar', async ({ page, isMobile }) => {
    await page.goto('/')
    if (isMobile) await page.getByRole('button', { name: /^Más/ }).last().click()
    await page.getByRole('button', { name: /Entrar/ }).first().click()
    await expect(page.getByRole('button', { name: 'Continuar con Google' })).toBeVisible()
  })
})
