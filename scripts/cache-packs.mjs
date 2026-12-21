// Curated examples only. No customer-supplied URLs and no credentials.
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const manifest = JSON.parse(await readFile('scripts/pack-sources.json', 'utf8'))
const directory = 'public/pack-examples'
await mkdir(directory, { recursive: true })
const old = JSON.parse(await readFile('src/data/pack-cache.json', 'utf8'))
const cache = {}
const MAX_BYTES = 6 * 1024 * 1024
async function optimize(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(8500),
    redirect: 'error',
    headers: { Accept: 'image/webp,image/png,image/jpeg' },
  })
  if (!response.ok || !response.body) throw new Error('HTTP ' + response.status)
  const chunks = []
  let total = 0
  for await (const chunk of response.body) {
    total += chunk.length
    if (total > MAX_BYTES) throw new Error('Large image')
    chunks.push(chunk)
  }
  const image = sharp(Buffer.concat(chunks), { limitInputPixels: 28000000 })
  const meta = await image.metadata()
  if (!['jpeg', 'png', 'webp', 'heif'].includes(meta.format) || Math.max(meta.width, meta.height) < 145)
    throw new Error('Unexpected image format or dimensions')
  return image.rotate().resize(480, 480, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85 }).toBuffer()
}

const queue = Object.entries(manifest)
async function worker() {
  while (queue.length) {
    const [id, sources] = queue.shift()
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Invalid pack id')
    const prior = old[id]
    if (prior?.path === '/pack-examples/' + id + '.webp') {
      try {
        await access('public' + prior.path)
        cache[id] = prior
        if (process.argv.includes('--reuse')) continue
      } catch { /* Rebuild a missing thumbnail. */ }
    }
    for (const { image, page } of sources) {
      if (!image.startsWith('https://')) throw new Error('HTTPS required')
      try {
        const bytes = await optimize(image)
        const path = '/pack-examples/' + id + '.webp'
        await writeFile('public' + path, bytes)
        cache[id] = { path, credit: new URL(page).hostname.replace(/^www\./, '') }
        console.log('Pack image', id, cache[id].credit, bytes.length)
        break
      } catch (e) {
        console.warn('Pack source unavailable', id, e.message)
      }
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker))
const count = Object.keys(cache).length
console.log('Pack images optimized', count, '/', Object.keys(manifest).length)
await writeFile('src/data/pack-cache.json', JSON.stringify(cache, null, 2) + '\n')
