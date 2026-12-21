import type { Crop, Issue, Language } from '../types/agro'
import entries from '../data/field-guides.json'
import care from '../data/crop-care.json'
import limits from '../data/target-limits.json'

type Text = Record<Language, string>
export type Rate = {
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
type Guide = {
  cropName: string
  issueName: string
  type: Issue['type']
  signs: Text
  action: Text
  guide: string
  rates: Rate[]
}
const guidance: Record<string, { cause: Text; prevention: Text }> = care
const cautions: Record<string, Text> = limits
const guides = entries as Record<string, Guide>

// The same symptom, ingredient or issue ID may have different uses on another crop.
export function fieldGuide(crop: Crop, issue: Issue) {
  const key = crop.crop_id + '/' + issue.id
  const row = guides[key]
  if (row?.cropName === crop.name_en && row.issueName === issue.name && row.type === issue.type)
    return { ...row, ...guidance[key], limit: cautions[key] as Text | undefined }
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
