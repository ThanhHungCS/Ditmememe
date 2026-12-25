const paths={
 smile:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8 14q4 5 8 0M9 9h.1M15 9h.1',
 file:'M5 2h10l4 4v16H5zM14 2v5h5M9 12h6M9 16h5',
 bag:'M4 7h16l1 14H3zM9 9V6a3 3 0 0 1 6 0v3',
 save:'M6 3h12v18l-6-4-6 4z',heart:'M12 21 3 12C-3 4 7 0 12 7c5-7 15-3 9 5z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 back:'M20 12H4m7-7-7 7 7 7',copy:'M9 9h12v12H9zM15 5V3H3v12h2',
 download:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',share:'M12 15V3M7 8l5-5 5 5M5 11H3v10h18V11h-2'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
const $=s=>document.querySelector(s),app=$('#app'),all=areas.flatMap(a=>a.items);
const key='ditmememe.demo.v1';
const cacheKey=key+'.ditmewibu';
let loading=false,loadError=false;
function escapeText(value){
 return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
function parseTemplates(raw){
 const items=[],ids=new Set();
 for(const section of raw.split('*'.repeat(20))){
  const parts=section.split('//');
  if(parts.length!==2)continue;
  const [cat,title]=parts[0].split('/').map(t=>t.trim());
  const body=parts[1].trim();
  if(!cat||!body||/đóng góp|máy tính tuổi/i.test(cat))continue;
  let hash=0;
  for(const ch of section.trim())hash=(Math.imul(hash,31)+ch.codePointAt(0))>>>0;
  let id='v-'+hash;
  while(ids.has(id))id+='x';
  ids.add(id);
  items.push({a:1,i:items.length,title:title||'Văn mẫu '+(items.length+1),cat,body,id,use:''});
 }
 if(!items.length)throw Error('Empty source');
 return items;
}
async function loadTemplates(){
 loading=true;loadError=false;results();
 let items;
 try{
  const response=await fetch('https://ditmewibu.com/copypasta.txt',{credentials:'omit',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error(response.status);
  const raw=await response.text();
  items=parseTemplates(raw);
  try{localStorage.setItem(cacheKey,raw)}catch{}
 }catch{
  try{items=parseTemplates(localStorage.getItem(cacheKey)||'')}catch{loadError=true}
 }
 loading=false;
 if(items){original[1]=items;mergeContent()}
 if(a!==1)return;
 if(location.hash.startsWith('#v-'))render();
 else results();
}
let saved=new Set(),timer;
const states=areas.map(()=>({query:'',category:'Tất cả',only:false,order:'default',y:0}));
let a=0,s=states[0],current;
const library=states.slice(0,2).map(state=>({...state,only:true}));
let inLibrary=false,lastTab=0;
const fav=()=>a===2?'Yêu thích':'Đã lưu';
const norm=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d');
function notify(msg){
 clearTimeout(timer);$('#toast').textContent=msg;
 timer=setTimeout(()=>$('#toast').textContent='',2300);
}
function asset(url){
 const [prefix,encoded]=url.split(',');
 return new Blob([Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0))],{type:prefix.slice(5,-7)});
}
document.documentElement.style.setProperty('--img1','url('+URL.createObjectURL(asset(images.shop))+')');
for(const item of areas[0].items){
 item.blob=asset(images.memes[item.filename]);
 item.src=URL.createObjectURL(item.blob);
}
for(const item of areas[2].items){
 if(item.image)item.src=URL.createObjectURL(asset(images[item.image]));
}
function photo(x,preview=false){
 if(x.src)return '<img class="picture" src="'+escapeText(x.src)+'" alt="'+escapeText(x.title)+'">';
 const i=x.i,col=i%2,row=Math.floor(i/2);
 // Product photo bounds in the 1774 × 887 design sheet, excluding labels.
 const ratio=preview?[1.29,.94,.91,1.28,1.19,.97][i]:1;
 const width=1774,height=887;
 const cx=118+col*212,cy=[308,529,741][row];
 const h=Math.min([150,148,137][row],184/ratio);
 const w=h*ratio;
 const pos=(cx-w/2)/(width-w)*100+'% '+(cy-h/2)/(height-h)*100+'%';
 return '<span class="picture" role="img" aria-label="'+escapeText(x.title)+'" style="aspect-ratio:'+ratio+';background-image:var(--img1);background-size:'+width/w*100+'% '+height/h*100+'%;background-position:'+pos+'"></span>';
}
const btn=(action,id,content,cls='',extra='')=>'<button class="'+cls+'" data-do="'+action+'" data-id="'+escapeText(String(id))+'" '+extra+'>'+content+'</button>';
const saveLabel=x=>saved.has(x.id)?'Bỏ lưu':x.a===2?'Yêu thích':'Lưu';
function paintSave(b,x){
 const label=saveLabel(x);
 b.classList.toggle('on',saved.has(x.id));
 b.setAttribute('aria-pressed',String(saved.has(x.id)));
 b.setAttribute('aria-label',label+' '+x.title);
 if(b.closest('header'))b.lastChild.textContent=label;
}
function saveBtn(x,full=false){
 const yes=saved.has(x.id),label=saveLabel(x);
 return btn('save',x.id,icon(a===2?'heart':'save')+(full?label:''),'save '+(yes?'on ':'')+(a===2?'heart':''),'aria-label="'+label+' '+escapeText(x.title)+'" aria-pressed="'+yes+'"');
}
const copyBtn=x=>btn('copy',x.id,icon('copy')+'Sao chép','copy');
function card(x){
 const text=x.a===1;
 return '<div class="card '+(text?'text':'')+'">'+btn('open',x.id,(text?'':photo(x,true))+'<h3>'+escapeText(x.title)+'</h3>'+(text?'<p>'+escapeText(x.body)+'</p>':''),'open')+
 (text?'<div class="row"><small>'+escapeText(x.cat)+'</small>'+copyBtn(x)+saveBtn(x)+'</div>':saveBtn(x))+'</div>';
}
// Keep DOM and keyboard order while packing cards into the shorter column.
const masonry=new ResizeObserver(entries=>{
 for(const {target,contentRect} of entries){
  target.style.gridRowEnd='span '+Math.ceil(contentRect.height+16);
 }
});
function packCards(){
 masonry.disconnect();
 document.querySelectorAll('.grid > .card').forEach(card=>{
  card.style.gridRowEnd='span '+Math.ceil(card.getBoundingClientRect().height+16);
  masonry.observe(card);
 });
}
function results(){
 if(a===1&&!original[1].length&&!areas[1].items.length){$('#list').innerHTML='<div class="empty">'+(loadError?'Không tải được văn mẫu.'+btn('retry','','Thử lại','copy'):'Đang tải văn mẫu…')+'</div>';return}
 const items=areas[a].items.filter(x=>(!s.only||saved.has(x.id))&&(s.category==='Tất cả'||s.category===x.cat)&&norm([x.title,x.cat,x.body,x.use].join(' ')).includes(norm(s.query.trim())));
 if(s.only){
   const ids=[...saved];
   items.sort((x,y)=>ids.indexOf(y.id)-ids.indexOf(x.id));
 }
 if(s.order==='az')items.sort((x,y)=>x.title.localeCompare(y.title,'vi'));
 if(s.order==='new')items.reverse();
 $('#list').innerHTML=items.length?items.map(card).join(''):'<div class="empty"><h2>'+(s.only&&!areas[a].items.some(x=>saved.has(x.id))?'Chưa có mục nào':'Không tìm thấy kết quả')+'</h2>'+btn('reset','','Xem tất cả','copy')+'</div>';
 $('#list').className=items.length?(a===1?'templates':'grid'):'';
 window.trialAds?.feed(a,s.only||inLibrary,$('#list'));
 packCards();
}
function listing(){
 const area=areas[a];
 const heading=inLibrary?
 '<header class="library">'+btn('back','',icon('back'),'','aria-label="Quay lại"')+'<h1>Đã lưu</h1></header>'+
 '<div class="saved-tabs">'+library.map((_,i)=>btn('savedTab',i,areas[i].name,i===a?'on':'','aria-pressed="'+(i===a)+'"')).join('')+'</div>':
 '<header><h1>'+area.name+'</h1>'+btn('only','',icon(a===2?'heart':'save')+fav(),s.only?'on':'','aria-pressed="'+s.only+'"')+btn('account','',accountIcon(),'avatar','aria-label="Tài khoản"')+'</header>';
 app.innerHTML=heading+
 '<label class="search">'+icon('search')+'<input type="search" aria-label="'+area.placeholder+'" placeholder="'+area.placeholder+'"></label>'+
 (a===1?'':'<div class="filters">'+(a===2&&!s.only?btn('product','','+ Đăng sản phẩm','product-entry'):'')+['Tất cả',...new Set(area.items.map(x=>x.cat))].map(k=>btn('filter',k,escapeText(k),s.category===k?'on':'','aria-pressed="'+(s.category===k)+'"')).join('')+'</div>')+
 '<main id="list"></main>';
 $('input').value=s.query;$('input').oninput=e=>{s.query=e.target.value;results()};
 results();$('.filters .on')?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function details(x){
 window.trialAds?.detail(x.a);
 const shop=a===2,text=a===1;
 app.innerHTML='<header>'+btn('back','',icon('back')+areas[a].name)+saveBtn(x,true)+'</header><main class="detail">'+
 '<div class="feature '+(text?'reading':'visual')+'">'+(text?'':photo(x))+'<div class="info"><small>'+escapeText(x.cat)+'</small><h1>'+escapeText(x.title)+'</h1>'+
 (text?'<blockquote>'+escapeText(x.body)+'</blockquote>':'<p>'+escapeText(x.body)+'</p>')+
 (shop?(x.use?'<ul>'+x.use.split('|').map(t=>'<li>'+escapeText(t)+'</li>').join('')+'</ul>':'')+'<div class="actions"><a class="primary" target="_blank" rel="noopener noreferrer sponsored" href="'+(x.url?escapeText(x.url):'https://shopee.vn/search?keyword='+encodeURIComponent(x.title))+'">Mua ngay</a></div>':
 '<div class="actions">'+btn(text?'copy':'download',x.id,icon(text?'copy':'download')+(text?'Sao chép':'Tải xuống'),'primary')+btn('share',x.id,icon('share')+'Chia sẻ')+'</div>'+(text?'':'<h2>Tình huống sử dụng</h2><p>'+escapeText(x.use)+'</p>'))+
 '</div></div><h2>Có thể bạn thích</h2><div class="'+(text?'templates':'grid')+'">'+areas[a].items.filter(t=>t!==x).sort((l,r)=>Number(r.cat===x.cat)-Number(l.cat===x.cat)).slice(0,text?2:5).map(card).join('')+'</div></main>';
 packCards();
}
history.scrollRestoration='manual';
function render(){
 if(pendingFeed){pendingFeed=false;mergeContent()}
 window.trialAds?.clear();
 const route=location.hash.slice(1);
 current=all.find(x=>x.id===route);
 inLibrary=route==='saved';
 if(inLibrary){
  a=lastTab=history.state?.savedTab===1?1:0;
  s=library[a];
 }else{
  a=current?.a??(route.startsWith('v-')?1:['0','1','2'].includes(route)?Number(route):0);s=states[a];
 }
 if(current)details(current);else listing();
 if(a===1&&!original[1].length&&!loading&&!loadError)loadTemplates();
 if(!inLibrary)app.insertAdjacentHTML('beforeend','<nav>'+areas.map((t,i)=>btn('tab',i,icon(t.icon)+t.name,i===a?'on':'',i===a?'aria-current="page"':'')).join('')+'</nav>');
 scrollTo(0,current?0:s.y);
}
function go(route){
 if(!current)s.y=scrollY;
 history.pushState({inside:true,savedTab:route==='saved'?lastTab:undefined},'','#'+route);render();
}
window.onpopstate=render;
async function copy(value){
 try{await navigator.clipboard.writeText(value);notify('Đã sao chép')}
 catch{const box=$('textarea');box.value=value;$('dialog').showModal();box.select();if(document.execCommand('copy')){$('dialog').close();notify('Đã sao chép')}}
}
function file(x){
 return new File([x.blob],x.filename,{type:x.blob.type});
}
function download(f){
 const link=document.createElement('a');link.href=URL.createObjectURL(f);link.download=f.name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
app.onclick=async e=>{
 const b=e.target.closest('button');if(!b)return;
 const {do:action,id}=b.dataset,x=all.find(t=>t.id===id);
 if(action==='product'){
  if(!profile&&session)await refreshProfile();
  return profile?panel('product'):panel('login','Đăng nhập để gửi sản phẩm của bạn.');
 }
 if(action==='account'||(!profile&&['only','save'].includes(action))){
  if(session)await refreshProfile();
  if(action==='account'||!profile)return panel();
 }
 try{
 switch(action){
 case 'retry':loadTemplates();break;
 case 'open':go(id);break;
 case 'back':if(history.state?.inside)history.back();else go(a);break;
 case 'tab':if(Number(id)===a&&!current){s.y=0;scrollTo(0,0)}else go(id);break;
 case 'filter':s.category=id;document.querySelectorAll('.filters button').forEach(el=>{const on=el===b;el.classList.toggle('on',on);el.setAttribute('aria-pressed',on)});results();break;
 case 'savedTab':
  s.y=scrollY;
  history.replaceState({...history.state,savedTab:Number(id)},'');
  render();break;
 case 'only':case 'reset':
  if(action==='only'&&a!==2){go('saved');break}
  if(inLibrary&&!s.query&&s.category==='Tất cả'){go(a);break}
  s.category='Tất cả';s.only=inLibrary||(action==='only'&&!s.only);s.query='';s.category='Tất cả';s.y=0;render();break;
 case 'save':{
 const had=saved.has(id);
 if(!had&&a!==2&&areas[a].items.filter(t=>saved.has(t.id)).length>=10)return notify('Đã đủ 10 mục Free. Bỏ lưu một mục để lưu thêm.');
 b.disabled=true;
 try{await saveMemberItem(x,!had)}
 catch(error){notify(error.message);return}
 finally{b.disabled=false}
 if(!b.isConnected)return;
 notify(had?'Đã bỏ lưu':a===2?'Đã thêm vào yêu thích':'Đã lưu '+areas[a].name);
 // Keep image layout, keyboard focus and native ad slots intact.
 if(!current&&s.only&&had){
  const card=b.closest('.card');
  masonry.unobserve(card);
  card.remove();
  if(!$('#list .open'))results();
  else window.trialAds?.reposition?.();
 }
 if(!had&&a!==2)window.trialAds?.action(a,'save');
 break}
 case 'copy':
 if(window.deviceServices){await window.deviceServices.copy(x.body);notify('Đã sao chép')}
 else await copy(x.body);
 if(window.deviceServices)window.trialAds?.action(x.a,'copy');
 break;
 case 'download':
 await prepareImage(x);
 if(window.deviceServices){
  if(await window.deviceServices.download(x))window.trialAds?.action(x.a,'download');
 }
 else download(file(x));
 break;
 case 'share':{
 if(x.a===0)await prepareImage(x);
 if(window.deviceServices){await window.deviceServices.share(x);break}
 const data=a===1?{text:x.body}:{files:[file(x)]};
 if(navigator.share&&(!data.files||navigator.canShare?.(data)))await navigator.share(data);
 else if(data.files){download(data.files[0]);notify('Đã tải ảnh để bạn chia sẻ')}else await copy(x.body);
 break}
 }
 }catch(error){if(error.name!=='AbortError')notify('Chưa thực hiện được. Vui lòng thử lại.')}
};

const original=areas.map(area=>area.items.slice());
const contentEndpoint=location.hostname==='127.0.0.1' && location.protocol==='http:'?'/content':
 window.cmsConfig?.url?window.cmsConfig.url+'/rest/v1/rpc/feed':'';
let snapshot={version:-1,rows:[]},pendingFeed=false;
function mergeContent(){
 const map=new Map(original.flat().map(x=>[x.id,x]));
 for(const row of snapshot.rows){
  if(row.hidden){map.delete(row.id);continue}
  const base=map.get(row.id);
  if(!base&&!row.src&&row.a!==1)continue;
  const x={...base,...row,src:row.src||base?.src};
  if(row.src){
   x.filename=row.src.split('/').pop();
   delete x.blob;
  }
  map.set(x.id,x);
 }
 all.splice(0,all.length,...map.values());
 areas.forEach((area,n)=>area.items=all.filter(x=>x.a===n).sort((l,r)=>(r.priority||0)-(l.priority||0)));
 window.trialAds?.configure?.(snapshot.ads);
}
async function prepareImage(x){
 if(x.blob)return;
 const response=await fetch(x.src);
 if(!response.ok)throw Error('Image unavailable');
 x.blob=await response.blob();
}
async function syncContent(){
 try{
  const res=await fetch(contentEndpoint,{headers:contentEndpoint==='/content'?{}:{apikey:window.cmsConfig.key},cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!res.ok)return;
  const data=await res.json();
  if(!Number.isSafeInteger(data.version)||data.version<=snapshot.version||!Array.isArray(data.rows))return;
  if(data.rows.some(row=>row.url&&!/^https:\/\/(s\.)?shopee\.vn\//i.test(row.url)))return;
  const keepFeed=window.trialAds&&!current&&a!==2&&scrollY>0&&$('#list .open');
  snapshot=data;
  if(keepFeed){
   pendingFeed=true;
   window.trialAds.configure?.(data.ads);
   if(!data.ads?.enabled)window.trialAds.clear();
   localStorage.setItem('cms:'+contentEndpoint,JSON.stringify(data));
   return;
  }
  pendingFeed=false;mergeContent();
  const pos=scrollY;
  render();scrollTo(0,pos);
  localStorage.setItem('cms:'+contentEndpoint,JSON.stringify(data));
 }catch{}
}
if(contentEndpoint){
 if(contentEndpoint==='/content')new BroadcastChannel('cms').onmessage=syncContent;
 try{const cached=JSON.parse(localStorage.getItem('cms:'+contentEndpoint));if(cached){snapshot=cached;mergeContent()}}catch{}
 syncContent();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncContent()});
 setInterval(()=>{if(!document.hidden)syncContent()},300000);
}
render();
refreshProfile().then(()=>{if(inLibrary&&profile)results()});
