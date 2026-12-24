'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { z } from 'zod'
import { Minus, Plus, X, Trash2, ShoppingBag, MessageCircle, Copy } from 'lucide-react'
import { useStore } from './Store'
import {
  matches,
  restricted,
  whatsapp,
  packs,
  isCurrent,
  cropName,
  issueName,
  type Inquiry,
} from '@/types/agro'
const farmer = z.object({
  name: z.string().trim().min(2).max(80),
  village: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  consent: z.literal('on'),
})
export function PickupDrawer() {
  const { items, open, update, t, c, lang, local, whatsappNumber, notify, shop } = useStore()
  const drawer = useRef<HTMLDialogElement>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  useEffect(() => {
    const el = drawer.current!
    el.showModal()
    return () => el.close()
  }, [])
  const lines = items.map((row) => {
    const p = c.products.find((a) => a.id === row.product_id),
      crop = c.crops.find((x) => x.crop_id === row.crop_id),
      issue = c.issues.find((x) => x.id === row.issue_id)
    const valid =
      p &&
      crop &&
      issue &&
      !restricted(p) &&
      !p.is_banned &&
      (local || (isCurrent(p) && p.in_stock)) &&
      (packs(p).length ? packs(p).includes(row.pack) : !row.pack) &&
      c.issue_products.some((u) => matches(u, row) && u.product_id === p.id)
    return { row, p, crop, issue, valid }
  })
  const change = (index: number, delta: number) =>
    update(
      items
        .map((x, i) => (i === index ? { ...x, quantity: Math.min(99, x.quantity + delta) } : x))
        .filter((x) => x.quantity > 0),
    )
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const result = farmer.safeParse(Object.fromEntries(new FormData(e.currentTarget)))
    if (!result.success || lines.some((l) => !l.valid)) {
      setError(t.invalid)
      return
    }
    const { name, village, phone } = result.data
    const inquiries: Inquiry[] = lines.map(({ p, crop, issue, row }) => ({
      crop_name: crop!.name_en,
      issue_name: issue!.name,
      product_name: [p!.brand_name, p!.active_ingredient].filter(Boolean).join(' / '),
      quantity: row.quantity,
      farmer_name: name,
      farmer_phone: phone,
      notes: [village, row.pack, 'WhatsApp request started'].filter(Boolean).join(' · '),
    }))
    const message = [
      shop.shop_name,
      local ? t.inquiry : t.reserve,
      ...inquiries.map((i, n) =>
        [
          cropName(lines[n].crop!, lang) + ' — ' + issueName(lines[n].issue!, lang),
          i.product_name,
          i.quantity + ' × ' + (items[n].pack || t.verify),
        ].join('\n'),
      ),
      name + ' · ' + village + ' · ' + phone,
    ].join('\n\n')
    setBusy(true)
    try {
      const url = whatsapp(whatsappNumber, message)
      if (!url) {
        await navigator.clipboard.writeText(message)
        setError(t.copied)
        return
      }
      if (!local) {
        const { database } = await import('@/lib/db')
        const { error } = await database(true).from('inquiries').insert(inquiries)
        if (error) throw error
      }
      window.location.assign(url)
    } catch {
      setError(t.failed)
    } finally {
      setBusy(false)
    }
  }
  return (
    <dialog
      className="drawer"
      ref={drawer}
      aria-label={t.pickup}
      onCancel={() => open(false)}
      onClick={(e) => {
        if (e.target === drawer.current) open(false)
      }}
    >
      <section>
        <div className="row">
          <h2>{t.pickup}</h2>
          <button aria-label={t.close} onClick={() => open(false)}>
            <X />
          </button>
        </div>
        {!lines.length ? (
          <div className="empty">
            <ShoppingBag />
            {t.emptyList}
          </div>
        ) : (
          <form className="stack" onSubmit={submit}>
            {local && <p className="warn">{t.review}</p>}
            {lines.map(({ p, crop, issue, row, valid }, i) => (
              <div className="line" key={i}>
                <strong>{p?.brand_name || p?.active_ingredient || row.product_id}</strong>
                <p>
                  {crop && cropName(crop, lang)} · {issue && issueName(issue, lang)}
                </p>
                {!valid && (
                  <p className="warn">
                    {t.remove} · {t.out}
                  </p>
                )}
                <div className="row">
                  <small>{row.pack || t.verify}</small>
                  <div className="qty">
                    <button
                      type="button"
                      aria-label="−"
                      disabled={row.quantity === 1}
                      onClick={() => change(i, -1)}
                    >
                      <Minus />
                    </button>
                    {row.quantity}
                    <button type="button" aria-label="+" onClick={() => change(i, 1)}>
                      <Plus />
                    </button>
                    <button type="button" aria-label={t.remove} onClick={() => change(i, -99)}>
                      <Trash2 />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <label>
              {t.farmer}
              <input name="name" autoComplete="name" minLength={2} maxLength={80} required />
            </label>
            <label>
              {t.village}
              <input name="village" minLength={2} maxLength={100} required />
            </label>
            <label>
              {t.phone}
              <input name="phone" type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" required />
            </label>
            <label className="tick">
              <input required name="consent" type="checkbox" />
              {t.consent}
            </label>
            {!whatsappNumber && <p>{t.unavailable}</p>}
            {error && (
              <p role="alert" className="warn">
                {error}
              </p>
            )}
            <button disabled={busy || lines.some((l) => !l.valid)} className="btn">
              {whatsappNumber ? (
                <>
                  <MessageCircle size={20} />
                  {local ? t.enquire : t.reserve}
                </>
              ) : (
                <>
                  <Copy size={19} />
                  {t.copy}
                </>
              )}
            </button>
          </form>
        )}
      </section>
    </dialog>
  )
}
