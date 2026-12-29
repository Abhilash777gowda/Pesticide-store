import { z } from 'zod'
import { storeLocalPhoto, preparePhoto } from './photos'
import {
  categories,
  types,
  colors,
  phoneDigits,
  restricted,
  slug,
  matches,
  type Product,
  type Issue,
  type Crop,
  type Catalog,
  type Use,
  type Shop,
} from '../types/agro'
import { database } from './db'
const text = z.string().trim().max(180),
  required = text.min(1)
const optionalPhone = text.refine(
  (v) => !v || !!phoneDigits(v),
  'Enter a valid Indian mobile including optional +91.',
)
const settings = z.object({
  shop_name: required.max(55),
  owner_name: text,
  license_number: text,
  gstin: text.refine(
    (s) => !s || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(s),
    'Check the GSTIN.',
  ),
  phone: text.refine((v) => !v || /^\+?[\d -]{10,18}$/.test(v), 'Check the phone number.'),
  whatsapp_number: optionalPhone,
  contact_email: z.string().trim().max(254).email('Enter a valid contact email.').or(z.literal('')),
  address: z.string().trim().max(400),
  maps_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => {
      try {
        return !v || new URL(v).protocol === 'https:'
      } catch {
        return false
      }
    }, 'Use an HTTPS maps link.'),
  opening_hours: text,
})
const numberOrNull = z.preprocess(
  (s) => (s === '' ? null : s),
  z.coerce.number().finite().nonnegative().max(99999999).nullable(),
)
const phi = z.preprocess(
  (s) => (s === '' ? null : s),
  z.coerce.number().int().min(0).max(3650).nullable(),
)
const image = z
  .string()
  .max(1000)
  .refine((s) => {
    if (!s || /^\/crops\/[a-z_0-9-]+\.webp$/.test(s) || /^local-photo:[0-9a-f-]{36}$/.test(s))
      return true
    try {
      const u = new URL(s)
      return u.protocol === 'https:' && !u.username && !u.password
    } catch {
      return false
    }
  }, 'Supply a valid HTTPS image URL.')
const description = z.string().trim().max(1200).default('')
const cropSchema = z.object({
  description,
  name_en: required,
  name_kn: text,
  name_hi: text,
  category: z.enum(categories),
  image_url: image,
})
const issueSchema = z.object({
  name: required,
  name_kn: text,
  name_hi: text,
  type: z.enum(types),
  symptoms: z.string().trim().max(800),
  image_url: image,
})
const priceFields = z.object({
  price: numberOrNull,
  pack_size: text,
  brand_name: text,
  manufacturer: text,
  cibrc_reg_no: text,
})
const bottle = priceFields.extend({
  description,
  active_ingredient: required,
  category: required,
  toxicity_triangle: z.union([z.enum(colors), z.literal('').transform(() => null)]),
  dosage: text,
  phi_days: phi,
  image_url: image,
})
export type Editor =
  | { kind: 'product'; item?: Product }
  | { kind: 'crop'; item?: Crop }
  | { kind: 'issue'; item?: Issue }
  | { kind: 'shop'; item: Shop }
function newId(name: string) {
  return (slug(name).slice(0, 68) || 'item') + '-' + crypto.randomUUID().slice(0, 8)
}
export function errorMessage(err: unknown) {
  return err instanceof z.ZodError
    ? err.issues.map((x) => x.path.join('.') + ' — ' + x.message).join(', ')
    : err instanceof Error
      ? err.message
      : typeof err === 'object' && err && 'message' in err
        ? String(err.message)
        : 'Could not save. Try again.'
}
function put<T extends { id: string | number }>(rows: T[], item: T) {
  return rows.some((r) => r.id === item.id)
    ? rows.map((r) => (r.id === item.id ? item : r))
    : [item, ...rows]
}
async function upload(data: FormData, local: boolean, kind: string) {
  const file = data.get('file')
  if (!(file instanceof File) || !file.size) {
    if (!local && String(data.get('image_url')).startsWith('local-photo:'))
      throw Error('Please upload the file to this shop.')
    return
  }
  const ready = await preparePhoto(file)
  if (local) {
    data.set('image_url', await storeLocalPhoto(ready))
    return
  }
  const ext = (
    { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' } as Record<string, string>
  )[ready.type]
  if (!ext || ready.size > 2097152) throw Error('Use a JPG, PNG or WebP under 2 MB.')
  const bucket = database().storage.from('catalog'),
    path = kind + '/' + crypto.randomUUID() + '.' + ext
  const { error } = await bucket.upload(path, ready, { contentType: ready.type })
  if (error) throw error
  data.set('image_url', bucket.getPublicUrl(path).data.publicUrl)
}
export async function saveEditor(local: boolean, source: Catalog, editor: Editor, data: FormData) {
  const c = structuredClone(source)
  const db = local ? null : database()
  await upload(data, local, editor.kind)
  const values = Object.fromEntries(data)
  if (editor.kind === 'shop') {
    const item = { id: 1, ...settings.parse(values) }
    if (db) {
      const { error } = await db.from('shop_settings').upsert(item)
      if (error) throw error
    }
    c.shop_settings = [item]
  } else if (editor.kind === 'crop') {
    const fields = cropSchema.parse(values),
      id = editor.item?.crop_id || slug(fields.name_en).replaceAll('-', '_')
    if (!id || (!editor.item && c.crops.some((x) => x.crop_id === id)))
      throw Error('Choose a unique English name.')
    const item = {
      id: editor.item?.id || id,
      crop_id: id,
      ...fields,
      sort_order: editor.item?.sort_order ?? 500,
    }
    if (db) {
      const write = editor.item
        ? db.from('crops').update(fields).eq('id', item.id)
        : db.from('crops').insert(item)
      const { error } = await write.select('id').single()
      if (error) throw error
    }
    c.crops = put(c.crops, item)
  } else if (editor.kind === 'issue') {
    const fields = issueSchema.parse(values),
      id = editor.item?.id || newId(fields.name)
    const item = { id, ...fields }
    const crop_ids = z
      .array(required)
      .min(1, 'Choose at least one crop.')
      .parse(data.getAll('crop'))
    const removed = c.issue_products.filter(
      (x) => x.issue_id === id && !crop_ids.includes(x.crop_id),
    )
    if (
      removed.length &&
      !confirm('This will remove ' + removed.length + ' associated product mappings. Continue?')
    )
      throw Error('Changes cancelled.')
    if (db) {
      const { error } = await db.rpc('save_issue', { item, crop_ids })
      if (error) throw error
    }
    c.issues = put(c.issues, item)
    c.crop_issues = [
      ...c.crop_issues.filter((x) => x.issue_id !== id),
      ...crop_ids.map((crop_id) => ({
        crop_id,
        issue_id: id,
        guide: c.crop_issues.find(x => x.crop_id === crop_id && x.issue_id === id)?.guide,
        severity:
          c.crop_issues.find((x) => x.crop_id === crop_id && x.issue_id === id)?.severity ||
          'Unspecified',
      })),
    ]
    c.issue_products = c.issue_products.filter((x) => !removed.includes(x))
  } else {
    const fields = bottle.parse(values),
      id = editor.item?.id || newId(fields.active_ingredient)
    const reviewed = !local && data.has('reviewed')
    const item: Product = {
      id,
      ...fields,
      is_banned: data.has('is_banned'),
      is_restricted: data.has('is_restricted'),
      in_stock: data.has('in_stock'),
      verified_at: null,
    }
    item.is_restricted = restricted(item)
    if (item.is_banned) item.in_stock = false
    const links: Use[] = c.crop_issues.flatMap((pair, i) =>
      data.has('link' + i)
        ? [
            {
              crop_id: pair.crop_id,
              issue_id: pair.issue_id,
              product_id: id,
              dosage: z
                .string()
                .trim()
                .max(600)
                .parse(data.get('dose' + i)),
              phi_days: phi.parse(data.get('phi' + i)),
            },
          ]
        : [],
    )
    if (!links.length) throw Error('Select at least one crop and issue.')
    if (
      reviewed &&
      (item.is_banned ||
        !item.toxicity_triangle ||
        !item.brand_name ||
        !item.manufacturer ||
        item.cibrc_reg_no.length < 3 ||
        !item.pack_size ||
        links.some((u) => !u.dosage))
    )
      throw Error('Complete the label data and all mapped doses before publication.')
    if (db) {
      // The save RPC can also create a product. Don't recreate a row that was
      // deleted by another owner session while this editor was open.
      if (editor.item) {
        const existing = await db.from('products').select('id').eq('id', id).single()
        if (existing.error) throw existing.error
      }
      const { error } = await db.rpc('save_product', { item, links, reviewed })
      if (error) throw error
    }
    c.products = put(c.products, item)
    c.issue_products = [...c.issue_products.filter((x) => x.product_id !== id), ...links]
  }
  return db ? undefined : c
}
export async function quickSave(
  local: boolean,
  c: Catalog,
  p: Product,
  change: FormData | boolean,
) {
  const update =
    typeof change === 'boolean'
      ? { in_stock: change }
      : priceFields.parse(Object.fromEntries(change))
  const item = { ...p, ...update }
  const reset =
    item.brand_name !== p.brand_name ||
    item.manufacturer !== p.manufacturer ||
    item.cibrc_reg_no !== p.cibrc_reg_no ||
    item.pack_size !== p.pack_size
  if (reset) item.verified_at = null
  if (!local) {
    const { error } = await database()
      .from('products')
      .update({ ...update, ...(reset ? { verified_at: null } : {}) })
      .eq('id', p.id)
      .select('id')
      .single()
    if (error) throw error
    return undefined
  }
  return { ...c, products: put(c.products, item) }
}
export function mapped(c: Catalog, p: Product | undefined, i: number) {
  return c.issue_products.find((u) => u.product_id === p?.id && matches(u, c.crop_issues[i]))
}
