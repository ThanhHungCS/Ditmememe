export function initial(){
 return {version:0,rows:[],ads:{enabled:true,percent:35,seconds:180},log:[]};
}
export function published({version,rows,ads}){
 return {version,ads,rows:rows.map(r=>r.hidden?{id:r.id,hidden:true}:r)};
}
function check(ok){if(!ok)throw Error("Dữ liệu không hợp lệ")}
function integer(n,max){check(Number.isInteger(n)&&n>=0&&n<=max);return n}
function str(value,max){check(typeof value==="string"&&value.length<=max);return value.trim()}
export function edit(state,input,actor,assets){
 if(input.version!==state.version)throw Error("Dữ liệu đã thay đổi. Tải lại trang trước khi sửa.");
 let {rows,ads,version,log}=state;
 const {op,item}=input;
 let label="Quảng cáo";
 if(op==="ads"){
  check(typeof item.enabled==="boolean");
  ads={enabled:item.enabled,percent:integer(item.percent,100),seconds:integer(item.seconds,86400)};
 }else{
  const id=str(item.id,500);
  check(/^(m-|v-|2-|keyboard-rainbow|cms-)[\w.%()!~*-]*$/.test(id));
  const old=rows.find(x=>x.id===id);
  check(!old?.deleted);
  const a=integer(item.a,2);
  check(!old||old.a===a);
  label=str(item.title,250);check(label);
  let row={id,a,hidden:true,deleted:true};
  if(op==="save"){
   const body=str(item.body,50000),cat=str(item.cat,120),use=str(item.use,2000);
   const url=a===2?str(item.url,2048):"";
   if(url)check(/^https:\/\/(s\.)?shopee\.vn\/[^\s"<>]+$/i.test(url));
   const src=a===1?"":str(item.src,1000);
   if(src)check(src.startsWith(assets+"/")&&/^[a-f0-9-]{36}\.(png|webp|jpg)$/.test(src.slice(assets.length+1)));
   if(id.startsWith("cms-"))check(a===1?body:src&&(a!==2||url));
   check(typeof item.hidden==="boolean");
   row={id,a,title:label,cat,body,use,url,src,hidden:item.hidden,priority:integer(item.priority,999999)};
   if(a===2){
    row.body=[body,use].filter(Boolean).join('\n').replace(/[ \t]*[|][ \t]*/g,'\n');
    row.use='';
   }
  }else check(op==="delete");
  rows=[row,...rows.filter(x=>x.id!==id)];
 }
 return {version:version+1,rows,ads,log:[{actor,op,label,time:new Date().toISOString()},...log].slice(0,200)};
}
export function imageName(bytes){
 const sig=(...s)=>s.every((v,i)=>bytes[i]===v);
 const ext=sig(255,216,255)?"jpg":sig(137,80,78,71,13,10,26,10)?"png":sig(82,73,70,70)&&new TextDecoder().decode(bytes.slice(8,12))==="WEBP"?"webp":null;
 if(!ext||bytes.length>5*1024*1024)throw Error("Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB");
 return crypto.randomUUID()+"."+ext;
}
