-- Projet Supabase dédié à Nomade. Exécuter dans le SQL Editor.
begin;
create schema if not exists nomade_internal;
revoke all on schema nomade_internal from public,anon,authenticated;
grant usage on schema nomade_internal to authenticated;
create or replace function nomade_internal.confirmed_email() returns text
language sql stable security definer set search_path = '' as $email$
 select lower(email) from auth.users where id=auth.uid() and email_confirmed_at is not null
$email$;
revoke all on function nomade_internal.confirmed_email() from public, anon;
grant execute on function nomade_internal.confirmed_email() to authenticated;
insert into storage.buckets(id,name,public,file_size_limit)
values ('nomade-private','nomade-private',false,52428800)
on conflict (id) do update set public=false,file_size_limit=52428800;
create table if not exists public.nomade_deliveries(
 id uuid primary key default gen_random_uuid(),
 sender uuid not null default auth.uid() references auth.users(id) on delete cascade,
 recipient text not null check(recipient=lower(trim(recipient)) and length(recipient) between 3 and 254),
 path text not null check(split_part(path,'/',1)=sender::text),
 available timestamptz not null,
 expires timestamptz not null check(expires>available and expires<=available+interval '30 days')
);
create index if not exists nomade_owner_idx on public.nomade_deliveries(sender);
create index if not exists nomade_inbox_idx on public.nomade_deliveries(recipient,available,expires);
alter table public.nomade_deliveries enable row level security;
revoke all on public.nomade_deliveries from public,anon,authenticated;
grant select,insert,delete on public.nomade_deliveries to authenticated;
drop policy if exists nomade_owner on public.nomade_deliveries;
create policy nomade_owner on public.nomade_deliveries for all to authenticated
using (sender=auth.uid()) with check(sender=auth.uid() and (select nomade_internal.confirmed_email()) is not null);
drop policy if exists nomade_inbox on public.nomade_deliveries;
create policy nomade_inbox on public.nomade_deliveries for select to authenticated
using (recipient=(select nomade_internal.confirmed_email()) and now()>=available and now()<expires);
drop policy if exists nomade_write on storage.objects;
create policy nomade_write on storage.objects for insert to authenticated with check(
 bucket_id='nomade-private' and (select nomade_internal.confirmed_email()) is not null and split_part(name,'/',1)=auth.uid()::text);
drop policy if exists nomade_read on storage.objects;
create policy nomade_read on storage.objects for select to authenticated using(
 bucket_id='nomade-private' and (split_part(name,'/',1)=auth.uid()::text or exists(
 select 1 from public.nomade_deliveries d where d.path=storage.objects.name and d.recipient=(select nomade_internal.confirmed_email()) and now()>=d.available and now()<d.expires)));
drop policy if exists nomade_delete on storage.objects;
create policy nomade_delete on storage.objects for delete to authenticated using(
 bucket_id='nomade-private' and split_part(name,'/',1)=auth.uid()::text);
commit;


