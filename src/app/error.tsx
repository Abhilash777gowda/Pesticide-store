'use client'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="wrap page stack">
      <h1>Page unavailable</h1>
      <p>We could not load this page. Please check your connection.</p>
      <button className="secondary self-start" onClick={reset}>
        Retry
      </button>
    </section>
  )
}
