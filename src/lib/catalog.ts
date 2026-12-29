import { cache } from 'react'
import { database, live, readCatalog } from './db'
import { withGuides } from './guide-seed'
import { normalize } from './master'
import { printedShop } from './shop'

export const catalog = cache(async () => {
  if (live) return readCatalog(database(true))
  return { ...withGuides(normalize()), shop_settings: [{ ...printedShop }] }
})
