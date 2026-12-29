'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { adminCopy } from '@/lib/admin-copy'
import shopCopy from '@/locales/shop.json'
import { cropSearchText, searchTerm } from '@/lib/crop-search'
import { cropName, issueName } from '@/types/agro'
import { useStore } from './Store'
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
  const label = adminCopy(useStore().lang)
  return (
    <>
      {keys.map((k) => (
        <label key={k}>
          {label(labels[k])}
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
  onInput,
  close,
  local,
  error,
}: {
  editor: Editor
  c: Catalog
  busy: boolean
  submit: (e: FormEvent<HTMLFormElement>) => void
  onInput: () => void
  close?: () => void
  local: boolean
  error: string
}) {
  const { lang, t } = useStore()
  const label = adminCopy(lang)
  const [filter, filterBy] = useState(''),
    ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.showModal()
    return () => el.close()
  }, [])
  const form = (
    <form className="stack" onInput={onInput} onSubmit={submit}>
      <div className="row">
        <h2>{label(e.kind === 'shop' ? 'Shop settings' : (e.item ? 'Edit ' : 'Add ') + e.kind)}</h2>
        {close && (
          <button aria-label={t.close} disabled={busy} type="button" onClick={close}>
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
        {e.kind === 'shop' && (
          <label>
            {shopCopy[lang].contactEmail}
            <input name="contact_email" type="email" maxLength={254} autoComplete="off"
              defaultValue={e.item?.contact_email ?? ''} aria-describedby="contact-email-hint" />
            <small id="contact-email-hint" className="font-normal">{shopCopy[lang].contactHint}</small>
          </label>
        )}
        {e.kind === 'crop' && (
          <>
            <Fields item={e.item} keys={['name_en', 'name_kn', 'name_hi']} />
            <label>
              {label('Category')}
              <select defaultValue={e.item?.category} name="category">
                {categories.map((s) => (
                  <option key={s} value={s}>{t[s]}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {e.kind === 'issue' && (
          <>
            <Fields item={e.item} keys={['name', 'name_kn', 'name_hi', 'symptoms']} />
            <label>
              {label('Type')}
              <select name="type" defaultValue={e.item?.type}>
                {types.map((s) => (
                  <option key={s} value={s}>{t[s]}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {e.kind === 'product' && (
          <>
            <Fields item={e.item} keys={['active_ingredient', ...rapid, 'dosage', 'phi_days']} />
            <label>
              {label('Category')}
              <select name="category" defaultValue={e.item?.category}>
                {[...productTypes, 'Acaricide / Insecticide', 'Insecticide / Acaricide'].map(
                  (s) => (
                    <option key={s} value={s}>{t[s as keyof typeof t] || s}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              {label('Toxicity triangle')}
              <select name="toxicity_triangle" defaultValue={e.item?.toxicity_triangle || ''}>
                <option value="">{label('Unconfirmed')}</option>
                {colors.map((s) => (
                  <option key={s} value={s}>{t[`color${s}`]}</option>
                ))}
              </select>
            </label>
            {(['in_stock', 'is_restricted', 'is_banned'] as const).map((key, i) => (
              <label className="tick" key={key}>
                <input type="checkbox" name={key} defaultChecked={e.item?.[key]} />
                {label(['In stock', 'Restricted use', 'Banned — block listing'][i])}
              </label>
            ))}
          </>
        )}
      </div>
      {e.kind !== 'shop' && <PhotoField translate={label} initial={e.item?.image_url} kind={e.kind} local={local} />}
      {(e.kind === 'crop' || e.kind === 'product') && (
        <label className="descriptionField">
          {label(e.kind === 'crop' ? 'Crop description' : 'Product description')}
          <textarea
            name="description"
            rows={4}
            maxLength={1200}
            defaultValue={e.item?.description || ''}
            placeholder={
              e.kind === 'crop'
                ? label('Describe this crop and what farmers should look for…')
                : label('Describe the product and its purpose. Keep dosage in the label fields below…')
            }
          />
          <small>{label('Shown to farmers · up to 1,200 characters')}</small>
        </label>
      )}
      {e.kind === 'issue' && (
        <>
          <h3>{label('Affected crops')}</h3>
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
                {cropName(x, lang)}
              </label>
            ))}
          </div>
        </>
      )}
      {e.kind === 'product' && (
        <>
          <h3>{label('Label claims by crop and issue')}</h3>
          <p>
            {lang === 'kn'
              ? 'ಪ್ರತಿ ಬಳಕೆಗೆ ಪ್ರಮಾಣ ಮತ್ತು ಕೊಯ್ಲಿಗೆ ಮುನ್ನ ಕಾಯುವ ಅವಧಿಯನ್ನು ಪ್ರತ್ಯೇಕವಾಗಿ ನಮೂದಿಸಿ. ಅವಧಿ ತಿಳಿದಿಲ್ಲದಿದ್ದರೆ ಖಾಲಿ ಬಿಡಿ. ಬೇರೆ ಬೆಲೆಯ ಪ್ಯಾಕ್‌ಗಳಿಗೆ ಪ್ರತ್ಯೇಕ ಉತ್ಪನ್ನ ಸೇರಿಸಿ.'
              : 'Enter product dosage and PHI separately for each use. Leave unknown PHI empty. Use separate bottles for differently priced packs.'}
          </p>
          <input
            type="search"
            placeholder={label('Filter crop or issue')}
            value={filter}
            onChange={(v) => filterBy(v.target.value)}
          />
          <div className="maplist">
            {c.crop_issues.map((pair, i) => {
              const link = mapped(c, e.item, i)
              const crop = c.crops.find((x) => x.crop_id === pair.crop_id)
              const issue = c.issues.find((x) => x.id === pair.issue_id)
              if (!crop || !issue) return null
              const name = cropName(crop, lang) + ' · ' + issueName(issue, lang)
              const search = [cropSearchText(crop), issue.name, issue.name_kn, issue.name_hi].join(' ')
              return (
                <div key={i} hidden={!searchTerm(search).includes(searchTerm(filter))}>
                  <label className="tick">
                    <input type="checkbox" name={'link' + i} defaultChecked={!!link} />
                    {name}
                  </label>
                  <div className="details">
                    <input
                      name={'dose' + i}
                      placeholder={label('Label dosage')}
                      aria-label={'Dosage ' + name}
                      defaultValue={link ? link.dosage : e.item?.dosage}
                    />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      name={'phi' + i}
                      placeholder={label('PHI days')}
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
              {lang === 'kn'
                ? '90 ದಿನಗಳವರೆಗೆ ಪ್ರಕಟಿಸಿ. ನೋಂದಣಿ, ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯದ ಪ್ರಸ್ತುತ ನಿರ್ಬಂಧಗಳು, ಪ್ಯಾಕ್, ವಿಷತ್ವ, ಕೊಯ್ಲಿಗೆ ಮುನ್ನ ಕಾಯುವ ಅವಧಿ, ರೇಷ್ಮೆ ಹುಳುಗಳಿಗೆ ಎಲೆ ನೀಡುವ ನಿರ್ಬಂಧಗಳು ಮತ್ತು ಪ್ರತಿ ಬಳಕೆಯ ಲೇಬಲ್ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿದ್ದೇನೆ. ಖಾಸಗಿ ಕರಡಾಗಿ ಉಳಿಸಲು ಗುರುತು ಹಾಕಬೇಡಿ.'
                : 'Publish for 90 days. I verified registration, current national and state restrictions, packaging, toxicity and every mapped label claim including PHI and any silk feeding restrictions. Leave unchecked to save a private draft.'}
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
        {label(busy ? 'Saving…' : 'Save changes')}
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
