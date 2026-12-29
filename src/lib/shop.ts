import { blankShop, phoneDigits, type Shop, type Language } from '../types/agro'
import copy from '../locales/shop.json'

export const kannadaName = 'ಶ್ರೀ ಹರಿಯಾಲದಮ್ಮ ಟ್ರೇಡರ್ಸ್'

// Printed details for the local storefront. The live shop is managed in Admin.
export const printedShop: Shop = {
  ...blankShop,
  shop_name: 'Shree Hariyaladhamma Traders',
  owner_name: 'Santoshkumar A N',
  address: copy.en.local,
  phone: '919964008251',
  opening_hours: '8:00 AM – 07:00 PM · Every day',
}

export function shopLocation(shop: Shop, lang: Language) {
  const address = shop.address.trim()
  const printed = address === printedShop.address
  const display = printed ? copy[lang].local : address
  const maps = shop.maps_url.trim()
  const url = maps.startsWith('https://') ? maps : address
    ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address) : ''
  const hours = shop.opening_hours.replace(/ · Every day$/, ' · ' + copy[lang].everyDay)
  return { address, display, url, hours }
}

export function contactNumbers(shop: Shop) {
  const phone = phoneDigits(shop.phone)
  const primary = phoneDigits(shop.whatsapp_number)
  const numbers = [primary, phone].filter(Boolean)
  // The printed shop sign has a separate voice number. Keep Admin overrides authoritative.
  if (shop.shop_name === printedShop.shop_name && primary === printedShop.whatsapp_number &&
    (!phone || phone === primary)) numbers.push(printedShop.phone)
  return Array.from(new Set(numbers))
}
