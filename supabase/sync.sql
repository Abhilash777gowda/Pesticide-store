-- Apply after schema.sql. No catalogue records are replaced by this migration.
begin;
create table if not exists public.field_guides (
  crop_id text references public.crops(crop_id) on delete cascade,
  issue_id text references public.issues(id) on delete cascade,
  details jsonb not null check (
    jsonb_typeof(details) = 'object' and
    details ?& array['cropName','issueName','type','signs','action','prevention','cause','rates','photos']
    and jsonb_typeof(details->'rates') = 'array' and jsonb_typeof(details->'photos') = 'array'
  ),
  primary key(crop_id,issue_id)
);
alter table public.field_guides enable row level security;
revoke all on public.field_guides from public,anon,authenticated;
grant select on public.field_guides to anon,authenticated;
grant insert,update,delete on public.field_guides to authenticated;
grant select,insert,update on public.field_guides to service_role;
drop policy if exists guide_owner on public.field_guides;
create policy guide_owner on public.field_guides for all to authenticated
 using ((select public.is_shop_admin())) with check ((select public.is_shop_admin()));
drop policy if exists guide_read on public.field_guides;
create policy guide_read on public.field_guides for select to anon,authenticated using (
 exists(select 1 from public.crop_issues pair
   where pair.crop_id=field_guides.crop_id and pair.issue_id=field_guides.issue_id)
);

-- The only broadcast is a counter. No draft data, customer details or auth data.
create table if not exists public.catalog_revision (
  id int primary key check (id=1), revision bigint not null default 1
);
insert into public.catalog_revision(id) values (1) on conflict do nothing;
alter table public.catalog_revision enable row level security;
revoke all on public.catalog_revision from public,anon,authenticated;
grant select on public.catalog_revision to anon,authenticated;
drop policy if exists revision_read on public.catalog_revision;
create policy revision_read on public.catalog_revision for select to anon,authenticated using (true);
create or replace function private.catalog_changed() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
  update public.catalog_revision set revision=revision+1 where id=1;
  return null;
end $$;
revoke all on function private.catalog_changed() from public,anon,authenticated;
do $$
declare t text;
begin
  foreach t in array array['crops','issues','crop_issues','products','issue_products','shop_settings','field_guides'] loop
    execute format('drop trigger if exists catalog_changed on public.%I',t);
    execute format('create trigger catalog_changed after insert or update or delete or truncate on public.%I for each statement execute function private.catalog_changed()',t);
  end loop;
  if exists(select 1 from pg_publication where pubname='supabase_realtime')
    and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime'
      and schemaname='public' and tablename='catalog_revision') then
    alter publication supabase_realtime add table public.catalog_revision;
  end if;
end $$;

-- One MVCC snapshot. Use the caller's row policies even for the nested collections.
create or replace function public.read_catalog() returns jsonb
 language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
  'revision',(select revision from public.catalog_revision where id=1),
  'crops',coalesce((select jsonb_agg(c order by sort_order,id) from public.crops c),'[]'),
  'issues',coalesce((select jsonb_agg(i order by id) from public.issues i),'[]'),
  'crop_issues',coalesce((select jsonb_agg(to_jsonb(ci) || jsonb_build_object('guide',g.details)
    order by ci.crop_id,ci.issue_id) from public.crop_issues ci
    left join public.field_guides g using(crop_id,issue_id)),'[]'),
  'products',coalesce((select jsonb_agg(p order by id) from public.products p),'[]'),
  'issue_products',coalesce((select jsonb_agg(ip order by crop_id,issue_id,product_id) from public.issue_products ip),'[]'),
  'shop_settings',coalesce((select jsonb_agg(s) from public.shop_settings s where id=1),'[]')
 )
$$;
revoke all on function public.read_catalog() from public;
grant execute on function public.read_catalog() to anon,authenticated;
notify pgrst, 'reload schema';
commit;
