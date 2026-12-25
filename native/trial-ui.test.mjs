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
await size(390);await call('Page.navigate',{url:new URL('www/index.html',import.meta.url).href});await wait(650);

await check("document.querySelectorAll('#list .trial-card').length>1");
await run("go(1)");
for(let i=0;i<140&&await run('loading');i++)await wait(100);
await check("document.querySelectorAll('#list .trial-card').length>1");
await run("areas.slice(0,2).forEach(area=>area.items.slice(0,3).forEach(x=>saved.add(x.id)));go('saved')");
await check("document.querySelectorAll('#list .trial-card').length===1");
await check("document.querySelector('.saved-tabs button:last-child').click();document.querySelectorAll('#list .trial-card').length===1");
await check("go(2);!document.querySelector('.trial-card')");
await call('Browser.close');ws.close();
}finally{proc.kill()}
