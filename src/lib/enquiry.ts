import {
  cropName, issueName, matches, packs, restricted, restriction,
  type Catalog, type Crop, type Issue, type Language, type Pair, type Product,
} from '../types/agro'
import examples from '../data/pack-examples.json'
import copy from '../locales/enquiry.json'
import { fieldGuide, type Rate } from './field-guide'

export type EnquiryStart = {
  cropId?: string
  issueId?: string
  productId?: string
  pack?: string
  reference?: string
  target?: string
  pairs?: Pair[]
}

export function labelFor(product: Product) {
  return [product.brand_name, product.active_ingredient].filter(Boolean).join(' · ')
}

export function referenceLabel(formulation: string) {
  const example = examples[formulation as keyof typeof examples]
  return [example?.brand, formulation].filter(Boolean).join(' · ')
}

export function shopProducts(c: Catalog, pair: Pair) {
  const ids = new Set(c.issue_products.filter(u => matches(u, pair)).map(u => u.product_id))
  return c.products.filter(p => ids.has(p.id) && !p.is_banned && !restricted(p))
    .sort((a, b) => Number(b.in_stock) - Number(a.in_stock))
}

export function findTopics(c: Catalog, start: EnquiryStart) {
  // Only present exact crop/issue mappings for the pack that opened the enquiry.
  const product = c.products.find(p => p.id === start.productId)
  if (start.productId && (!product || product.is_banned || restricted(product))) return []
  return c.crop_issues.flatMap(pair => {
    if (!start.cropId && start.issueId && pair.issue_id !== start.issueId) return []
    if (start.pairs && !start.pairs.some(p => matches(p, pair))) return []
    if (product && !c.issue_products.some(u => u.product_id === product.id && matches(u, pair))) return []
    const crop = c.crops.find(x => x.crop_id === pair.crop_id)
    const issue = c.issues.find(x => x.id === pair.issue_id)
    if (!crop || !issue) return []
    if (start.reference && !fieldGuide(crop, issue)?.rates.some(r =>
      r.formulation === start.reference && (!start.target || r.target?.en === start.target)
    )) return []
    return [{ crop, issue }]
  })
}

type Message = {
  lang: Language
  shop: string
  crop: Crop
  issue?: Issue
  product?: Product
  rate?: Rate
  custom?: string
  pack?: string
  symptoms: string
}

// The draft is local to this interaction. WhatsApp handles the final send.
export function enquiryMessage({ lang, shop, crop, issue, product, rate, custom, pack, symptoms }: Message) {
  const s = copy[lang]
  if (!issue && !symptoms.trim()) return ''
  if (product && (restricted(product) || product.is_banned)) return ''
  if (rate && restriction(rate.formulation)) return ''
  if (custom !== undefined && (!custom.trim() || restriction(custom))) return ''
  const bilingual = (local: string, english: string) =>
    local === english ? local : local + ' (' + english + ')'
  const item = product ? labelFor(product) : rate ? referenceLabel(rate.formulation) : custom?.trim()
  return [
    s.greeting + ' ' + shop + '!',
    '*' + s.subject + '*',
    s.crop + ': ' + bilingual(cropName(crop, lang), crop.name_en),
    s.issue + ': ' + (issue ? bilingual(issueName(issue, lang), issue.name) : s.unconfirmed),
    rate?.target && s.target + ': ' + bilingual(rate.target[lang], rate.target.en),
    symptoms.trim() && s.observed + ': ' + symptoms.trim(),
    s.pesticide + (rate ? ' (' + s.sample + ')' : '') + ': ' + (item || s.noName),
    product && pack && packs(product).includes(pack) && s.pack + ': ' + pack,
    !item ? s.help : product && !product.in_stock ? s.restock : s.request,
  ].filter(Boolean).join('\n')
}
