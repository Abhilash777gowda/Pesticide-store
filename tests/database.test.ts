import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { guideRows } from '../src/lib/guide-seed'
import { normalize } from '../src/lib/master'
test('schema, repeat seed, draft protection, review, inquiries and depublication', async () => {
  const db = new PGlite()
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
create table storage.objects(bucket_id text);`)
    const sql = readFileSync('supabase/schema.sql', 'utf8')
    await db.exec(sql)
    await db.exec(sql)
    const sync = readFileSync('supabase/sync.sql', 'utf8')
    await db.exec(sync)
    await db.exec(sync)
    const revision = async () =>
      Number((await db.query<{revision:string}>('select revision from catalog_revision')).rows[0].revision)
    const initialRevision = await revision()
    const c = normalize(),
      seed = () => db.query('select seed_catalog($1::jsonb)', [JSON.stringify(c)])
    const snapshot = readFileSync('supabase/catalog-seed.sql', 'utf8')
    assert.deepEqual(JSON.parse(snapshot.split('$catalog$')[1]), c)
    await db.exec(snapshot)
    const guides = readFileSync('supabase/guide-seed.sql', 'utf8')
    assert.deepEqual(JSON.parse(guides.split('$guides$')[1]), JSON.parse(JSON.stringify(guideRows())))
    await db.exec(guides)
    await db.exec(guides)
    assert.ok(await revision() > initialRevision)
    const legacy = structuredClone(c)
    delete legacy.shop_settings[0].contact_email
    await db.query('select seed_catalog($1::jsonb)', [JSON.stringify(legacy)])
    const count = async (table: string) =>
      (await db.query<{ n: number }>('select count(*)::int as n from ' + table)).rows[0].n
    await seed()
    await seed()
    for (const [k, rows] of Object.entries(c)) if (Array.isArray(rows)) assert.equal(await count(k), rows.length)
    await db.exec('set role anon')
    const read = async () => (await db.query<{c:typeof c & {revision:number}}>('select read_catalog() c')).rows[0].c
    const publicData = await read()
    assert.equal(publicData.revision, await revision())
    assert.equal(publicData.products.length, 0)
    assert.equal(publicData.issue_products.length, 0)
    assert.equal(publicData.crop_issues.filter(x => x.guide?.cause.kn).length, 70)
    assert.equal('inquiries' in publicData, false)
    await assert.rejects(db.exec("update catalog_revision set revision=99"))
    await assert.rejects(db.exec("update field_guides set details='{}'"))
    assert.equal(await count('products'), 0)
    assert.equal(await count('issue_products'), 0)
    await assert.rejects(db.exec("delete from public.crops where id='paddy_rice'"))
    await assert.rejects(db.exec("delete from public.products where id='carbendazim-50-wp'"))
    await assert.rejects(count('inquiries'))
    await assert.rejects(seed())
    await db.exec('set role authenticated')
    await assert.rejects(
      db.exec(
        "insert into crops(id,crop_id,name_en,category) values ('forbidden','forbidden','forbidden','Cereals')",
      ),
    )
    await db.exec(`reset role; insert into auth.users values ('11111111-1111-4111-8111-111111111111');
insert into private.shop_admins select id from auth.users; set role authenticated; set test.uid='11111111-1111-4111-8111-111111111111';`)
    assert.equal((await read()).products.length, c.products.length)
    for (const table of ['products','crops','issues','shop_settings','issue_products','crop_issues','field_guides']) {
      const before = await revision()
      await db.exec('begin; delete from '+table+' where false')
      assert.ok((await revision()) > before,table)
      await db.exec('rollback')
      assert.equal(await revision(),before)
    }
    const p = {
      ...c.products[0],
      brand_name: 'Test',
      description: 'Description one',
      image_url: 'https://example.org/product.webp',
      manufacturer: 'Lab',
      toxicity_triangle: 'Blue',
      cibrc_reg_no: 'TEST',
      pack_size: 'Test',
      in_stock: true,
    }
    await db.query('select save_product($1::jsonb,$2::jsonb,true)', [
      JSON.stringify(p),
      JSON.stringify([c.issue_products[0]]),
    ])
    await db.query('select save_product($1::jsonb,$2::jsonb,true)', [
      JSON.stringify({ ...p, description: 'Description two' }),
      JSON.stringify([c.issue_products[0]]),
    ])
    await db.exec("update shop_settings set contact_email='contact@example.org' where id=1")
    await db.exec("update crops set description='Rice plant' where crop_id='paddy_rice'")
    await db.query('select save_issue($1::jsonb,$2::text[])', [
      JSON.stringify(c.issues[0]),
      ['paddy_rice'],
    ])
    await db.exec('reset role')
    await seed()
    await db.exec('set role anon')
    assert.deepEqual((await db.query('select description,image_url from products')).rows, [
      { description: 'Description two', image_url: 'https://example.org/product.webp' },
    ])
    assert.deepEqual(
      (await db.query("select description from crops where crop_id='paddy_rice'")).rows,
      [{ description: 'Rice plant' }],
    )
    assert.deepEqual(
      (await db.query('select owner_name,whatsapp_number,contact_email from shop_settings')).rows,
      [{ owner_name: 'Santhosh', whatsapp_number: '919591312101', contact_email: 'contact@example.org' }],
    )
    assert.equal(await count('products'), 1)
    assert.equal((await read()).products[0].description, 'Description two')
    assert.equal((await read()).issue_products.length,1)
    const published = await read()
    await db.exec("set role authenticated; update products set price=123.45, in_stock=false where verified_at is not null")
    await db.exec("update field_guides set details=jsonb_set(details,'{signs,en}',to_jsonb('Edited'::text)) where crop_id='paddy_rice'")
    await db.exec("set role anon")
    const changed = await read()
    assert.ok(changed.revision > published.revision)
    assert.equal(changed.products[0].price, 123.45)
    assert.equal(changed.products[0].in_stock, false)
    assert.equal(changed.crop_issues.find(p => p.crop_id === 'paddy_rice')?.guide?.signs.en,'Edited')
    await db.exec("reset role")
    await db.exec(guides)
    await db.exec("set role authenticated; update products set in_stock=true where verified_at is not null; set role anon")
    assert.equal((await read()).crop_issues.find(p => p.crop_id === 'paddy_rice')?.guide?.signs.en,'Edited')
    assert.equal(await count('issue_products'), 1)
    const insert = (product: string) =>
      db.query(
        "insert into inquiries(crop_name,issue_name,product_name,quantity,farmer_name,farmer_phone,notes) values($1,$2,$3,1,'Test','9000000000','')",
        [c.crops[0].name_en, c.issues[0].name, product],
      )
    await insert('Test / ' + p.active_ingredient)
    await assert.rejects(insert('not listed'))

    // Simulate an authenticated visitor attempting to delete public rows.
    await db.exec("set role authenticated; set test.uid='22222222-2222-4222-8222-222222222222'")
    const deleteCrop = () => db.query("delete from crops where id='paddy_rice' returning id")
    const deleteProduct = () => db.query("delete from products where id=$1 returning id", [p.id])
    assert.equal((await deleteCrop()).rows.length, 0)
    assert.equal((await deleteProduct()).rows.length, 0)
    await db.exec("set test.uid='11111111-1111-4111-8111-111111111111'")

    const beforeDelete = await read()
    const allGuides = await count('field_guides')
    await db.exec('begin')
    assert.deepEqual((await deleteProduct()).rows, [{ id: p.id }])
    const withoutProduct = await read()
    assert.ok(withoutProduct.revision > beforeDelete.revision)
    assert.equal(withoutProduct.products.length, beforeDelete.products.length - 1)
    assert.deepEqual(withoutProduct.issue_products, beforeDelete.issue_products.filter(x => x.product_id !== p.id))
    assert.deepEqual(withoutProduct.crop_issues, beforeDelete.crop_issues)
    assert.deepEqual(withoutProduct.crops, beforeDelete.crops)
    assert.equal(await count('field_guides'), allGuides)
    assert.equal(await count('inquiries'), 1)
    await db.exec('set local role anon')
    assert.equal((await read()).products.length, 0)
    await db.exec('rollback')

    await db.exec('begin')
    assert.deepEqual((await deleteCrop()).rows, [{ id: 'paddy_rice' }])
    const withoutCrop = await read()
    assert.ok(withoutCrop.revision > beforeDelete.revision)
    assert.equal(withoutCrop.crops.length, beforeDelete.crops.length - 1)
    assert.deepEqual(withoutCrop.products, beforeDelete.products)
    assert.deepEqual(withoutCrop.issues, beforeDelete.issues)
    assert.deepEqual(withoutCrop.issue_products, beforeDelete.issue_products.filter(x => x.crop_id !== 'paddy_rice'))
    assert.deepEqual(withoutCrop.crop_issues, beforeDelete.crop_issues.filter(x => x.crop_id !== 'paddy_rice'))
    assert.equal(await count('field_guides'), withoutCrop.crop_issues.length)
    assert.equal(await count('inquiries'), 1)
    await db.exec('set local role anon')
    assert.equal((await read()).crops.some(x => x.crop_id === 'paddy_rice'), false)
    await db.exec('rollback')
    await db.exec(
      "set role authenticated; update crops set name_en='Changed' where crop_id='paddy_rice';",
    )
    assert.equal(await count('inquiries'), 1)
    await db.exec('set role anon')
    assert.equal(await count('products'), 0)
    assert.equal((await read()).products.length,0)
    assert.equal((await read()).issue_products.length,0)
  } finally {
    await db.close()
  }
})
