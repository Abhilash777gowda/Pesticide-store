'use client'
import Link from 'next/link'
import { cropSearchText } from '@/lib/crop-search'
import { BookOpen, ChevronRight } from 'lucide-react'
import { cropName, cropUrl, issueName } from '@/types/agro'
import { fieldGuide, type Rate } from '@/lib/field-guide'
import { useStore } from './Store'
import { PackPhoto, exampleFor } from './PackPhoto'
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

export function PackDirectory({ query, category }: { query: string; category: string }) {
  const { c, lang, t } = useStore()
  const s = copy[lang]
  const items = new Map<string, {
    kind: ReturnType<typeof kind>
    matches: Map<string, { label: string; path: string }>
  }>()
  // Only show examples for crop/issue pairs still present in the public catalog.
  for (const pair of c.crop_issues) {
    const crop = c.crops.find(a => a.crop_id === pair.crop_id)
    const issue = c.issues.find(a => a.id === pair.issue_id)
    if (!crop || !issue) continue
    const guide = fieldGuide(crop, issue)
    if (!guide) continue
    for (const rate of guide.rates) {
      const name = rate.formulation
      const productKind = kind(rate)
      if (category && category !== productKind) continue
      const search = [
        exampleFor(name)?.brand, name, productKind, t[productKind],
        cropSearchText(crop), issue.name, issue.name_hi, issue.name_kn,
        rate.target?.en, rate.target?.hi, rate.target?.kn,
      ].join(' ').toLowerCase()
      if (!search.includes(query)) continue
      const item = items.get(name) || { kind: productKind, matches: new Map() }
      const path = cropUrl(crop.crop_id) + '#' + encodeURIComponent(issue.id)
      const label = cropName(crop, lang) + ' · ' + (rate.target?.[lang] || issueName(issue, lang))
      item.matches.set(label, { label, path })
      items.set(name, item)
    }
  }
  if (!items.size) return null
  const sorted = Array.from(items).sort(([a], [b]) => Number(!!exampleFor(b)) - Number(!!exampleFor(a)))
  return (
    <section className={styles.album} data-pack-directory>
      <h2><BookOpen size={22} /> {s.album} <small>{items.size}</small></h2>
      <p>{s.catalogHelp}</p>
      <div className={styles.cards}>
        {sorted.map(([name, item]) => (
          <article className={styles.card} key={name}>
            <PackPhoto formulation={name} />
            <span>{t[item.kind]}</span>
            <h3>{name}</h3>
            <details>
              <summary>{s.match} · {item.matches.size}</summary>
              {Array.from(item.matches.values()).map(({ label, path }) => (
                <Link href={path} key={label} prefetch={false}>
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
