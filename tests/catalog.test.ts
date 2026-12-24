import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { normalize } from '../src/lib/master'
import { calculate } from '../src/lib/tanks'
import { cropSearchText, localOrder, searchTerm } from '../src/lib/crop-search'
import { restricted, visibleCatalog, whatsapp, phoneDigits } from '../src/types/agro'
import source from '../src/data/indian_crops_pesticides_master.json'
import en from '../src/locales/en.json'
import hi from '../src/locales/hi.json'
import kn from '../src/locales/kn.json'
test('stable master import, correct images, names and related entities', () => {
  const c = normalize()
  assert.equal(c.crops.length, 32)
  assert.equal(c.issues.length, 60)
  assert.equal(c.crop_issues.length, 70)
  assert.equal(c.issue_products.length, 108)
  assert.equal(c.products.length, 65)
  assert.deepEqual(normalize([...source, ...source]), c)
  assert.equal(c.crop_issues.filter((x) => x.crop_id === 'mulberry').length, 4)
  assert.ok(c.crops.every((x) => x.name_kn && x.name_hi && existsSync('public' + x.image_url)))
  assert.ok(c.issues.every((x) => x.name_kn && x.name_hi))
  assert.equal(c.issue_products.filter((x) => x.phi_days !== null).length, 14)
  assert.equal(c.products.filter((x) => x.verified_at).length, 0)
  assert.equal(visibleCatalog(c, false).products.length, 0)
  assert.ok(restricted(c.products.find((x) => x.id.startsWith('aluminium-phosphide'))!))
  const claims = c.issue_products.filter((u) => u.product_id === 'carbendazim-46-27-sc')
  assert.equal(claims.find((u) => u.crop_id === 'mango')?.phi_days, 15)
  assert.equal(claims.find((u) => u.crop_id === 'grape')?.phi_days, 30)
})
test('Karnataka crop names and transliterations keep all crops searchable', () => {
  const crops = normalize().crops.slice().sort(localOrder)
  assert.deepEqual(crops.slice(0, 4).map((c) => c.crop_id), ['paddy_rice', 'sugarcane', 'mulberry', 'coconut'])
  const search = (value: string) =>
    crops.filter((c) => cropSearchText(c).includes(searchTerm(value))).map((c) => c.crop_id)
  assert.deepEqual(search(' ಕಬ್ಬು '), ['sugarcane'])
  assert.deepEqual(search('KaBBu'), ['sugarcane'])
  assert.deepEqual(search('resHme  soppu'), ['mulberry'])
  assert.deepEqual(search('ಭತ್ತ'), ['paddy_rice'])
  assert.deepEqual(search('नारियल'), ['coconut'])
})
test('reject missing or conflicting use data', () => {
  assert.throws(() => normalize([]))
  const changed = structuredClone(source[0])
  changed.issues[0].pesticides[0].dosage = 'conflicting'
  assert.throws(() => normalize([source[0], changed]), /Conflicting/)
})
test('translations share one set of keys', () => {
  for (const locale of [kn, hi])
    assert.deepEqual(Object.keys(locale).sort(), Object.keys(en).sort())
})
test('tank math handles exact and partial fills without rounding up chemical', () => {
  const example = { area: 1, units: 'ha', tank: 15, water: 100, rate: 50, basis: 'ml/ha' }
  assert.deepEqual(calculate(example), {
    litres: 100,
    tanks: 7,
    whole: 6,
    partial: 10,
    partialDose: 5,
    fullDose: 7.5,
    total: 50,
    unit: 'ml',
  })
  const full = calculate({ ...example, water: 160, tank: 16, basis: 'g/L', rate: 2 })!
  assert.equal(full.tanks, 10)
  assert.equal(full.partial, 0)
  assert.equal(full.total, 320)
  const acre = calculate({ ...example, units: 'ac', tank: 200, basis: 'ml/L', rate: 1 })!
  assert.deepEqual(
    calculate({ ...example, units: 'gunta', area: 40, tank: 200, basis: 'ml/L', rate: 1 }),
    acre,
  )
  assert.deepEqual(
    calculate({ ...example, units: 'gunta', area: 10 }),
    calculate({ ...example, units: 'ac', area: 0.25 }),
  )
  assert.equal(acre.tanks, 1)
  assert.ok(Math.abs(acre.litres - 40.468564224) < 1e-7)
  assert.equal(calculate({ ...example, tank: 20, basis: 'g/ha' })!.tanks, 5)
  for (const water of [0, -1, '', NaN, Infinity])
    assert.equal(calculate({ ...example, water }), null)
})
test('WhatsApp uses a configured Indian number and preserves multilingual details', () => {
  assert.equal(phoneDigits('9988776655'), '919988776655')
  assert.equal(whatsapp('', 'test'), '')
  const text = 'ಭತ್ತ & धान\n2 × packs'
  const url = new URL(whatsapp('+91 99887 76655', text))
  assert.equal(url.pathname, '/919988776655')
  assert.equal(url.searchParams.get('text'), text)
})
