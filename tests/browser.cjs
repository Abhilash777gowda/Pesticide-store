const pw = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await pw.chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  let faults = []
  page.on('pageerror', (e) => faults.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') faults.push(m.text().slice(0, 180))
  })
  page.setDefaultTimeout(6000)
  // Run against the fallback build on 127.0.0.1 only.
  // Isolate UI tests from network availability. Never contact WhatsApp during a test.
  await page.route('https://**/*', async (route) => {
    if (new URL(route.request().url()).hostname === 'wa.me') return route.fulfill({ status: 204 })
    if (route.request().resourceType() === 'image')
      return route.fulfill({ path: 'public/mark.svg' })
    return route.abort()
  })
  const upload = async (crop) => {
    await page.locator('dialog input[type=file]').setInputFiles('public/crops/' + crop + '.webp')
    await page.locator('dialog .photoWell img').waitFor()
    await page.locator('dialog .photoWell img').evaluate((el) => el.decode())
  }

  const go = async (path) => {
    await page.goto('http://127.0.0.1:3000' + path, { waitUntil: 'networkidle' })
    console.log(path, await page.title())
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'overflow ' + path,
    )
  }
  const click = async (s) => page.getByText(s, { exact: true }).first().click()
  const fill = (key, value) =>
    page
      .locator('[name="' + key + '"]')
      .last()
      .fill(value)
  try {
    await go('/')
    assert.equal(await page.locator('.footChat').getAttribute('href'), 'https://wa.me/919964008251')
    assert.match(await page.locator('footer').innerText(), /Santhosh/)

    await page.locator('.lang select').selectOption('hi')
    await page.locator('.crop').first().filter({ hasText: 'धान' }).waitFor()
    await page.locator('.lang select').selectOption('kn')
    await page.locator('.search input').fill('silk')
    await page.locator('.crop').click()
    assert.equal(await page.locator('.issue').count(), 4)
    assert.equal(await page.locator('.issueMedia').count(), 4)
    await page.locator('.sample').first().click()
    await page.locator('dialog.gallery[open] .inspection img').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('.issuePick').first().click()
    await page.locator('.lang select').selectOption('en')
    await click('Change crop')
    await page.locator('.crop').first().click()
    await page.locator('.issuePick').first().click()
    const reference = page.locator('[data-field-guide="paddy_rice"]')
    await reference.getByText('Treatment guide', { exact: true }).waitFor()
    const cache = require('../src/data/pack-cache.json')
    assert.equal(await reference.locator('a[href^="http"]').count(), 0)
    await reference.locator('summary').click()
    await reference.getByText(/current CIB&RC label/).waitFor()
    if (cache['ju-art']) {
      await reference.locator('[data-pack="ju-art"]').click()
      await reference.locator('dialog[open] img').evaluate(img => img.decode())
      await page.keyboard.press('Escape')
    }
    assert.match(await reference.locator('output').innerText(), /15 ml \/ 15 L/)
    await reference.locator('select').selectOption('16')
    assert.match(await reference.locator('output').innerText(), /16 ml \/ 16 L/)
    await page.locator('.lang select').selectOption('kn')
    await reference.getByText('ಚಿಕಿತ್ಸೆ ಮಾರ್ಗದರ್ಶಿ', { exact: true }).waitFor()
    await page.locator('.lang select').selectOption('hi')
    await reference.getByText('उपचार मार्गदर्शिका', { exact: true }).waitFor()
    await page.locator('.lang select').selectOption('en')
    assert.equal(await page.locator('.issueDetail .sample').count(), 1)
    await page.locator('.issueDetail .photoCaption button').click()
    assert.match(await page.locator('.issueDetail .photoCaption').innerText(), /Sheath blight/)
    await click('Ask about this product')
    await page.locator('dialog.drawer').waitFor()
    await page.locator('dialog [aria-label="+"]').click()
    await fill('name', 'Sample buyer')
    await fill('village', 'Demo farm')
    await fill('phone', '9000000000')
    await page.locator('dialog.drawer input[name=consent]').check()
    const captured = page.waitForRequest('https://wa.me/**')
    await page.locator('dialog.drawer form button.btn').click()
    const target = new URL((await captured).url())
    assert.equal(target.pathname, '/919964008251')
    for (const word of [
      'Paddy (Rice)',
      'Blast & Sheath Blight',
      'Sample buyer',
      'Demo farm',
      '9000000000',
      '2 ×',
    ])
      assert.ok(target.searchParams.get('text').includes(word), word)
    await page.keyboard.press('Escape')
    await go('/crops')
    assert.equal(await page.locator('.pickup b').innerText(), '2')
    await click('Sericulture')
    await page.locator('.crop').click()
    await page.waitForURL('**/crops/mulberry')
    assert.equal(await page.locator('.groupSection').count(), 4)
    assert.equal(await page.locator('[data-field-guide="mulberry"]').count(), 4)
    assert.equal(await page.locator('[data-method]').count(), 0)
    await go('/crops/paddy-rice')
    assert.equal(await reference.count(), 6)
    assert.equal(await page.locator('[data-method="seed"] select').count(), 0)
    const adjustable = page.locator('[data-method="spray"]').filter({ hasText: 'Buprofezin' })
    await adjustable.locator('input').fill('390')
    assert.match(await adjustable.locator('output').innerText(), /within the stated water range/)
    await adjustable.locator('input').fill('500')
    assert.match(await adjustable.locator('output').innerText(), /24 ml \/ 15 L/)
    await go('/crops/pomegranate')
    assert.equal(await page.locator('[data-method]').count(), 3)
    // Visit every public crop page at phone width and verify its own guides and rate cards.
    const groups = new Map()
    for (const [key, row] of Object.entries(require('../src/data/field-guides.json'))) {
      const crop = key.split('/')[0]
      const rows = groups.get(crop) || []
      rows.push(row)
      groups.set(crop, rows)
    }
    assert.equal(groups.size, 32)
    for (const [crop, rows] of groups) {
      const path = '/crops/' + crop.replaceAll('_', '-')
      // Next may still be replacing streamed markup at DOMContentLoaded.
      // Check the rendered page after the saved pickup state has hydrated.
      await go(path)
      await page.locator('.pickup b').filter({ hasText: '2' }).waitFor()
      const guides = page.locator('[data-field-guide="' + crop + '"]')
      await guides.first().waitFor()
      const cards = await guides.evaluateAll(nodes => nodes.map(n => ({
        target: n.closest('.groupSection')?.querySelector('h3')?.textContent,
        hidden: !!n.closest('[hidden]'),
      })))
      assert.equal(cards.length, rows.length, path + ' ' + JSON.stringify(cards))
      for (const key of ['cause', 'prevention', 'control', 'restrictions']) {
        assert.equal(await guides.locator('[data-care="' + key + '"]').count(), rows.length, path)
      }
      assert.equal(await page.locator('.groupSection a[href^="http"]').count(), 0, path)
      assert.equal(await guides.locator('[data-method]').count(),
        rows.reduce((sum, row) => sum + row.rates.length, 0), path)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path)
    }
    console.log('Checked all ' + groups.size + ' crop pages at mobile width')
    await go('/products')
    const album = page.locator('[data-pack-directory]')
    await album.waitFor()
    const examples = album.locator('[data-pack] img')
    const count = Object.keys(cache).length
    assert.equal(await examples.count(), count)
    await examples.evaluateAll(async images => {
      for (const image of images) image.loading = 'eager'
      await Promise.all(images.map(image => image.decode()))
    })
    console.log('Decoded', count, 'locally served pack examples')
    await page.locator('.search input').fill('Coragen')
    assert.equal(await album.locator('article').count(), 1)
    await album.locator('summary').click()
    assert.ok((await album.locator('a').first().getAttribute('href')).startsWith('/crops/'))
    await page.locator('.search input').fill('aluminium')
    assert.equal(await page.locator('.product').count(), 1)
    await click('View details')
    await page.waitForURL('**/products/aluminium-*')
    assert.equal(await page.locator('.product .btn').count(), 0)
    await go('/products/carbendazim-46-27-sc')
    await go('/calculator')
    await page.locator('.split input[type=number]').nth(1).fill('100')
    await page.locator('.split input[type=number]').nth(2).fill('50')
    await page.locator('.split select').first().selectOption('ha')
    assert.match(await page.locator('.total').innerText(), /50 ml/)
    assert.match(await page.locator('.result .btn').getAttribute('href'), /wa.me\/919964008251/)
    await go('/safety')
    assert.equal(await page.locator('.triangle').count(), 4)
    await go('/admin')
    await click('Open demo dashboard')
    await click('Shop settings')
    assert.equal(await page.locator('input[name=owner_name]').inputValue(), 'Santhosh')
    assert.equal(await page.locator('input[name=whatsapp_number]').inputValue(), '919964008251')
    await fill('shop_name', 'Demo Shop')
    await fill('whatsapp_number', '9988776655')
    await click('Save changes')
    await page.locator('header .brand').filter({ hasText: 'Demo Shop' }).waitFor()
    await click('Crops')
    await click('Add crop')
    await fill('name_en', 'Sample crop')
    await fill('description', 'Custom crop description')
    await upload('onion')
    await page.locator('dialog .discard').click()
    await page.locator('dialog .photoWell img').waitFor({ state: 'hidden' })
    assert.equal(await page.locator('dialog .photoWell img').count(), 0)
    await upload('tomato')
    await click('Save changes')
    await click('Issues')
    await click('Add issue')
    await fill('name', 'Test issue')
    await upload('chilli')
    await page.locator('dialog label').filter({ hasText: 'Sample crop' }).click()
    await click('Save changes')
    await click('Inventory')
    await click('Add product')
    await fill('active_ingredient', 'Preview bottle')
    await fill('pack_size', '100 ml')
    await fill('brand_name', 'Sample')
    await fill('description', 'Test product description')
    await upload('maize')
    await page.locator('dialog input[type=search]').fill('Test issue')
    await page.locator('dialog label').filter({ hasText: 'Test issue' }).click()
    await click('Save changes')
    await page.locator('h3').filter({ hasText: 'Preview bottle' }).waitFor()
    const row = page.locator('form').filter({ hasText: 'Preview bottle' })
    await row.locator('input[type=checkbox]').check()
    await row.locator('input[name=price]').fill('120')
    await row.getByText('Save', { exact: true }).click()
    await go('/products')
    await page.locator('.search input').fill('Sample crop')
    await page.locator('.filters input[type=checkbox]').check()
    await page.getByText('₹120').waitFor()
    await page.getByText('Test product description').waitFor()
    await page.locator('.productPhoto').evaluate((el) => el.decode())
    assert.match(await page.locator('.productPhoto').getAttribute('src'), /^blob:/)
    await go('/crops/sample-crop')
    await page.getByText('Custom crop description').waitFor()
    await page.locator('.detailHead img').evaluate((el) => el.decode())
    await page.locator('.sample img').evaluate((el) => el.decode())
    assert.match(await page.locator('.sample img').getAttribute('src'), /^blob:/)
    await page.locator('.sample').click()
    await page.locator('.inspection img').evaluate((el) => el.decode())
    await page.keyboard.press('Escape')
    await go('/calculator')
    await page.locator('.split input[type=number]').nth(1).fill('100')
    await page.locator('.split input[type=number]').nth(2).fill('50')
    assert.match(await page.locator('.result .btn').getAttribute('href'), /wa.me\/919988776655/)
    assert.deepEqual(faults, [])
    console.log('PASS')
  } catch (err) {
    console.log(err.stack, faults)
    console.log((await page.locator('body').innerText()).slice(0, 700))
    process.exitCode = 1
  } finally {
    await browser.close()
  }
})()
