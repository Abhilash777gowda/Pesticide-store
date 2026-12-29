'use client'
import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Check,
  Wheat,
  ShieldCheck,
  Timer,
  MessageCircle,
  LayoutGrid,
  Sprout,
  ArrowUpRight,
} from 'lucide-react'
import {
  type Crop,
  type Issue,
  cropName,
  cropUrl,
  issueName,
  categories,
  restricted,
} from '@/types/agro'
import { cropSearchText, localOrder, searchTerm } from '@/lib/crop-search'
import { feedNote, feedWarning } from '@/lib/sericulture'
import { useEnquiryDefaults, useStore } from './Store'
import { Enquire, ShopPrompt } from './Enquire'
import enquiry from '@/locales/enquiry.json'
import { FieldGuide } from './FieldGuide'
import { ShopStrip } from './ShopStrip'
import fieldText from '@/locales/field.json'
import { IssueCard } from './IssueCard'
import { Photo } from './Photo'
import { SearchBox } from './SearchBox'
import { ProductCard } from './Products'
export function CropCard({
  crop,
  select,
  index,
}: {
  crop: Crop
  select?: () => void
  index: number
}) {
  const { c, lang, t } = useStore()
  const count = c.crop_issues.filter((x) => x.crop_id === crop.crop_id).length
  const name = cropName(crop, lang)
  const secondName = lang === 'kn' ? crop.name_en : crop.name_kn
  const content = (
    <>
      <div className="photo">
        {crop.image_url ? (
          <Photo
            alt={name}
            eager={index < 6}
            src={crop.image_url}
            fallback={<Sprout size={40} />}
          />
        ) : (
          <Sprout size={40} />
        )}
      </div>
      <div className="cropText">
        <div>
          <strong title={name}>{name}</strong>
          {secondName && secondName !== name && (
            <small className="cropAlias" lang={lang === 'kn' ? 'en' : 'kn'} title={secondName}>
              {secondName}
            </small>
          )}
          <span>
            {count} {count === 1 ? t.issue : t.issues}
          </span>
        </div>
        <ChevronRight size={19} />
      </div>
    </>
  )
  return select ? (
    <button className="crop" onClick={select}>
      {content}
    </button>
  ) : (
    <Link prefetch={false} className="crop" href={cropUrl(crop.crop_id)}>
      {content}
    </Link>
  )
}
export function CropList({ select }: { select?: (c: Crop) => void }) {
  const { c, t } = useStore(),
    [query, set] = useState(''),
    [category, pick] = useState('All')
  const q = searchTerm(query)
  const crops = c.crops.filter(
    (x) =>
      (category === 'All' || x.category === category) &&
      (cropSearchText(x).includes(q) || searchTerm(x.category + ' ' + t[x.category]).includes(q)),
  ).sort(localOrder)
  return (
    <div>
      <div className="searchRow">
        <h2>{select ? t.choose : t.crops}</h2>
        <SearchBox query={query} change={set} placeholder={t.find} />
      </div>
      <div className="chips">
        {(['All', ...categories] as const).map((cat) => (
          <button key={cat} aria-pressed={category === cat} onClick={() => pick(cat)}>
            {cat === 'All' && <LayoutGrid size={15} />}
            {t[cat]}
          </button>
        ))}
      </div>
      <div className="cropGrid">
        {crops.map((crop, index) => (
          <CropCard
            key={crop.crop_id}
            crop={crop}
            index={index}
            select={select ? () => select(crop) : undefined}
          />
        ))}
      </div>
      {!crops.length && (
        <div className="empty">
          {t.none}
          <button
            className="secondary"
            onClick={() => {
              pick('All')
              set('')
            }}
          >
            {t.reset}
          </button>
        </div>
      )}
    </div>
  )
}
function Silk() {
  const { lang } = useStore()
  return (
    <aside className="warn my-5">
      <strong>{feedNote[lang]}</strong>
      <p>{feedWarning[lang]}</p>
    </aside>
  )
}
function Solutions({ crop, issue }: { crop: Crop; issue: Issue }) {
  const { c, lang, local, t } = useStore()
  const start = { cropId: crop.crop_id, issueId: issue.id }
  const products = c.issue_products.flatMap(use => {
    if (use.crop_id !== crop.crop_id || use.issue_id !== issue.id) return []
    const p = c.products.find(x => x.id === use.product_id)
    return p ? [{ p, use }] : []
  }).sort((a, b) => Number(b.p.in_stock) - Number(a.p.in_stock))
  if (!products.length) return <ShopPrompt start={start} text={enquiry[lang].none} />
  return (
    <div className="mb-6">
      <div className="row flex-wrap mb-4 mt-4">
        <h2>{local ? t.solutions : fieldText[lang].shop}</h2>
        {products.some(({ p }) => !restricted(p)) && <Enquire start={start} />}
      </div>
      {local && crop.crop_id !== 'mulberry' && <p className="warn mb-4">{t.review}</p>}
      <div className="tiles">
        {products.map(({ p, use }) => (
          <ProductCard key={p.id} p={p} use={use} />
        ))}
      </div>
    </div>
  )
}
export function CropDetail({ id }: { id: string }) {
  const { c, t, lang, local } = useStore()
  useEnquiryDefaults({ cropId: id })
  const crop = c.crops.find((a) => a.crop_id === id)
  if (!crop) return <div className="empty">{t.none}</div>
  const issues = c.crop_issues
    .filter((x) => x.crop_id === id)
    .map((x) => c.issues.find((i) => i.id === x.issue_id)!)
  return (
    <div className="wrap page">
      <Link href="/crops" className="textLink">
        <ArrowLeft />
        {t.crops}
      </Link>
      <div className="detailHead">
        {crop.image_url && <Photo src={crop.image_url} alt={cropName(crop, lang)} eager />}
        <div>
          <small>{t[crop.category]}</small>
          <h1>{cropName(crop, lang)}</h1>
        </div>
      </div>
      {crop.description && <p className="catalogCopy mb-5">{crop.description}</p>}
      {id === 'mulberry' ? <Silk /> : <p className="notice">{local ? t.review : t.safe}</p>}
      {!issues.length && <p>{t.empty}</p>}
      {issues.map((issue) => (
        <section key={issue.id} id={issue.id} className="groupSection scroll-mt-24">
          <IssueCard issue={issue} cropId={id} />
          <Solutions crop={crop} issue={issue} />
          <FieldGuide crop={crop} issue={issue} />
        </section>
      ))}
    </div>
  )
}
export function Doctor() {
  const { c, t, lang } = useStore(),
    [cropId, pick] = useState(''),
    [issueId, set] = useState('')
  const crop = c.crops.find((x) => x.crop_id === cropId),
    issue = c.crop_issues.some(p => p.crop_id === cropId && p.issue_id === issueId)
      ? c.issues.find(x => x.id === issueId) : undefined
  const issues = c.crop_issues
    .filter((x) => x.crop_id === cropId)
    .map((x) => c.issues.find((i) => i.id === x.issue_id)!)
  useEnquiryDefaults({ cropId: crop?.crop_id, issueId: issue?.id })
  const step = crop ? (issue ? 2 : 1) : 0
  function go(n: number) {
    if (n === 0) pick('')
    if (n < 2) set('')
    window.scrollTo({ top: 0 })
  }
  return (
    <div className="wrap home">
      <section className="hero">
        <div className="scenery" />
        <div className="heroCopy">
          <div className="eyebrow">
            <Wheat size={18} aria-hidden />
            {t.tag}
          </div>
          <h1>{t.doctor}</h1>
          <p>{t.intro}</p>
          <ol className="steps">
            {[t.s1, t.s2, t.s3].map((label, i) => (
              <li key={i} className={step >= i ? 'on' : ''}>
                <button
                  disabled={i >= step}
                  aria-current={i === step ? 'step' : undefined}
                  onClick={() => go(i)}
                >
                  <b>{step > i ? <Check size={16} /> : i + 1}</b>
                  {label}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </section>
      {!crop && <ShopStrip />}
      {!crop ? (
        <CropList
          select={(x) => {
            pick(x.crop_id)
            go(1)
          }}
        />
      ) : (
        <section>
          <div className="row selection">
            <div>
              {crop.image_url && <Photo src={crop.image_url} alt={cropName(crop, lang)} eager />}
              <strong>{cropName(crop, lang)}</strong>
              <Link className="textLink" href={cropUrl(cropId)} aria-label={t.more}>
                <ArrowUpRight />
              </Link>
            </div>
            <button onClick={() => go(0)} className="textLink">
              {t.change}
            </button>
          </div>
          {crop.description && <p className="catalogCopy mt-4">{crop.description}</p>}
          {cropId === 'mulberry' && <Silk />}
          {!issue ? (
            <>
              <h2 className="mt-5 mb-2">{t.problem}</h2>
              <p className="mb-5">{t.compare}</p>
              <div className="mb-5"><Enquire start={{ cropId }} /></div>
              <div className="tiles">
                {issues.map((i) => (
                  <IssueCard
                    cropId={cropId}
                    key={i.id}
                    issue={i}
                    select={() => {
                      set(i.id)
                      go(2)
                    }}
                  />
                ))}
              </div>
              {!issues.length && <p>{t.empty}</p>}
            </>
          ) : (
            <>
              <button className="textLink my-4" onClick={() => go(1)}>
                <ArrowLeft />
                {t.back} · {issueName(issue, lang)}
              </button>
              <IssueCard issue={issue} cropId={cropId} />
              <Solutions crop={crop} issue={issue} />
              <FieldGuide crop={crop} issue={issue} />
            </>
          )}
        </section>
      )}
      <div className="trust">
        <Link href="/safety">
          <ShieldCheck />
          {t.guide1}
        </Link>
        <Link href="/calculator">
          <Timer />
          {t.guide2}
        </Link>
        <Link href="/products">
          <MessageCircle />
          {t.guide3}
          <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  )
}
