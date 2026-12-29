'use client'
import { ArrowLeft, Clock, Copy, Download, Leaf, MapPin, Navigation, Phone, ShieldCheck, Wheat } from 'lucide-react'
import Link from 'next/link'
import { useStore } from './Store'
import { ContactEmail } from './ContactEmail'
import { contactNumbers, kannadaName, printedShop, shopLocation } from '@/lib/shop'
import copy from '@/locales/shop.json'
import styles from './ShopPage.module.css'

export function ShopPage() {
  const { lang, shop, t, notify } = useStore()
  const s = copy[lang]
  const { address, display, url, hours } = shopLocation(shop, lang)
  const phones = contactNumbers(shop)
  const bilingual = shop.shop_name === printedShop.shop_name
  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(address)
      notify(s.copied)
    } catch {
      notify(s.manual, true)
    }
  }

  return (
    <div className={'wrap ' + styles.main}>
      <Link href="/" className="textLink"><ArrowLeft size={17} />{t.doctor}</Link>
      <div className={styles.layout}>
        <div className={styles.sign}>
          <img width="132" height="132" src="/hf-traders.webp" alt="" />
          <div>
            <h1 lang={bilingual ? 'kn' : undefined}>{bilingual ? kannadaName : shop.shop_name}</h1>
            {bilingual && <p lang="en">{shop.shop_name}</p>}
            {shop.owner_name && <span>{s.owner} · <b>{shop.owner_name}</b></span>}
          </div>
        </div>
        <section className={styles.visit} aria-labelledby="shop-address">
          <h2 id="shop-address"><MapPin size={22} />{s.address}</h2>
          <address>{display || t.missing}</address>
          {display !== address && <p lang="en">{address}</p>}
          {hours && <div className={styles.hours}><Clock size={17} />{hours}</div>}
          <ContactEmail email={shop.contact_email} className={styles.email} />
          <div className={styles.buttons}>
            {url && <a href={url} className="btn" rel="noreferrer" target="_blank" data-directions>
              <Navigation size={18} />{s.open}
            </a>}
            {address && <button className="secondary" type="button" title={s.copy}
              aria-label={s.copy} onClick={copyAddress}><Copy size={18} /></button>}
          </div>
          <div className={styles.scan}>
            <img src="/shop-address.svg" width="222" height="222" alt={s.qr} />
            <strong>{s.scan}</strong>
            <a download="Shree-Hariyaladhamma-Traders-QR.svg" href="/shop-address.svg">
              <Download size={16} />{s.save}
            </a>
          </div>
        </section>
        <section className={styles.services}>
          <div className={styles.field}>
            <h2>{s.drone}</h2>
            <p>{s.spray}</p>
          </div>
          <h2>{s.supplies}</h2>
          <ul>
            <li><Leaf /><h3>{s.fert}</h3><p>{s.fertItems}</p></li>
            <li><ShieldCheck /><h3>{s.protect}</h3><p>{s.protectItems}</p></li>
            <li><Wheat /><h3>{s.seed}</h3><p>{s.seedItems}</p></li>
          </ul>
        </section>
        {phones.length > 0 && (
          <div className={styles.call}>
            <span>{s.call}</span>
            {phones.map(number => (
              <a href={'tel:+' + number} key={number}>
                <Phone size={17} />{number.slice(2, 7)} {number.slice(7)}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
