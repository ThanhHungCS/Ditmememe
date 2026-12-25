import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
let time=200000,roll=0,shown=0,inline=0;
const node=()=>({classList:{add(){}},append(){},showModal(){shown++},remove(){},close(){this.onclose?.()}});
const ctx={window:{},document:{body:node(),createElement:node},Date:{now:()=>time},Math:{min:Math.min,floor:Math.floor,random:()=>roll},packCards(){},
 IntersectionObserver:class{constructor(cb){this.cb=cb}observe(el){this.el=el}disconnect(){}}
};
vm.runInNewContext(fs.readFileSync('trial.js','utf8'),ctx);
const ads=ctx.window.trialAds;
const list={querySelectorAll:()=>Array.from({length:12},()=>({isConnected:true,after(){inline++}}))};
for(const [tab,kind] of [[0,'download'],[0,'save'],[1,'copy'],[1,'save']]){
 ads.detail(tab);
 roll=.35;ads.action(tab,kind);assert.equal(shown,0);
 roll=.34;ads.action(tab,kind);assert.equal(shown,1);
 ads.detail(tab);ads.action(tab,kind);assert.equal(shown,1);
 time+=179999;inline=0;ads.feed(tab,true,list);assert.ok(inline>0);ads.action(tab,kind);assert.equal(shown,1);time++;ads.action(tab,kind);assert.equal(shown,2);ads.clear();time+=180000;shown=0;
}
ads.feed(2,false,list);ads.action(2,'save');assert.equal(shown,0);
ads.feed(0,false,list);ads.detail(2);ads.action(0,'download');assert.equal(shown,0);
console.log('OK');


