'use client'
import { useState, type ReactNode } from 'react'
import { Enquire } from './Enquire'
import { PackPhoto } from './PackPhoto'
import { BookOpen, Leaf, Search, ShieldCheck, ShieldAlert } from 'lucide-react'
import { issueName, type Crop, type Issue } from '@/types/agro'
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

function Treatment({ rate: r, issue, crop }: { rate: Rate; issue: Issue; crop: Crop }) {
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
        <small>{r.reference}</small>
      </div>
      <div className={styles.identity}>
        <PackPhoto formulation={r.formulation} example={r.example} />
        <div>
          <p className={styles.target}>{s.for} · {r.target?.[lang] || issueName(issue, lang)}</p>
          <h4>{r.formulation}</h4>
          <p className={styles.disclaimer}>{s.exampleNote}</p>
        </div>
      </div>
      <div className="mb-4">
        <Enquire start={{ cropId: crop.crop_id, issueId: issue.id, reference: r.formulation, target: r.target?.en }} />
      </div>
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
  const { c, lang } = useStore()
  const s = copy[lang]
  const g = fieldGuide(c, crop, issue)
  if (!g) return null
  const method = g.rates[0]
  const restriction = g.limit?.[lang] || (
    crop.crop_id === 'mulberry' ? s.silk :
    !method ? s.missing :
    isSeed(method) ? s.seedRule :
    method.method === 'weed' ? s.weeds :
    method.method === 'drench' || method.method === 'granule' ? s.soilRule :
    issue.type === 'Insect/Pest' ? s.insects : s.fungus
  )
  return (
    <section className={styles.guide} data-field-guide={crop.crop_id}>
      <div className={styles.care}>
        <div data-care="cause">
          <h3><Search size={18} />{s.cause}</h3>
          <p>{g.cause[lang]}</p>
        </div>
        <div data-care="prevention">
          <h3><ShieldCheck size={19} />{s.prevent}</h3>
          <p>{g.prevention[lang]}</p>
        </div>
        <div data-care="control">
          <h3><Leaf size={19} />{s.first}</h3>
          <p>{g.action[lang]}</p>
        </div>
      </div>
      <div data-care="restrictions" className={styles.warning}>
        <ShieldAlert size={19} />
        <div>
          <strong>{g.rates.length ? s.rule : s.noSpray}</strong>
          <p>{restriction}</p>
          {g.rates.length > 0 && <p>{s.help}</p>}
          <details className={styles.label}>
            <summary>{s.label}</summary>
            <p>{s.legal}</p>
            <p>{s.safety}</p>
            <p>{s.timing}</p>
          </details>
        </div>
      </div>
      {g.rates.length > 0 && (
        <>
          <h3><BookOpen size={19} />{s.reference}</h3>
          {g.rates.length > 1 && <strong className={styles.caution}>{s.pick}</strong>}
          {g.rates.map((r, i) => (
            <Treatment key={crop.crop_id + issue.id + i} crop={crop} issue={issue} rate={r} />
          ))}
        </>
      )}
    </section>
  )
}
