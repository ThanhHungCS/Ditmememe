import {AwsClient} from "npm:aws4fetch@1.0.20";
import {createClient} from "npm:@supabase/supabase-js@2";
import {edit,initial,imageName,published} from "./model.mjs";

function env(name:string){
 const value=Deno.env.get(name);
 if(!value)throw Error("Missing "+name);
 return value;
}
const db=createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{
 auth:{persistSession:false,autoRefreshToken:false}
});
const headers={
 "Access-Control-Allow-Origin":"*",
 "Access-Control-Allow-Methods":"GET, POST, OPTIONS",
 "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-admin",
 "Cache-Control":"no-store"
};
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers});
Deno.serve(async req=>{
 try{
  if(req.method==="OPTIONS")return new Response(null,{headers});
  const read=req.method==="GET";
  let actor="";
  if(!read){
   if(req.method!=="POST")return reply({},405);
   const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
   if(!token)return reply({error:"Cần đăng nhập"},401);
   const {data,error}=await db.auth.getUser(token);
   if(error||!data.user||data.user.id!==env("ADMIN_UID"))return reply({error:"Phiên hết hạn hoặc tài khoản không có quyền quản trị"},403);
   actor=data.user.id;
  }
  const assets=env("R2_PUBLIC_URL").replace(/\/$/,"");
  if(!read&&req.headers.get("content-type")==="application/octet-stream"){
   const bytes=new Uint8Array(await req.arrayBuffer());
   let name;
   try{name=imageName(bytes)}catch{return reply({error:"Ảnh không hợp lệ hoặc quá 5 MB"},400)}
   const client=new AwsClient({accessKeyId:env("R2_KEY_ID"),secretAccessKey:env("R2_SECRET"),service:"s3",region:"auto"});
   const dest="https://"+env("R2_ACCOUNT_ID")+".r2.cloudflarestorage.com/"+env("R2_BUCKET")+"/"+name;
   const upload=await client.fetch(dest,{method:"PUT",body:bytes,headers:{
    "Content-Type":"image/"+name.split(".").pop()!.replace("jpg","jpeg"),
    "Cache-Control":"public, max-age=31536000, immutable"
   }});
   if(!upload.ok)throw Error("R2 upload failed");
   return reply({src:assets+"/"+name});
  }
  const {data,error}=await db.from("cms").select("document").eq("id",1).single();
  if(error)throw error;
  const state=data.document??initial();
  if(read)return reply(published(state));
  const input=await req.json();
  if(input.op==="list")return reply(state);
  let next;
  try{next=edit(state,input,actor,assets)}catch(e){return reply({error:e instanceof Error?e.message:"Dữ liệu không hợp lệ"},400)}
  const write=await db.from("cms").update({version:next.version,document:next}).eq("id",1).eq("version",state.version).select("id");
  if(write.error)throw write.error;
  if(!write.data.length)return reply({error:"Có thay đổi mới, vui lòng tải lại trang"},409);
  return reply(next);
 }catch{return reply({error:"Không thể xử lý yêu cầu. Kiểm tra cấu hình máy chủ."},500)}
});
