import type { Catalog, Crop, Product } from '../types/agro'
import { database } from './db'

export type DeleteTarget = { kind: 'crop'; item: Crop } | { kind: 'product'; item: Product }

// Match the foreign keys in schema.sql and sync.sql for offline preview and
// for the owner view immediately after a confirmed Supabase deletion.
export function withoutItem(c: Catalog, target: DeleteTarget): Catalog {
  if (target.kind === 'crop') {
    const { id, crop_id } = target.item
    return {
      ...c,
      crops: c.crops.filter(row => row.id !== id),
      crop_issues: c.crop_issues.filter(row => row.crop_id !== crop_id),
      issue_products: c.issue_products.filter(row => row.crop_id !== crop_id),
    }
  }
  return {
    ...c,
    products: c.products.filter(row => row.id !== target.item.id),
    issue_products: c.issue_products.filter(row => row.product_id !== target.item.id),
  }
}

export async function deleteItem(
  local: boolean,
  source: Catalog,
  target: DeleteTarget,
  changedMessage: string,
) {
  if (!local) {
    const db = database()
    const { data, error } = await db.from('catalog_revision').select('revision').eq('id', 1).single()
    if (error) throw error
    if (data.revision !== source.revision) throw Error(changedMessage)

    // Use the signed-in owner's session. RLS enforces access, and .single()
    // prevents a silent success if the row is no longer visible or was removed.
    const query = target.kind === 'crop'
      ? db.from('crops').delete().eq('id', target.item.id)
          .eq('crop_id', target.item.crop_id).eq('name_en', target.item.name_en)
      : db.from('products').delete().eq('id', target.item.id)
          .eq('active_ingredient', target.item.active_ingredient).eq('brand_name', target.item.brand_name)
    const result = await query.select('id').single()
    if (result.error) throw result.error
  }
  return withoutItem(source, target)
}
