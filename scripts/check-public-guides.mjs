// Read-only smoke check for this storefront. Do not contact it from forks or local runs.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

if (
  process.env.GITHUB_REPOSITORY?.toLowerCase() === 'abhilash777gowda/pesticide-store' &&
  process.env.GITHUB_EVENT_NAME === 'push' && process.env.GITHUB_REF === 'refs/heads/main'
) {
  const origin = 'https://pesticide-store.vercel.app'
  async function get(path) {
    const r = await fetch(origin + path, { signal: AbortSignal.timeout(15000), redirect: 'error' })
    if (!r.ok) throw new Error(path + ' returned HTTP ' + r.status)
    return r
  }

  const packs = JSON.parse(await readFile('src/data/pack-examples.json', 'utf8'))
  const expected = Object.values(packs).map(p => p.id)
  const html = await (await get('/products')).text()
  assert.ok(html.includes('data-pack-directory'), 'Production pack directory')
  const ids = new Set([...html.matchAll(/data-pack="([a-z0-9-]+)"/g)].map(m => m[1]))
  console.log('Published pack examples', ids.size, '/', expected.length)
  const missing = expected.filter(id => !ids.has(id))
  if (missing.length) console.log('Unavailable pack images', missing)
  const tasks = [...ids]
  async function verifyFile() {
    while (tasks.length) {
      const id = tasks.shift()
      const response = await get('/pack-examples/' + id + '.webp')
      assert.match(response.headers.get('content-type') || '', /image\/webp/)
      const bytes = Buffer.from(await response.arrayBuffer())
      assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', id)
    }
  }
  await Promise.all([verifyFile(), verifyFile(), verifyFile()])
  console.log('Verified public WebP files', ids.size)
  for (const crop of ['paddy-rice', 'chilli', 'mulberry', 'stored-grains']) {
    const page = await (await get('/crops/' + crop)).text()
    for (const name of ['cause', 'prevention', 'control', 'restrictions'])
      assert.ok(page.includes('data-care="' + name + '"'), crop + ' missing ' + name)
    console.log('Public crop guide confirmed', crop)
  }
  assert.deepEqual(missing, [])
}
