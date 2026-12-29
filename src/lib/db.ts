import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { blankShop, type Catalog } from '../types/agro'
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
export const live = !!(url || anon)
let client: SupabaseClient | undefined
export function database(server = false) {
  if (!url || !anon) throw Error('Set both Supabase public variables or leave both empty.')
  if (server)
    return createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
    })
  return (client ??= createClient(url, anon))
}
export async function readCatalog(db: SupabaseClient): Promise<Catalog> {
  const { data, error } = await db.rpc('read_catalog')
  if (error) throw error
  const snapshot = data as Catalog
  if (!snapshot || !Number.isSafeInteger(snapshot.revision)) throw Error('Invalid catalog response')
  if (!snapshot.shop_settings.length) snapshot.shop_settings = [blankShop]
  return snapshot
}
