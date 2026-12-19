export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="wrap page animate-pulse">
      <div className="h-36 rounded-2xl bg-green-100" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        {Array.from({ length: 8 }, (_, i) => (
          <div className="h-44 bg-gray-100 rounded-xl" key={i} />
        ))}
      </div>
    </div>
  )
}
