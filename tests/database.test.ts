import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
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
    const c = normalize(),
      seed = () => db.query('select seed_catalog($1::jsonb)', [JSON.stringify(c)])
    const snapshot = readFileSync('supabase/catalog-seed.sql', 'utf8')
    assert.deepEqual(JSON.parse(snapshot.split('$catalog$')[1]), c)
    await db.exec(snapshot)
    const legacy = structuredClone(c)
    delete legacy.shop_settings[0].contact_email
    await db.query('select seed_catalog($1::jsonb)', [JSON.stringify(legacy)])
    const count = async (table: string) =>
      (await db.query<{ n: number }>('select count(*)::int as n from ' + table)).rows[0].n
    await seed()
    await seed()
    for (const [k, rows] of Object.entries(c)) assert.equal(await count(k), rows.length)
    await db.exec('set role anon')
    assert.equal(await count('products'), 0)
    assert.equal(await count('issue_products'), 0)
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
    assert.equal(await count('issue_products'), 1)
    const insert = (product: string) =>
      db.query(
        "insert into inquiries(crop_name,issue_name,product_name,quantity,farmer_name,farmer_phone,notes) values($1,$2,$3,1,'Test','9000000000','')",
        [c.crops[0].name_en, c.issues[0].name, product],
      )
    await insert('Test / ' + p.active_ingredient)
    await assert.rejects(insert('not listed'))
    await db.exec(
      "set role authenticated; update crops set name_en='Changed' where crop_id='paddy_rice';",
    )
    assert.equal(await count('inquiries'), 1)
    await db.exec('set role anon')
    assert.equal(await count('products'), 0)
  } finally {
    await db.close()
  }
})
