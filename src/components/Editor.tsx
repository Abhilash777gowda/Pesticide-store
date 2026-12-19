'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { PhotoField } from './Photo'
import { X } from 'lucide-react'
import { categories, colors, productTypes, types, type Catalog } from '@/types/agro'
import { mapped, type Editor } from '@/lib/admin'
const labels: Record<string, string> = {
  price: 'Price per pack (₹)',
  pack_size: 'Pack size',
  brand_name: 'Brand name',
  manufacturer: 'Manufacturer',
  cibrc_reg_no: 'CIBRC registration no.',
  shop_name: 'Shop name',
  owner_name: 'Owner name',
  license_number: 'Pesticide retail licence no.',
  gstin: 'GSTIN',
  phone: 'Phone',
  whatsapp_number: 'WhatsApp number',
  address: 'Address',
  maps_url: 'Google Maps URL',
  opening_hours: 'Opening hours',
  name_en: 'English name',
  name_kn: 'Kannada name',
  name_hi: 'Hindi name',
  name: 'Issue name',

  active_ingredient: 'Active ingredient & formulation',
  phi_days: 'Default PHI (days)',
  dosage: 'Default label note',
  symptoms: 'Symptoms',
}
export const rapid = ['brand_name', 'manufacturer', 'cibrc_reg_no', 'price', 'pack_size']
export function Fields({ keys, item }: { keys: string[]; item?: object }) {
  return (
    <>
      {keys.map((k) => (
        <label key={k}>
          {labels[k]}
          <input
            type={k === 'price' || k === 'phi_days' ? 'number' : 'text'}
            name={k}
            min={0}
            step={k === 'price' ? '0.01' : '1'}
            defaultValue={String((item as Record<string, unknown>)?.[k] ?? '')}
            required={['active_ingredient', 'shop_name', 'name', 'name_en'].includes(k)}
          />
        </label>
      ))}
    </>
  )
}
export function EditForm({
  editor: e,
  c,
  busy,
  submit,
  close,
  local,
  error,
}: {
  editor: Editor
  c: Catalog
  busy: boolean
  submit: (e: FormEvent<HTMLFormElement>) => void
  close?: () => void
  local: boolean
  error: string
}) {
  const [filter, filterBy] = useState(''),
    ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.showModal()
    return () => el.close()
  }, [])
  const form = (
    <form className="stack" onSubmit={submit}>
      <div className="row">
        <h2>{e.kind === 'shop' ? 'Shop settings' : (e.item ? 'Edit ' : 'Add ') + e.kind}</h2>
        {close && (
          <button aria-label="Close" disabled={busy} type="button" onClick={close}>
            <X />
          </button>
        )}
      </div>
      <div className="formGrid">
        {e.kind === 'shop' && (
          <Fields
            item={e.item}
            keys={[
              'shop_name',
              'owner_name',
              'license_number',
              'gstin',
              'phone',
              'whatsapp_number',
              'address',
              'maps_url',
              'opening_hours',
            ]}
          />
        )}
        {e.kind === 'crop' && (
          <>
            <Fields item={e.item} keys={['name_en', 'name_kn', 'name_hi']} />
            <label>
              Category
              <select defaultValue={e.item?.category} name="category">
                {categories.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {e.kind === 'issue' && (
          <>
            <Fields item={e.item} keys={['name', 'name_kn', 'name_hi', 'symptoms']} />
            <label>
              Type
              <select name="type" defaultValue={e.item?.type}>
                {types.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {e.kind === 'product' && (
          <>
            <Fields item={e.item} keys={['active_ingredient', ...rapid, 'dosage', 'phi_days']} />
            <label>
              Category
              <select name="category" defaultValue={e.item?.category}>
                {[...productTypes, 'Acaricide / Insecticide', 'Insecticide / Acaricide'].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              Toxicity triangle
              <select name="toxicity_triangle" defaultValue={e.item?.toxicity_triangle || ''}>
                <option value="">Unconfirmed</option>
                {colors.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {(['in_stock', 'is_restricted', 'is_banned'] as const).map((key, i) => (
              <label className="tick" key={key}>
                <input type="checkbox" name={key} defaultChecked={e.item?.[key]} />
                {['In stock', 'Restricted use', 'Banned — block listing'][i]}
              </label>
            ))}
          </>
        )}
      </div>
      {e.kind !== 'shop' && <PhotoField initial={e.item?.image_url} kind={e.kind} local={local} />}
      {(e.kind === 'crop' || e.kind === 'product') && (
        <label className="descriptionField">
          {e.kind === 'crop' ? 'Crop description' : 'Product description'}
          <textarea
            name="description"
            rows={4}
            maxLength={1200}
            defaultValue={e.item?.description || ''}
            placeholder={
              e.kind === 'crop'
                ? 'Describe this crop and what farmers should look for…'
                : 'Describe the product and its purpose. Keep dosage in the label fields below…'
            }
          />
          <small>Shown to farmers · up to 1,200 characters</small>
        </label>
      )}
      {e.kind === 'issue' && (
        <>
          <h3>Affected crops</h3>
          <div className="maplist">
            {c.crops.map((x) => (
              <label key={x.id} className="tick">
                <input
                  type="checkbox"
                  name="crop"
                  value={x.crop_id}
                  defaultChecked={c.crop_issues.some(
                    (i) => i.crop_id === x.crop_id && i.issue_id === e.item?.id,
                  )}
                />
                {x.name_en}
              </label>
            ))}
          </div>
        </>
      )}
      {e.kind === 'product' && (
        <>
          <h3>Label claims by crop and issue</h3>
          <p>
            Enter product dosage and PHI separately for each use. Leave unknown PHI empty. Use
            separate bottles for differently priced packs.
          </p>
          <input
            type="search"
            placeholder="Filter crop or issue"
            value={filter}
            onChange={(v) => filterBy(v.target.value)}
          />
          <div className="maplist">
            {c.crop_issues.map((pair, i) => {
              const link = mapped(c, e.item, i),
                name =
                  c.crops.find((x) => x.crop_id === pair.crop_id)?.name_en +
                  ' · ' +
                  c.issues.find((x) => x.id === pair.issue_id)?.name
              return (
                <div key={i} hidden={!name.toLowerCase().includes(filter.toLowerCase())}>
                  <label className="tick">
                    <input type="checkbox" name={'link' + i} defaultChecked={!!link} />
                    {name}
                  </label>
                  <div className="details">
                    <input
                      name={'dose' + i}
                      placeholder="Label dosage"
                      aria-label={'Dosage ' + name}
                      defaultValue={link ? link.dosage : e.item?.dosage}
                    />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      name={'phi' + i}
                      placeholder="PHI days"
                      aria-label={'PHI ' + name}
                      defaultValue={(link ? link.phi_days : e.item?.phi_days) ?? ''}
                    />
                  </div>
                </div>
              )
            })}
          </div>
          {!local && (
            <label className="tick warn">
              <input type="checkbox" name="reviewed" />
              Publish for 90 days. I verified registration, current national and state restrictions,
              packaging, toxicity and every mapped label claim including PHI and any silk feeding
              restrictions. Leave unchecked to save a private draft.
            </label>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
      <button className="btn" disabled={busy}>
        {busy ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  )
  return e.kind === 'shop' ? (
    <section className="panel">{form}</section>
  ) : (
    <dialog ref={ref} onCancel={close} aria-label={e.kind}>
      <section>{form}</section>
    </dialog>
  )
}
