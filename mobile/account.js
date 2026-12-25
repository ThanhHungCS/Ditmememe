const memberURL='https://ditmememe-admin.npthungit1609.workers.dev/member';
const accountBox=document.createElement('dialog');
accountBox.id='member';
document.body.append(accountBox);
const sessionKey='ditmememe.session';
let session=null,profile=null,refreshJob=null;
let legacy=[];
try{legacy=JSON.parse(localStorage.getItem('ditmememe.demo.v1')||'[]').filter(id=>typeof id==='string')}catch{}
try{session=JSON.parse(localStorage.getItem(sessionKey))}catch{}
function keepSession(value){
 session=value?{access_token:value.access_token,refresh_token:value.refresh_token,expires_at:value.expires_at,email:value.user.email}:null;
 try{if(session)localStorage.setItem(sessionKey,JSON.stringify(session));else localStorage.removeItem(sessionKey)}catch{}
}
async function authRequest(path,data,token){
 const r=await fetch(cmsConfig.url+'/auth/v1/'+path,{method:'POST',headers:{apikey:cmsConfig.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
 if(r.status===204)return;
 const body=await r.json();
 if(!r.ok){
  if(path.includes('refresh_token')&&[400,401].includes(r.status))signOut();
  throw Error(r.status===429?'Quá nhiều yêu cầu. Hãy thử lại sau.':path==='signup'?'Không thể đăng ký. Kiểm tra email, tên người dùng hoặc mật khẩu.':'Thông tin đăng nhập không đúng hoặc phiên đã hết hạn.');
 }
 return body;
}
function signOut(){
 keepSession(null);profile=null;saved.clear();
 states.forEach(t=>t.only=false);
 if(location.hash==='#saved')history.replaceState(null,'','#0');
 accountBox.close();render();
}
async function member(data){
 const login=data.op==='login'||(!session&&data instanceof FormData&&data.get('kind')==='2');
 if(!login&&!session)throw Error('Vui lòng đăng nhập.');
 if(!login&&session.expires_at*1000<Date.now()+60000){
  if(!refreshJob){
   const old=session;
   refreshJob=authRequest('token?grant_type=refresh_token',{refresh_token:old.refresh_token})
    .then(v=>{if(session===old)keepSession(v)}).finally(()=>refreshJob=null);
  }
  await refreshJob;
 }
 const upload=data instanceof FormData;
 const active=session;
 const r=await fetch(memberURL,{method:'POST',headers:{...(upload?{}:{'Content-Type':'application/json'}),...(login?{}:{Authorization:'Bearer '+active.access_token})},body:upload?data:JSON.stringify(data)});
 const result=await r.json();
 if(!login&&active!==session)throw Error('Phiên đã thay đổi.');
 if(!r.ok){if(r.status===401&&!login)signOut();throw Error(result.error||'Không thể kết nối.')}
 return result;
}
function updateProfile(value){
 profile=value;saved=new Set(value.saved);
 document.querySelectorAll('[data-do=save]').forEach(button=>{
  const item=all.find(x=>x.id===button.dataset.id);
  if(item)paintSave(button,item);
 });
 const button=$('[data-do=account]');
 if(button)button.innerHTML=accountIcon();
}
let writes=Promise.resolve();
function saveMemberItem(item,save){
 const currentSession=session;
 const task=writes.then(async()=>{
  if(!session||session.email!==currentSession?.email)throw Error('Vui lòng đăng nhập lại.');
  updateProfile(await member({op:'bookmark',kind:item.a,item:item.id,save}));
 });
 writes=task.catch(()=>{});
 return task;
}
function accountIcon(){
 return profile?escapeText((profile.username||session.email)[0].toUpperCase()):'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg>';
}
const usernameField='<label>Tên người dùng<input name="username" required autocomplete="username" pattern="[A-Za-z0-9_]{3,24}" maxlength="24"></label><small>3–24 ký tự gồm chữ không dấu, số hoặc dấu gạch dưới.</small>';
const option=(action,label)=>'<button type="button" data-page="'+action+'">'+label+'</button>';
function panel(page=profile?'profile':'login',message=''){
 let title,content,submit;
 if(page==='profile'){
  title=profile.username?'@'+escapeText(profile.username):'Tài khoản';
  content='<small>'+escapeText(session.email)+'</small><div class="balance">'+profile.points+' điểm</div>'+
   (legacy.length?option('import','Nhập mục đã lưu trước đây trên máy'):'')+
   option('meme','+ Đóng góp meme')+option('text','+ Đóng góp văn mẫu')+option('rename','Đổi tên người dùng')+
   '<h3>Đóng góp gần đây</h3>'+(profile.posts.map(p=>'<p>'+escapeText(p.title)+'<small>'+({pending:'Chờ duyệt',rejected:'Không được duyệt',approved:'Đã duyệt · +'+p.reward+' điểm'})[p.status]+'</small></p>').join('')||'<small>Chưa có bài đóng góp.</small>')+option('logout','Đăng xuất');
 }else if(page==='rename'){
  title='Đổi tên người dùng';content=usernameField+'<small>Tối đa 2 lần trong 30 ngày.</small>';submit='Lưu tên mới';
 }else if(['meme','text','product'].includes(page)){
  const product=page==='product',image=page!=='text';
  title=product?'Đăng sản phẩm Hàng ngon':image?'Đóng góp meme':'Đóng góp văn mẫu';
  content=(product&&!session?'<small>Sản phẩm sẽ hiển thị sau khi được duyệt.</small>':'<small>Bạn nhận 10 điểm khi bài được duyệt và đăng.</small>')+'<label>'+(product?'Tên sản phẩm':'Tiêu đề')+'<input name="title" required maxlength="160"></label>'+
   (product?'<label>Danh mục<input name="category" list="product-categories" placeholder="Ví dụ: Máy tính, Sách, Skincare" required maxlength="120"></label><datalist id="product-categories">'+[...new Set(areas[2].items.map(x=>x.cat).filter(Boolean))].map(cat=>'<option value="'+escapeText(cat)+'"></option>').join('')+'</datalist><label>Link Shopee của bạn<input name="product_url" type="url" placeholder="https://s.shopee.vn/…" required maxlength="2048"></label><small>Nút Mua ngay sẽ mở đúng đường dẫn bạn gửi, kể cả link tiếp thị liên kết.</small>':'')+
   (image?'<label>Ảnh JPG, PNG hoặc WebP · tối đa 5 MB<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required></label>':'')+
   '<label>'+(image?'Mô tả (tùy chọn)':'Nội dung')+'<textarea name="body" maxlength="12000" '+(image?'':'required')+'></textarea></label>';
  submit='Gửi duyệt';
 }else{
  const reg=page==='signup';
  title=submit=reg?'Tạo tài khoản':'Đăng nhập';
  content=(reg?usernameField+'<label>Email<input name="identity" type="email" autocomplete="email" required></label>':'<label>Email hoặc tên người dùng<input name="identity" autocomplete="username" autocapitalize="none" required></label>')+
   '<label>Mật khẩu<input type="password" name="password" autocomplete="'+(reg?'new':'current')+'" '+(reg?'minlength="8" placeholder="Ít nhất 8 ký tự"':'')+' required></label>';
 }
 accountBox.innerHTML='<form><div class="memberTitle"><h2>'+title+'</h2>'+option('close','×')+'</div>'+content+'<div role="status"></div>'+
 (submit?'<button class="submit">'+submit+'</button>':'')+(page==='login'?option('signup','Chưa có tài khoản? Đăng ký'):page==='signup'?option('login','Đã có tài khoản? Đăng nhập'):page==='product'?option('close','Hủy'):submit?option('profile','Quay lại'):'')+'</form>';
 const status=accountBox.querySelector('[role=status]');
 status.textContent=message;
 if(!accountBox.open){
  window.trialAds?.suspend?.(true);
  accountBox.showModal();
 }
 accountBox.scrollTop=0;
 accountBox.querySelector('form').onsubmit=async e=>{
  e.preventDefault();
  const form=e.target,values=new FormData(form),fields=Object.fromEntries(values);
  form.querySelectorAll('button').forEach(el=>el.disabled=true);
  status.textContent='Đang xử lý…';
  try{
   if(page==='login'||page==='signup'){
    const email=fields.identity.trim(),password=fields.password;
    const result=page==='signup'?await authRequest('signup',{email,password,data:{username:fields.username}}):
     email.includes('@')?await authRequest('token?grant_type=password',{email,password}):await member({op:'login',username:email,password});
    if(!result.access_token)throw Error('Hãy xác nhận email rồi đăng nhập.');
    keepSession(result);
    updateProfile(await member({op:'me'}));accountBox.close();notify('Đã đăng nhập');
   }else if(page==='rename'){
    updateProfile(await member({op:'rename',username:fields.username}));panel('profile','Đã lưu tên mới.');
   }else{
    if(page==='product'&&!fields.category?.trim())throw Error('Hãy nhập danh mục sản phẩm.');
    if(fields.photo?.size>5242880)throw Error('Ảnh vượt quá 5 MB.');
    values.set('kind',page==='product'?'2':page==='meme'?'0':'1');values.set('op','submit');
    const result=await member(values);
    if(!result.pending)updateProfile(result);
    if(page==='product'){accountBox.close();notify('Đã gửi sản phẩm chờ duyệt.')}
    else panel('profile','Đã gửi bài chờ duyệt.');
   }
  }catch(err){status.textContent=err.message}
  finally{form.querySelectorAll('button').forEach(el=>el.disabled=false)}
 };
}
accountBox.onclick=async e=>{
 const page=e.target.closest('button')?.dataset.page;
 if(!page)return;
 if(page==='import'){
  if(!confirm('Nhập các mục cũ trên thiết bị này vào tài khoản đang đăng nhập?'))return;
  e.target.disabled=true;
  let count=0;
  for(const id of [...legacy]){
   const kind=id.startsWith('m-')?0:id.startsWith('v-')?1:id.startsWith('2-')||id==='keyboard-rainbow'?2:all.find(x=>x.id===id)?.a;
   if(kind===undefined)continue;
   if(!saved.has(id)){
    try{await saveMemberItem({id,a:kind},true);count++}catch{continue}
   }
   legacy=legacy.filter(x=>x!==id);
  }
  try{localStorage.setItem(key,JSON.stringify(legacy))}catch{}
  if(accountBox.open)panel('profile','Đã nhập '+count+' mục.'+(legacy.length?' Còn '+legacy.length+' mục chưa nhập.':''));
 }else if(page==='close')accountBox.close();
 else if(page==='logout'){authRequest('logout?scope=local',{},session.access_token).catch(()=>{});signOut()}
 else panel(page);
};
accountBox.onclose=()=>{accountBox.replaceChildren();window.trialAds?.suspend?.(false)};
async function refreshProfile(){
 if(!session)return;
 try{await writes;updateProfile(await member({op:'me'}))}
 catch{if(session)notify('Chưa tải được tài khoản. Hãy kiểm tra kết nối.')}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshProfile()});
