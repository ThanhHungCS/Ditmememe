const $=q=>document.querySelector(q),main=$('main'),dialog=$('dialog'),editor=$('#editor');
const {url,key,local}=window.cmsConfig||{};
const names=['Meme','Văn mẫu','Hàng ngon','Quảng cáo','Nhật ký'];
if(!local)names.push('Duyệt bài');
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const statusText=s=>$('#status').textContent=s;
const updates=local?new BroadcastChannel('cms'):null;
let token='',state,tab=0,items=[],templatesLoaded=false;
async function api(data){
 const upload=data instanceof File;
 const response=await fetch('/content',{
  method:'POST',headers:{'X-Admin':'1','Content-Type':upload?'application/octet-stream':'application/json',
   ...(local?{}:{Authorization:'Bearer '+token,apikey:key})},
  body:upload?data:JSON.stringify({...data,version:state?.version})
 });
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'Vui lòng đăng nhập lại');
 return result;
}
async function start(){
 try{
  state=await api({op:'list'});
  $('#login').hidden=true;
  $('#account').innerHTML=local?'<a href="/" target="_blank">Xem bản trên máy ↗</a>':'<button>Đăng xuất</button>';
  if(!local)$('#account button').onclick=async()=>{
   try{await fetch(url+'/auth/v1/logout',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token}})}finally{location.reload()}
  };
  statusText('');show(0);
 }catch(e){statusText(e.message)}
}
$('#login').onsubmit=async e=>{
 e.preventDefault();
 try{
  const response=await fetch(url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});
  if(!response.ok)throw Error('Không đăng nhập được');
  token=(await response.json()).access_token;e.target.reset();await start();
 }catch(err){statusText(err.message)}
};
if(local)start();else if(url&&key)$('#login').hidden=false;else statusText('Chưa cấu hình máy chủ.');
async function moderation(data){
 const response=await fetch('/member',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)});
 if(!response.ok)throw Error((await response.json()).error||'Vui lòng đăng nhập lại');
 return data.op==='preview'?response.blob():response.json();
}
let queueVersion=0;
async function reviewQueue(version){
 try{
  const posts=await moderation({op:'queue'});
  if(version!==queueVersion)return;
  if(!posts.length){main.insertAdjacentHTML('beforeend','<p>Không có bài chờ duyệt.</p>');return}
  for(const post of posts){
   const row=document.createElement('article');
   row.style.display='block';
   row.innerHTML='<small>'+names[post.kind]+' · '+(post.guest?'Khách':'@'+esc(post.username))+' · '+new Date(post.created).toLocaleString('vi-VN')+'</small><h3 style="overflow-wrap:anywhere">'+esc(post.title)+'</h3><p style="white-space:pre-wrap">'+esc(post.body)+'</p><footer><button class="danger">Từ chối</button><button class="primary">'+(post.guest?'Duyệt':'Duyệt · +10 điểm')+'</button></footer>';
   main.append(row);
   if(post.kind===2){
    const category=document.createElement('small');
    category.textContent='Danh mục · '+(post.category||'Cộng đồng');
    row.querySelector('h3').after(category);
    const link=document.createElement('a');
    link.textContent=post.product_url;
    link.href=post.product_url;
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.style.overflowWrap='anywhere';
    row.querySelector('footer').before(link);
   }
   const buttons=row.querySelectorAll('button');
   if(post.photo){
    buttons[1].disabled=true;
    const img=document.createElement('img');
    img.style.cssText='width:100%;height:auto;max-height:450px;object-fit:contain';
    img.alt='Đang tải ảnh chờ duyệt';
    row.querySelector('p').before(img);
    moderation({op:'preview',id:post.id}).then(blob=>{
     if(!row.isConnected)return;
     img.onload=()=>{URL.revokeObjectURL(img.src);buttons[1].disabled=false};
     img.onerror=()=>{URL.revokeObjectURL(img.src);img.alt='Ảnh lỗi'};
     img.src=URL.createObjectURL(blob);
    }).catch(e=>img.alt=e.message);
   }
   buttons.forEach((button,i)=>button.onclick=async()=>{
    if(!confirm((i?(post.guest?'Đăng sản phẩm của khách?':'Đăng bài và cộng 10 điểm cho người gửi?'):'Từ chối bài này?')))return;
    buttons.forEach(b=>b.disabled=true);
    try{
     await moderation({op:'review',id:post.id,decision:i?'approve':'reject'});
     state=await api({op:'list'});
     statusText(i?(post.guest?'Đã đăng sản phẩm của khách.':'Đã đăng bài và cộng 10 điểm.'):'Đã từ chối bài.');
    }catch(e){statusText(e.message)}
    if(version===queueVersion)show(5);
   });
  }
 }catch(e){statusText(e.message)}
}
async function show(n){
 queueVersion++;
 tab=n;
 $('nav').innerHTML=names.map((s,i)=>'<button class="'+(i===n?'active':'')+'">'+s+'</button>').join('');
 document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{statusText('');show(i)});
 main.innerHTML='<h1>'+names[n]+'</h1>';
 if(n===5)return reviewQueue(queueVersion);
 if(n===4){
  const verbs={save:'Cập nhật',delete:'Xóa',ads:'Cấu hình',approve:'Duyệt bài'};
  main.innerHTML+=state.log.map(l=>'<article><div>'+verbs[l.op]+' · '+esc(l.label)+'<small>'+esc(l.actor)+' · '+new Date(l.time).toLocaleString('vi-VN')+'</small></div></article>').join('')||'Chưa có thay đổi.';
  return;
 }
 if(n===3){
  const ad=state.ads;
  main.innerHTML+='<form><label><input name="enabled" type="checkbox" '+(ad.enabled?'checked':'')+'> Bật quảng cáo Android</label><label>Xác suất sau thao tác (%)<input name="percent" type="number" min="0" max="100" required value="'+ad.percent+'"></label><label>Khoảng nghỉ giữa hai quảng cáo thao tác (giây)<input name="seconds" type="number" min="0" max="86400" required value="'+ad.seconds+'"></label><p>Quảng cáo trong danh sách xuất hiện ngẫu nhiên. Hàng ngon luôn tắt quảng cáo.</p><button class="primary">Lưu cài đặt</button></form>';
  $('main form').onsubmit=e=>{
   e.preventDefault();const f=e.target.elements;
   change('ads',{enabled:f.enabled.checked,percent:+f.percent.value,seconds:+f.seconds.value},f[3]);
  };return;
 }
 main.innerHTML+='<section><input type="search" placeholder="Tìm theo tên hoặc nội dung"><button class="primary">+ Thêm '+names[n]+'</button></section><div id="rows"></div>';
 $('section button').onclick=()=>openEditor();
 $('section input').oninput=list;
 list();
 if(n===1&&!templatesLoaded){
  statusText('Đang tải kho văn mẫu có sẵn…');
  try{
   const r=await fetch('https://ditmewibu.com/copypasta.txt',{signal:AbortSignal.timeout(10000)});
   if(!r.ok)throw Error();
   areas[1].items=parseTemplates(await r.text());templatesLoaded=true;
   if(tab===1){statusText('');list()}
  }catch{if(tab===1)statusText('Chưa tải được kho văn mẫu cũ. Bạn vẫn có thể thêm bài mới.')}
 }
}
function list(){
 const q=$('section input').value.trim().toLowerCase();
 const map=new Map(areas[tab].items.map(x=>[x.id,x]));
 for(const r of state.rows.filter(x=>x.a===tab)){
  if(r.deleted)map.delete(r.id);else map.set(r.id,{...map.get(r.id),...r});
 }
 items=[...map.values()].filter(x=>(x.title+' '+x.body+' '+x.cat).toLowerCase().includes(q)).sort((a,b)=>(b.priority||0)-(a.priority||0));
 $('#rows').innerHTML=items.map((x,i)=>{
  const src=x.src||images.memes[x.filename]||images[x.image];
  return '<article>'+(src?'<img loading="lazy" alt="" src="'+src+'">':'')+'<div><b>'+esc(x.title)+'</b><small>'+esc(x.cat)+' · '+(x.hidden?'Đang ẩn':'Công khai')+' · Ưu tiên '+(x.priority||0)+'</small></div><button data-hide="'+i+'">'+(x.hidden?'Hiện':'Ẩn')+'</button><button data-edit="'+i+'">Sửa</button></article>';
 }).join('')||'<p>Chưa có nội dung phù hợp.</p>';
 $('#rows').onclick=e=>{
  const {edit,hide}=e.target.dataset;
  if(edit!==undefined)openEditor(items[edit]);
  if(hide!==undefined){const x=items[hide];change('save',{...x,hidden:!x.hidden},e.target)}
 };
}
const clean=x=>({id:x.id,a:x.a,title:x.title,cat:x.cat||'',body:x.a===2?productDescription(x):x.body||'',use:x.a===2?'':x.use||'',url:x.url||'',src:x.src||'',hidden:!!x.hidden,priority:x.priority||0});
let busy=false;
async function change(op,item,button){
 if(busy)return;
 busy=true;button.disabled=true;
 try{
  state=await api({op,item:op==='ads'?item:clean(item)});
  updates?.postMessage('refresh');dialog.close();statusText('Đã lưu thay đổi.');
  if(tab<3)list();
 }catch(e){if(dialog.open)$('#error').textContent=e.message;else statusText(e.message)}
 finally{busy=false;button.disabled=false}
}
function openEditor(existing){
 const x=clean(existing||{a:tab,priority:1});
 const field=(label,name,attrs='')=>'<label>'+label+'<input name="'+name+'" '+attrs+'></label>';
 editor.innerHTML='<strong>'+(existing?'Sửa':'Thêm')+' '+names[tab]+'</strong><p class="danger" id="error"></p>'+
 (tab!==1?field(tab===0&&!existing?'Chọn một hoặc nhiều ảnh · tối đa 5 MB/ảnh':'Ảnh · tối đa 5 MB','photo','type="file" accept="image/png,image/jpeg,image/webp" '+(!existing?'required ':'')+(!existing&&!tab?'multiple':'')):'')+
 field(!existing&&!tab?'Tiêu đề (để trống để dùng tên tệp)':'Tiêu đề','title','maxlength="250" '+(existing||tab?'required':''))+
 field('Danh mục','cat','maxlength="120"')+'<label>'+(tab===1?'Nội dung':'Mô tả')+'<textarea name="body" '+(tab===1?'required':'')+'></textarea></label>'+
 (tab===2?field('Liên kết Shopee','url','type="url" '+(!existing||x.url?'required':'')):'')+
 (tab===0?field('Tình huống sử dụng','use'):'')+
 field('Ưu tiên (số lớn lên trước)','priority','type="number" required min="0" max="999999"')+
 '<label><input type="checkbox" name="hidden"> Ẩn bài</label><footer>'+(existing?'<button type="button" class="danger">Xóa</button>':'')+'<button type="button" id="cancel">Hủy</button><button class="primary">Lưu</button></footer>';
 const f=editor.elements;
 for(const name of ['title','cat','body','url','use','priority'])if(f[name])f[name].value=x[name]??'';
 f.hidden.checked=x.hidden;
 $('#cancel').onclick=()=>dialog.close();
 if(existing)$('footer .danger').onclick=e=>{if(confirm('Xóa vĩnh viễn bài này?'))change('delete',x,e.target)};
 editor.onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const files=Array.from(f.photo?.files||[]);
  if(!files.length)files.push(null);
  const values=Object.fromEntries(new FormData(editor));delete values.photo;
  busy=true;const button=e.submitter;button.disabled=true;
  let count=0;
  try{
   for(const file of files){
    button.textContent='Lưu '+(count+1)+'/'+files.length;
    if(file?.size>5242880)throw Error('Ảnh vượt quá 5 MB');
    const src=file?(await api(file)).src:x.src;
    const title=values.title.trim()||file?.name.replace(/\.[^.]+$/,'');
    const item=clean({...x,...values,title,src,id:x.id||'cms-'+crypto.randomUUID(),priority:+values.priority,hidden:f.hidden.checked});
    state=await api({op:'save',item});count++;
   }
   dialog.close();statusText('Đã lưu '+count+' bài.');
  }catch(err){$('#error').textContent='Đã lưu '+count+' bài. '+err.message;if(count)f.photo.value=''}
  finally{if(count)updates?.postMessage('refresh');busy=false;button.disabled=false;button.textContent='Lưu';if(tab<3)list()}
 };
 dialog.showModal();
}
