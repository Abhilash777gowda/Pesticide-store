'use client'
import { ShieldCheck, ExternalLink } from 'lucide-react'
import { colors, ppqs } from '@/types/agro'
import { useStore } from './Store'
import { feedNote, feedWarning, silkSource } from '@/lib/sericulture'
export function Safety() {
  const { t, lang } = useStore()
  return (
    <div className="wrap page stack">
      <h1>{t.safety}</h1>
      <p className="notice">
        <ShieldCheck />
        {t.ban}
      </p>
      <h2>{t.triangles}</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {colors.map((color) => (
          <div key={color} className="panel stack">
            <i className="triangle big" data-color={color} />
            <h3>{t[`color${color}` as const]}</h3>
            <p>{t[color]}</p>
          </div>
        ))}
      </div>
      <div className="split">
        <div className="panel stack">
          <h3>{t.ppe}</h3>
          {[t.gloves, t.eyes, t.clothes, t.mask].map((s) => (
            <label className="tick" key={s}>
              <input type="checkbox" />
              {s}
            </label>
          ))}
        </div>
        <div className="panel stack">
          <h3>{t.mix}</h3>
          <p>{t.rules}</p>
          <h3>{t.phi}</h3>
          <p>{t.wait}</p>
        </div>
      </div>
      <div className="warn">
        <h3>{feedNote[lang]}</h3>
        <p>{feedWarning[lang]}</p>
        <a className="underline" href={silkSource} target="_blank" rel="noreferrer">
          Central Silk Board ↗
        </a>
      </div>
      <a className="textLink" href={ppqs} rel="noreferrer" target="_blank">
        {t.register}
        <ExternalLink />
      </a>
    </div>
  )
}
