// Preview photos live outside the localStorage catalog so image size does not consume its quota.
function photoLibrary() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('krishicare-images', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('photos')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export async function storeLocalPhoto(file: Blob) {
  const id = 'local-photo:' + crypto.randomUUID()
  const db = await photoLibrary()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('photos', 'readwrite')
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error)
      transaction.objectStore('photos').add(file, id)
    })
    return id
  } finally {
    db.close()
  }
}
export async function readLocalPhoto(key: string) {
  const db = await photoLibrary()
  try {
    return await new Promise<Blob>((resolve, reject) => {
      const request = db.transaction('photos').objectStore('photos').get(key)
      request.onsuccess = () =>
        request.result ? resolve(request.result) : reject(Error('Missing photo'))
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}
export function validatePhoto(file: File) {
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size > 12 * 1024 * 1024 ||
    !file.size
  )
    throw Error('Select a JPG, PNG or WebP image up to 12 MB.')
}
export async function preparePhoto(file: File) {
  validatePhoto(file)
  const photo = await createImageBitmap(file).catch(() => {
    throw Error('This image could not be opened. Try another photo.')
  })
  try {
    const ratio = Math.min(1, 1200 / Math.max(photo.width, photo.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(photo.width * ratio))
    canvas.height = Math.max(1, Math.round(photo.height * ratio))
    const context = canvas.getContext('2d')
    if (!context) throw Error('Image processing unavailable. Use an HTTPS photo link.')
    context.drawImage(photo, 0, 0, canvas.width, canvas.height)
    const scaled = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(Error('Image could not be saved.'))),
        'image/webp',
        0.86,
      ),
    )
    if (scaled.size > 2097152) throw Error('Please choose a smaller image.')
    return scaled
  } finally {
    photo.close()
  }
}
