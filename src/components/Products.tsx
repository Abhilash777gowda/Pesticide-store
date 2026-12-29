'use client'
import { useState } from 'react'
import Link from 'next/link'
import { cropSearchText, localOrder, searchTerm } from '@/lib/crop-search'
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Package,
  ShoppingBag,
  Timer,
  TriangleAlert,
  FlaskConical,
  ChevronRight,
} from 'lucide-react'
import {
  colors,
  cropName,
  issueName,
  productTypes,
  type Product,
  type Use,
  isCurrent,
  restricted,
  packs,
  cropUrl,
} from '@/types/agro'
import { feedWarning } from '@/lib/sericulture'
import { useEnquiryDefaults, useStore } from './Store'
import { Enquire } from './Enquire'
import enquiry from '@/locales/enquiry.json'
import styles from './Enquiry.module.css'
import { Photo } from './Photo'
import { PackDirectory } from './PackDirectory'
import { fieldGuide } from '@/lib/field-guide'
import { PackPhoto } from './PackPhoto'
import copy from '@/locales/field.json'
import { SearchBox } from './SearchBox'
export function ToxicityBadge({ color }: { color: Product['toxicity_triangle'] }) {
  const { t } = useStore()
  return (
    <span className="badge">
      {color ? (
        <>
          <i className="triangle" data-color={color} />
          {t[color]}
        </>
      ) : (
        t.pending
      )}
    </span>
  )
}
export function PhiBadge({ days }: { days: number | null }) {
  const { t } = useStore()
  return (
    <span className="badge" title={t.phi}>
      <Timer size={15} /> PHI · {days == null ? t.check : days + ' ' + t.days}
    </span>
  )
}
export function ProductCard({
  p,
  use,
  detail = false,
  matchedUses,
  selectedPack,
  onSelectPack,
}: {
  p: Product
  use?: Use
  detail?: boolean
  matchedUses?: Use[]
  selectedPack?: string
  onSelectPack?: (size: string) => void
}) {
  const { c, t, add, local, lang } = useStore()
  const [ownPack, set] = useState('')
  const sizes = packs(p)
  const selection = selectedPack ?? ownPack
  const pack = sizes.includes(selection) ? selection : sizes[0] || ''
  const uses = use ? [use] : matchedUses ?? c.issue_products.filter((x) => x.product_id === p.id)
  const target = use || (uses.length === 1 ? uses[0] : undefined)
  const blocked = restricted(p),
    verified = !local && isCurrent(p)
  const example = !p.image_url && !blocked && !p.brand_name && uses.flatMap(u => {
    const crop = c.crops.find(x => x.crop_id === u.crop_id)
    const issue = c.issues.find(x => x.id === u.issue_id)
    return crop && issue ? fieldGuide(c, crop, issue)?.rates ?? [] : []
  }).find(r => r.formulation === p.active_ingredient)?.example
  const title = p.brand_name || p.active_ingredient
  return (
    <article className="panel product stack">
      <div className="row">
        <span className="cat">
          <FlaskConical size={16} />
          {p.category
            .split(' / ')
            .map((g) =>
              productTypes.find((k) => k === g) ? t[g as (typeof productTypes)[number]] : g,
            )
            .join(' / ')}
        </span>
        <small className={p.in_stock ? 'text-green-700' : 'text-gray-600'}>
          {p.in_stock ? t.stock : local ? t.verify : t.out}
        </small>
      </div>
      {example &&
        <PackPhoto formulation={p.active_ingredient} example={example} />}
      {p.image_url && (
        <Photo
          className={detail ? 'productPhoto largePhoto' : 'productPhoto'}
          src={p.image_url}
          alt={title}
        />
      )}
      {detail ? (
        <h1>{title}</h1>
      ) : (
        <h3>
          <Link prefetch={false} href={'/products/' + p.id}>
            {title}
          </Link>
        </h3>
      )}
      {p.brand_name && <p>{p.active_ingredient}</p>}
      {p.manufacturer && <p>{p.manufacturer}</p>}
      {!detail && !use && uses.length > 0 && (
        <div className={styles.context}>
          {uses.slice(0, 2).map(u => {
            const crop = c.crops.find(a => a.crop_id === u.crop_id)
            const issue = c.issues.find(a => a.id === u.issue_id)
            return crop && issue && (
              <p key={u.crop_id + '/' + u.issue_id}>
                <strong>{cropName(crop, lang)}</strong> · {issueName(issue, lang)}
              </p>
            )
          })}
          {uses.length > 2 && <small>+{uses.length - 2} · {t.uses}</small>}
        </div>
      )}
      {p.description && (
        <p className={detail ? 'catalogCopy' : 'catalogCopy summaryCopy'}>{p.description}</p>
      )}
      {verified && (
        <small className="text-green-800 flex items-center gap-2">
          <ShieldCheck size={17} /> CIBRC · {p.cibrc_reg_no}
        </small>
      )}
      {blocked ? (
        <p className="warn">
          <TriangleAlert size={18} />
          {t.restricted}
        </p>
      ) : (
        target && (
          <p>
            {t.dose} · {verified ? target.dosage || t.check : t.check}
          </p>
        )
      )}
      <div className="flex gap-2 flex-wrap">
        <ToxicityBadge color={p.toxicity_triangle} />
        {target && !blocked && <PhiBadge days={verified ? target.phi_days : null} />}
      </div>
      {!blocked && (
        <div className="row mt-auto">
          <strong>{p.price === null ? t.price : '₹' + p.price.toLocaleString('en-IN')}</strong>
          {sizes.length > 1 ? (
            <select
              aria-label={t.pack}
              className="!w-auto"
              value={pack}
              onChange={(e) => (onSelectPack ?? set)(e.target.value)}
            >
              {sizes.map((size) => (
                <option key={size}>{size}</option>
              ))}
            </select>
          ) : (
            <small>{pack}</small>
          )}
        </div>
      )}
      {!blocked && uses.length > 0 && (
        <Enquire compact start={{
          productId: p.id, pack, cropId: target?.crop_id, issueId: target?.issue_id, pairs: uses,
        }} />
      )}
      {target && !blocked && (local || p.in_stock) && (
        <button className="btn" onClick={() => add(p, target, pack)}>
          <ShoppingBag size={17} />
          {local ? t.ask : t.add}
        </button>
      )}
      {!detail && (
        <Link prefetch={false} className="textLink" href={'/products/' + p.id}>
          {t.more}
          <ArrowRight />
        </Link>
      )}
    </article>
  )
}
export function Products() {
  const { c, t, lang, local } = useStore(),
    [query, set] = useState(''),
    [cat, choose] = useState(''),
    [color, pick] = useState(''),
    [stock, toggle] = useState(false),
    [selectedCrop, pickCrop] = useState(''),
    [selectedIssue, pickIssue] = useState(''),
    [limit, more] = useState(12)
  const q = searchTerm(query)
  const s = enquiry[lang]
  const crops = c.crops.slice().sort(localOrder)
  const cropId = crops.some(x => x.crop_id === selectedCrop) ? selectedCrop : ''
  const linked = new Set(c.crop_issues.filter(x => !cropId || x.crop_id === cropId).map(x => x.issue_id))
  const issues = c.issues.filter(x => linked.has(x.id))
  const issueId = cropId === selectedCrop && linked.has(selectedIssue) ? selectedIssue : ''
  const start = { cropId, issueId }
  useEnquiryDefaults(start)
  const byCrop = new Set(crops.filter(x => cropSearchText(x).includes(q)).map(x => x.crop_id))
  const byIssue = new Set(issues.filter(i =>
    searchTerm([i.name, i.name_kn, i.name_hi].join(' ')).includes(q),
  ).map(i => i.id))
  const links = new Map<string, Use[]>()
  for (const u of c.issue_products) {
    if ((cropId && u.crop_id !== cropId) || (issueId && u.issue_id !== issueId)) continue
    const group = links.get(u.product_id) || []
    group.push(u)
    links.set(u.product_id, group)
  }
  const products = c.products.flatMap(p => {
    if ((stock && !p.in_stock) || (color && p.toxicity_triangle !== color) ||
        (cat && !p.category.split(' / ').includes(cat))) return []
    const named = searchTerm([p.active_ingredient, p.brand_name, p.manufacturer].join(' ')).includes(q)
    const uses = (links.get(p.id) || []).filter(u => named || byCrop.has(u.crop_id) || byIssue.has(u.issue_id))
    if (!uses.length && (cropId || issueId || !named)) return []
    return [{ p, uses }]
  }).sort((a, b) => Number(b.p.in_stock) - Number(a.p.in_stock))
  return (
    <div className="wrap page">
      <h1>{t.catalog}</h1>
      <section className={styles.finder} data-product-finder>
        <h2>{s.find}</h2>
        <div>
          <label>{s.crop}
            <select aria-label={s.crop} value={cropId}
              onChange={e => { pickCrop(e.target.value); pickIssue('') }}>
              <option value="">{s.allCrops}</option>
              {crops.map(x => <option key={x.crop_id} value={x.crop_id}>{cropName(x, lang)}</option>)}
            </select>
          </label>
          <label>{s.issue}
            <select aria-label={s.issue} value={issueId} onChange={e => pickIssue(e.target.value)}>
              <option value="">{s.allIssues}</option>
              {issues.map(x => <option key={x.id} value={x.id}>{issueName(x, lang)}</option>)}
            </select>
          </label>
          <Enquire start={start} />
        </div>
      </section>
      <div className="filters my-6">
        <SearchBox query={query} change={set} placeholder={s.search} />
        <select aria-label={t.category} value={cat} onChange={(e) => choose(e.target.value)}>
          <option value="">{t.category}</option>
          {productTypes.map((s) => (
            <option key={s} value={s}>
              {t[s]}
            </option>
          ))}
        </select>
        <select value={color} aria-label={t.toxicity} onChange={(e) => pick(e.target.value)}>
          <option value="">{t.toxicity}</option>
          {colors.map((s) => (
            <option key={s} value={s}>
              {t[('color' + s) as 'colorRed' | 'colorGreen' | 'colorBlue' | 'colorYellow']} · {t[s]}
            </option>
          ))}
        </select>
        <label className="tick">
          <input type="checkbox" checked={stock} onChange={(e) => toggle(e.target.checked)} />
          {t.stock}
        </label>
      </div>
      {local && <p className="warn mb-5">{t.review}</p>}
      {!c.products.length && !color && !stock ? (
        <p className="notice">{copy[lang].noInventory} {s.empty}</p>
      ) : !products.length ? (
        <div className="empty">
          <Package />
          {copy[lang].shop} · {t.none}
          <button
            className="secondary"
            onClick={() => {
              choose('')
              pickCrop('')
              pickIssue('')
              pick('')
              set('')
              toggle(false)
            }}
          >
            {t.reset}
          </button>
        </div>
      ) : (
        <>
          <h2 className="mb-4">{local ? t.solutions : s.stockList} · {products.length}</h2>
          <div className="tiles">
            {products.slice(0, limit).map(({ p, uses }) => (
              <ProductCard key={p.id} p={p} matchedUses={uses} />
            ))}
          </div>
        </>
      )}
      {products.length > limit && (
        <button className="secondary mx-auto mt-6 flex" onClick={() => more(limit + 12)}>
          {t.show} · {products.length - limit}
        </button>
      )}
      {!stock && !color && <PackDirectory category={cat} query={q} cropId={cropId} issueId={issueId} />}
    </div>
  )
}
export function ProductDetail({ id }: { id: string }) {
  const { c, lang, t, local, add } = useStore(),
    [pack, choose] = useState('')
  const p = c.products.find((x) => x.id === id)
  const links = c.issue_products.filter((x) => x.product_id === id)
  useEnquiryDefaults(p && !restricted(p) && links.length ? { productId: p.id, pack } : {})
  if (!p) return <div className="empty">{t.empty}</div>
  return (
    <div className="wrap page">
      <Link className="textLink mb-6" href="/products">
        <ArrowLeft />
        {t.products}
      </Link>
      {local && <p className="warn mb-5">{t.review}</p>}
      <div className="split">
        <ProductCard p={p} detail selectedPack={pack} onSelectPack={choose} />
        <div className="stack">
          <h2>{t.uses}</h2>
          {links.map((u) => {
            const crop = c.crops.find((a) => a.crop_id === u.crop_id)!,
              issue = c.issues.find((a) => a.id === u.issue_id)!
            return (
              <section className="stack panel" key={u.crop_id + u.issue_id}>
                <Link className="textLink" href={cropUrl(u.crop_id)}>
                  {cropName(crop, lang)}
                  <ChevronRight />
                </Link>
                <h3>{issueName(issue, lang)}</h3>
                {crop.crop_id === 'mulberry' && <p className="warn">{feedWarning[lang]}</p>}
                {!restricted(p) && (
                  <>
                    <p>
                      {t.dose} · {local ? t.check : u.dosage || t.check}
                    </p>
                    <PhiBadge days={local ? null : u.phi_days} />
                    {links.length > 1 && (
                      <Enquire compact start={{ productId: p.id, pack, cropId: u.crop_id, issueId: u.issue_id }} />
                    )}
                    {links.length > 1 && (local || p.in_stock) && (
                      <button
                        className="secondary"
                        onClick={() => add(p, u, pack || packs(p)[0] || '')}
                      >
                        {local ? t.ask : t.add}
                      </button>
                    )}
                  </>
                )}
              </section>
            )
          })}
          {!links.length && <p>{t.empty}</p>}
          <h3>{t.notice}</h3>
          <p>{t.safe}</p>
          <p>{copy[lang].legal}</p>
          <p>{copy[lang].timing}</p>
        </div>
      </div>
    </div>
  )
}
