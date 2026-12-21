// 项目图标：浅色、深色、切换主题时换图，弹窗里的图标
import {phone,end,sl,SHOTS} from './browser.mjs';setTimeout(()=>{console.log('超时');end()},150000);
const U=process.argv[2]||process.env.U||'http://127.0.0.1:8961/';
const a=await phone('手机',9791,390,844,3),b=await phone('电脑',9792,1440,900,1);
try{
const srcs=p=>p.ev(`JSON.stringify([...document.querySelectorAll('img.project-icon')].map(i=>i.getAttribute('src').replace(/^.*projects\\//,'')+':'+i.naturalWidth))`);
await a.go(U);await a.ev(`localStorage.setItem('liuliang-theme','light');1`);await a.go(U);await sl(2500);await a.shot('ap-ph-light');console.log('手机浅',await srcs(a));
await a.ev(`localStorage.setItem('liuliang-theme','dark');1`);await a.go(U);await sl(2500);await a.shot('ap-ph-dark');console.log('手机深',await srcs(a));
await a.tap('.theme-toggle');await sl(1800);console.log('切到浅',await srcs(a));await a.tap('.theme-toggle');await sl(1800);console.log('再切深',await srcs(a));
await b.go(U);await b.ev(`localStorage.setItem('liuliang-theme','light');1`);await b.go(U);await sl(2500);
const p=await b.ev(`(r=>({x:r.x+r.width/2,y:r.y+r.height/2}))(document.querySelector('.project-icon').getBoundingClientRect())`);
await b.s('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x,y:p.y});await sl(1500);await b.shot('ap-pc-hover');
console.log('说明卡',await b.ev(`(document.querySelector('.thought__icon')||{}).getAttribute?.('src')`));
await b.tap('.projects a');await sl(1200);await b.shot('ap-pc-work');console.log('弹窗',await b.ev(`document.querySelector('.work__icon').getAttribute('src')+':'+document.querySelector('.work__icon').naturalWidth`));
}catch(e){console.log(e)}end()
