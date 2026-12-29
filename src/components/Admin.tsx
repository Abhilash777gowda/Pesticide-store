'use client'
import { useEffect, useState, type FormEvent } from 'react'
import { adminCopy } from '@/lib/admin-copy'
import { cropSearchText, searchTerm } from '@/lib/crop-search'
import { cropName, issueName } from '@/types/agro'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { Plus, Pencil, LogOut, Lock } from 'lucide-react'
import { database, readCatalog } from '@/lib/db'
import { errorMessage, saveEditor, quickSave, type Editor } from '@/lib/admin'
import { isCurrent, type Catalog, type Product, type Inquiry } from '@/types/agro'
import { useStore } from './Store'
import { references, smallPhoto } from '@/lib/references'
import { Photo } from './Photo'
import { EditForm, Fields, rapid } from './Editor'
import { DeleteButton, DeleteDialog } from './DeleteItem'
import { deleteItem, type DeleteTarget } from '@/lib/delete-item'
import deleteCopy from '@/locales/delete.json'
function AdminIssuePhoto({ issue, c }: { issue: Catalog['issues'][number]; c: Catalog }) {
  const ref = c.crop_issues
    .filter((row) => row.issue_id === issue.id)
    .flatMap((u) => references(c, issue, u.crop_id))[0]
  const url = issue.image_url || ref?.url
  return url ? (
    <Photo src={issue.image_url || smallPhoto(url)} backup={url} alt={issue.name} />
  ) : null
}
const panels = ['Overview', 'Inventory', 'Crops', 'Issues', 'Inquiries', 'Shop settings']
export function Admin() {
  const { local, canDemo, saveLocal, notify, c, t, lang } = useStore(),
    label = adminCopy(lang),
    router = useRouter()
  const [data, show] = useState<Catalog>(),
    [inquiries, list] = useState<Inquiry[]>([]),
    [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [panel, tab] = useState(0),
    [editor, edit] = useState<Editor>(),
    [query, search] = useState(''),
    [stock, filter] = useState('All')
  const [deleting, requestDelete] = useState<DeleteTarget>()
  const removal = deleteCopy[lang]
  const [typing, setTyping] = useState(false)
  const stale = !local && !!data && (c.revision ?? 0) > (data.revision ?? 0)
  // Hold the editing snapshot steady. A product form maps checkboxes by row index.
  useEffect(() => {
    if (!stale || busy || editor || deleting || typing) return
    let active = true
    readCatalog(database()).then(next => {
      if (active) show(next)
    }).catch(err => {
      if (active) warn(errorMessage(err))
    })
    return () => { active = false }
  }, [stale, busy, editor, deleting, typing, c.revision])
  useEffect(() => {
    if (local) return
    const db = database()
    let signedOut = false
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        show(undefined)
        list([])
        edit(undefined)
        setTyping(false)
        requestDelete(undefined)
        signedOut = true
      } else if (event === 'SIGNED_IN') signedOut = false
    })
    db.auth.getSession().then(async ({ data: { session } }) => {
      if (session && !signedOut) await login()
    })
    return () => subscription.unsubscribe()
    // The dashboard checks the session once on mount and clears private state on sign out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local])
  async function login(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault()
    warn('')
    wait(true)
    try {
      if (local) {
        if (canDemo) show(JSON.parse(localStorage.getItem('preview-v1') || 'null') || c)
        return
      }
      const db = database()
      if (e) {
        const credentials = z
          .object({ email: z.string().trim().email(), password: z.string().min(1) })
          .parse(Object.fromEntries(new FormData(e.currentTarget)))
        const { error } = await db.auth.signInWithPassword(credentials)
        if (error) throw error
      }
      const { data: admin, error } = await db.rpc('is_shop_admin')
      if (error || !admin) {
        await db.auth.signOut()
        throw Error('This account does not have shop access.')
      }
      const [catalog, requests] = await Promise.all([
        readCatalog(db),
        db.from('inquiries').select('*').order('created_at', { ascending: false }).limit(100),
      ])
      if (requests.error) throw requests.error
      show(catalog)
      list(requests.data as Inquiry[])
    } catch (e) {
      warn(errorMessage(e))
    } finally {
      wait(false)
    }
  }
  async function commit(save: () => Promise<Catalog | undefined>, draft = false, deleted?: string) {
    if (busy) return
    wait(true)
    warn('')
    try {
      const updated = await save()
      if (updated && local) {
        saveLocal(updated)
        show(updated)
        notify(deleted || label('Changes saved'))
      } else {
        // The write has committed. A dropped connection during the readback
        // must not prompt a second insert with a new product ID.
        if (updated) show(current => current ? updated : undefined)
        router.refresh()
        notify(deleted || label(draft ? 'Saved to Supabase as a private draft' : 'Saved to Supabase'))
        try {
          const next = await readCatalog(database())
          show(current => current ? next : undefined)
        } catch {
          warn(deleted ? removal.readFailed : label('Saved. Reconnect to load the changes.'))
        }
      }
      setTyping(false)
      edit(undefined)
      requestDelete(undefined)
    } catch (err) {
      warn(errorMessage(err))
    } finally {
      wait(false)
    }
  }
  if (!data)
    return (
      <div className="wrap page">
        <form onSubmit={login} className="panel stack max-w-md mx-auto">
          <Lock className="text-forest" />
          <h1>{t.owner}</h1>
          {local ? (
            <p>
              {canDemo
                ? 'Preview mode. Changes stay in this browser and cannot publish products.'
                : 'Connect Supabase to enable owner access.'}
            </p>
          ) : (
            <>
              <label>
                {t.email}
                <input name="email" required type="email" autoComplete="username" />
              </label>
              <label>
                {t.password}
                <input name="password" required type="password" autoComplete="current-password" />
              </label>
            </>
          )}
          {error && <p className="warn">{error}</p>}
          <button disabled={busy || (local && !canDemo)} className="btn">
            {local ? 'Open demo dashboard' : t.login}
          </button>
        </form>
      </div>
    )
  const askDelete = (target: DeleteTarget) => {
    warn('')
    requestDelete(target)
  }
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    const target = editor || { kind: 'shop' as const, item: data.shop_settings[0] }
    commit(() => saveEditor(local, data, target, fields),
      target.kind === 'product' && !fields.has('reviewed'))
  }
  function change(p: Product, change: FormData | boolean) {
    const draft = !isCurrent(p) || (typeof change !== 'boolean' &&
      (['brand_name','pack_size','cibrc_reg_no','manufacturer'] as const)
        .some(key => String(change.get(key) ?? '').trim() !== p[key]))
    commit(() => quickSave(local, data!, p, change), draft)
  }
  const contains = (v: string) => v.toLowerCase().includes(query.trim().toLowerCase())
  const filtered = data.products.filter(
    (p) =>
      contains(
        [p.active_ingredient, p.manufacturer, p.brand_name, p.category, p.cibrc_reg_no].join(' '),
      ) &&
      (stock === 'All' ||
        (stock === 'In stock' && p.in_stock) ||
        (stock === 'Out of stock' && !p.in_stock) ||
        (stock === 'Draft' && !isCurrent(p))),
  )
  const active =
    editor || (panel === 5 ? { kind: 'shop' as const, item: data.shop_settings[0] } : undefined)
  return (
    <div className="wrap page stack admin">
      <div className="row">
        <h1>{t.owner}</h1>
        <button
          className="secondary"
          onClick={async () => {
            if (!local) await database().auth.signOut()
            show(undefined)
            list([])
            tab(0)
            edit(undefined)
          }}
        >
          <LogOut size={16} />
          {label('Sign out')}
        </button>
      </div>
      {local && (
        <p className="notice">
          Local preview · Edits stay in this browser. Registration checks and live reservations are
          disabled.
        </p>
      )}
      {!local && (
        <p className="text-sm text-green-900" role="status">
          {label(stale && (typing || editor)
            ? 'New data available. Finish editing to refresh.'
            : 'Supabase · Saved changes sync automatically. Only published products appear in the shop.')}
        </p>
      )}
      <div className="chips">
        {panels.map((s, i) => (
          <button
            key={s}
            aria-pressed={panel === i}
            onClick={() => {
              tab(i)
              setTyping(false)
              search('')
              filter('All')
              warn('')
              edit(undefined)
            }}
          >
            {label(s)}
          </button>
        ))}
      </div>
      {!active && !deleting && error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
      {panel === 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            data.crops.length,
            data.issues.length,
            data.products.length,
            data.products.filter((p) => !p.in_stock).length,
          ].map((n, i) => (
            <div className="panel" key={i}>
              <p>{label(['Total crops', 'Diseases & issues', 'Products', 'Out of stock'][i])}</p>
              <strong className="text-3xl">{n}</strong>
            </div>
          ))}
        </div>
      )}
      {panel === 0 && (
        <section className="quickCreate">
          <button
            onClick={() => {
              tab(2)
              edit({ kind: 'crop' })
            }}
          >
            <Plus />
            {label('Add crop')}
          </button>
          <button
            onClick={() => {
              tab(3)
              edit({ kind: 'issue' })
            }}
          >
            <Plus />
            {label('Add issue')}
          </button>
          <button
            onClick={() => {
              tab(1)
              edit({ kind: 'product' })
            }}
          >
            <Plus />
            {label('Add product')}
          </button>
        </section>
      )}
      {(panel === 4 || panel === 0) && (
        <section className="panel stack">
          <div className="row">
            <h2>{label('Recent WhatsApp inquiries')}</h2>
            {!local && (
              <button className="secondary" disabled={busy} onClick={() => login()}>
                {label('Refresh')}
              </button>
            )}
          </div>
          {!inquiries.length ? (
            <p>{label('No inquiries yet.')}</p>
          ) : (
            inquiries.slice(0, panel === 0 ? 5 : 100).map((r) => (
              <div className="line" key={r.id}>
                <strong>
                  {r.farmer_name} · {r.farmer_phone}
                </strong>
                <p>
                  {r.crop_name} · {r.issue_name} · {r.quantity} × {r.product_name}
                </p>
                <small>
                  {r.notes} ·{' '}
                  {new Date(r.created_at!).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </small>
              </div>
            ))
          )}
        </section>
      )}
      {panel >= 1 && panel <= 3 && (
        <div className="filters">
          <input
            type="search"
            className="!w-auto flex-1"
            placeholder={label('Search…')}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {panel === 1 && (
            <select
              aria-label={label('Inventory status')}
              value={stock}
              onChange={(e) => filter(e.target.value)}
            >
              {['All', 'In stock', 'Out of stock', 'Draft'].map((s) => (
                <option value={s} key={s}>{label(s)}</option>
              ))}
            </select>
          )}
          <button
            className="btn"
            onClick={() => {
              warn('')
              edit(
                panel === 1
                  ? { kind: 'product' }
                  : panel === 2
                    ? { kind: 'crop' }
                    : { kind: 'issue' },
              )
            }}
          >
            <Plus size={17} />
            {label(['', 'Add product', 'Add crop', 'Add issue'][panel])}
          </button>
        </div>
      )}
      {panel === 1 && (
        <>
          <p>
            {lang === 'kn'
              ? 'ಪ್ಯಾಕ್, ಬ್ರ್ಯಾಂಡ್, ನೋಂದಣಿ ಅಥವಾ ತಯಾರಕರ ವಿವರ ಬದಲಿಸಿದರೆ ಉತ್ಪನ್ನ ಕರಡು ಸ್ಥಿತಿಗೆ ಮರಳುತ್ತದೆ. ಪ್ರಕಟಿಸಲು ತಿದ್ದುಪಡಿ ವಿಭಾಗದಲ್ಲಿ ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ.'
              : 'Changing packaging, brand, registration or manufacturer returns a listing to draft. Review it in Edit to publish again.'}
          </p>
          {!filtered.length && <p>{label('No products found.')}</p>}
          {filtered.map((p) => (
            <form
              onInput={e => { if ((e.target as HTMLInputElement).type !== 'checkbox') setTyping(true) }}
              key={p.id + JSON.stringify({ ...p, in_stock: undefined })}
              className="panel stack"
              onSubmit={(e) => {
                e.preventDefault()
                change(p, new FormData(e.currentTarget))
              }}
            >
              <div className="row">
                <div className="adminItem">
                  {p.image_url && (
                    <Photo src={p.image_url} alt={p.brand_name || p.active_ingredient} />
                  )}
                  <div>
                    <h3>{p.active_ingredient}</h3>
                    {p.description && <p>{p.description}</p>}
                  </div>
                </div>
                <small>{label(p.is_banned ? 'Blocked' : isCurrent(p) ? 'Published' : 'Draft')}</small>
              </div>
              <div className="formGrid rapid">
                <Fields keys={rapid} item={p} />
              </div>
              <div className="row flex-wrap">
                <label className="tick">
                  <input
                    type="checkbox"
                    checked={p.in_stock}
                    disabled={busy || p.is_banned}
                    onChange={(e) => change(p, e.target.checked)}
                  />
                  {label(p.in_stock ? 'In stock' : 'Out of stock')}
                </label>
                <div className="deleteActions">
                  <DeleteButton target={{ kind: 'product', item: p }} disabled={busy} request={askDelete} />
                  <button
                    disabled={busy}
                    className="secondary"
                    type="button"
                    onClick={() => {
                      warn('')
                      edit({ kind: 'product', item: p })
                    }}
                  >
                    <Pencil size={16} />
                    {label('Edit')}
                  </button>
                  <button disabled={busy} className="btn">
                    {label('Save')}
                  </button>
                </div>
              </div>
            </form>
          ))}
        </>
      )}
      {panel === 2 &&
        data.crops
          .filter((x) => cropSearchText(x).includes(searchTerm(query)))
          .map((x) => (
            <div className="row panel flex-wrap" key={x.id}>
              <div className="adminItem">
                {x.image_url && <Photo src={x.image_url} alt={x.name_en} />}
                <div>
                  <strong>
                    {cropName(x, lang)} · {t[x.category]}
                  </strong>
                  {x.description && <p>{x.description}</p>}
                </div>
              </div>
              <div className="deleteActions">
                <DeleteButton target={{ kind: 'crop', item: x }} disabled={busy} request={askDelete} />
                <button className="secondary" disabled={busy} onClick={() => edit({ kind: 'crop', item: x })}>
                  <Pencil size={16} aria-hidden />{label('Edit')}
                </button>
              </div>
            </div>
          ))}
      {panel === 3 &&
        data.issues
          .filter((x) => contains([x.name, x.name_kn, x.name_hi].join(' ')))
          .map((x) => (
            <div className="row panel" key={x.id}>
              <div className="adminItem">
                <AdminIssuePhoto issue={x} c={data} />
                <strong>
                  {issueName(x, lang)} · {t[x.type]}
                </strong>
              </div>
              <button className="secondary" onClick={() => edit({ kind: 'issue', item: x })}>
                {label('Edit')}
              </button>
            </div>
          ))}
      {deleting && (
        <DeleteDialog
          target={deleting} catalog={data} busy={busy} stale={stale && !busy} error={error}
          cancel={() => {
            requestDelete(undefined)
            if (stale) setTyping(false)
            warn('')
          }}
          confirm={() => {
            if (stale || busy) return
            commit(() => deleteItem(local, data, deleting, removal.changed), false,
              deleting.kind === 'crop' ? removal.cropDone : removal.productDone)
          }}
        />
      )}
      {active && (
        <EditForm
          key={active.kind === 'shop' ? JSON.stringify(active.item) : active.kind}
          onInput={() => setTyping(true)}
          c={data}
          editor={active}
          submit={save}
          busy={busy}
          local={local}
          error={error}
          close={
            active.kind === 'shop'
              ? undefined
              : () => {
                  edit(undefined)
                  setTyping(false)
                  warn('')
                }
          }
        />
      )}
    </div>
  )
}
