// Optional pre-deployment step. Only curated reference URLs are read, never customer data.
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as pause } from 'node:timers/promises'
import directory from '../src/data/issue-photos.json'
import cache from '../src/data/issue-cache.json'
import { thumbnail } from '../src/lib/references'

const folder = 'public/reference'
const previous: Record<string, string> = cache
const maxBytes = 4 * 1024 * 1024

async function download(url: string) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    headers: {
      'User-Agent':
        'KrishiCare/1.0 (crop photo library, manual cache; https://commons.wikimedia.org/)',
    },
  })
  if (!response.ok || !response.body) throw Error('HTTP ' + response.status)
  if (Number(response.headers.get('content-length')) > maxBytes) throw Error('Image exceeds 4 MiB')
  const reader = response.body.getReader()
  const pieces: Uint8Array[] = []
  let bytes = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.byteLength
    if (bytes > maxBytes) {
      await reader.cancel()
      throw Error('Image exceeds 4 MiB')
    }
    pieces.push(value)
  }
  const buf = Buffer.concat(pieces)
  const ext =
    buf.subarray(0, 3).toString('hex') === 'ffd8ff'
      ? 'jpg'
      : buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
        ? 'png'
        : buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP'
          ? 'webp'
          : null
  if (!ext) throw Error('Unsupported image response')
  return { buf, ext }
}
async function main() {
  const urls = [
    ...new Set(Object.values(directory).flatMap((group) => group.items.map((item) => item.url))),
  ]
  const index: Record<string, string> = {}
  await mkdir(folder, { recursive: true })
  const refresh = process.argv.includes('--refresh')
  for (const url of urls) {
    const local = previous[url]
    if (local && existsSync('public' + local)) {
      index[url] = local
      if (!refresh) continue
    }
    try {
      const thumb = thumbnail(url)
      let image
      try {
        image = await download(thumb)
      } catch (err) {
        if (thumb === url || !(err instanceof Error && /^HTTP (400|404)$/.test(err.message)))
          throw err
        image = await download(url)
      }
      const hash = createHash('sha256').update(image.buf).digest('hex').slice(0, 24)
      const name = '/reference/' + hash + '.' + image.ext
      await writeFile('public' + name, image.buf)
      index[url] = name
    } catch (err) {
      console.warn('Keeping fallback for', url, err instanceof Error ? err.message : err)
    }
    await pause(500)
  }
  await writeFile('src/data/issue-cache.json', JSON.stringify(index, null, 2) + '\n')
  console.log(
    Object.keys(index).length +
      ' of ' +
      urls.length +
      ' reference photos stored. Other photos still load online.',
  )
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
