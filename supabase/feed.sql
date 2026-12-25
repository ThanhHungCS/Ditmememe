-- Run once after schema.sql. Replace the placeholder with the owner's Auth UUID.
begin;
grant select, update on public.cms to authenticated;
create policy cms_owner on public.cms for all to authenticated
 using ((select auth.uid())='OWNER_UUID'::uuid)
 with check ((select auth.uid())='OWNER_UUID'::uuid);
create or replace function public.feed() returns jsonb
language sql stable security definer set search_path='' as $$
select jsonb_build_object(
 'version',version,
 'ads',coalesce(document->'ads','{"enabled":true,"percent":35,"seconds":180}'::jsonb),
 'rows',coalesce((
   select jsonb_agg(case when item->>'hidden'='true'
     then jsonb_build_object('id',item->'id','hidden',true)
     else item end)
   from jsonb_array_elements(document->'rows') item
 ),'[]'::jsonb)
) from public.cms where id=1;
$$;
revoke all on function public.feed() from public;
grant execute on function public.feed() to anon, authenticated;
commit;
