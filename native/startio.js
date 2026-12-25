(() => {
  const sdk=window.Capacitor?.Plugins?.StartAds;
  if(!sdk || !window.Capacitor.isNativePlatform())return;
  let policy={enabled:true,percent:35,seconds:180};
  let version=0, timer,ro,area=-1,reposition,track;
  const plans=new Map();
  function clear(){
    version++;
    area=-1;
    clearTimeout(timer);
    ro?.disconnect();
    if(track)removeEventListener('scroll',track);
    reposition=undefined;
    sdk.screen({tab:-1}).catch(()=>{});
  }
  function feed(tab,library,list){
    clear();
    if(!policy.enabled||tab!==0&&tab!==1)return;
    area=tab;
    sdk.status().then(result=>{
      if(!result?.full || token!==version || library || document.querySelector('#adcheck'))return;
      const check=document.createElement('button');
      check.id='adcheck';check.className='copy';check.style.marginTop='12px';
      check.textContent='Kiểm tra Start.io · Test';
      check.onclick=async()=>{
        const state=await sdk.status();
        alert('Start.io 5.5.2 · Test\nNative: '+state.nativeAd+'\nToàn màn hình: '+state.full);
      };
      list.after(check);
    }).catch(()=>{});
    sdk.screen({tab,count:0}).catch(()=>{});
    const token=version;
    const cards=[...list.querySelectorAll(':scope > .card')];
    const step=tab===0?5:6;
    const ids=cards.map(card=>card.querySelector('.open').dataset.id);
    const key=tab+':'+library+':'+ids.join(',');
    if(!plans.has(key)){
      const targets=[];
      for(let start=0;start<cards.length-1 && targets.length<5;start+=step){
        const end=Math.min(start+step,cards.length-1);
        if(start&&end-start<3)break;
        const first=start+(start?2:0);
        targets.push(first+Math.floor(Math.random()*(end-first)));
      }
      if(plans.size>=40)plans.delete(plans.keys().next().value);
      plans.set(key,targets);
    }
    // Reserve the final layout synchronously, before the first masonry pass.
    const slots=plans.get(key).map((target,i)=>{
      const slot=document.createElement('aside');
      slot.className='card';
      slot.style.cssText='height:210px;overflow:hidden;background:#f4f7fc;display:grid;place-items:center;text-align:center;color:#62718c';
      const hint=document.createElement('small');
      hint.style.cssText='padding:16px;visibility:hidden';
      hint.textContent=['Nhấn biểu tượng lưu để xem lại trong Đã lưu.',tab?'Nhấn Sao chép để dùng ngay văn mẫu.':'Mở meme để tải ảnh gốc hoặc chia sẻ.','Tìm nhanh bằng từ khóa không dấu.'][i%3];
      slot.append(hint);
      cards[target].after(slot);
      return slot;
    });
    if(!slots.length)return;
    const passed=new Set();
    track=()=>slots.forEach(slot=>{
      if(slot.getBoundingClientRect().top<0)passed.add(slot);
    });
    addEventListener('scroll',track,{passive:true});
    timer=setTimeout(async()=>{
      try{
        const response=await sdk.screen({tab,count:slots.length});
        if(version!==token)return;
        track();
        removeEventListener('scroll',track);
        if(!response?.count)return;
        const active=slots.filter(slot=>!passed.has(slot)).slice(0,response.count);
        if(!active.length)return;
        const nav=document.querySelector('#app > nav');
        const position=()=>requestAnimationFrame(()=>{
          if(version!==token)return;
          const bottomInset=nav && getComputedStyle(nav).position==='fixed'
            ? Math.max(0,Math.ceil(innerHeight-nav.getBoundingClientRect().top)+1) : 0;
          active.forEach((slot,index)=>{
            const rect=slot.getBoundingClientRect();
            sdk.position({tab,index,bottomInset,x:Math.round(rect.left),y:Math.round(rect.top+scrollY),width:Math.round(rect.width)}).catch(()=>{});
          });
        });
        reposition=position;
        ro=new ResizeObserver(position);
        ro.observe(list);
        if(nav)ro.observe(nav,{box:'border-box'});
        active.forEach(slot=>ro.observe(slot));
        cards.forEach(card=>ro.observe(card));
        position();
        active.forEach(slot=>slot.setAttribute('aria-label','Quảng cáo'));
      }catch{ /* Keep the reserved space when the SDK is offline. */ }
      finally{
        if(version===token){
          removeEventListener('scroll',track);
          slots.forEach(slot=>{
            if(!slot.hasAttribute('aria-label'))slot.firstChild.style.visibility='visible';
          });
        }
      }
    },100);
  }
  window.trialAds={clear,feed,
    suspend(hidden){sdk.suspend({hidden}).catch(()=>{})},
    reposition(){reposition?.()},
    configure(value){if(value)policy=value},
    detail(tab){clear();if(policy.enabled&&tab!==2){area=tab;sdk.screen({tab,count:0}).catch(()=>{})}},
    action(tab,kind){if(tab===area&&tab!==2)sdk.action({tab,kind,percent:policy.percent,seconds:policy.seconds}).catch(()=>{})}
  };
})();

