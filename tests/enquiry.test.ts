import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withGuides } from '../src/lib/guide-seed'
import { normalize } from '../src/lib/master'
import { enquiryMessage, findTopics, shopProducts } from '../src/lib/enquiry'
import { fieldGuide } from '../src/lib/field-guide'
import { whatsapp, visibleCatalog } from '../src/types/agro'
import labels from '../src/locales/enquiry.json'

const c = withGuides(normalize())
const live = visibleCatalog(c, false)
const topics = findTopics(live, {})
const paddy = topics.find(x => x.crop.crop_id === 'paddy_rice' && x.issue.name.includes('Sheath Blight'))!
const rate = fieldGuide(c, paddy.crop, paddy.issue)!.rates[0]
const shop = 'Test Shop'

test('every public crop and problem can be enquired about before publishing stock', () => {
  assert.equal(live.products.length, 0)
  assert.equal(topics.length, c.crop_issues.length)
  for (const { crop, issue } of topics) {
    const pair = { crop_id: crop.crop_id, issue_id: issue.id }
    assert.deepEqual(shopProducts(live, pair), [])
    assert.ok(enquiryMessage({ crop, issue, shop, lang: 'en', symptoms: '' }).includes(issue.name))
    for (const r of fieldGuide(c, crop, issue)?.rates || []) {
      const start = { pairs: [pair], reference: r.formulation, target: r.target?.en }
      assert.deepEqual(findTopics(live, start), [{ crop, issue }])
      assert.deepEqual(findTopics(live, { ...start, target: 'unrelated pest' }), [])
    }
  }
  const byDisease = findTopics(live, { issueId: paddy.issue.id })
  assert.ok(byDisease.length && byDisease.every(x => x.issue === paddy.issue))
})

test('WhatsApp draft preserves bilingual context, sample status, brand, special characters and observations', () => {
  const symptoms = 'Spots & curling + 5% #2\nಎಲೆಗಳು'
  for (const lang of ['en', 'kn', 'hi'] as const) {
    assert.deepEqual(Object.keys(labels[lang]).sort(), Object.keys(labels.en).sort())
    const text = enquiryMessage({ ...paddy, lang, shop, rate, symptoms })
    const link = new URL(whatsapp('95913 12101', text))
    assert.equal(link.origin + link.pathname, 'https://wa.me/919591312101')
    assert.equal(link.searchParams.get('text'), text)
    for (const part of [shop, symptoms, paddy.crop.name_en, paddy.issue.name,
      labels[lang].sample, labels[lang].request, rate.formulation, 'JU-Art']) {
      assert.ok(text.includes(part), part)
    }
  }
})

test('shop packs only match the linked pair, and unavailable or restricted packs stay distinct', () => {
  const pair = { crop_id: paddy.crop.crop_id, issue_id: paddy.issue.id }
  const use = c.issue_products.find(u => u.crop_id === pair.crop_id && u.issue_id === pair.issue_id)!
  const product = { ...c.products.find(p => p.id === use.product_id)!, brand_name: 'Sample',
    in_stock: true, verified_at: new Date().toISOString(), pack_size: '50 ml, 100 ml' }
  const catalog = visibleCatalog({ ...c, products: [product], issue_products: [use] }, false)
  assert.deepEqual(shopProducts(catalog, pair), [product])
  assert.deepEqual(shopProducts(catalog, { ...pair, crop_id: 'wheat' }), [])
  assert.deepEqual(findTopics(catalog, { productId: product.id }), [paddy])
  const base = { ...paddy, shop, lang: 'en' as const, symptoms: 'Spots', pack: '100 ml' }
  const message = enquiryMessage({ ...base, product })
  for (const part of ['Sample', product.active_ingredient, '100 ml', labels.en.request]) assert.ok(message.includes(part))
  assert.ok(!message.includes(labels.en.sample))
  assert.ok(enquiryMessage({ ...base, product: { ...product, in_stock: false } }).includes(labels.en.restock))
  for (const blocked of [{ ...product, is_banned: true }, { ...product, is_restricted: true }]) {
    const limited = { ...catalog, products: [blocked] }
    assert.deepEqual(shopProducts(limited, pair), [])
    assert.deepEqual(findTopics(limited, { productId: blocked.id }), [])
    assert.equal(enquiryMessage({ ...base, product: blocked }), '')
  }
})

test('unknown issues need observations, and a custom brand must be nonempty', () => {
  const base = { crop: paddy.crop, lang: 'en' as const, shop, symptoms: '   ' }
  assert.equal(enquiryMessage(base), '')
  assert.equal(enquiryMessage({ ...base, issue: paddy.issue, custom: '  ' }), '')
  assert.equal(enquiryMessage({ ...base, issue: paddy.issue, custom: 'Aluminium phosphide' }), '')
  const custom = enquiryMessage({ ...base, symptoms: 'Spots', custom: 'My pack' })
  assert.ok(custom.includes('Spots') && custom.includes('My pack') && custom.includes(labels.en.unconfirmed))
})
