'use client'
import { useRef, useState } from 'react'
import {
  ArrowUpRight,
  Bug,
  ChevronRight,
  ChevronLeft,
  Flower2,
  Leaf,
  Maximize2,
  X,
  ImageOff,
} from 'lucide-react'
import { issueName, type Issue } from '@/types/agro'
import { fieldGuide } from '@/lib/field-guide'
import fieldText from '@/locales/field.json'
import { signs } from '@/lib/sericulture'
import { examplePictures, smallPhoto, fieldGuides, type Reference } from '@/lib/references'
import { Photo } from './Photo'
import { useStore } from './Store'

function Credit({ photo }: { photo: Reference }) {
  const { t } = useStore()
  if (!photo.source) return null
  return (
    <p className="credit">
      <a href={photo.source} target="_blank" rel="noreferrer">
        {photo.author}
      </a>{' '}
      ·{' '}
      <a href={photo.terms} target="_blank" rel="noreferrer">
        {photo.license}
      </a>{' '}
      · {t.scaled}
    </p>
  )
}
function Gallery({ pictures }: { pictures: Reference[] }) {
  const { t, lang } = useStore(),
    [index, set] = useState(0),
    [expanded, expand] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const p = pictures[index] || pictures[0]
  const change = (by: number) => set((index + by + pictures.length) % pictures.length)
  const unavailable = (
    <span className="missingPhoto">
      <ImageOff size={26} />
      {t.noPhoto}
    </span>
  )
  return (
    <div className="issueMedia">
      <button
        type="button"
        className={'sample ' + (p.source.includes('doi.org') ? 'diagram' : '')}
        onClick={() => {
          expand(true)
          ref.current?.showModal()
        }}
        aria-label={t.enlarge + ' · ' + p[lang]}
      >
        <Photo
          key={p.url}
          src={smallPhoto(p.url)}
          backup={p.url}
          alt={p[lang]}
          fallback={unavailable}
        />
        <span className="zoom">
          <Maximize2 size={16} />
        </span>
        {pictures.length > 1 && (
          <span className="pictureCount">
            {index + 1} / {pictures.length}
          </span>
        )}
      </button>
      <div className="photoCaption">
        <span>{p[lang]}</span>
        {pictures.length > 1 && (
          <button type="button" aria-label={t.nextPhoto} onClick={() => change(1)}>
            <ChevronRight size={16} />
          </button>
        )}
      </div>
      <dialog
        className="gallery"
        ref={ref}
        aria-label={t.enlarge}
        onClose={() => expand(false)}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') change(1)
          if (e.key === 'ArrowLeft') change(-1)
        }}
      >
        {expanded && (
          <section className="stack">
            <div className="row">
              <h3>{p[lang]}</h3>
              <button type="button" aria-label={t.close} onClick={() => ref.current?.close()}>
                <X />
              </button>
            </div>
            <div className="inspection">
              <Photo
                key={p.url}
                src={p.url}
                backup={smallPhoto(p.url)}
                alt={p[lang]}
                eager
                fallback={unavailable}
              />
            </div>
            {pictures.length > 1 && (
              <div className="photoNav">
                <button aria-label={t.previousPhoto} onClick={() => change(-1)}>
                  <ChevronLeft />
                </button>
                <span>
                  {index + 1} / {pictures.length}
                </span>
                <button aria-label={t.nextPhoto} onClick={() => change(1)}>
                  <ChevronRight />
                </button>
              </div>
            )}
            <Credit photo={p} />
            <p>{t.compare}</p>
          </section>
        )}
      </dialog>
      {p.source && (
        <details className="credits">
          <summary>{t.credits}</summary>
          <Credit photo={p} />
        </details>
      )}
    </div>
  )
}
export function IssueCard({
  issue,
  cropId,
  select,
}: {
  issue: Issue
  cropId: string
  select?: () => void
}) {
  const { t, lang, c } = useStore()
  const crop = c.crops.find((item) => item.crop_id === cropId)
  const row = crop && fieldGuide(crop, issue)
  const Icon = issue.type.includes('Pest') ? Bug : issue.type === 'Fungal' ? Flower2 : Leaf
  const words = signs[issue.id],
    guide = fieldGuides[issue.id]
  const matched = guide && guide.name === issue.name && guide.crop === cropId ? guide : undefined
  const description =
    words && words.en === issue.symptoms ? words[lang] : issue.symptoms || (!row && matched?.[lang])
  const pictures = examplePictures(issue, cropId)
  return (
    <article className={select ? 'panel issue issueSelect' : 'issue issueDetail'}>
      {pictures.length > 0 && (
        <Gallery key={cropId + issue.id + issue.image_url} pictures={pictures} />
      )}
      <div className="issueInfo">
        <span className="type" data-type={issue.type}>
          <Icon size={15} />
          {t[issue.type]}
        </span>
        <h3>{issueName(issue, lang)}</h3>
        {row && !words && (
          <p>
            {!select && <strong className="block text-green-900">{fieldText[lang].signs}</strong>}
            {row.signs[lang]}
          </p>
        )}
        {description && <p>{description}</p>}
        {matched && (select || !row) && (
          <a className="textLink guideLink" href={matched.url} target="_blank" rel="noreferrer">
            {matched.label}
            <ArrowUpRight />
          </a>
        )}
        {select && (
          <button type="button" className="issuePick" onClick={select}>
            {t.s3}
            <ChevronRight size={17} />
          </button>
        )}
      </div>
    </article>
  )
}
