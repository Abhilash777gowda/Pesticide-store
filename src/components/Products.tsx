'use client'
import { useState } from 'react'
import Link from 'next/link'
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
import { useStore } from './Store'
import { Photo } from './Photo'
import { PackDirectory } from './PackDirectory'
import { PackPhoto, exampleFor } from './PackPhoto'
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
}: {
  p: Product
  use?: Use
  detail?: boolean
}) {
  const { c, t, add, local } = useStore()
  const [pack, set] = useState(packs(p)[0] || '')
  const uses = c.issue_products.filter((x) => x.product_id === p.id)
  const target = use || (uses.length === 1 ? uses[0] : undefined)
  const blocked = restricted(p),
    verified = !local && isCurrent(p)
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
      {!p.image_url && !blocked && !p.brand_name && exampleFor(p.active_ingredient) &&
        <PackPhoto formulation={p.active_ingredient} />}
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
          {packs(p).length > 1 ? (
            <select
              aria-label={t.pack}
              className="!w-auto"
              value={pack}
              onChange={(e) => set(e.target.value)}
            >
              {packs(p).map((size) => (
                <option key={size}>{size}</option>
              ))}
            </select>
          ) : (
            <small>{pack}</small>
          )}
        </div>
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
    [limit, more] = useState(12)
  const q = query.trim().toLowerCase()
  const crops = c.crops.filter((x) =>
    [x.name_en, x.name_hi, x.name_kn, x.crop_id].join(' ').toLowerCase().includes(q),
  )
  const ids = new Set(
    c.issue_products
      .filter((x) => crops.some((c) => c.crop_id === x.crop_id))
      .map((x) => x.product_id),
  )
  const products = c.products.filter(
    (p) =>
      (!stock || p.in_stock) &&
      (!color || p.toxicity_triangle === color) &&
      (!cat || p.category.split(' / ').includes(cat)) &&
      (ids.has(p.id) ||
        [p.active_ingredient, p.brand_name, p.manufacturer].join(' ').toLowerCase().includes(q)),
  )
  return (
    <div className="wrap page">
      <h1>{t.catalog}</h1>
      <div className="filters my-6">
        <SearchBox query={query} change={set} placeholder={t.search} />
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
      {!c.products.length && !color && !stock && !q && !cat ? (
        <p className="notice">{copy[lang].noInventory}</p>
      ) : !products.length ? (
        <div className="empty">
          <Package />
          {copy[lang].shop} · {t.none}
          <button
            className="secondary"
            onClick={() => {
              choose('')
              pick('')
              set('')
              toggle(false)
            }}
          >
            {t.reset}
          </button>
        </div>
      ) : (
        <div className="tiles">
          {products.slice(0, limit).map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      )}
      {products.length > limit && (
        <button className="secondary mx-auto mt-6 flex" onClick={() => more(limit + 12)}>
          {t.show} · {products.length - limit}
        </button>
      )}
      {!stock && !color && <PackDirectory category={cat} query={q} />}
    </div>
  )
}
export function ProductDetail({ id }: { id: string }) {
  const { c, lang, t, local, add } = useStore(),
    [pack, choose] = useState('')
  const p = c.products.find((x) => x.id === id)
  if (!p) return <div className="empty">{t.empty}</div>
  const links = c.issue_products.filter((x) => x.product_id === p.id)
  return (
    <div className="wrap page">
      <Link className="textLink mb-6" href="/products">
        <ArrowLeft />
        {t.products}
      </Link>
      {local && <p className="warn mb-5">{t.review}</p>}
      <div className="split">
        <ProductCard p={p} detail />
        <div className="stack">
          <h2>{t.uses}</h2>
          {links.length > 1 && packs(p).length > 1 && (
            <label>
              {t.pack}
              <select onChange={(e) => choose(e.target.value)}>
                {packs(p).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          )}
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
