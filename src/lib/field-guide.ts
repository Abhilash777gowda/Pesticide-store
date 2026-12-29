import type { Catalog, Crop, Issue, Language } from '../types/agro'
import type { Reference } from './references'

type Text = Record<Language, string>
export type Rate = {
  example?: { id: string; brand: string }
  formulation: string
  target: Text | null
  method: 'spray' | 'litre' | 'litre100' | 'seed' | 'seed10' | 'tuber' | 'granule' | 'weed' | 'drench'
  amount: number[]
  unit: 'g' | 'ml' | 'kg'
  // Per hectare in litres, except seed10 and tuber (ml per 10 kg).
  // An empty array means the reference has no fixed water quantity.
  water: number[]
  phi: number | null
  reentry: number | null
  note: Text
  source: string
  reference: string
}
export type Guide = {
  cause: Text
  prevention: Text
  limit?: Text
  symptoms?: Text
  photos: Reference[]
  cropName: string
  issueName: string
  type: Issue['type']
  signs: Text
  action: Text
  guide: string
  rates: Rate[]
}
// A renamed crop or issue must not inherit older reference treatments.
export function fieldGuide(c: Catalog, crop: Crop, issue: Issue) {
  const row = c.crop_issues.find(p => p.crop_id === crop.crop_id && p.issue_id === issue.id)?.guide
  if (row?.cropName === crop.name_en && row.issueName === issue.name && row.type === issue.type)
    return row
}

export const isSeed = (r: Rate) => ['seed', 'seed10', 'tuber'].includes(r.method)
export const perLitre = (r: Rate) => r.method === 'litre' || r.method === 'litre100'
export const canScale = (r: Rate) =>
  perLitre(r) || (r.method === 'spray' && r.water.length > 0)

export function perTank(rate: Rate, litres: number, calibration?: number) {
  if (!canScale(rate) || !Number.isFinite(litres) || litres <= 0) return null
  let divisor = rate.method === 'litre100' ? 100 : 1
  if (rate.method === 'spray') {
    const [min, max = min] = rate.water
    const water = calibration ?? (min === max ? min : undefined)
    if (!water || !Number.isFinite(water) || water < min || water > max) return null
    divisor = water
  }
  return rate.amount.map((amount) => (amount * litres) / divisor)
}

export function displayRange(values: number[], scale = 1) {
  return values.map((x) => Number((x * scale).toFixed(3))).join('–')
}
