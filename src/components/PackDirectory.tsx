'use client'
import Link from 'next/link'
import { cropSearchText } from '@/lib/crop-search'
import { BookOpen, ChevronRight } from 'lucide-react'
import { Enquire } from './Enquire'
import { cropName, cropUrl, issueName, type Pair } from '@/types/agro'
import { fieldGuide, type Rate } from '@/lib/field-guide'
import { useStore } from './Store'
import { PackPhoto } from './PackPhoto'
import copy from '@/locales/field.json'
import styles from './PackPhoto.module.css'

function kind(rate: Rate) {
  if (rate.method === 'weed') return 'Herbicide'
  if (/^Pseudomonas|^Trichoderma/.test(rate.formulation)) return 'Bio-Fungicide'
  if (/^Bifenazate|^Fenpyroximate|^Fenazaquin/.test(rate.formulation)) return 'Acaricide'
  if (/^(Buprofezin|Chlorantraniliprole|Indoxacarb|Emamectin|Spinetoram|Thiamethoxam|Cyantraniliprole|Spinosad)/.test(rate.formulation))
    return 'Insecticide'
  return 'Fungicide'
}

export function PackDirectory({ query, category, cropId, issueId }: {
  query: string; category: string; cropId: string; issueId: string
}) {
  const { c, lang, t } = useStore()
  const s = copy[lang]
  const items = new Map<string, {
    kind: ReturnType<typeof kind>
    example?: Rate['example']
    matches: Map<string, { label: string; path: string; pair: Pair }>
  }>()
  // Only show examples for crop/issue pairs still present in the public catalog.
  for (const pair of c.crop_issues) {
    if ((cropId && cropId !== pair.crop_id) || (issueId && issueId !== pair.issue_id)) continue
    const crop = c.crops.find(a => a.crop_id === pair.crop_id)
    const issue = c.issues.find(a => a.id === pair.issue_id)
    if (!crop || !issue) continue
    const guide = fieldGuide(c, crop, issue)
    if (!guide) continue
    for (const rate of guide.rates) {
      const name = rate.formulation
      const productKind = kind(rate)
      if (category && category !== productKind) continue
      const search = [
        rate.example?.brand, name, productKind, t[productKind],
        cropSearchText(crop), issue.name, issue.name_hi, issue.name_kn,
        rate.target?.en, rate.target?.hi, rate.target?.kn,
      ].join(' ').toLowerCase()
      if (!search.includes(query)) continue
      const item = items.get(name) || { kind: productKind, example: rate.example, matches: new Map() }
      const path = cropUrl(crop.crop_id) + '#' + encodeURIComponent(issue.id)
      const label = cropName(crop, lang) + ' · ' + (rate.target?.[lang] || issueName(issue, lang))
      item.matches.set(path + label, { label, path, pair })
      items.set(name, item)
    }
  }
  if (!items.size) return null
  const sorted = Array.from(items).sort(([,a], [,b]) => Number(!!b.example) - Number(!!a.example))
  return (
    <section className={styles.album} data-pack-directory>
      <h2><BookOpen size={22} /> {s.album} <small>{items.size}</small></h2>
      <p>{s.catalogHelp}</p>
      <div className={styles.cards}>
        {sorted.map(([name, item]) => (
          <article className={styles.card} key={name}>
            <PackPhoto formulation={name} example={item.example} />
            <span>{t[item.kind]}</span>
            <h3>{name}</h3>
            <Enquire compact start={{
              reference: name, cropId, issueId,
              pairs: Array.from(item.matches.values(), x => x.pair),
            }} />
            <details>
              <summary>{s.match} · {item.matches.size}</summary>
              {Array.from(item.matches.values()).map(({ label, path }) => (
                <Link href={path} key={path + label} prefetch={false}>
                  {label}<ChevronRight size={16} />
                </Link>
              ))}
            </details>
          </article>
        ))}
      </div>
    </section>
  )
}
