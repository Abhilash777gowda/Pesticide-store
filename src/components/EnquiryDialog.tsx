'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MessageCircle, Send, X } from 'lucide-react'
import { cropName, issueName, packs, restriction, whatsapp } from '@/types/agro'
import { localOrder } from '@/lib/crop-search'
import { fieldGuide } from '@/lib/field-guide'
import {
  type EnquiryStart, enquiryMessage, findTopics, shopProducts, labelFor, referenceLabel,
} from '@/lib/enquiry'
import copy from '@/locales/enquiry.json'
import { useStore } from './Store'
import styles from './Enquiry.module.css'

export default function EnquiryDialog({ start, close }: { start: EnquiryStart; close: () => void }) {
  const { c, lang, shop, whatsappNumber, t, local } = useStore()
  const s = copy[lang]
  const dialog = useRef<HTMLDialogElement>(null)
  const topics = useMemo(() => findTopics(c, start), [c, start])
  const fixed = !!(start.productId || start.reference || (!start.cropId && start.issueId))
  const crops = c.crops.filter(x => !fixed || topics.some(y => y.crop === x)).sort(localOrder)
  const [cropId, pickCrop] = useState(start.cropId || (crops.length === 1 ? crops[0].crop_id : ''))
  const crop = crops.find(x => x.crop_id === cropId)
  const issues = topics.filter(x => x.crop === crop).map(x => x.issue)
  const [issueId, pickIssue] = useState(start.issueId || '')
  const selected = fixed && issues.length === 1 ? issues[0].id : issueId
  const issue = issues.find(x => x.id === selected)
  const [choice, choose] = useState('')
  const [size, setSize] = useState(start.pack || '')
  const [symptoms, describe] = useState('')
  const [custom, typeName] = useState('')
  const stock = crop && issue ? shopProducts(c, { crop_id: cropId, issue_id: issue.id }) : []
  const rates = crop && issue
    ? (fieldGuide(c, crop, issue)?.rates || []).filter(r => !restriction(r.formulation))
    : []
  const rateId = (r: typeof rates[number]) => 'guide:' + JSON.stringify([r.formulation, r.target?.en])
  const preferredRate = rates.findIndex(r =>
    r.formulation === start.reference && (!start.target || r.target?.en === start.target))
  const auto = start.productId ? 'shop:' + start.productId
    : preferredRate >= 0 ? rateId(rates[preferredRate])
    : !local && stock.length === 1 ? 'shop:' + stock[0].id
    : !stock.length && rates.length === 1 ? rateId(rates[0]) : 'help'
  const value = choice || auto
  const product = stock.find(x => value === 'shop:' + x.id)
  const rate = rates.find(r => value === rateId(r))
  const sizes = product ? packs(product) : []
  const pack = sizes.includes(size) ? size : sizes[0]
  const unknown = selected === 'unknown' && !fixed
  const ready = !!(crop && (issue || unknown))
  const message = crop && ready && (product || rate || value === 'help' || value === 'custom')
    ? enquiryMessage({
        lang, shop: shop.shop_name, crop, issue, product, rate, pack,
        custom: value === 'custom' ? custom : undefined, symptoms,
      })
    : ''
  const url = message && whatsapp(whatsappNumber, message)
  const contextProduct = c.products.find(x => x.id === start.productId)
  const contextIssue = c.issues.find(x => x.id === start.issueId)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])

  function resetChoice() {
    choose('')
    setSize(start.pack || '')
    typeName('')
  }
  return (
    <dialog className={styles.dialog} ref={dialog} aria-label={s.title} onCancel={close}
      onClick={e => { if (e.target === dialog.current) close() }} data-enquiry-dialog>
      <div className={styles.head}>
        <MessageCircle size={23} aria-hidden />
        <div>
          <h2>{s.title}</h2>
          <small>{shop.shop_name}</small>
        </div>
        <button type="button" aria-label={t.close} onClick={close}><X size={21} /></button>
      </div>
      <div className={styles.body}>
        {fixed && !ready && <strong>{start.reference
          ? start.reference
          : contextProduct ? labelFor(contextProduct) : contextIssue && issueName(contextIssue, lang)}</strong>}
        <label>{s.crop}
          <select value={cropId} aria-label={s.crop} disabled={fixed && crops.length === 1}
            onChange={e => { pickCrop(e.target.value); pickIssue(''); resetChoice() }}>
            <option value="">{s.chooseCrop}</option>
            {crops.map(x => <option key={x.crop_id} value={x.crop_id}>{cropName(x, lang)}</option>)}
          </select>
        </label>
        <label>{s.issue}
          <select value={selected} aria-label={s.issue} disabled={!crop || (fixed && issues.length === 1)}
            onChange={e => { pickIssue(e.target.value); resetChoice() }}>
            <option value="">{s.chooseIssue}</option>
            {issues.map(x => <option key={x.id} value={x.id}>{issueName(x, lang)}</option>)}
            {!fixed && <option value="unknown">{s.unknown}</option>}
          </select>
        </label>
        {ready && <>
          <label>{s.pesticide}
            <select value={value} aria-label={s.pesticide}
              onChange={e => { choose(e.target.value); setSize('') }}>
              {!!stock.length && <optgroup label={local ? t.solutions : s.stock}>
                {stock.map(p => <option key={p.id} value={'shop:' + p.id}>
                  {labelFor(p)} · {local ? t.verify : p.in_stock ? s.available : s.out}
                </option>)}
              </optgroup>}
              {!!rates.length && <optgroup label={s.examples}>
                {rates.map((r, i) => <option key={i} value={rateId(r)}>
                  {referenceLabel(r)}{r.target ? ' · ' + r.target[lang] : ''}
                </option>)}
              </optgroup>}
              <optgroup label={s.more}>
                <option value="custom">{s.custom}</option>
                <option value="help">{s.noName}</option>
              </optgroup>
            </select>
          </label>
          {value === 'custom' && <label>{s.productHint}
            <input maxLength={120} value={custom} onChange={e => typeName(e.target.value)} required />
            {restriction(custom) && <small role="alert">{t.restricted}</small>}
          </label>}
          {rate && <p className={styles.note}>
            <strong>{referenceLabel(rate)}</strong>
            {rate.target && ' · ' + rate.target[lang]}<br />{s.example}
          </p>}
          {product && <p className={styles.note}>
            <strong>{labelFor(product)}</strong> · {local ? t.verify : product.in_stock ? s.available : s.out}
          </p>}
          {product && !!sizes.length && <label>{s.pack}
            <select value={pack} onChange={e => setSize(e.target.value)}>
              {sizes.map(x => <option key={x}>{x}</option>)}
            </select>
          </label>}
        </>}
        <label>{s.details} {!unknown && <small>({s.optional})</small>}
          <textarea value={symptoms} maxLength={350} rows={2} placeholder={s.hint}
            onChange={e => describe(e.target.value)} required={unknown} />
        </label>
        {message && <details className={styles.preview}>
          <summary>{s.preview}</summary>
          <p>{message}</p>
        </details>}
      </div>
      <div className={styles.foot}>
        {url ? <a className="btn" data-whatsapp-draft href={url} target="_blank" rel="noreferrer">
          <Send size={18} />{s.open}
        </a> : <button className="btn" disabled><Send size={18} />{s.open}</button>}
        <small>{whatsappNumber ? s.explain : t.unavailable}</small>
      </div>
    </dialog>
  )
}
