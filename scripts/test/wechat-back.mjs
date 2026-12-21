// 模拟 iPhone 微信：各种返回不会多出历史
import {phone,end,sl,SHOTS} from './browser.mjs';setTimeout(()=>{console.log('超时');end()},150000);
const U=process.argv[2]||process.env.U||'http://127.0.0.1:8961/';const a=await phone('微',9671,440,956,3);
await a.s('Network.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.50(0x18003237) NetType/WIFI Language/zh_CN'});
const st=async t=>{const r=await a.s('Page.getNavigationHistory');console.log(t.padEnd(12),'| 历史',r.entries.length,'|',(await a.ev(`location.pathname+location.search+location.hash+' | '+(document.querySelector('dialog[open]')?.className||'')+' | y='+Math.round(scrollY)`)))};
try{await a.go(U);await sl(2500);await st('首页');
await a.tap('[data-cv-open]');await sl(900);await st('点履历');await a.tap('dialog[open] .cv__close');await sl(900);await st('关履历');
await a.tap('.media-open');await sl(900);await st('演示与现场');await a.tap('dialog[open] a[href^="#photos-"]');await sl(900);await st('相册');await a.tap('dialog[open] .cv__close');await sl(900);await st('关相册');
await a.ev(`document.querySelector('.paths a[href*=notes]').click();1`);await sl(2000);await st('笔记列表');await a.ev(`document.querySelector('.n-sort')?.click();1`);await sl(400);await a.ev('scrollTo(0,250);1');await sl(400);await a.ev(`document.querySelector('.n-list a').click();1`);await sl(2000);await st('文章');
await a.ev(`document.querySelector('a[data-back]').click();1`);await sl(2000);await st('←笔记');await a.ev(`document.querySelector('a[data-back]').click();1`);await sl(2500);await st('←返回');
await a.ev(`document.querySelector('.paths a[href*=play]').click();1`);await sl(3000);await st('去湖边');
}catch(e){console.log(e)}end()
