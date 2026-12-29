-- Run as project owner on a new Supabase project. Safe to reapply.
begin;
create schema if not exists private;
create table if not exists private.shop_admins(
 user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on private.shop_admins from public, anon, authenticated;
alter table private.shop_admins enable row level security;
create or replace function public.is_shop_admin() returns boolean
 language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.shop_admins where user_id=auth.uid())
$$;
revoke execute on function public.is_shop_admin() from public;
grant execute on function public.is_shop_admin() to anon,authenticated;

create table if not exists public.crops(
 id text primary key, crop_id text unique not null check(crop_id ~ '^[a-z0-9_]+$'),
 name_en text not null check(length(trim(name_en))>0), name_kn text not null default '', name_hi text not null default '',
 category text not null, image_url text not null default '',sort_order integer not null default 500,created_at timestamptz default now()
);
create table if not exists public.issues(
 id text primary key,name text not null, name_kn text not null default '', name_hi text not null default '',
 type text not null check(type in ('Fungal','Bacterial','Viral','Insect/Pest','Weed','Nematode','Growth Regulator','Storage Pest')),
 symptoms text not null default '',image_url text not null default '',unique(name,type)
);
create table if not exists public.crop_issues(
 crop_id text references public.crops(crop_id) on delete cascade,
 issue_id text references public.issues(id) on delete cascade,severity text not null default 'Unspecified',
 primary key(crop_id,issue_id)
);
create table if not exists public.products(
 id text primary key check(id ~ '^[a-z0-9-]+$'),active_ingredient text not null,brand_name text not null default '',
 manufacturer text not null default '',cibrc_reg_no text not null default '',category text not null,
 toxicity_triangle text check(toxicity_triangle in ('Green','Blue','Yellow','Red')),
 dosage text not null default '',phi_days integer check(phi_days>=0),
 pack_size text not null default '',price numeric(12,2) check(price>=0),in_stock boolean not null default false,
 image_url text not null default '',is_restricted boolean not null default false,
 is_banned boolean not null default false,verified_at timestamptz,
 check (verified_at is null or (not is_banned and toxicity_triangle is not null
  and length(trim(cibrc_reg_no))>=3 and length(trim(manufacturer))>0 and length(trim(brand_name))>0
  and length(trim(pack_size))>0 and active_ingredient !~* 'registered contact|verify label')),
 check (is_restricted or (active_ingredient !~* 'alumini?um[[:space:]]*phosphide|carbofuran' and category !~* 'fumigant'))
);
create table if not exists public.issue_products(
 crop_id text,issue_id text,product_id text references public.products(id) on delete cascade,
 dosage text not null default '',phi_days integer check(phi_days>=0),
 primary key(crop_id,issue_id,product_id),
 foreign key(crop_id,issue_id) references public.crop_issues(crop_id,issue_id) on delete cascade
);
create index if not exists uses_by_product on public.issue_products(product_id);
create index if not exists uses_by_issue on public.crop_issues(issue_id);
create table if not exists public.shop_settings(
 id int primary key default 1 check(id=1),shop_name text not null default 'KrishiCare', owner_name text not null default '',
 license_number text not null default '',gstin text not null default '',phone text not null default '',whatsapp_number text not null default '',
 address text not null default '',maps_url text not null default '' check(maps_url='' or maps_url like 'https://%'),opening_hours text not null default ''
);
create table if not exists public.inquiries(
 id uuid primary key default gen_random_uuid(),crop_name text not null check(length(crop_name) between 1 and 180),
 issue_name text not null check(length(issue_name) between 1 and 240),product_name text not null check(length(product_name) between 1 and 450),
 quantity int not null check(quantity between 1 and 99),farmer_name text not null check(length(trim(farmer_name)) between 2 and 80),
 farmer_phone text not null check(farmer_phone ~ '^[6-9][0-9]{9}$'),notes text not null default '' check(length(notes)<=500),
 created_at timestamptz not null default now()
);
-- Safe upgrades from the first KrishiCare release. Preserve existing photos and shop edits.
alter table public.crops add column if not exists description text not null default '' check (char_length(description)<=1200);
alter table public.products add column if not exists description text not null default '' check (char_length(description)<=1200);
-- This address is for customer enquiries only. Admin access is linked to an Auth user ID.
alter table public.shop_settings add column if not exists contact_email text not null default '' check (char_length(contact_email)<=254);
alter table public.shop_settings alter column owner_name set default 'Santhosh';
alter table public.shop_settings alter column whatsapp_number set default '919591312101';
update public.shop_settings set owner_name='Santhosh' where id=1 and trim(owner_name)='';
update public.shop_settings set whatsapp_number='919591312101' where id=1 and trim(whatsapp_number)='';
create index if not exists inquiries_latest on public.inquiries(created_at desc);
do $$
declare t text;
begin
 foreach t in array array['crops','issues','crop_issues','products','issue_products','shop_settings','inquiries'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('drop policy if exists owner_access on public.%I',t);
 execute format('create policy owner_access on public.%I for all to authenticated using ((select public.is_shop_admin())) with check ((select public.is_shop_admin()))',t);
 if t<>'inquiries' then
 execute format('grant select on public.%I to anon',t);
 execute format('drop policy if exists catalog_read on public.%I',t);
 if t not in ('products','issue_products') then
 execute format('create policy catalog_read on public.%I for select to anon,authenticated using(true)',t);
 end if;
 end if;
 end loop;
end $$;
create policy catalog_read on public.products for select to anon,authenticated using(
 not is_banned and verified_at between now()-interval '90 days' and now()
);
create policy catalog_read on public.issue_products for select to anon,authenticated
 using(exists(select 1 from public.products p where p.id=product_id));
revoke insert on public.inquiries from authenticated;
grant insert(crop_name,issue_name,product_name,quantity,farmer_name,farmer_phone,notes) on public.inquiries to anon,authenticated;
drop policy if exists pickup on public.inquiries;
create policy pickup on public.inquiries for insert to anon,authenticated with check (
 exists(select 1 from public.products p join public.issue_products ip on ip.product_id=p.id
 join public.crops c on c.crop_id=ip.crop_id join public.issues i on i.id=ip.issue_id
 where not p.is_restricted and not p.is_banned and p.in_stock and c.name_en=crop_name and i.name=issue_name
 and p.brand_name||' / '||p.active_ingredient=product_name)
);
-- Product, review, and all use-specific instructions change in one transaction.
create or replace function public.save_product(item jsonb, links jsonb, reviewed boolean) returns void
 language plpgsql security invoker set search_path='' as $$
 declare p public.products;
 begin
 if not public.is_shop_admin() then raise exception 'Owner access required';end if;
 p:=jsonb_populate_record(null::public.products,item);
 if reviewed and (jsonb_array_length(links)=0 or exists(select 1 from jsonb_array_elements(links) l where length(trim(coalesce(l->>'dosage','')))=0)) then raise exception 'Review all label claims first';end if;
 p.description:=coalesce(p.description,'');
 p.verified_at:=case when reviewed then now() else null end;
 insert into public.products select p.* on conflict(id) do update set
 active_ingredient=p.active_ingredient,brand_name=p.brand_name,manufacturer=p.manufacturer,cibrc_reg_no=p.cibrc_reg_no,
 category=p.category,toxicity_triangle=p.toxicity_triangle,dosage=p.dosage,phi_days=p.phi_days,pack_size=p.pack_size,price=p.price,
 in_stock=p.in_stock,image_url=p.image_url,description=p.description,is_restricted=p.is_restricted,is_banned=p.is_banned,verified_at=p.verified_at;
 delete from public.issue_products where product_id=p.id;
 insert into public.issue_products(crop_id,issue_id,product_id,dosage,phi_days)
 select x.crop_id,x.issue_id,p.id,x.dosage,x.phi_days from jsonb_populate_recordset(null::public.issue_products,links) x;
 end $$;
create or replace function public.save_issue(item jsonb, crop_ids text[]) returns void
 language plpgsql security invoker set search_path='' as $$
 declare i public.issues;
 begin
 if not public.is_shop_admin() then raise exception 'Owner access required';end if;
 i:=jsonb_populate_record(null::public.issues,item);
 insert into public.issues select i.* on conflict(id) do update set
 name=i.name,name_kn=i.name_kn,name_hi=i.name_hi,type=i.type,symptoms=i.symptoms,image_url=i.image_url;
 delete from public.crop_issues where issue_id=i.id and not (crop_id=any(crop_ids));
 insert into public.crop_issues(crop_id,issue_id) select unnest(crop_ids),i.id on conflict do nothing;
 end $$;
-- Changing the identity of a crop or target invalidates the earlier label review.
create or replace function private.invalidate_review() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_table_name='issues' then
 update public.products set verified_at=null where id in (select product_id from public.issue_products where issue_id=old.id);
 else
 update public.products set verified_at=null where id in (select product_id from public.issue_products where crop_id=old.crop_id);
 end if;
 return new;
end $$;
drop trigger if exists issue_changed on public.issues;
create trigger issue_changed after update on public.issues for each row when
 ((old.name,old.name_hi,old.name_kn,old.type) is distinct from (new.name,new.name_hi,new.name_kn,new.type))
 execute function private.invalidate_review();
drop trigger if exists crop_changed on public.crops;
create trigger crop_changed after update on public.crops for each row when
 ((old.name_en,old.name_hi,old.name_kn) is distinct from (new.name_en,new.name_hi,new.name_kn))
 execute function private.invalidate_review();

create or replace function public.seed_catalog(payload jsonb) returns void language plpgsql security definer set search_path='' as $$
declare t text;
begin
 perform pg_advisory_xact_lock(784268);
 insert into public.crops(id,crop_id,name_en,name_kn,name_hi,category,image_url,sort_order,description)
 select id,crop_id,name_en,name_kn,name_hi,category,image_url,sort_order,coalesce(description,'') from jsonb_populate_recordset(null::public.crops,payload->'crops') on conflict do nothing;
 -- Older catalogues have no public email. Preserve existing settings on all imports.
 insert into public.shop_settings(id,shop_name,owner_name,license_number,gstin,phone,whatsapp_number,address,maps_url,opening_hours,contact_email)
 select id,shop_name,owner_name,license_number,gstin,phone,whatsapp_number,address,maps_url,opening_hours,coalesce(contact_email,'')
 from jsonb_populate_recordset(null::public.shop_settings,payload->'shop_settings') on conflict do nothing;
 foreach t in array array['issues','crop_issues'] loop
 execute format('insert into public.%I select * from jsonb_populate_recordset(null::public.%I,$1) on conflict do nothing',t,t) using payload->t;
 end loop;
 -- Only attach seed mappings to newly inserted products. A rerun cannot restore a removed label claim.
 with added as (insert into public.products select * from jsonb_populate_recordset(null::public.products,payload->'products') on conflict do nothing returning id)
 insert into public.issue_products select l.* from jsonb_populate_recordset(null::public.issue_products,payload->'issue_products') l join added a on l.product_id=a.id;
end $$;
revoke all on function public.seed_catalog(jsonb) from public,anon,authenticated;
grant execute on function public.seed_catalog(jsonb) to service_role;
revoke all on function public.save_issue(jsonb,text[]),public.save_product(jsonb,jsonb,boolean) from public,anon;
grant execute on function public.save_issue(jsonb,text[]),public.save_product(jsonb,jsonb,boolean) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('catalog','catalog',true,2097152,array['image/jpeg','image/png','image/webp'])
 on conflict(id) do update set public=true,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists manage_catalog_media on storage.objects;
create policy manage_catalog_media on storage.objects for all to authenticated
 using(bucket_id='catalog' and (select public.is_shop_admin()))
 with check(bucket_id='catalog' and (select public.is_shop_admin()));
commit;
