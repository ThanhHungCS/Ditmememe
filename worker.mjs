import {initial,edit,imageName} from './supabase/functions/content/model.mjs';
import './admin/public.js';
import {members} from './members.mjs';
const {url,key}=globalThis.cmsConfig;
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export default {
 async fetch(request,env){
  const {origin,pathname}=new URL(request.url);
  if(pathname==='/member')return members(request,env);
  try{
   if(request.method==='GET'&&/^\/images\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(pathname)){
    const file=await env.IMAGES.get(pathname.slice(8));
    if(!file)return new Response(null,{status:404});
    return new Response(file.body,{headers:{'Content-Type':file.httpMetadata.contentType,
     'Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=86400'}});
   }
   if(pathname!=='/content'||request.method!=='POST')return new Response(null,{status:404});
   const authorization=request.headers.get('Authorization');
   if(!authorization?.startsWith('Bearer '))return reply({error:'Cần đăng nhập'},401);
   const headers={apikey:key,authorization};
   const table=url+'/rest/v1/cms?id=eq.1';
   // Supabase checks the user's JWT and applies the owner-only RLS policy.
   const read=await fetch(table+'&select=version,document',{headers});
   if(!read.ok)return reply({error:'Vui lòng đăng nhập lại'},401);
   const [record]=await read.json();
   if(!record)return reply({error:'Tài khoản không có quyền quản trị'},403);
   const state=record.document??initial();
   const assets=origin+'/images';
   if(request.headers.get('Content-Type')==='application/octet-stream'){
    if(Number(request.headers.get('Content-Length'))>5242880)return reply({error:'Ảnh vượt quá 5 MB'},413);
    const bytes=new Uint8Array(await request.arrayBuffer());
    let name;
    try{name=imageName(bytes)}catch(e){return reply({error:e.message},400)}
    await env.IMAGES.put(name,bytes,{httpMetadata:{contentType:'image/'+name.split('.').pop().replace('jpg','jpeg')}});
    return reply({src:assets+'/'+name});
   }
   const input=await request.json();
   if(input.op==='list')return reply(state);
   let next;
   try{next=edit(state,input,'Admin',assets)}catch(e){return reply({error:e.message},400)}
   const write=await fetch(table+'&version=eq.'+record.version+'&select=id',{
    method:'PATCH',headers:{...headers,'Content-Type':'application/json',Prefer:'return=representation'},
    body:JSON.stringify({version:next.version,document:next})
   });
   if(!write.ok)throw Error();
   if(!(await write.json()).length)return reply({error:'Dữ liệu đã thay đổi. Vui lòng tải lại.'},409);
   return reply(next);
  }catch{return reply({error:'Không thể kết nối dịch vụ dữ liệu.'},502)}
 }
};
