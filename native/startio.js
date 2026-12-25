(() => {
  const sdk=window.Capacitor?.Plugins?.StartAds;
  if(!sdk || !window.Capacitor.isNativePlatform())return;
  let policy={enabled:true,percent:35,seconds:180};
  let version=0, timer,ro,area=-1;
  function clear(){
    version++;
    area=-1;
    clearTimeout(timer);
    ro?.disconnect();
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
      list.before(check);
    }).catch(()=>{});
    sdk.screen({tab,count:0}).catch(()=>{});
    const token=version;
    const cards=[...list.querySelectorAll(':scope > .card')];
    const step=tab===0?5:6;
    const targets=[];
    for(let start=0;start<cards.length-1 && targets.length<5;start+=step){
      const end=Math.min(start+step,cards.length-1);
      if(start&&end-start<3)break;
      const first=start+(start?2:0);
      targets.push(cards[first+Math.floor(Math.random()*(end-first))]);
    }
    timer=setTimeout(async()=>{
      try{
        const response=await sdk.screen({tab,count:targets.length});
        if(version!==token||!response?.count)return;
        const slots=targets.slice(0,response.count).map(target=>{
          const slot=document.createElement('aside');
          slot.className='card';
          slot.style.height='210px';
          target.after(slot);
          return slot;
        });
        if(tab===0)packCards();
        const position=()=>requestAnimationFrame(()=>{
          if(version!==token)return;
          slots.forEach((slot,index)=>{
            const rect=slot.getBoundingClientRect();
            sdk.position({tab,index,x:Math.round(rect.left),y:Math.round(rect.top+scrollY),width:Math.round(rect.width)}).catch(()=>{});
          });
        });
        ro=new ResizeObserver(position);
        ro.observe(list);
        slots.forEach(slot=>ro.observe(slot));
        position();
      }catch{ /* Ad unavailable. Keep the feed usable. */ }
    },300);
  }
  window.trialAds={clear,feed,
    configure(value){if(value)policy=value},
    detail(tab){clear();if(policy.enabled&&tab!==2){area=tab;sdk.screen({tab,count:0}).catch(()=>{})}},
    action(tab,kind){if(tab===area&&tab!==2)sdk.action({tab,kind,percent:policy.percent,seconds:policy.seconds}).catch(()=>{})}
  };
})();

