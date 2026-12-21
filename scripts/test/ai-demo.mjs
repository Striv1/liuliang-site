// 分析助手 / 本体助手的演示能播完，切截图高度不跳
import {phone,end,sl,SHOTS} from './browser.mjs';setTimeout(()=>{console.log('超时');end()},150000);
const U=process.argv[2]||process.env.U||'http://127.0.0.1:8961/';
const b=await phone('pc',9808,1440,900,2),a=await phone('ph',9809,390,844,3);
try{
await b.go(U);await b.ev(`localStorage.setItem('liuliang-theme','light');1`);await b.go(U+'#work-3');await sl(1500);await b.shot('run-pc-1');await sl(1800);await b.shot('run-pc-2');await sl(3500);await b.shot('run-pc-3');
console.log('pc',await b.ev(`JSON.stringify({steps:[...document.querySelectorAll('.run__steps li')].map(l=>l.dataset.s),a:document.querySelector('.run__a').textContent.length,replay:!document.querySelector('.run__replay').hidden,h:document.querySelector('.work__shot').getBoundingClientRect().height|0,w:document.querySelector('.work__shot').getBoundingClientRect().width|0})`));
await b.tap('.work__thumbs [data-shot="1"]');await sl(500);console.log('切截图',await b.ev(`JSON.stringify({run:document.querySelector('.work__run').hidden,img:document.querySelector('.work__shot img').getAttribute('src').slice(-20),h:document.querySelector('.work__shot').getBoundingClientRect().height|0})`));
await b.tap('.work__thumbs [data-shot="0"]');await sl(300);await b.shot('run-pc-0');
await b.go(U+'#work-1');await sl(1500);console.log('本体中心无演示',await b.ev(`document.querySelector('.work__run').hidden+' '+document.querySelectorAll('.work__runtab').length`));
await a.go(U);await a.ev(`localStorage.setItem('liuliang-theme','dark');1`);await a.go(U+'#work-2');await sl(7500);await a.shot('run-ph-dark');
console.log('ph',await a.ev(`JSON.stringify({steps:[...document.querySelectorAll('.run__steps li')].map(l=>l.dataset.s).join(),h:document.querySelector('.work__shot').getBoundingClientRect().height|0})`));
await a.go(U+'en.html#work-3');await sl(7500);await a.shot('run-ph-en');
}catch(e){console.log(e)}end()
