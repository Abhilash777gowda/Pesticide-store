import { z } from 'zod'
export const inputs = z.object({
  area: z.coerce.number().finite().positive().max(100000),
  units: z.enum(['ac', 'ha', 'gunta']),
  tank: z.coerce.number().refine((n) => [15, 16, 20, 200].includes(n)),
  water: z.coerce.number().finite().positive().max(100000),
  rate: z.coerce.number().finite().positive().max(100000),
  basis: z.enum(['ml/ha', 'g/ha', 'ml/L', 'g/L']),
})
export function calculate(input: unknown) {
  const parsed = inputs.safeParse(input)
  if (!parsed.success) return null
  const { area, units, tank, water, rate, basis } = parsed.data
  // Karnataka land measure: 40 guntas make one acre. Rates remain per ha or litre.
  const hectares = units === 'ha' ? area : (units === 'gunta' ? area / 40 : area) * 0.40468564224
  const litres = hectares * water
  const concentration = basis.endsWith('/ha') ? rate / water : rate
  const fills = litres / tank,
    whole = Math.floor(fills + 1e-10)
  const remainder = Math.max(0, litres - whole * tank)
  const partial = remainder > 1e-8 ? remainder : 0
  const total = litres * concentration
  if (
    !Number.isFinite(total) ||
    !Number.isFinite(tank * concentration) ||
    total <= 0 ||
    (!whole && !partial)
  )
    return null
  return {
    litres,
    tanks: whole + Number(!!partial),
    whole,
    partial,
    partialDose: concentration * partial,
    fullDose: tank * concentration,
    total,
    unit: basis.split('/')[0],
  }
}
