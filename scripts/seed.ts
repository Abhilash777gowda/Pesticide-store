import { config } from 'dotenv'
import { createClient } from '@supabase/supabase-js'
import { normalize } from '../src/lib/master'
config({ path: '.env.local' })
async function main() {
  const catalog = normalize()
  for (const [name, rows] of Object.entries(catalog)) console.log(name, rows.length)
  if (process.argv.includes('--dry-run')) return
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key)
    throw Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local')
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await db.rpc('seed_catalog', { payload: catalog })
  if (error) throw error
  console.log('Imported new rows. Existing inventory, reviews and inquiries were preserved.')
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
