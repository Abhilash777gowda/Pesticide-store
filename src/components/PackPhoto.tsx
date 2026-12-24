'use client'
import { useRef, useState } from 'react'
import { Maximize2, PackageSearch, X } from 'lucide-react'
import packs from '@/data/pack-examples.json'
import optimized from '@/data/pack-cache.json'
import copy from '@/locales/field.json'
import { useStore } from './Store'
import styles from './PackPhoto.module.css'

const examples: Record<string, { id: string; brand: string }> = packs
const local: Record<string, { path: string; credit: string }> = optimized
export const exampleFor = (formulation: string) => examples[formulation]

export function PackPhoto({ formulation }: { formulation: string }) {
  const { lang, t } = useStore()
  const s = copy[lang]
  const example = exampleFor(formulation)
  const source = example && local[example.id]
  const zoom = useRef<HTMLDialogElement>(null)
  const [broken, setBroken] = useState(false)
  const [expanded, setExpanded] = useState(false)
  if (!source || broken) return (
    <div className={styles.placeholder}>
      <PackageSearch aria-hidden size={26} />
      <span>{s.unavailable}</span>
    </div>
  )
  const label = example.brand + ' · ' + formulation
  return (
    <figure className={styles.pack}>
      <button className={styles.photo} data-pack={example.id} type="button"
        aria-label={s.enlarge + ' · ' + label} onClick={() => {
          setExpanded(true)
          zoom.current?.showModal()
        }}>
        <img alt={label} src={source.path} loading="lazy" decoding="async"
          onError={() => setBroken(true)} width={160} height={150} />
        <Maximize2 size={16} aria-hidden />
      </button>
      <figcaption>{s.example}<strong>{example.brand}</strong></figcaption>
      <dialog ref={zoom} className={styles.dialog} aria-label={label} onClose={() => setExpanded(false)}
        onClick={e => { if (e.target === zoom.current) zoom.current.close() }}>
        <div className="stack">
          <div className="row">
            <b>{s.example} · {example.brand}</b>
            <button className="secondary" type="button" aria-label={t.close}
              onClick={() => zoom.current?.close()}><X size={18} /></button>
          </div>
          {expanded && <img alt={label} src={source.path} loading="eager" width={480} height={480} />}
          <strong>{formulation}</strong>
          <p>{s.exampleNote}</p>
          <small>© {source.credit}</small>
        </div>
      </dialog>
    </figure>
  )
}
