// 动效：项目图标悬停、图标切换、弹窗打开关闭
import {phone,end,sl,SHOTS} from './browser.mjs';setTimeout(()=>{console.log('超时');end()},120000);
const U=process.argv[2]||process.env.U||'http://127.0.0.1:8961/';
const b=await phone('电脑',9804,1440,900,2);
try{await b.go(U);await b.ev(`localStorage.setItem('liuliang-theme','light');1`);await b.go(U);await sl(2600);
const r=await b.ev(`[...document.querySelectorAll('.projects a')].map(a=>{const q=a.getBoundingClientRect();return [q.x+q.width/2,q.y+20]})`);
await b.s('Input.dispatchMouseEvent',{type:'mouseMoved',x:r[1][0],y:r[1][1]});await sl(600);
console.log('悬停第2个',await b.ev(`JSON.stringify([...document.querySelectorAll('.project-icon')].map(i=>getComputedStyle(i).transform.replace('matrix','').slice(0,40)))`));
await b.s('Input.dispatchMouseEvent',{type:'mouseMoved',x:5,y:5});await sl(500);
const t0=Date.now();await b.tap('.theme-toggle');await sl(120);console.log('切主题120ms',await b.ev(`(a=>a.length+' '+(a[0]&&a[0].playState))(document.querySelector('.clock__sky svg').getAnimations())`));await sl(1500);
await b.tap('.sound-toggle');await sl(100);console.log('声音100ms',await b.ev(`document.querySelector('.sound-toggle svg').getAnimations().length`));await b.tap('.sound-toggle');
await b.tap('.projects a');await sl(120);console.log('弹窗开120ms',await b.ev(`(d=>d.getAnimations().map(a=>a.effect.getTiming().duration).join())(document.querySelector('dialog[open]'))`));await sl(600);
await b.s('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await sl(400);console.log('关后',await b.ev(`!!document.querySelector('dialog[open]')`));
}catch(e){console.log(e)}end()
