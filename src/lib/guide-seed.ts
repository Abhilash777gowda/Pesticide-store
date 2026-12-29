// Imported only by the local preview, tests and the one-time seed script.
import entries from '../data/field-guides.json'
import care from '../data/crop-care.json'
import limits from '../data/target-limits.json'
import directory from '../data/issue-photos.json'
import examples from '../data/pack-examples.json'
import { signs } from './sericulture'
import type { Catalog, Language } from '../types/agro'
import type { Guide, Rate } from './field-guide'

export function guideRows() {
  return Object.entries(entries).map(([key, entry]) => {
    const [crop_id, issue_id] = key.split('/')
    const group = directory[issue_id as keyof typeof directory]
    const details = {
      ...entry,
      ...care[key as keyof typeof care],
      limit: limits[key as keyof typeof limits] as Record<Language, string> | undefined,
      symptoms: signs[issue_id],
      photos: group?.name === entry.issueName ? group.items.filter(p => p.crops.includes(crop_id)) : [],
      rates: (entry.rates as Rate[]).map(rate => ({
        ...rate,
        example: examples[rate.formulation as keyof typeof examples],
      })),
    } as Guide
    return { crop_id, issue_id, details }
  })
}

export function withGuides(c: Catalog): Catalog {
  const byPair = new Map(guideRows().map(g => [g.crop_id + '/' + g.issue_id, g.details]))
  return { ...c, crop_issues: c.crop_issues.map(pair => ({
    ...pair, guide: pair.guide ?? byPair.get(pair.crop_id + '/' + pair.issue_id),
  })) }
}
