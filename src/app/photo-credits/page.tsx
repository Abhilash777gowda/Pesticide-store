import { catalog } from '@/lib/catalog'
import type { Reference } from '@/lib/references'

export const metadata = { title: 'Photo credits' }

export default async function PhotoCredits() {
  const images: Reference[] = (await catalog()).crop_issues.flatMap(pair => pair.guide?.photos ?? [])
  const unique = new Map(images.map(p => [p.url, p]))
  return (
    <div className="wrap page stack">
      <h1>Photo credits</h1>
      <p>Crop and pest photographs are resized for display. Original work and licensing details are listed here.</p>
      {[...unique.values()].map(p => (
        <article key={p.url} id={p.url} className="panel scroll-mt-24">
          <h3>{p.en}</h3>
          <a className="textLink" href={p.source.startsWith('https://') ? p.source : undefined} rel="noreferrer">{p.author}</a>
          <a className="textLink" href={p.terms.startsWith('https://') ? p.terms : undefined} rel="noreferrer">{p.license}</a>
        </article>
      ))}
    </div>
  )
}
