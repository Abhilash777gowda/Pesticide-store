import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withGuides } from '../src/lib/guide-seed'
import { normalize } from '../src/lib/master'
import { canScale, fieldGuide, perTank, type Rate } from '../src/lib/field-guide'
import entries from '../src/data/field-guides.json'
import care from '../src/data/crop-care.json'
import packs from '../src/data/pack-examples.json'
import sources from '../scripts/pack-sources.json'
import { restriction } from '../src/types/agro'

const catalog = withGuides(normalize())
const pairs = catalog.crop_issues.map(p => ({
  crop: catalog.crops.find(c => c.crop_id === p.crop_id)!,
  issue: catalog.issues.find(i => i.id === p.issue_id)!,
}))

test('every catalog pairing has localized signs, action, and a field source', () => {
  assert.equal(pairs.length, Object.keys(entries).length)
  assert.deepEqual(Object.keys(care).sort(), Object.keys(entries).sort())
  for (const { crop, issue } of pairs) {
    const g = fieldGuide(catalog, crop, issue)
    assert.ok(g, crop.crop_id + ' / ' + issue.name)
    assert.equal(new URL(g.guide).protocol, 'https:')
    for (const l of ['en', 'kn', 'hi'] as const) {
      assert.ok(g.signs[l].length > 15 && g.action[l].length > 15)
      assert.ok(g.cause[l].length > 20 && g.prevention[l].length > 20)
      if (!g.rates.length && crop.crop_id !== 'mulberry') assert.ok(g.limit?.[l])
      assert.doesNotMatch(g.cause[l] + g.prevention[l] + (g.limit?.[l] || ''), /https?:/i)
      for (const r of g.rates) {
        assert.ok(r.note[l] && (r.target === null || r.target[l]))
      }
    }
    if (['mulberry', 'stored_grains'].includes(crop.crop_id)) assert.deepEqual(g.rates, [])
  }
})

test('no carryover after an edit, cross-crop mapping, or type change', () => {
  const { crop, issue } = pairs[0]
  assert.ok(fieldGuide(catalog, crop, issue))
  assert.equal(fieldGuide(catalog, { ...crop, name_en: 'Other' }, issue), undefined)
  assert.equal(fieldGuide(catalog, { ...crop, crop_id: 'new_crop' }, issue), undefined)
  assert.equal(fieldGuide(catalog, crop, { ...issue, name: 'Other' }), undefined)
  assert.equal(fieldGuide(catalog, crop, { ...issue, type: 'Viral' }), undefined)
})

const rates = pairs.flatMap(({ crop, issue }) => fieldGuide(catalog, crop, issue)?.rates || [])
test('references, permitted units, positive quantities and waiting periods', () => {
  assert.ok(rates.length >= 62)
  for (const r of rates) {
    const url = new URL(r.source)
    assert.equal(url.protocol, 'https:')
    assert.ok(['ppqs.gov.in', 'www.jau.in', 'new.jau.in', 'eudyan.hp.gov.in'].includes(url.hostname))
    assert.equal(restriction(r.formulation), false)
    assert.ok(r.amount.length && ['ml', 'g', 'kg'].includes(r.unit))
    for (const values of [r.amount, r.water]) {
      assert.ok(values.length <= 2 && values.every(v => Number.isFinite(v) && v > 0))
      if (values.length === 2) assert.ok(values[0] < values[1])
    }
    for (const n of [r.phi, r.reentry]) assert.ok(n === null || n > 0)
    if (!['spray', 'litre', 'litre100'].includes(r.method)) {
      assert.ok(!canScale(r))
      assert.equal(perTank(r, 15, 500), null)
    }
  }
})

function treatment(key: string, index = 0): Rate {
  const p = pairs.find(({ crop, issue }) => crop.crop_id + '/' + issue.id === key)!
  return fieldGuide(catalog, p.crop, p.issue)!.rates[index]
}

test('units and calibrated spray volumes, with no default for a variable dilution', () => {
  const rice = treatment('paddy_rice/fungal-blast-sheath-blight')
  assert.deepEqual(perTank(rice, 15), [15])
  assert.deepEqual(perTank(rice, 16), [16])
  assert.equal(perTank(rice, 15, 600), null)
  assert.equal(perTank(rice, 0), null)
  assert.deepEqual(perTank(treatment('apple/fungal-scab-fly-speck-bitter-rot'), 16), [2.4])
  const chilli = treatment('chilli/insect-pest-yellow-mite')
  assert.equal(perTank(chilli, 16), null)
  assert.equal(perTank(chilli, 16, 751), null)
  assert.equal(perTank(chilli, 16, 499), null)
  assert.deepEqual(perTank(chilli, 16, 600), [8, 16])
  const key = 'pomegranate/insect-pest-thrips-aphids'
  assert.deepEqual(perTank(treatment(key), 16), [12])
  assert.deepEqual(perTank(treatment(key, 1), 16), [14.4])
  assert.deepEqual(perTank(treatment('tomato/fungal-early-blight-late-blight'), 20), [20])
})

test('pack examples match an exact treatment and have image attribution', () => {
  const ids = Object.values(packs).map(p => p.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual(ids.sort(), Object.keys(sources).sort())
  for (const [formulation, pack] of Object.entries(packs)) {
    assert.ok(rates.some(r => r.formulation === formulation))
    assert.ok(pack.brand.trim())
    assert.ok(!restriction(formulation))
  }
  for (const list of Object.values(sources)) {
    assert.ok(list.length > 0)
    for (const { image, page } of list) {
      assert.equal(new URL(image).protocol, 'https:')
      assert.equal(new URL(page).protocol, 'https:')
    }
  }
})
