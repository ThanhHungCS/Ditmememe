import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=fs.mkdtempSync(join(tmpdir(),'dit-test-'));
const proc=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--disable-gpu','--user-data-dir='+dir,'--remote-debugging-port=0','about:blank'],{windowsHide:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
try{
const portFile=join(dir,'DevToolsActivePort');
for(let i=0;i<100&&!fs.existsSync(portFile);i++)await wait(100);
const port=fs.readFileSync(portFile,'utf8').split('\n')[0];
const [page]=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let seq=0;const requests=new Map();
ws.onmessage=e=>{let p=JSON.parse(e.data);if(p.id)requests.get(p.id)(p.result)};
const call=(method,params={})=>new Promise(r=>{requests.set(++seq,r);ws.send(JSON.stringify({id:seq,method,params}))});
async function run(expression){const v=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(v.exceptionDetails)throw Error(v.exceptionDetails.exception.description);return v.result.value}
const check=async expr=>{if(!await run(expr))throw Error(expr);console.log('OK',expr.slice(-70))};
const size=width=>call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<800});
const shot=async name=>{await wait(250);fs.writeFileSync(join(dir,name+'.png'),Buffer.from((await call('Page.captureScreenshot')).data,'base64'))};
if(process.argv.includes('--admin')){
 const server=spawn(process.execPath,['preview.mjs'],{env:{...process.env,PORT:'4179',CMS_DIR:dir},windowsHide:true});
 try{
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject)});
 const visit=async path=>{await call('Page.navigate',{url:'http://127.0.0.1:4179/'+path});await wait(850)};
 await size(390);await visit('admin/');
 await check("items.length===24 && document.documentElement.scrollWidth<=390");
 await check("openEditor();dialog.open");
 await run(`(async()=>{
 const dt=new DataTransfer();
 for(const name of ['one.jpg','two.jpg'])dt.items.add(new File([await (await fetch(images.memes[items[0].filename])).blob()],name));
 editor.elements.photo.files=dt.files;
 $('footer .primary').click()})()`);
 await wait(500);await check("items.length===26&&!dialog.open");
 await run("$('[data-hide]').click()");await wait(300);
 await check("state.rows[0].hidden");
 await run("show(1);openEditor();editor.elements.title.value='Example';editor.elements.body.value='Body';$('footer .primary').click()");
 await wait(400);await check("state.version===4");
 await run("show(3);$('main form').elements.percent.value=20;$('main form button').click()");
 await wait(400);await check("state.ads.percent===20");
 await visit('');await check("areas[0].items.length===25&&areas[1].items.some(x=>x.title==='Example')&&snapshot.ads.percent===20");
 await check("prepareImage(areas[0].items[0]).then(()=>file(areas[0].items[0]).size>0)");
 await visit('admin/');await check("state.log.length===5");
 await run("openEditor(items[0]);editor.elements.title.value='Edited';$('footer .primary').click()");
 await wait(350);await check("state.rows[0].title==='Edited'");
 await run("window.confirm=()=>true;openEditor(items[0]);$('footer .danger').click()");
 await wait(350);await check("state.rows[0].deleted && items.length===25");
 await check("show(2);openEditor(items[0]);!editor.elements.use && editor.elements.body.value.includes('13 chế độ') && !editor.elements.body.value.includes('|')");
 }finally{server.kill()}
}else{
await call('Page.enable');
await call('Page.addScriptToEvaluateOnNewDocument',{source:`
 (()=>{
   const network=window.fetch;
   window.fetch=(url,opts)=>String(url).endsWith('/rpc/feed')
     ?Promise.resolve(Response.json({version:0,rows:[]})):network(url,opts);
 })();
`});
await size(390);await call('Page.navigate',{url:new URL('../index.html',import.meta.url).href});await wait(650);
const memeCount=fs.readdirSync(new URL('../../Meme/',import.meta.url)).filter(n=>/\.(jpe?g|webp)$/i.test(n)).length;
await check(`document.querySelectorAll(".card").length===${memeCount} && [...document.querySelectorAll("img")].every(img=>img.naturalWidth>0)`);
const originals=await run(`Promise.all(areas[0].items.map(async x=>{const f=file(x);return [f.name,await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(f)})]}))`);
if(new Set(originals.map(([name])=>name)).size!==memeCount || originals.some(([name,b])=>!fs.readFileSync(new URL('../../Meme/'+encodeURIComponent(name),import.meta.url)).equals(Buffer.from(b,'base64'))))throw Error('Original mismatch');
await shot('meme-demo');
await check(`$('input').value='meo';$('input').oninput({target:$('input')});document.querySelectorAll('.card').length===7`);
await run(`$('input').value='';$('input').oninput({target:$('input')})`);
await check(`$('.save').click();accountBox.open&&!saved.size&&!!$('#member [name=identity]')`);
await check(`$('#member [data-page=signup]').click();!!$('#member [name=username]')`);
await run("accountBox.close();go(2)");await wait(120);
await check(`$('.product-entry').getBoundingClientRect().height>=44 && $('.product-entry').getBoundingClientRect().top>=$('.search').getBoundingClientRect().bottom`);
await check(`$('[data-do=product]').click();accountBox.open&&!!$('#member [name=product_url]')&&!$('#member [name=password]')`);
await check(`$('#member [name=category]').required && $('#product-categories').options.length>0`);
await check(`$('input[type=search]').value='am thanh';$('input[type=search]').oninput({target:$('input[type=search]')});$('#list .open').textContent.includes('Tai nghe')`);
await run(`$('input[type=search]').value='';$('input[type=search]').oninput({target:$('input[type=search]')})`);
await run("accountBox.close();go(0)");
// Keep repeatable UI tests independent of production accounts.
await call('Page.enable');
await call('Page.addScriptToEvaluateOnNewDocument',{source:`
 const realFetch=window.fetch;
 window.fetch=async(url,opts)=>{
  if(!String(url).endsWith('/member'))return realFetch(url,opts);
  const data=opts.body instanceof FormData?Object.fromEntries(opts.body):JSON.parse(opts.body),saved=new Set(JSON.parse(localStorage.getItem('mockSaved')||'[]'));
  if(data.op==='bookmark')data.save?saved.add(data.item):saved.delete(data.item);
  localStorage.setItem('mockSaved',JSON.stringify([...saved]));
  return Response.json({username:data.username||'tester',saved:[...saved],points:0,posts:data.op==='submit'?[{title:data.title,status:'pending'}]:[]});
 };
 localStorage.setItem('ditmememe.session',JSON.stringify({access_token:'mock',email:'tester@example.com',expires_at:4102444800}));
`});
await run('location.reload()');await wait(700);
await run(`$('.save').click()`);await wait(150);
await run('location.reload()');await wait(700);
await check(`$('.save').classList.contains('on')`);
await run(`$('.avatar').click()`);await wait(120);
await check(`accountBox.open&&accountBox.textContent.includes('@tester')`);
await run(`$('#member [data-page=rename]').click();$('#member input').value='tester2';$('#member .submit').click()`);await wait(120);
await check(`accountBox.textContent.includes('@tester2')`);
for(const kind of ['meme','text']){
 await run(`$('#member [data-page=${kind}]').click();
 $('#member [name=title]').value='Ví dụ';
 $('#member textarea').value='Nội dung';
 if($('#member [name=product_url]'))$('#member [name=product_url]').value='https://s.shopee.vn/test';
 if($('#member [type=file]')){
  const dt=new DataTransfer();dt.items.add(file(areas[0].items[0]));$('#member [type=file]').files=dt.files;
 }
 $('#member .submit').click()`);await wait(150);
 await check(`accountBox.textContent.includes('Chờ duyệt')`);
}
await run('accountBox.close()');
await check(`$('.open').click();current===areas[0].items[0] && $('.detail img').src===current.src`);
await run('go(1)');
for(let i=0;i<140&&await run('loading');i++)await wait(100);
await check('document.querySelectorAll(".text").length===99 && !document.querySelector("select,.filters")');
await shot('text-demo');
for(const tab of [0,2,1]){
 await run('go('+tab+')');
 await wait(350);
 await check(`(async()=>{
   const button=[...document.querySelectorAll('#list .save')].at(-2);
   if(!button)throw Error(JSON.stringify([location.hash,a,s,document.body.innerText.slice(0,120),areas.map(x=>x.items.length)]));
   button.scrollIntoView({block:'center'});
   const y=scrollY,top=button.getBoundingClientRect().top;
   if(!y)return false;
   for(const pressed of ['true','false']){
     button.click();
     await new Promise(resolve=>setTimeout(resolve,150));
     if(!button.isConnected||button.getAttribute('aria-pressed')!==pressed||
        scrollY!==y||button.getBoundingClientRect().top!==top)return false;
   }
   return true;
 })()`);
}
await run('scrollTo(0,0)');
await check(`(async()=>{for(let i=0;i<11;i++)await app.onclick({target:document.querySelectorAll('.save')[i]});return saved.size===11})()`);
await run(`Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>window.copied=v}});$('.copy').click()`);
await check(`window.copied===areas[1].items[0].body && $('#toast').textContent==='Đã sao chép'`);
await check(`notify('');$('[data-do=only]').click();location.hash==='#saved'&&document.querySelectorAll('.saved-tabs button').length===2&&document.querySelectorAll('.card').length===1`);
await check(`$('.saved-tabs button:last-child').click();!$('select,.filters')&&document.querySelectorAll('.card').length===10`);
await shot('saved-demo');
await check(`go(0);$('[data-do=only]').click();location.hash==='#saved'&&a===1`);
await check(`(async()=>{$('.saved-tabs button').click();await app.onclick({target:$('.save')});return !!$('.empty')})()`);
await run("notify('');go(2)");await shot('shop-demo');
await check(`(async()=>{await app.onclick({target:$('.save')});$('[data-do=only]').click();return document.querySelectorAll('.card').length===1})()`);
await check(`$('.open').click();$('.detail h1').textContent==='bàn phím cơ' && $('a').href==='https://s.shopee.vn/7fcPjKjkee'`);
await check(`$('.detail img').decode().then(()=>$('.detail img').naturalWidth>0)`);
await check(`go('2-0');$('a').hostname==='shopee.vn'`);
await size(320);
await check(`all.every(item=>{go(item.id);return document.documentElement.scrollWidth<=320})`);
await run('states[2].only=false;go(0)');
for(const [width,columns] of [[320,2],[620,3],[768,3],[800,3],[1024,4],[1440,5],[390,2]]){
 await size(width);
 await wait(150);
 await check(`getComputedStyle($('#list')).gridTemplateColumns.split(' ').length===${columns}`);
 await check(`[...document.querySelectorAll('#list .card')].every((el,i,els)=>{
   const r=el.getBoundingClientRect();
   return els.slice(0,i).every(prev=>{const p=prev.getBoundingClientRect();return p.right<=r.left||r.right<=p.left||p.bottom<=r.top})
 })`);
 if(width===1440||width===390)await shot('layout-'+width);
 await check(`[0,1,2,'saved',areas[0].items[1].id,areas[1].items[0].id,areas[2].items[0].id,0].every(route=>{
   go(route);
   const bar=$('nav'),header=$('header');
   if(bar&&${width}>=800 && (bar.getBoundingClientRect().left<header.firstElementChild.getBoundingClientRect().right || bar.getBoundingClientRect().right>header.lastElementChild.getBoundingClientRect().left))return false;
   return document.documentElement.scrollWidth<=${width};
 })`);
}
}
console.log(dir);
await call('Browser.close');ws.close();
}finally{proc.kill()}
