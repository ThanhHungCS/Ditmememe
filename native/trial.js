(() => {
  // Local preview provider. No SDK, tracking or external links.
  const settings={rate:0.35,interval:180000,spacing:[5,6]};
  const key='ditmememe.trial.lastAction';
  let last=-Infinity,area=-1,modal,feedList,slots=[];
  try{last=Number(localStorage.getItem(key)??-Infinity)}catch{}
  function eligible(){
    return (area===0||area===1)&&!document.hidden&&!modal&&Date.now()-last>=settings.interval;
  }
  function record(){
    last=Date.now();
    try{localStorage.setItem(key,String(last))}catch{}
  }
  function clear(){
    feedList=null; slots=[];
    modal?.close();
    modal?.remove();
    modal=null;
    area=-1;
  }
  function creative(){
    const ad=document.createElement('aside');
    ad.className='trial-card';
    ad.innerHTML='<small>Quảng cáo · Bản thử</small><div class="trial-art" aria-hidden="true">☕</div><h3>Đến giờ nghỉ rồi!</h3><p>Thư giãn một chút cùng cà phê Mây.</p>';
    return ad;
  }
  function feed(tab,library,list){
    area=tab;
    if(tab!==0&&tab!==1)return;
    // Keep placements stable when a save or a search redraws this list.
    if(feedList!==list){feedList=list;slots=[]}
    const cards=[...list.querySelectorAll(':scope > .card:not(.trial-card)')];
    if(cards.length<2)return;
    const spacing=settings.spacing[tab];
    for(let group=0;group*spacing<cards.length-1;group++){
      const start=group*spacing;
      const end=Math.min(start+spacing,cards.length-1);
      if(group && end-start<3)break;
      const first=start+(group?2:0);
      slots[group]??=Math.random();
      const index=first+Math.floor(slots[group]*(end-first));
      const ad=creative();
      ad.classList.add('card');
      cards[index].after(ad);
    }
  }
  function action(tab,kind){
    if(tab!==area||!eligible()||Math.random()>=settings.rate)return;
    if(kind!=='save'&&kind!==(tab===0?'download':'copy'))return;

    const box=document.createElement('dialog');
    box.className='trial-dialog';
    const close=document.createElement('button');
    close.textContent='Đóng ×';
    close.onclick=()=>box.close();
    box.append(close,creative());
    document.body.append(box);
    box.onclose=()=>{box.remove();if(modal===box)modal=null};
    try{box.showModal();modal=box;record()}catch{box.remove()}
  }
  window.trialAds={clear,feed,action,detail(tab){clear();area=tab}};
})();

