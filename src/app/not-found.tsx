import Link from 'next/link'
export default function NotFound() {
  return (
    <div className="wrap page">
      <h1>Page unavailable</h1>
      <Link className="btn mt-6" href="/">
        Crop Doctor
      </Link>
    </div>
  )
}
