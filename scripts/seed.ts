import { config } from 'dotenv'
import { writeFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { normalize } from '../src/lib/master'
config({ path: '.env.local' })
async function main() {
  const catalog = normalize()
  for (const [name, rows] of Object.entries(catalog)) console.log(name, rows.length)
  if (process.argv.includes('--dry-run')) return
  if (process.argv.includes('--sql')) {
    const groups = Object.entries(catalog).map(
      ([key, rows]) =>
        JSON.stringify(key) + ': [\n' + rows.map((row) => JSON.stringify(row)).join(',\n') + '\n]',
    )
    const payload = '{\n' + groups.join(',\n') + '\n}'
    if (payload.includes('$catalog$')) throw Error('Invalid catalog delimiter')
    const sql = [
      '-- Generated with npx tsx scripts/seed.ts --sql. Run after schema.sql as project owner.',
      '-- Adds missing catalog records. All new product entries start as private drafts.',
      'select public.seed_catalog($catalog$',
      payload,
      '$catalog$::jsonb);',
      'select (select count(*) from public.crops) as crops,',
      '       (select count(*) from public.issues) as issues,',
      '       (select count(*) from public.crop_issues) as crop_issues,',
      '       (select count(*) from public.products) as products,',
      '       (select count(*) from public.issue_products) as uses,',
      '       (select count(*) from public.shop_settings) as shops;',
      '',
    ].join('\n')
    writeFileSync('supabase/catalog-seed.sql', sql, 'utf8')
    return
  }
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
