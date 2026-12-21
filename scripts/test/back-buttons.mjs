// 全站返回按钮的悬停手感，手机笔记只有一个目录
import {phone,end,sl,SHOTS} from './browser.mjs';setTimeout(()=>{console.log('超时');end()},120000);
const U=process.argv[2]||process.env.U||'http://127.0.0.1:8961/';
const b=await phone('pc',9806,1440,900,2),a=await phone('ph',9807,390,844,3);
const hov=async(p,sel)=>{const r=await p.ev(`(e=>e?(r=>[r.x+8,r.y+r.height/2])(e.getBoundingClientRect()):null)(document.querySelector('${sel}'))`);if(!r)return'无';await p.s('Input.dispatchMouseEvent',{type:'mouseMoved',x:r[0],y:r[1]});await sl(450);return p.ev(`getComputedStyle(document.querySelector('${sel} .back-arrow')).transform`)};
try{
await b.go(U+'notes/streaming-table.html');await sl(1500);console.log('笔记返回悬停',await hov(b,'.n-back'),'| 文字',await b.ev(`document.querySelector('.n-back').textContent`));
await b.go(U+'ahs-demo.html');await sl(1500);console.log('演示页返回悬停',await hov(b,'.n-back'));
await b.go(U+'#photos-1');await sl(2500);console.log('相册返回',await hov(b,'.work__back'));
await a.go(U+'notes/streaming-table.html');await sl(1500);console.log('手机目录',await a.ev(`JSON.stringify({inline:!!document.querySelector('.n-toc'),topbtn:!!document.querySelector('.n-tocbtn')})`));
await a.tap('.n-tocbtn');await sl(600);console.log('顶栏目录打开',await a.ev(`!document.querySelector('.n-tocpop').hidden`));await a.shot('bk-ph-toc');
await a.go(U+'notes/streaming-table.html');await sl(1200);await a.shot('bk-ph-top');
}catch(e){console.log(e)}end()
