import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contactNumbers, shopLocation, printedShop } from '../src/lib/shop'
import copy from '../src/locales/shop.json'

test('shop sign matches the printed contacts and keeps WhatsApp first', () => {
  assert.deepEqual(contactNumbers(printedShop), ['919591312101', '919964008251'])
  assert.deepEqual(contactNumbers({ ...printedShop, phone: '95913 12101' }), ['919591312101', '919964008251'])
  assert.deepEqual(contactNumbers({ ...printedShop, phone: '99999 99999' }), ['919591312101', '919999999999'])
})

test('the QR landing page honours the current shop address and Admin maps URL', () => {
  for (const lang of ['kn','hi','en'] as const) {
    assert.deepEqual(Object.keys(copy[lang]), Object.keys(copy.en))
    const location = shopLocation(printedShop, lang)
    assert.match(location.display, /571426/)
    assert.equal(new URL(location.url).searchParams.get('query'), printedShop.address)
    const other = { ...printedShop, address: 'New Road, Test & Co', maps_url: 'https://maps.google.com/?q=test' }
    assert.equal(shopLocation(other, lang).display, other.address)
    assert.equal(shopLocation(other, lang).url, other.maps_url)
  }
})
