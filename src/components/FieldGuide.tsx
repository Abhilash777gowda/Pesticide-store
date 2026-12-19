'use client'
import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowUpRight, BookOpen, Leaf, MessageCircle, ShieldAlert } from 'lucide-react'
import { cropName, issueName, whatsapp, type Crop, type Issue } from '@/types/agro'
import { canScale, displayRange, fieldGuide, isSeed, perLitre, perTank, type Rate } from '@/lib/field-guide'
import copy from '@/locales/field.json'
import { useStore } from './Store'
import styles from './FieldGuide.module.css'

function Measure({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>
}

function Tank({ rate }: { rate: Rate }) {
  const { lang } = useStore()
  const t = copy[lang]
  const [size, setSize] = useState(15)
  const [water, setWater] = useState('')
  const range = rate.water.length === 2
  const result = perTank(rate, size, range ? Number(water) : undefined)
  return (
    <div className={styles.tank}>
      <div className={styles.controls}>
        <label>{t.tank}
          <select value={size} onChange={e => setSize(Number(e.target.value))}>
            {[15, 16, 20, 200].map(n => <option key={n} value={n}>{n} L</option>)}
          </select>
        </label>
        {range && (
          <label>{t.calibration} (L/ha)
            <input type="number" inputMode="decimal" value={water} min={rate.water[0]}
              max={rate.water[1]} step="any" placeholder={displayRange(rate.water)}
              onChange={e => setWater(e.target.value)} />
          </label>
        )}
        <output aria-live="polite" className={styles.output}>
          {result ? <>{t.perTank}<b>≈ {displayRange(result)} {rate.unit} / {size} L</b></>
            : <>{t.invalid} {displayRange(rate.water)} L/ha</>}
        </output>
      </div>
      <p>{t.care}</p>
    </div>
  )
}

function Treatment({ rate: r, issue }: { rate: Rate; issue: Issue }) {
  const { lang, t } = useStore()
  const s = copy[lang]
  const seed = isSeed(r)
  const basis = seed
    ? (r.method === 'seed' ? '1' : '10') + ' kg ' + (r.method === 'tuber' ? s.tubers : s.seedWeight)
    : perLitre(r) ? (r.method === 'litre' ? '1 L' : '100 L') + ' ' + s.water : 'ha'
  const perArea = !seed && (!perLitre(r) || r.water.length === 1)
  const factor = perLitre(r) ? r.water[0] / (r.method === 'litre100' ? 100 : 1) : 1
  return (
    <article className={styles.rate} data-method={r.method}>
      <div className={styles.bar}>
        <strong>{s[r.method]}</strong>
        <a href={r.source} className="textLink" target="_blank" rel="noreferrer">
          {s.read} · {r.reference} <ArrowUpRight />
        </a>
      </div>
      <p className={styles.target}>{s.for} · {r.target?.[lang] || issueName(issue, lang)}</p>
      <h4>{r.formulation}</h4>
      <p>{r.note[lang]}</p>
      {seed && <p className={styles.caution}>{s.treated}</p>}
      <dl className={styles.numbers}>
        <Measure label={s.product}>{displayRange(r.amount)} {r.unit} / {basis}</Measure>
        {!!r.water.length && <Measure label={s.water}>
          {displayRange(r.water)} {seed ? 'ml / ' + basis : 'L / ha'}
        </Measure>}
        {!seed && <>
          <Measure label={s.phi}>{r.phi == null ? s.pack : r.phi + ' ' + t.days}</Measure>
          <Measure label={s.entry}>{r.reentry == null ? s.pack : r.reentry + ' ' + s.hours}</Measure>
        </>}
      </dl>
      {perLitre(r) && perArea && (
        <p className={styles.acre}>
          1 ha · {displayRange(r.amount, factor)} {r.unit} {s.product} · {displayRange(r.water)} L {s.water}
        </p>
      )}
      {perArea && (
        <p className={styles.acre}>
          1 {s.acre} ≈ {displayRange(r.amount, factor * 0.40468564224)} {r.unit} {s.product}
          {!!r.water.length && <> · {displayRange(r.water, 0.40468564224)} L {s.water}</>}
        </p>
      )}
      {canScale(r) && <Tank rate={r} />}
    </article>
  )
}

export function FieldGuide({ crop, issue }: { crop: Crop; issue: Issue }) {
  const { lang, t, whatsappNumber } = useStore()
  const s = copy[lang]
  const g = fieldGuide(crop, issue)
  if (!g) return null
  const ask = whatsapp(whatsappNumber, [cropName(crop, lang), issueName(issue, lang), s.question].join('\n'))
  return (
    <section className={styles.guide} data-field-guide={crop.crop_id}>
      <div className={styles.first}>
        <div className={styles.bar}>
          <h3><Leaf size={19} />{s.first}</h3>
          <a className="textLink" href={g.guide} target="_blank" rel="noreferrer">
            {s.field} <ArrowUpRight />
          </a>
        </div>
        <p>{g.action[lang]}</p>
      </div>
      {g.rates.length > 0 ? (
        <>
          <h3><BookOpen size={19} />{s.reference}</h3>
          <div className={styles.warning}>
            <ShieldAlert size={19} />
            <div><p>{s.check}</p><p>{s.safety}</p></div>
          </div>
          {g.rates.length > 1 && <strong className={styles.caution}>{s.pick}</strong>}
          {g.rates.map((r, i) => (
            <Treatment key={crop.crop_id + issue.id + i} issue={issue} rate={r} />
          ))}
        </>
      ) : <p className={styles.warning}>{s.missing}</p>}
      <div className={styles.bar}>
        <Link className="textLink" href="/safety">{t.guide1} <ArrowUpRight /></Link>
        {ask && g.rates.length > 0 && (
          <a href={ask} target="_blank" rel="noreferrer" className="textLink">
            <MessageCircle /> {s.ask}
          </a>
        )}
      </div>
    </section>
  )
}
