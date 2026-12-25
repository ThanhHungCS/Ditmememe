begin;
alter table member_data.posts add column category text check(length(category) between 1 and 120);
do $migration$
declare
 src text:=pg_get_functiondef('public.member_api(text,jsonb)'::regprocedure);
begin
 src:=replace(src,'a.photo,a.product_url,a.created','a.photo,a.product_url,a.category,a.created');
 src:=replace(src,'title,body,photo,product_url','title,body,photo,category,product_url');
 src:=replace(src,$p$payload->>'photo',payload->>'product_url'$p$,$p$payload->>'photo',case when payload->>'kind'='2' then coalesce(nullif(trim(payload->>'category'),''),'Cộng đồng') end,payload->>'product_url'$p$);
 src:=replace(src,$p$'cat','Cộng đồng'$p$,$p$'cat',coalesce(post.category,'Cộng đồng')$p$);
 if position('a.category' in src)=0 or position('post.category' in src)=0 or
    regexp_count(src,'payload->>''category''')<>2 then raise exception 'Unexpected member_api definition'; end if;
 execute src;
end $migration$;

-- Only change product fields, retaining order, hidden entries and links.
do $merge$
declare d jsonb; merged jsonb; v integer;
begin
 select document,version into d,v from public.cms where id=1 for update;
 select jsonb_agg(case when r->>'a'='2' and coalesce(r->>'deleted','false')<>'true'
   and (coalesce(r->>'use','')<>'' or position('|' in r->>'body')>0)
   then r || jsonb_build_object('use','','body',regexp_replace(
     concat_ws(E'\n',nullif(r->>'body',''),nullif(r->>'use','')),
     '[[:blank:]]*[|][[:blank:]]*',E'\n','g'))
   else r end order by i) into merged
 from jsonb_array_elements(d->'rows') with ordinality as items(r,i);
 if merged is not null and merged is distinct from d->'rows' then
  update public.cms set version=v+1, document=d || jsonb_build_object('version',v+1,'rows',merged) where id=1;
 end if;
end $merge$;
commit;
select version,(select count(*) from jsonb_array_elements(document->'rows') r where r->>'a'='2' and coalesce(r->>'use','')<>'') as remaining from public.cms where id=1;
