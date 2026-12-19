'use client'
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <h1>Catalog temporarily unavailable</h1>
        <p>Please check your connection or contact the shop.</p>
        <button onClick={reset}>Try again</button>
      </body>
    </html>
  )
}
