'use client'
import Link from 'next/link'
import { ArrowUpRight, QrCode, Store } from 'lucide-react'
import copy from '@/locales/shop.json'
import { useStore } from './Store'

export function ShopStrip() {
  const { lang } = useStore()
  const s = copy[lang]
  return (
    <Link className="shopStrip" href="/shop" prefetch={false}>
      <Store size={21} aria-hidden />
      <span>{s.products}</span>
      <strong><QrCode size={19} aria-hidden />{s.menu}<ArrowUpRight size={16} aria-hidden /></strong>
    </Link>
  )
}
