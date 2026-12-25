create table if not exists public.cms (
 id integer primary key check(id=1),
 version integer not null default 0,
 document jsonb
);
alter table public.cms enable row level security;
revoke all on public.cms from public, anon, authenticated;
grant select,update on public.cms to service_role;
insert into public.cms(id) values(1) on conflict do nothing;
