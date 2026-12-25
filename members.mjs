import {imageName} from './supabase/functions/content/model.mjs';
import './admin/public.js';
const {url,key}=globalThis.cmsConfig;
const messages={guest_limit:'Đã đạt giới hạn 10 sản phẩm mỗi giờ. Vui lòng thử lại sau.',rename_limit:'Chỉ được đổi tên 2 lần trong 30 ngày.',save_limit:'Đã đủ 10 mục. Hãy bỏ lưu một mục trước.',pending_limit:'Bạn đang có 10 bài chờ duyệt.',need_name:'Hãy đặt tên người dùng trước.',already_reviewed:'Bài đã được xử lý.'};
export async function members(req,env){
 const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
 const send=(v,status=200)=>Response.json(v,{status,headers:cors});
 const fail=(error,n=400)=>send({error},n);
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});
 if(req.method!=='POST')return fail('POST',405);
 if(Number(req.headers.get('content-length'))>5300000)return fail('Ảnh vượt quá 5 MB',413);
 const authorization=req.headers.get('authorization');
 async function rpc(payload,auth=authorization){
  const r=await fetch(url+'/rest/v1/rpc/member_api',{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(auth?{authorization:auth}:{})},body:JSON.stringify({gate:env.MEMBER_GATE,payload})});
  const data=await r.json();
  if(!r.ok)throw {status:r.status,error:messages[data.message]||(data.code==='23505'?'Tên người dùng đã được sử dụng.':r.status===401?'Vui lòng đăng nhập lại.':'Không thể thực hiện yêu cầu.')};
  return data;
 }
 try{
  const form=req.headers.get('Content-Type')?.startsWith('multipart/form-data')?await req.formData():null;
  const data=form?Object.fromEntries(form):await req.json();
  const {op}=data;
  if(op==='login'){
   if(!/^[a-z0-9_]{3,24}$/i.test(data.username)||typeof data.password!=='string')return fail('Tên hoặc mật khẩu chưa đúng.');
   const email=await rpc({op:'resolve',username:data.username},null);
   if(!email)return fail('Tên hoặc mật khẩu chưa đúng.');
   const r=await fetch(url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email,password:data.password})});
   if(!r.ok)return fail(r.status===429?'Thử lại sau ít phút.':'Tên hoặc mật khẩu chưa đúng.');
   const session=await r.json();
   const account=await rpc({op:'me'},'Bearer '+session.access_token);
   if(account.username?.toLowerCase()!==data.username.toLowerCase())return fail('Vui lòng đăng nhập bằng email.');
   return send(session);
  }
  const guest=!authorization&&form&&op==='submit'&&data.kind==='2';
  if(!guest&&!authorization?.startsWith('Bearer '))return fail('Cần đăng nhập.',401);
  if(['me','rename','bookmark','queue'].includes(op)){
   if(op==='bookmark'&&(![0,1,2].includes(data.kind)||typeof data.save!=='boolean'||typeof data.item!=='string'||
     !(data.item.startsWith('cms-')||data.item.startsWith(['m-','v-','2-'][data.kind])||(data.kind===2&&data.item==='keyboard-rainbow'))))return fail('Mục không hợp lệ.');
   return send(await rpc(data));
  }
  if(op==='submit'){
   const kind=Number(data.kind);
   if(![0,1,2].includes(kind)||!data.title?.trim()||data.title.length>160||typeof data.body!=='string'||data.body.length>12000||(kind===1&&!data.body.trim()))return fail('Kiểm tra tiêu đề và nội dung.');
   const product_url=kind===2?String(data.product_url||'').trim():null;
   if(kind===2&&(!/^https:\/\/(s\.)?shopee\.vn\/[^\s"<>]+$/i.test(product_url)||product_url.length>2048))return fail('Hãy nhập link https://shopee.vn/ hoặc https://s.shopee.vn/ của bạn.');
   const category=kind===2?String(data.category??'Cộng đồng').trim():null;
   if(kind===2&&(!category||category.length>120))return fail('Danh mục cần từ 1 đến 120 ký tự.');
   let photo=null;
   if(kind!==1){
    if(!(data.photo instanceof File))return fail('Hãy chọn ảnh.');
    if(!guest)await rpc({op:'me'});
    const bytes=new Uint8Array(await data.photo.arrayBuffer());
    try{photo=imageName(bytes)}catch(e){return fail(e.message)}
    await env.IMAGES.put('pending/'+photo,bytes,{httpMetadata:{contentType:'image/'+photo.split('.').pop().replace('jpg','jpeg')}});
   }
   try{
    const payload={op,kind,photo,product_url,category,title:data.title,body:data.body};
    if(guest){
     const source=env.MEMBER_GATE+':guest:'+req.headers.get('CF-Connecting-IP');
     const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source));
     payload.guest_key=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
     payload.op='guest_product';
    }
    return send(await rpc(payload));
   }
   catch(e){if(photo&&e.status===400)await env.IMAGES.delete('pending/'+photo);throw e}
  }
  if(op==='preview'||op==='review'){
   const photo=await rpc({op:'preview',id:data.id});
   if(photo&&(op==='preview'||data.decision==='approve')){
    const file=await env.IMAGES.get('pending/'+photo);
    if(!file)return fail('Không tìm thấy ảnh chờ duyệt.');
    if(op==='preview')return new Response(file.body,{headers:{...cors,'Content-Type':file.httpMetadata.contentType,'X-Content-Type-Options':'nosniff'}});
    await env.IMAGES.put(photo,file.body,{httpMetadata:file.httpMetadata});
   }
   if(op!=='review')return fail('Không có ảnh.');
   const result=await rpc({op,id:data.id,decision:data.decision});
   if(photo)await env.IMAGES.delete('pending/'+photo).catch(()=>{});
   return send(result);
  }
  return fail('Thao tác không hợp lệ.');
 }catch(e){return fail(e.error||'Không thể kết nối. Vui lòng thử lại.',e.status||502)}
}
