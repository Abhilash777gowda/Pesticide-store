import { cache } from 'react'
import { database, live, readCatalog } from './db'
import { normalize } from './master'
export const catalog = cache(async () => (live ? readCatalog(database(true)) : normalize()))
