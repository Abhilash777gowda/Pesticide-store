'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { database } from '@/lib/db'

// Listen only to a revision counter. The server always re-reads the catalog as
// an anonymous customer, even in a browser with a signed-in owner session.
export function useCatalogSync(revision?: number) {
  const router = useRouter()
  useEffect(() => {
    if (revision === undefined) return
    const db = database()
    let disposed = false
    let checking = false
    let latest = revision
    let refresh: ReturnType<typeof setTimeout> | undefined
    let requestedAt = 0

    function changed(next: number) {
      if (disposed || !Number.isSafeInteger(next)) return
      latest = Math.max(latest, next)
      if (latest === revision || document.hidden || refresh) return
      // One product save can touch multiple tables in the same transaction.
      if (Date.now() - requestedAt < 3000) return
      refresh = setTimeout(() => {
        refresh = undefined
        if (disposed || document.hidden) return
        requestedAt = Date.now()
        router.refresh()
      }, 180)
    }

    async function check() {
      if (disposed || document.hidden || checking || !navigator.onLine) return
      checking = true
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 10000)
      try {
        const { data } = await db.from('catalog_revision').select('revision')
          .eq('id', 1).abortSignal(controller.signal).single()
        if (data) changed(data.revision)
      } catch {
        // Keep the last successful snapshot while offline. Retry on resume or next tick.
      } finally {
        clearTimeout(timeout)
        checking = false
      }
    }

    const channel = db.channel('shop-catalog-' + revision)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'catalog_revision' },
        payload => changed(payload.new.revision))
      .subscribe(status => {
        // Covers changes between server render and subscription, and reconnect gaps.
        if (status === 'SUBSCRIBED') void check()
      })
    const timer = setInterval(check, 20000)
    window.addEventListener('focus', check)
    window.addEventListener('online', check)
    window.addEventListener('pageshow', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      disposed = true
      clearTimeout(refresh)
      clearInterval(timer)
      window.removeEventListener('focus', check)
      window.removeEventListener('online', check)
      window.removeEventListener('pageshow', check)
      document.removeEventListener('visibilitychange', check)
      void db.removeChannel(channel)
    }
  }, [revision, router])
}
