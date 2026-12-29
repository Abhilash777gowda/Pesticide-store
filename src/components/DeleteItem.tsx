'use client'

import { useEffect, useRef } from 'react'
import { Trash2 } from 'lucide-react'
import { cropName, type Catalog, type Language } from '@/types/agro'
import type { DeleteTarget } from '@/lib/delete-item'
import copy from '@/locales/delete.json'
import { useStore } from './Store'

function itemName(target: DeleteTarget, lang: Language) {
  if (target.kind === 'crop') return cropName(target.item, lang)
  const p = target.item
  return [p.brand_name, p.active_ingredient, p.pack_size, p.manufacturer, p.cibrc_reg_no]
    .filter(Boolean).join(' · ')
}

export function DeleteButton({ target, disabled, request }: {
  target: DeleteTarget
  disabled: boolean
  request: (target: DeleteTarget) => void
}) {
  const { lang } = useStore()
  const t = copy[lang]
  return (
    <button type="button" disabled={disabled} className="secondary deleteAction"
      aria-label={t[target.kind] + ' · ' + itemName(target, lang)}
      aria-haspopup="dialog" onClick={() => request(target)}>
      <Trash2 size={16} aria-hidden />{t.delete}
    </button>
  )
}

export function DeleteDialog({ catalog, target, busy, stale, error, cancel, confirm }: {
  catalog: Catalog
  target: DeleteTarget
  busy: boolean
  stale: boolean
  error: string
  cancel: () => void
  confirm: () => void
}) {
  const { lang, local } = useStore()
  const t = copy[lang]
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  const crop = target.kind === 'crop' ? target.item : null
  const links = catalog.issue_products.filter(link =>
    crop ? link.crop_id === crop.crop_id : link.product_id === target.item.id)
  return (
    <dialog ref={dialog} className="deleteDialog" aria-labelledby="delete-title"
      aria-describedby="delete-impact" onCancel={event => {
        event.preventDefault()
        if (!busy) cancel()
      }}>
      <section className="stack">
        <h2 id="delete-title"><Trash2 size={21} aria-hidden />{t[target.kind]}</h2>
        <strong>{itemName(target, lang)}</strong>
        <div id="delete-impact" className="stack">
          <p>{local ? t.demo : t.permanent}</p>
          <dl>
            {crop && <div><dt>{t.issueLinks}</dt>
              <dd>{catalog.crop_issues.filter(link => link.crop_id === crop.crop_id).length}</dd>
            </div>}
            <div><dt>{t.uses}</dt><dd>{links.length}</dd></div>
          </dl>
          <p>{crop ? t.cropNote : t.productNote}</p>
        </div>
        {(stale || error) && <p role="alert" className="warn">{stale ? t.changed : error}</p>}
        <div className="deleteActions">
          <button type="button" className="secondary" disabled={busy} onClick={cancel}>{t.cancel}</button>
          <button type="button" className="btn" disabled={busy || stale} onClick={confirm}>
            {busy ? t.busy : t[target.kind]}
          </button>
        </div>
      </section>
    </dialog>
  )
}
