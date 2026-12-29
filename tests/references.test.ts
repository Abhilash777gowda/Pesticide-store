import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withGuides } from '../src/lib/guide-seed'
import { normalize } from '../src/lib/master'
import { blankShop, whatsapp } from '../src/types/agro'
import { references, examplePictures, fieldGuides } from '../src/lib/references'

test('Each crop and issue has matching photographs or a linked field guide', () => {
  const catalog = withGuides(normalize())
  let featured = 0
  for (const { crop_id, issue_id } of catalog.crop_issues) {
    const issue = catalog.issues.find((i) => i.id === issue_id)!
    const photos = references(catalog, issue, crop_id)
    if (!photos.length) {
      const guide = fieldGuides[issue_id]
      assert.equal(guide?.crop, crop_id, issue.name)
      assert.equal(guide.name, issue.name)
      assert.equal(new URL(guide.url).protocol, 'https:')
      continue
    }
    featured++
    for (const p of photos) {
      for (const uri of [p.url, p.source, p.terms]) assert.equal(new URL(uri).protocol, 'https:')
      for (const attr of [p.en, p.hi, p.kn, p.author, p.license]) assert.ok(attr.trim(), issue.name)
    }
    assert.deepEqual(references(catalog, issue, 'different-crop'), [])
    assert.deepEqual(references(catalog, { ...issue, name: 'Renamed' }, crop_id), [])
    const src = 'local-photo:example'
    assert.deepEqual(
      examplePictures(catalog, { ...issue, image_url: src }, crop_id).map((item) => item.url),
      [src],
    )
  }
  assert.equal(featured, 68)
})
test('The default shop uses the supplied owner and Indian WhatsApp destination', () => {
  assert.equal(blankShop.owner_name, 'Santhosh')
  assert.equal(
    whatsapp(blankShop.whatsapp_number, 'Inquiry'),
    'https://wa.me/919591312101?text=Inquiry',
  )
})
