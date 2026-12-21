// 无头 Chrome 小工具：phone(名字, 端口, 宽, 高, 像素比)，宽度小于 600 按手机模拟。
// 截图存到 SHOTS（默认 /tmp/liuliang-shots），额外启动参数放 CHROME_ARGS
import fs from 'fs';import {spawn} from 'child_process';
export const SHOTS=process.env.SHOTS||'/tmp/liuliang-shots';fs.mkdirSync(SHOTS,{recursive:true});
export const sl=t=>new Promise(r=>setTimeout(r,t));const all=[];
export const phone=async(name,port,W,H,d=1)=>{const dir='/tmp/liuliang-chrome/p'+port;fs.mkdirSync(dir,{recursive:true});
const c=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--mute-audio','--remote-debugging-port='+port,'--user-data-dir='+dir,'--enable-gpu','--use-angle=metal',...(process.env.CHROME_ARGS||'').split(' ').filter(Boolean),'about:blank'],{stdio:'ignore'});all.push(c);let t;
for(let i=0;i<40&&!t;i++){await sl(300);try{t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type=='page')}catch{}}
const w=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>w.onopen=r);let id=0;const p={};
w.onmessage=e=>{const m=JSON.parse(e.data);if(p[m.id])p[m.id](m.result);if(m.method=='Runtime.exceptionThrown')console.log(name,'EXC',JSON.stringify(m.params.exceptionDetails).slice(0,700));if(m.method=='Runtime.consoleAPICalled'&&m.params.type!='log')console.log(name,'LOG',m.params.args.map(a=>a.value||a.description).join(' ').slice(0,500))};
const s=(method,params={})=>new Promise(r=>{p[++id]=r;w.send(JSON.stringify({id,method,params}))});
const ev=async x=>{const r=await s('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true,userGesture:true});return r.exceptionDetails?'ERR '+JSON.stringify(r.exceptionDetails).slice(0,300):r.result.value};
const shot=async n=>fs.writeFileSync(SHOTS+'/'+n+'.jpg',Buffer.from((await s('Page.captureScreenshot',{format:'jpeg',quality:88})).data,'base64'));
await s('Runtime.enable');await s('Network.enable');await s('Network.setCacheDisabled',{cacheDisabled:true});await s('Page.enable');
await s('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:d,mobile:W<600});await s('Emulation.setTouchEmulationEnabled',{enabled:W<600});
const go=async u=>{await s('Page.navigate',{url:u})},until=async(x,ms=30000)=>{const t=Date.now();while(Date.now()-t<ms){if(await ev(x)===true)return true;await sl(80)}console.log(name,'等不到',x);return false};
const tap=async q=>{const b=await ev(`(()=>{const e=document.querySelector('${q}');if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);if(!b)return console.log(name,'没有',q);const[x,y]=b;if(W<600){await s('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await sl(40);await s('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await s('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await s('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1})}};
return {name,s,ev,shot,go,until,tap}};
export const end=()=>{all.forEach(c=>c.kill());process.exit()};
