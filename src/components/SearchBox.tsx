import { Search } from 'lucide-react'
export function SearchBox({
  query,
  change,
  placeholder,
}: {
  query: string
  change: (s: string) => void
  placeholder: string
}) {
  return (
    <label className="search">
      <Search size={19} />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={query}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  )
}
