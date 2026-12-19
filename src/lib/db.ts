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
  async function all(table: keyof Catalog, order: string[]) {
    const rows = []
    const pageSize = 500
    for (let offset = 0; ; offset += pageSize) {
      let query = db.from(table).select('*')
      for (const column of order) query = query.order(column)
      const { data, error } = await query.range(offset, offset + pageSize - 1)
      if (error) throw error
      rows.push(...data)
      if (data.length < pageSize) return rows
    }
  }
  const [crops, issues, crop_issues, products, issue_products, shop_settings] = await Promise.all([
    all('crops', ['sort_order', 'id']),
    all('issues', ['id']),
    all('crop_issues', ['crop_id', 'issue_id']),
    all('products', ['id']),
    all('issue_products', ['crop_id', 'issue_id', 'product_id']),
    all('shop_settings', ['id']),
  ])
  return {
    crops,
    issues,
    crop_issues,
    products,
    issue_products,
    shop_settings: shop_settings.length ? shop_settings : [blankShop],
  } as Catalog
}
