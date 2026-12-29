import { cache } from 'react'
import { database, live, readCatalog } from './db'
import { normalize } from './master'
import { printedShop } from './shop'

export const catalog = cache(async () => {
  if (live) return readCatalog(database(true))
  return { ...normalize(), shop_settings: [{ ...printedShop }] }
})
