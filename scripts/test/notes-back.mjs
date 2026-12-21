// 笔记：返回、点击区、排序和滚动位置能恢复
import {phone,end,sl,SHOTS} from './browser.mjs';setTimeout(()=>{console.log('超时');end()},150000);
const U=process.argv[2]||process.env.U||'http://127.0.0.1:8961/';const a=await phone('子页',9618,390,750,2);
const where=async()=>(await a.ev(`location.pathname+location.search+location.hash+' | '+(document.querySelector('dialog[open]')?.className||'')+' | y='+Math.round(scrollY)`));
const st=async t=>console.log(t.padEnd(16),'|',await where());
try{
// 站内：首页 → 演示与现场 → 演示页 → ← 返回
await a.go(U);await a.until(`!!document.querySelector('.media-open')`);await sl(800);await a.tap('.media-open');await sl(800);await st('演示与现场');
await a.ev(`location.href=document.querySelector('dialog[open] a[href*="ahs-demo"]').href;1`);await sl(1500);await st('演示页');
const r=await a.ev(`JSON.stringify((r=>[r.width,r.height].map(Math.round))(document.querySelector('.n-back').getBoundingClientRect()))`);console.log('返回点击区',r);await a.shot('s-demo');
await a.tap('.n-back');await sl(1500);await st('点←返回');
// 直接打开演示页
await a.go('about:blank');await sl(200);await a.go(U+'ahs-demo.html');await sl(1500);await a.tap('.n-back');await sl(1500);await st('直接开→返回');
// 笔记：列表排序 → 文章 → 点“笔记”
await a.go(U+'notes/?sort=old');await sl(1200);await a.ev('scrollTo(0,300);1');await sl(300);await a.ev(`document.querySelector('.n-list a').click();1`);await sl(1500);await st('文章');
console.log('笔记点击区',await a.ev(`JSON.stringify([...document.querySelectorAll('.n-brand a,.n-foot a')].map(e=>{const r=e.getBoundingClientRect();return e.textContent.trim().slice(0,6)+' '+Math.round(r.width)+'x'+Math.round(r.height)}))`));
await a.ev(`document.querySelector('.n-back').click();1`);await sl(1500);await st('点笔记');
await a.go('about:blank');await sl(200);await a.go(U+'notes/streaming-table.html');await sl(1200);await a.ev(`document.querySelector('.n-back').click();1`);await sl(1500);await st('直接开→笔记');
await a.go(U+'notes/en/slides-comfort.html');await sl(1200);await a.ev('scrollTo(0,1e6);1');await sl(500);await a.shot('s-enfoot');
}catch(e){console.log(e)}end()
