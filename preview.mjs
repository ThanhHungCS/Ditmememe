import http from 'node:http';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {initial,edit,imageName,published} from './supabase/functions/content/model.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const host='127.0.0.1:'+Number(process.env.PORT||4173),origin='http://'+host;
const dir=process.env.CMS_DIR||'.cms';
fs.mkdirSync(dir,{recursive:true});
const db=dir+'/store.json';
let state=fs.existsSync(db)?JSON.parse(fs.readFileSync(db)):initial();
http.createServer(async(req,res)=>{
 const path=req.url.split('?')[0];
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Frame-Options','DENY');
 function send(data,type='application/json'){
  res.setHeader('Content-Type',type);
  res.end(type==='application/json'?JSON.stringify(data):data);
 }
 try{
  if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin){res.writeHead(403);return res.end()}
  if(req.method==='GET'){
   if(path==='/content')return send(published(state));
   if(path==='/admin/config.js')return send('window.cmsConfig={local:true}','text/javascript');
   if(path==='/'||path==='/admin/'||path==='/admin/index.html')return send(fs.readFileSync(path==='/'?'index.html':'admin/index.html'),'text/html; charset=utf-8');
   if(/^\/admin\/(base|main)\.js$/.test(path))return send(fs.readFileSync(path.slice(1)),'text/javascript');
   if(/^\/images\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(path))return send(fs.readFileSync(dir+path.slice(7)),'image/'+path.split('.').pop().replace('jpg','jpeg'));
  }
  if(req.method!=='POST'||path!=='/content'||req.headers.origin!==origin||!req.headers['x-admin']){res.writeHead(404);return res.end()}
  const chunks=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>5242880)throw Error('Quá 5 MB');chunks.push(chunk)}
  const body=Buffer.concat(chunks);
  if(req.headers['content-type']==='application/octet-stream'){
   const name=imageName(body);fs.writeFileSync(dir+'/'+name,body);
   return send({src:origin+'/images/'+name});
  }
  const data=JSON.parse(body);
  if(data.op==='list')return send(state);
  const next=edit(state,data,'Local',origin+'/images');
  fs.writeFileSync(db+'.tmp',JSON.stringify(next));fs.renameSync(db+'.tmp',db);state=next;
  send(state);
 }catch(e){res.statusCode=400;send({error:e.message})}
}).listen(Number(host.split(':')[1]),'127.0.0.1',()=>console.log(origin+'/admin/'));
