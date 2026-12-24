'use client'
import { useState, useEffect, useRef, type ReactNode } from 'react'
import { ImagePlus, ImageOff, UploadCloud, Trash2 } from 'lucide-react'
import { readLocalPhoto, validatePhoto } from '@/lib/photos'
export function Photo({
  src,
  alt,
  fallback,
  className = '',
  eager = false,
  backup,
}: {
  src: string
  alt: string
  fallback?: ReactNode
  className?: string
  eager?: boolean
  backup?: string
}) {
  const [local, setLocal] = useState<{ id: string; url: string }>()
  const [fail, failed] = useState<string[]>([])
  const offline = src.startsWith('local-photo:')
  useEffect(() => {
    if (!offline) return
    let url = '',
      disposed = false
    readLocalPhoto(src)
      .then((blob) => {
        if (disposed) return
        url = URL.createObjectURL(blob)
        setLocal({ id: src, url })
      })
      .catch(() => {
        if (!disposed) failed((x) => [...x, src])
      })
    return () => {
      disposed = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [offline, src])
  const primary = offline ? (local?.id === src ? local.url : '') : src
  const url = fail.includes(primary) || fail.includes(src) ? backup : primary
  if (!url || fail.includes(url))
    return (
      <>
        {fallback ?? (
          <span className="missingPhoto" title={alt}>
            <ImageOff size={25} />
          </span>
        )}
      </>
    )
  return (
    <img
      src={url}
      alt={alt}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      decoding="async"
      onError={() => failed((x) => [...x, url])}
    />
  )
}
export function PhotoField({
  translate,
  initial = '',
  kind,
  local,
}: {
  translate: (text: string) => string
  initial?: string
  kind: string
  local: boolean
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [path, setPath] = useState(initial),
    [file, setFile] = useState<File>(),
    [preview, setPreview] = useState(''),
    [error, setError] = useState('')
  useEffect(() => {
    if (!file) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  function clear() {
    setFile(undefined)
    setPath('')
    setError('')
    if (fileRef.current) fileRef.current.value = ''
  }
  const stored = path.startsWith('local-photo:') || path.startsWith('/crops/')
  const url = file ? preview : stored || /^https:\/\/[^/\s]+\/.+/i.test(path) ? path : ''
  return (
    <fieldset className="photoField">
      <legend>
        {kind === 'crop'
          ? translate('Crop photo')
          : kind === 'product'
            ? translate('Product photo')
            : translate('Disease or pest photo')}
      </legend>
      <div className="photoUpload">
        <div className="photoWell">
          {url ? <Photo key={url} src={url} alt={translate('Photo preview')} eager /> : <ImagePlus size={30} />}
        </div>
        <div className="uploadOptions">
          <div className="flex gap-2 flex-wrap items-center">
            <label className="secondary uploadButton">
              <UploadCloud size={17} />
              {url ? translate('Replace photo') : translate('Choose photo')}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                ref={fileRef}
                name="file"
                onChange={(e) => {
                  const chosen = e.target.files?.[0]
                  if (!chosen) {
                    setFile(undefined)
                    return
                  }
                  try {
                    validatePhoto(chosen)
                    setFile(chosen)
                    setError('')
                  } catch (err) {
                    setFile(undefined)
                    e.target.value = ''
                    setError((err as Error).message)
                  }
                }}
              />
            </label>
            {url && (
              <button className="discard" type="button" onClick={clear}>
                <Trash2 size={15} />
                {translate('Remove')}
              </button>
            )}
          </div>
          <p>{file?.name || translate('JPG, PNG or WebP · up to 12 MB')}</p>
          <small>
            {local
              ? translate('Saved on this device in demo mode.')
              : translate('Optimized before upload to shop storage.')}
          </small>
        </div>
      </div>
      <input type="hidden" name="image_url" value={path} />
      <label className="urlLabel">
        {translate('Or paste a photo link')}
        <input
          type="url"
          placeholder="https://…"
          value={stored || file ? '' : path}
          onChange={(e) => {
            const v = e.target.value
            clear()
            setPath(v.trim())
          }}
          pattern="https://.+"
        />
      </label>
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
    </fieldset>
  )
}
