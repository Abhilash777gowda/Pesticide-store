import { withSericulture } from './sericulture'
import { z } from 'zod'
import master from '../data/indian_crops_pesticides_master.json'
import names from '../data/crop-names.json'
import translated from '../data/issue-names.json'
import { categories, types, blankShop, slug, restriction, type Catalog } from '../types/agro'
const required = z.string().trim().min(1)
const schema = z
  .array(
    z.object({
      crop_id: required.regex(/^[a-z0-9_]+$/),
      name_en: required,
      category: z.enum([...categories, 'Post-Harvest / Storage']),
      issues: z.array(
        z.object({
          name: required,
          type: z.enum(types),
          pesticides: z.array(
            z.object({
              active_ingredient: required,
              category: required,
              dosage: required,
              phi_days: z.number().int().nonnegative().nullable(),
            }),
          ),
        }),
      ),
    }),
  )
  .min(1)
const local = (map: Record<string, string[]>, key: string) => ({
  name_kn: map[key]?.[0] || '',
  name_hi: map[key]?.[1] || '',
})
const featured = [
  'paddy_rice',
  'wheat',
  'maize',
  'cotton',
  'tomato',
  'chilli',
  'sugarcane',
  'mulberry',
  'groundnut',
  'soybean',
  'potato',
  'onion',
  'banana',
]
export function normalize(input: unknown = master): Catalog {
  const c: Catalog = {
    crops: [],
    issues: [],
    crop_issues: [],
    products: [],
    issue_products: [],
    shop_settings: [{ ...blankShop }],
  }
  const seen = new Map<string, string>()
  function unique(key: string, row: unknown) {
    const value = JSON.stringify(row)
    if (seen.has(key)) {
      if (seen.get(key) !== value) throw new Error('Conflicting source values for ' + key)
      return false
    }
    seen.set(key, value)
    return true
  }
  for (const [index, item] of schema.parse(input).entries()) {
    const { crop_id, name_en, category } = item
    const rank = featured.indexOf(crop_id)
    if (unique('crop/' + crop_id, { category, name_en }))
      c.crops.push({
        id: crop_id,
        crop_id,
        name_en,
        category: category === 'Post-Harvest / Storage' ? 'Storage' : category,
        ...local(names, crop_id),
        description: '',
        sort_order: rank < 0 ? 100 + index : rank,
        image_url: crop_id in names ? '/crops/' + crop_id + '.webp' : '',
      })
    for (const { name, type, pesticides } of item.issues) {
      const issue_id = slug(type + ' ' + name)
      if (unique('issue/' + issue_id, { name, type }))
        c.issues.push({
          id: issue_id,
          name,
          type,
          symptoms: '',
          image_url: '',
          ...local(translated, name),
        })
      if (unique('pair/' + crop_id + '/' + issue_id, true))
        c.crop_issues.push({ crop_id, issue_id, severity: 'Unspecified' })
      for (const { active_ingredient, category, dosage, phi_days } of pesticides) {
        const product_id = slug(active_ingredient)
        const group = category.replace('Plant Growth Regulator', 'PGR').replace(/ \(.*$/, '')
        if (unique('product/' + product_id, active_ingredient))
          c.products.push({
            id: product_id,
            active_ingredient,
            category: group,
            brand_name: '',
            manufacturer: '',
            cibrc_reg_no: '',
            toxicity_triangle: null,
            dosage: '',
            phi_days: null,
            pack_size: '',
            price: null,
            in_stock: false,
            image_url: '',
            description: '',
            is_restricted: restriction(active_ingredient) || /restricted/i.test(category),
            verified_at: null,
            is_banned: false,
          })
        const link = { crop_id, issue_id, product_id, dosage, phi_days }
        if (unique('use/' + crop_id + '/' + issue_id + '/' + product_id, link))
          c.issue_products.push(link)
      }
    }
  }
  c.crops.sort((a, b) => a.sort_order - b.sort_order)
  return withSericulture(c)
}
