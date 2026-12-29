'use client'
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useMemo,
  type ReactNode,
} from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import type { EnquiryStart } from '@/lib/enquiry'
import enquiryText from '@/locales/enquiry.json'
import { usePathname } from 'next/navigation'
import {
  MessageCircle,
  ShoppingBag,
  Globe2,
  ChevronDown,
  Menu,
  X,
  MapPin,
  ChevronRight,
  Phone,
  Clock,
  ShieldCheck,
  UserRoundCog,
  CheckCircle2,
  TriangleAlert,
} from 'lucide-react'
import { z } from 'zod'
import en from '@/locales/en.json'
import kn from '@/locales/kn.json'
import hi from '@/locales/hi.json'
import {
  type Catalog,
  type Language,
  type Pickup,
  type Product,
  type Pair,
  type Shop,
  visibleCatalog,
  restricted,
  isCurrent,
  packs,
  phoneDigits,
} from '@/types/agro'
import { useCatalogSync } from './useCatalogSync'
import { PickupDrawer } from './PickupDrawer'
import { ContactEmail } from './ContactEmail'
import { kannadaName, printedShop, shopLocation } from '@/lib/shop'
import shopText from '@/locales/shop.json'
const EnquiryDialog = dynamic(() => import('./EnquiryDialog'), { ssr: false })
type Context = {
  enquire: (start?: EnquiryStart) => void
  enquiryDefaults: { current: EnquiryStart }
  lang: Language
  t: typeof en
  setLang: (l: Language) => void
  c: Catalog
  local: boolean
  shop: Shop
  whatsappNumber: string
  canDemo: boolean
  saveLocal: (d: Catalog) => void
  notify: (s: string, error?: boolean) => void
  items: Pickup[]
  update: (next: Pickup[]) => void
  open: (state: boolean) => void
  add: (product: Product, pair: Pair, pack: string) => void
}
const ctx = createContext<Context | null>(null)
export function useStore() {
  const store = useContext(ctx)
  if (!store) throw Error('Missing Store')
  return store
}
// The header uses the same crop and issue as the page that the farmer is viewing.
export function useEnquiryDefaults(start: EnquiryStart) {
  const { enquiryDefaults } = useStore()
  useEffect(() => {
    enquiryDefaults.current = start
    return () => { enquiryDefaults.current = {} }
  }, [enquiryDefaults, start])
}
const savedItems = z
  .array(
    z.object({
      product_id: z.string(),
      crop_id: z.string(),
      issue_id: z.string(),
      pack: z.string(),
      quantity: z.number().int().min(1).max(99),
    }),
  )
  .max(25)
const options = { kn: 'ಕನ್ನಡ', en: 'English', hi: 'हिन्दी' }
export function Store({
  initial,
  local,
  children,
}: {
  initial: Catalog
  local: boolean
  children: ReactNode
}) {
  useCatalogSync(local ? undefined : initial.revision)
  const [draft, startEnquiry] = useState<EnquiryStart>()
  const enquiryDefaults = useRef<EnquiryStart>({})
  const [lang, setLanguage] = useState<Language>('kn'),
    [items, setItems] = useState<Pickup[]>([]),
    [opened, open] = useState(false),
    [toast, show] = useState({ msg: '', error: false }),
    [edits, setEdits] = useState<Catalog>(),
    [canDemo, enable] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const notify = (msg: string, error = false) => {
    clearTimeout(timer.current)
    show({ msg, error })
    timer.current = setTimeout(() => show({ msg: '', error: false }), 3800)
  }
  const t = { en, kn, hi }[lang]
  const [expiry, tick] = useState(0)
  const c = useMemo(() => visibleCatalog(edits || initial, local), [edits, initial, local, expiry])
  useEffect(() => {
    if (local || !c.products.length) return
    const ends = Math.min(...c.products.map(p => Date.parse(p.verified_at!) + 90 * 86400000))
    const timeout = setTimeout(() => tick(x => x + 1), Math.min(2147483647, Math.max(1, ends - Date.now())))
    return () => clearTimeout(timeout)
  }, [c, local])
  const shop = c.shop_settings[0],
    whatsappNumber = phoneDigits(
      shop.whatsapp_number || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '',
    )
  const key = 'pickup-v1-' + (local ? 'local' : process.env.NEXT_PUBLIC_SUPABASE_URL)
  const setLang = (l: Language) => {
    setLanguage(l)
    document.documentElement.lang = l
    try {
      localStorage.setItem('language', l)
    } catch {}
  }
  useEffect(() => {
    const demo =
      local &&
      process.env.NEXT_PUBLIC_DEMO_ADMIN !== 'false' &&
      ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
    enable(demo)
    try {
      const l = localStorage.getItem('language')
      if (l === 'kn' || l === 'hi' || l === 'en') setLang(l)
      const data = savedItems.safeParse(JSON.parse(localStorage.getItem(key) || '[]'))
      if (data.success) setItems(data.data)
      if (demo) {
        const saved = localStorage.getItem('preview-v1')
        if (saved) {
          const previous = JSON.parse(saved) as Catalog
          if (!localStorage.getItem('contact-defaults-v2')) {
            const settings = previous.shop_settings[0]
            settings.owner_name ||= initial.shop_settings[0].owner_name
            settings.whatsapp_number ||= initial.shop_settings[0].whatsapp_number
            localStorage.setItem('preview-v1', JSON.stringify(previous))
            localStorage.setItem('contact-defaults-v2', '1')
          }
          // Preview data saved by older versions did not include guides.
          previous.crop_issues = previous.crop_issues.map(pair => ({
            ...pair, guide: pair.guide ?? initial.crop_issues.find(p =>
              p.crop_id === pair.crop_id && p.issue_id === pair.issue_id)?.guide,
          }))
          setEdits(previous)
        }
      }
    } catch {}
  }, [key, local, initial])
  const saveLocal = (d: Catalog) => {
    if (!canDemo) return
    localStorage.setItem('preview-v1', JSON.stringify(d))
    localStorage.setItem('contact-defaults-v2', '1')
    setEdits(d)
  }
  const update = (next: Pickup[]) => {
    setItems(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      notify('Storage unavailable', true)
    }
  }
  const add = (p: Product, pair: Pair, pack: string) => {
    if (
      restricted(p) ||
      p.is_banned ||
      (!local && (!isCurrent(p) || !p.in_stock)) ||
      (packs(p).length && !packs(p).includes(pack))
    )
      return
    const row = {
      product_id: p.id,
      crop_id: pair.crop_id,
      issue_id: pair.issue_id,
      pack,
      quantity: 1,
    }
    const i = items.findIndex(
      (x) =>
        x.product_id === p.id &&
        x.crop_id === row.crop_id &&
        x.issue_id === row.issue_id &&
        x.pack === pack,
    )
    if (i < 0 && items.length >= 25) {
      open(true)
      return
    }
    update(
      i < 0
        ? [...items, row]
        : items.map((x, j) => (i === j ? { ...x, quantity: Math.min(x.quantity + 1, 99) } : x)),
    )
    notify(t.added)
    open(true)
  }
  return (
    <ctx.Provider
      value={{
        t,
        c,
        shop,
        local,
        canDemo,
        lang,
        setLang,
        notify,
        items,
        open,
        update,
        add,
        saveLocal,
        whatsappNumber,
        enquiryDefaults,
        enquire: (start) => startEnquiry(start || enquiryDefaults.current),
      }}
    >
      <Navbar />
      <main data-catalog-revision={c.revision}>{children}</main>
      <Footer />
      {opened && <PickupDrawer />}
      {draft && <EnquiryDialog start={draft} close={() => startEnquiry(undefined)} />}
      {toast.msg && (
        <div className={'toast ' + (toast.error ? 'bad' : '')} role="status">
          {toast.error ? <TriangleAlert /> : <CheckCircle2 />}
          {toast.msg}
        </div>
      )}
    </ctx.Provider>
  )
}
export function Brand() {
  const { shop, lang } = useStore()
  const bilingual = lang === 'kn' && shop.shop_name === printedShop.shop_name
  return (
    <Link className="brand" href="/">
      <img alt="" width="62" height="62" src="/hf-traders.webp" />
      <span>
        {shop.shop_name === 'KrishiCare' ? (
          <>
            Krishi<em>Care</em>
          </>
        ) : bilingual ? (
          <>
            <b className="kannadaBrand">{kannadaName}</b>
            <small lang="en">{shop.shop_name}</small>
          </>
        ) : (
          shop.shop_name
        )}
      </span>
    </Link>
  )
}
export function LanguageToggle() {
  const { lang, setLang, t } = useStore()
  return (
    <label className="lang">
      <Globe2 size={18} />
      <span>{options[lang]}</span>
      <ChevronDown size={14} />
      <select
        aria-label={t.language}
        value={lang}
        onChange={(e) => setLang(e.target.value as Language)}
      >
        {Object.entries(options).map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Navbar() {
  const { t, lang, items, open, shop, whatsappNumber, enquire } = useStore(),
    [menu, toggle] = useState(false),
    path = usePathname()
  const isLocalAddress = !shop.address || /krishnarajpet|ಕೆ\.?\s*ಆರ್\.?\s*ಪೇಟೆ|k\.?\s*r\.?\s*pet\b/i.test(shop.address)
  const links = [
    ['/', t.doctor],
    ['/crops', t.crops],
    ['/products', t.products],
    ['/calculator', t.calc],
    ['/safety', t.safety],
  ]
  useEffect(() => toggle(false), [path])
  return (
    <header>
      <div className="shopBar">
        <div className="wrap shopTools">
          <Link className="shopLocation" href="/shop" prefetch={false} title={shop.address || undefined}
            aria-label={shopText[lang].menu + ' · ' + (isLocalAddress ? t.place : shop.address)}>
            <MapPin size={15} aria-hidden />
            {isLocalAddress ? (
              <>
                <span>
                  {t.place}
                  <span className="district">, {t.district}</span>
                </span>
                <span className="state">{t.state}</span>
              </>
            ) : (
              <span className="otherAddress">{shop.address}</span>
            )}
            <ChevronRight size={14} aria-hidden />
          </Link>
          <LanguageToggle />
          <Link
            className="shopAdmin"
            href="/admin"
            prefetch={false}
            title={t.owner}
            aria-current={path === '/admin' ? 'page' : undefined}
            onClick={() => toggle(false)}
          >
            <UserRoundCog size={17} aria-hidden />
            <span lang="en">Shop Admin</span>
            {lang !== 'en' && <span className="adminLocal">{t.owner}</span>}
          </Link>
        </div>
      </div>
      <div className="wrap nav">
        <Brand />
        <nav className={menu ? 'expanded' : ''}>
          {links.map(([url, title]) => (
            <Link
              key={url}
              onClick={() => toggle(false)}
              href={url}
              aria-current={path === url || path.startsWith(url + '/') ? 'page' : undefined}
            >
              {title}
            </Link>
          ))}
        </nav>
        <div className="actions">
          {whatsappNumber && (
            <button
              type="button" className="chatShop" aria-haspopup="dialog"
              onClick={() => { toggle(false); enquire() }}
              title={enquiryText[lang].phone + ' · ' + shop.owner_name}
              aria-label={enquiryText[lang].phone}
            >
              <MessageCircle size={20} />
            </button>
          )}
          {!whatsappNumber && shop.phone && (
            <a className="call" aria-label={shop.phone} href={'tel:' + shop.phone}>
              <Phone size={18} />
            </a>
          )}
          <button
            className="btn pickup"
            aria-label={t.pickup}
            onClick={() => {
              toggle(false)
              open(true)
            }}
          >
            <ShoppingBag size={18} />
            <span>{t.pickup}</span>
            <b>{items.reduce((n, i) => n + i.quantity, 0)}</b>
          </button>
          <button
            className="hamb"
            aria-label={t.menu}
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
export function Footer() {
  const { shop: s, t, lang, whatsappNumber } = useStore()
  const location = shopLocation(s, lang)
  const labels = shopText[lang]
  return (
    <footer>
      <div className="wrap">
        <div className="foot">
          <div>
            <Brand />
            <p>{s.owner_name}</p>
            {whatsappNumber && (
              <a
                className="footChat"
                href={'https://wa.me/' + whatsappNumber}
                rel="noreferrer"
                target="_blank"
              >
                <MessageCircle /> WhatsApp · +91 {whatsappNumber.slice(2, 7)}{' '}
                {whatsappNumber.slice(7)}
              </a>
            )}
            <ContactEmail email={s.contact_email} className="mt-2 text-green-100" />
            <p>
              {t.license} · {s.license_number || t.missing}
            </p>
            <p>GSTIN · {s.gstin || t.missing}</p>
          </div>
          <div>
            <p>
              <MapPin />
              {location.display || t.missing}
            </p>
            <p>
              <Clock />
              {location.hours || t.missing}
            </p>
            {s.phone && (
              <a href={'tel:' + s.phone}>
                <Phone />
                {s.phone}
              </a>
            )}{' '}
            {location.url && (
              <a href={location.url} rel="noreferrer" target="_blank">
                <MapPin />{labels.open}
              </a>
            )}
          </div>
          <div>
            <Link href="/shop" className="footerAddress" prefetch={false}>
              <img src="/shop-address.svg" alt={labels.qr} width="111" height="111" loading="lazy" />
              <span>{labels.scan}<small>{labels.shop} →</small></span>
            </Link>
            <Link href="/safety">
              <ShieldCheck />
              CIBRC · {t.safety}
            </Link>
            <p>{t.safe}</p>
          </div>
        </div>
        <div className="emergency">
          <span>
            {t.poison} <a href="tel:1800116117">1800 116 117</a>
          </span>
          <Link href="/admin" className="adminFooter" prefetch={false}>
            <UserRoundCog size={17} aria-hidden />
            {t.owner}
          </Link>
        </div>
      </div>
    </footer>
  )
}
