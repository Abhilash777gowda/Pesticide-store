'use client'
import { MessageCircle, Store } from 'lucide-react'
import type { EnquiryStart } from '@/lib/enquiry'
import copy from '@/locales/enquiry.json'
import { useStore } from './Store'
import styles from './Enquiry.module.css'

export function Enquire({ start, compact = false }: { start: EnquiryStart; compact?: boolean }) {
  const { enquire, lang, whatsappNumber } = useStore()
  if (!whatsappNumber) return null
  return (
    <button type="button" className={compact ? styles.compact : styles.ask}
      data-enquire aria-haspopup="dialog" onClick={() => enquire(start)}>
      <MessageCircle size={compact ? 16 : 18} aria-hidden />
      {compact ? copy[lang].short : copy[lang].ask}
    </button>
  )
}

export function ShopPrompt({ start, text }: { start: EnquiryStart; text: string }) {
  const { lang, shop } = useStore()
  return (
    <aside className={styles.prompt}>
      <div className={styles.icon}><Store size={21} aria-hidden /></div>
      <div className={styles.copy}>
        <strong>{shop.shop_name}</strong>
        <p>{text || copy[lang].empty}</p>
      </div>
      <Enquire start={start} />
    </aside>
  )
}
