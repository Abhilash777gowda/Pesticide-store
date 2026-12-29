// Read-only smoke check for this storefront. Do not contact it from forks or local runs.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

if (
  process.env.GITHUB_REPOSITORY?.toLowerCase() === 'abhilash777gowda/pesticide-store' &&
  process.env.GITHUB_EVENT_NAME === 'push' && process.env.GITHUB_REF === 'refs/heads/main'
) {
  const origin = 'https://pesticide-store.vercel.app'
  async function get(path) {
    const r = await fetch(origin + path, { signal: AbortSignal.timeout(15000), redirect: 'error' })
    if (!r.ok) throw new Error(path + ' returned HTTP ' + r.status)
    return r
  }

  const shop = await (await get('/shop')).text()
  for (const item of ['hf-traders.webp', 'shop-address.svg', 'data-directions', '571426'])
    assert.ok(shop.includes(item), 'Public shop page missing ' + item)
  for (const asset of ['hf-icon.png', 'hf-traders.webp', 'agri-drone.webp', 'shop-address.svg']) {
    const img = await get('/' + asset)
    assert.match(img.headers.get('content-type') || '', /^image\//)
    assert.ok((await img.arrayBuffer()).byteLength > 500)
  }
  console.log('Verified public shop, logo, directions and address QR code')
  const packs = JSON.parse(await readFile('src/data/pack-examples.json', 'utf8'))
  const expected = Object.values(packs).map(p => p.id)
  const html = await (await get('/products')).text()
  assert.ok(html.includes('data-pack-directory'), 'Production pack directory')
  const ids = new Set([...html.matchAll(/data-pack="([a-z0-9-]+)"/g)].map(m => m[1]))
  console.log('Published pack examples', ids.size, '/', expected.length)
  const missing = expected.filter(id => !ids.has(id))
  if (missing.length) console.log('Unavailable pack images', missing)
  const tasks = [...ids]
  async function verifyFile() {
    while (tasks.length) {
      const id = tasks.shift()
      const response = await get('/pack-examples/' + id + '.webp')
      assert.match(response.headers.get('content-type') || '', /image\/webp/)
      const bytes = Buffer.from(await response.arrayBuffer())
      assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', id)
    }
  }
  await Promise.all([verifyFile(), verifyFile(), verifyFile()])
  console.log('Verified public WebP files', ids.size)
  for (const crop of ['paddy-rice', 'chilli', 'mulberry', 'stored-grains']) {
    const page = await (await get('/crops/' + crop)).text()
    for (const name of ['cause', 'prevention', 'control', 'restrictions'])
      assert.ok(page.includes('data-care="' + name + '"'), crop + ' missing ' + name)
    console.log('Public crop guide confirmed', crop)
  }
  assert.deepEqual(missing, [])

  // Exercise the live Kannada catalogue without submitting forms or leaving the shop.
  const { chromium } = await import('playwright')
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })
    await page.route('**/*', route => {
      const r = route.request()
      return r.method() === 'GET' && new URL(r.url()).origin === origin ? route.continue() : route.abort()
    })
    await page.goto(origin + '/products', { waitUntil: 'networkidle' })
    const filters = page.locator('[data-product-finder] select')
    await filters.first().selectOption('paddy_rice')
    await filters.last().selectOption('fungal-blast-sheath-blight')
    await page.locator('[data-pack-directory] [data-enquire]').first().click()
    const dialog = page.locator('[data-enquiry-dialog][open]')
    const observation = 'ಎಲೆಗಳಲ್ಲಿ ಕಂದು ಚುಕ್ಕೆಗಳು'
    await dialog.locator('textarea').fill(observation)
    const draft = new URL(await dialog.locator('[data-whatsapp-draft]').getAttribute('href'))
    const contact = await page.locator('.footChat').getAttribute('href')
    assert.equal(draft.origin, 'https://wa.me')
    assert.equal(draft.origin + draft.pathname, contact)
    for (const term of [observation, 'Paddy (Rice)', 'Blast & Sheath Blight', 'JU-Art']) {
      assert.ok(draft.searchParams.get('text').includes(term), term)
    }
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth))
    console.log('Live Kannada enquiry draft matched shop, crop, issue, product and symptoms')
  } finally {
    await browser.close()
  }
}
