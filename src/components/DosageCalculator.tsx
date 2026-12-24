'use client'
import { useState } from 'react'
import { Droplets, MessageCircle } from 'lucide-react'
import { useStore } from './Store'
import { calculate } from '@/lib/tanks'
import { whatsapp } from '@/types/agro'
const format = (n: number) =>
  new Intl.NumberFormat('en-IN', { maximumSignificantDigits: 8 }).format(n)
export function DosageCalculator() {
  const { t, whatsappNumber } = useStore()
  const [product, choose] = useState('')
  const [form, set] = useState({
    area: '1',
    units: 'ac',
    tank: '15',
    rate: '',
    basis: 'ml/ha',
    water: '',
  })
  const field = (name: keyof typeof form) => ({
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      set({ ...form, [name]: e.target.value }),
  })
  const r = calculate(form)
  const areaLabel = form.units === 'gunta' ? t.guntas : form.units === 'ac' ? t.acres : t.hectares
  const message = r
    ? [
        t.askQty,
        product.trim(),
        format(r.total) + ' ' + r.unit,
        form.area + ' ' + areaLabel,
        form.rate + ' ' + form.basis,
        form.water + ' L/ha',
      ].join('\n')
    : ''
  return (
    <div className="wrap page">
      <h1>{t.tankTitle}</h1>
      <p className="my-5 max-w-3xl">
        {t.tankHelp} {t.formNotice}
      </p>
      <div className="split">
        <section className="panel stack">
          <label>
            {t.labelProduct}
            <input value={product} onChange={(e) => choose(e.target.value)} maxLength={120} />
          </label>
          <label>
            {t.area}
            <div className="flex gap-3">
              <input
                aria-label={t.area}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                {...field('area')}
              />
              <select aria-label={t.areaUnit} {...field('units')}>
                <option value="ac">{t.acres}</option>
                <option value="gunta">{t.guntas}</option>
                <option value="ha">{t.hectares}</option>
              </select>
            </div>
            {form.units === 'gunta' && <small>{t.guntaHelp}</small>}
          </label>
          <label>
            {t.tank}
            <select {...field('tank')}>
              {[15, 16, 20, 200].map((n) => (
                <option value={n} key={n}>
                  {n} L
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.waterRate}
            <input
              required
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="L/ha"
              {...field('water')}
            />
          </label>
          <label>
            {t.rate}
            <div className="flex gap-3">
              <input
                aria-label={t.rate}
                required
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                {...field('rate')}
              />
              <select aria-label={t.rateUnit} {...field('basis')}>
                {['ml/ha', 'g/ha', 'ml/L', 'g/L'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </label>
        </section>
        <section className="panel stack result" aria-live="polite">
          <Droplets size={32} />
          <h2>{t.results}</h2>
          {r ? (
            <>
              <div className="row">
                <span>{t.water}</span>
                <strong>{format(r.litres)} L</strong>
              </div>
              <div className="row">
                <span>{t.tanks}</span>
                <strong>{r.tanks}</strong>
              </div>
              {r.whole > 0 && (
                <div className="row">
                  <span>{t.perTank}</span>
                  <strong>
                    {format(r.fullDose)} {r.unit}
                  </strong>
                </div>
              )}
              {r.partial > 0 && (
                <div className="row">
                  <span>
                    {t.partial} · {format(r.partial)} L
                  </span>
                  <strong>
                    {format(r.partialDose)} {r.unit}
                  </strong>
                </div>
              )}
              <div className="row total">
                <span>{t.total}</span>
                <strong>
                  {format(r.total)} {r.unit}
                </strong>
              </div>
              {whatsappNumber ? (
                <a
                  className="btn"
                  href={whatsapp(whatsappNumber, message)}
                  rel="noreferrer"
                  target="_blank"
                >
                  <MessageCircle />
                  {t.askQty}
                </a>
              ) : (
                <p>{t.unavailable}</p>
              )}
            </>
          ) : (
            <p>{form.rate && form.water ? t.invalid : t.enter}</p>
          )}
        </section>
      </div>
    </div>
  )
}
