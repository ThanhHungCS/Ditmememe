begin;
create schema if not exists member_data;
revoke all on schema member_data from public, anon, authenticated;
create table member_data.profiles(
 uid uuid primary key references auth.users on delete cascade,
 username text not null check(username ~ '^[a-zA-Z0-9_]{3,24}$'),
 previous_change timestamptz, last_change timestamptz
);
create unique index unique_handle on member_data.profiles(lower(username));
create table member_data.bookmarks(
 uid uuid references auth.users on delete cascade,
 kind int not null check(kind between 0 and 2),
 item text check(length(item) between 1 and 500),
 created timestamptz default clock_timestamp(), primary key(uid,item)
);
create table member_data.posts(
 id uuid primary key default gen_random_uuid(), uid uuid not null references auth.users,
 kind int not null check(kind in (0,1)), title text not null check(length(title) between 1 and 160),
 body text not null check(length(body)<=12000), photo text,
 created timestamptz default now(), reviewed timestamptz, reviewer uuid,
 status text not null default 'pending', reward int not null default 0,
 check((kind=0 and photo is not null and photo ~ '^[a-f0-9-]{36}[.](png|jpg|webp)$') or (kind=1 and photo is null and length(body)>0))
);
create index post_owner on member_data.posts(uid,created);
create function member_data.new_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.raw_user_meta_data->>'username' is not null then
  insert into member_data.profiles(uid,username) values(new.id,trim(new.raw_user_meta_data->>'username'));
 end if;
 return new;
end $$;
create trigger member_signup after insert on auth.users for each row execute function member_data.new_profile();

create function public.member_api(gate text, payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); op text:=payload->>'op'; name text:=trim(payload->>'username');
 owner constant uuid:='f1d84cb4-e112-4e39-80be-31305a0c196a';
 p member_data.profiles; post member_data.posts; doc jsonb; entry jsonb; k int;
begin
 if gate is null or encode(sha256(convert_to(gate,'UTF8')),'hex')<>'8419c8dccd3df0d04e1244e8139dd15398296daba565ae6850d213da237b82e1' then
  raise exception 'Forbidden';
 end if;
 if op='resolve' then
  return to_jsonb((select a.email from auth.users a join member_data.profiles b on b.uid=a.id where lower(b.username)=lower(name) and a.deleted_at is null));
 end if;
 if u is null then raise exception 'Unauthorized'; end if;
 if op in ('queue','review','preview') then
  if u<>owner then raise exception 'Forbidden'; end if;
  if op='queue' then
   return coalesce((select jsonb_agg(to_jsonb(t) order by t.created) from (
    select a.id,a.kind,a.title,a.body,a.photo,a.created,b.username from member_data.posts a join member_data.profiles b on b.uid=a.uid where a.status='pending' order by a.created limit 100
   ) t),'[]');
  end if;
  select * into post from member_data.posts where id=(payload->>'id')::uuid and status='pending' for update;
  if not found then raise exception 'already_reviewed'; end if;
  if op='preview' then return to_jsonb(post.photo); end if;
  if payload->>'decision'='approve' then
   select document into doc from public.cms where id=1 for update;
   if not found then raise exception 'missing cms'; end if;
   entry:=jsonb_build_object('id','cms-'||post.id,'a',post.kind,'title',post.title,'body',post.body,'cat','Cộng đồng','use','','url','','priority',1,'hidden',false,
    'src',coalesce('https://ditmememe-admin.npthungit1609.workers.dev/images/'||post.photo,''));
   update public.cms set version=version+1, document=jsonb_build_object(
    'version',version+1,'rows',jsonb_build_array(entry)||coalesce(doc->'rows','[]'::jsonb),
    'ads',coalesce(doc->'ads','{"enabled":true,"percent":35,"seconds":180}'::jsonb),
    'log',jsonb_build_array(jsonb_build_object('actor','Admin','op','approve','label',post.title,'time',now()))||coalesce(doc->'log','[]'::jsonb)) where id=1;
   update member_data.posts set status='approved',reward=10,reviewer=u,reviewed=now() where id=post.id;
  elsif payload->>'decision'='reject' then
   update member_data.posts set status='rejected',reviewer=u,reviewed=now() where id=post.id;
  else raise exception 'invalid'; end if;
  return '{"ok":true}';
 end if;
 select * into p from member_data.profiles where uid=u for update;
 if op='rename' then
  if p.username is null then insert into member_data.profiles(uid,username) values(u,name);
  elsif name<>p.username then
   if p.previous_change>now()-interval '30 days' then raise exception 'rename_limit'; end if;
   update member_data.profiles set username=name,previous_change=last_change,last_change=now() where uid=u;
  end if;
 elsif op='bookmark' then
  k:=(payload->>'kind')::int;
  if payload->>'save'='true' then
   perform pg_advisory_xact_lock(hashtext(u::text));
   if k<>2 and (select count(*) from member_data.bookmarks where uid=u and kind=k)>=10 then raise exception 'save_limit'; end if;
   insert into member_data.bookmarks(uid,kind,item) values(u,k,payload->>'item') on conflict do nothing;
  else delete from member_data.bookmarks where uid=u and item=payload->>'item'; end if;
 elsif op='submit' then
  if p.username is null then raise exception 'need_name'; end if;
  if (select count(*) from member_data.posts where uid=u and status='pending')>=10 then raise exception 'pending_limit'; end if;
  insert into member_data.posts(uid,kind,title,body,photo) values(u,(payload->>'kind')::int,trim(payload->>'title'),trim(payload->>'body'),payload->>'photo');
 elsif op<>'me' then raise exception 'invalid'; end if;
 return jsonb_build_object(
 'username',(select username from member_data.profiles where uid=u),
 'points',(select coalesce(sum(reward),0) from member_data.posts where uid=u),
 'saved',coalesce((select jsonb_agg(item order by created) from member_data.bookmarks where uid=u),'[]'),
 'posts',coalesce((select jsonb_agg(to_jsonb(t) order by t.created desc) from (select title,kind,status,reward,created from member_data.posts where uid=u order by created desc limit 50)t),'[]'));
end $$;
revoke all on function public.member_api(text,jsonb) from public;
grant execute on function public.member_api(text,jsonb) to anon,authenticated;
alter table member_data.profiles enable row level security;
alter table member_data.posts enable row level security;
alter table member_data.bookmarks enable row level security;
commit;
select to_regprocedure('public.member_api(text,jsonb)');
