import type { Guide } from '../lib/field-guide'
export const categories = [
  'Cereals',
  'Pulses',
  'Oilseeds',
  'Cash Crops',
  'Vegetables',
  'Fruits',
  'Plantation Crops',
  'Floriculture',
  'Storage',
  'Sericulture',
] as const
export const types = [
  'Fungal',
  'Bacterial',
  'Viral',
  'Insect/Pest',
  'Weed',
  'Nematode',
  'Growth Regulator',
  'Storage Pest',
] as const
export const colors = ['Green', 'Blue', 'Yellow', 'Red'] as const
export const productTypes = [
  'Fungicide',
  'Insecticide',
  'Herbicide',
  'Bio-Fungicide',
  'Bio-Insecticide',
  'Acaricide',
  'PGR',
  'Fumigant',
  'Bio-Nematicide',
] as const
export type Language = 'en' | 'kn' | 'hi'
export type Crop = {
  id: string
  crop_id: string
  name_en: string
  name_kn: string
  name_hi: string
  category: (typeof categories)[number]
  image_url: string
  description: string
  sort_order: number
}
export type Issue = {
  id: string
  name: string
  type: (typeof types)[number]
  symptoms: string
  image_url: string
  name_kn: string
  name_hi: string
}
export type Pair = { crop_id: string; issue_id: string }
export type CropIssue = Pair & { severity: string; guide?: Guide | null }
export type Guidance = { dosage: string; phi_days: number | null }
export type Use = Pair & Guidance & { product_id: string }
export type Product = Guidance & {
  id: string
  active_ingredient: string
  brand_name: string
  manufacturer: string
  cibrc_reg_no: string
  category: string
  toxicity_triangle: (typeof colors)[number] | null
  pack_size: string
  price: number | null
  in_stock: boolean
  image_url: string
  description: string
  is_restricted: boolean
  verified_at: string | null
  is_banned: boolean
}
export type Shop = {
  id: number
  shop_name: string
  owner_name: string
  license_number: string
  gstin: string
  phone: string
  whatsapp_number: string
  contact_email?: string
  address: string
  maps_url: string
  opening_hours: string
}
export type Inquiry = {
  id?: string
  crop_name: string
  issue_name: string
  product_name: string
  quantity: number
  farmer_name: string
  farmer_phone: string
  notes: string
  created_at?: string
}
export type Catalog = {
  revision?: number
  crops: Crop[]
  issues: Issue[]
  products: Product[]
  crop_issues: CropIssue[]
  issue_products: Use[]
  shop_settings: Shop[]
}
export type Pickup = Pair & { product_id: string; pack: string; quantity: number }
export const blankShop: Shop = {
  id: 1,
  shop_name: 'KrishiCare',
  owner_name: 'Santhosh',
  license_number: '',
  gstin: '',
  phone: '',
  whatsapp_number: '919591312101',
  contact_email: '',
  address: '',
  maps_url: '',
  opening_hours: '',
}
export const restriction = (name: string) => /alumini?um\s*phosphide|carbofuran/i.test(name)
export const restricted = (p: Product) =>
  p.is_restricted || restriction(p.active_ingredient) || /fumigant/i.test(p.category)
export const matches = (a: Pair, b: Pair) => a.crop_id === b.crop_id && a.issue_id === b.issue_id
export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export const cropUrl = (id: string) => '/crops/' + id.replaceAll('_', '-')
export const cropName = (crop: Crop, l: Language) => crop[`name_${l}`] || crop.name_en
export const issueName = (issue: Issue, l: Language) =>
  l === 'en' ? issue.name : issue[`name_${l}`] || issue.name
export function isCurrent(p: Product) {
  return (
    !!p.verified_at &&
    Date.parse(p.verified_at) <= Date.now() &&
    Date.now() - Date.parse(p.verified_at) < 90 * 86400000 &&
    !p.is_banned
  )
}
export function visibleCatalog(c: Catalog, preview: boolean): Catalog {
  const products = c.products.filter((p) => !p.is_banned && (preview || isCurrent(p)))
  const ids = new Set(products.map((p) => p.id))
  return { ...c, products, issue_products: c.issue_products.filter((u) => ids.has(u.product_id)) }
}
export const packs = (p: Product) =>
  p.pack_size
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
export const phoneDigits = (s: string) => {
  const n = s.replace(/\D/g, '')
  return /^([6-9]\d{9})$/.test(n) ? '91' + n : /^91[6-9]\d{9}$/.test(n) ? n : ''
}
export const whatsapp = (phone: string, message: string) =>
  phoneDigits(phone)
    ? 'https://wa.me/' + phoneDigits(phone) + '?text=' + encodeURIComponent(message)
    : ''
export const ppqs = 'https://ppqs.gov.in/divisions/cib-rc/registered-products'
