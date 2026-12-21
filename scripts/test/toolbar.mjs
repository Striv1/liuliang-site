// 右上角胶囊：深浅色、EN、声音三个按钮
import {phone,end,sl,SHOTS} from './browser.mjs';import fs from 'fs';setTimeout(()=>{console.log('超时');end()},150000);
const U=process.argv[2]||process.env.U||'http://127.0.0.1:8961/';
const a=await phone('手机',9793,390,844,3),b=await phone('电脑',9794,1440,900,2),c=await phone('小屏',9795,375,667,2);
const clipTR=async(p,n,w)=>{const r=await p.ev(`(r=>({x:r.x-30,y:Math.max(0,r.y-20),width:r.width+60,height:r.height+40}))(document.querySelector('.prefs').getBoundingClientRect())`);fs.writeFileSync(SHOTS+'/'+n+'.jpg',Buffer.from((await p.s('Page.captureScreenshot',{format:'jpeg',quality:93,clip:{...r,scale:1}})).data,'base64'))};
try{
for(const [p,nm] of [[a,'ph'],[b,'pc']])for(const th of ['light','dark']){await p.go(U);await p.ev(`localStorage.setItem('liuliang-theme','${th}');1`);await p.go(U);await sl(2500);await clipTR(p,`pf-${nm}-${th}`);
 console.log(nm,th,await p.ev(`JSON.stringify({prefs:(r=>[r.x|0,r.y|0,r.width|0,r.height|0])(document.querySelector('.prefs').getBoundingClientRect()),kids:[...document.querySelector('.prefs').children].map(e=>e.className+':'+(e.getBoundingClientRect().width|0)),fixedSound:getComputedStyle(document.querySelector('.sound-toggle')).position})`));}
await b.shot('pf-pc-full');
const before=await b.ev(`document.querySelector('.sound-toggle').getAttribute('aria-label')`);await b.tap('.sound-toggle');await sl(400);const after=await b.ev(`document.querySelector('.sound-toggle').getAttribute('aria-label')`);console.log('声音',before,'→',after);await b.tap('.sound-toggle');
await b.tap('.theme-toggle');await sl(1500);console.log('切主题后',await b.ev(`document.documentElement.dataset.theme`));
await a.shot('pf-ph-full');
await c.go(U);await sl(2500);await c.shot('pf-se-full');console.log('SE',await c.ev(`JSON.stringify([(r=>[r.y|0,r.bottom|0])(document.querySelector('.prefs').getBoundingClientRect()),(r=>[r.y|0])(document.querySelector('.shell').getBoundingClientRect()),document.documentElement.scrollHeight,innerHeight])`));
}catch(e){console.log(e)}end()
