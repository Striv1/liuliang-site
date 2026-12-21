// 首页弹窗：打开、关闭、返回键，历史记录要对
import {phone,end,sl,SHOTS} from './browser.mjs';setTimeout(()=>{console.log('超时');end()},150000);
const U=process.argv[2]||process.env.U||'http://127.0.0.1:8961/';const a=await phone('主站',9621,390,750,2);
const H=async()=>{const r=await a.s('Page.getNavigationHistory');return r.entries.slice(0,r.currentIndex+1).map(e=>e.url.replace(U,'/').replace('about:blank','空'))};
const open=()=>a.ev(`document.querySelector('dialog[open]')?.className||'无'`);
const back=async()=>{await a.ev('history.back();1');await sl(700)};
const st=async t=>console.log(t.padEnd(18),'|',await open(),'|',(await H()).join(' > '));
try{
await a.go('about:blank');await sl(300);await a.go(U);await a.until(`!!document.querySelector('.paths')`);await sl(800);await st('首页');
await a.tap('[data-cv-open]');await sl(700);await st('点履历');await back();await st('按返回');
await a.tap('[data-cv-open]');await sl(700);await a.tap('dialog[open] .cv__close');await sl(900);await st('点×');
await a.go(U);await sl(1200);await a.tap('.socials [data-mail]');await sl(800);console.log('邮件×', await a.ev(`JSON.stringify((r=>[r.x,r.y,r.width,r.height].map(Math.round))(document.querySelector('.mail__close').getBoundingClientRect()))`));await a.shot('m-mail');await a.tap('.mail__close');await sl(900);await st('邮件点×');
await a.tap('.media-open');await sl(800);await st('演示与现场');await a.tap('dialog[open] a[href^="#photos-"]');await sl(900);await st('相册');
await a.tap('dialog[open] .work__back');await sl(900);await st('相册←返回');await a.tap('dialog[open] a[href^="#photos-"]');await sl(900);await a.tap('dialog[open] .cv__close');await sl(1000);await st('相册点×');
await a.tap('.media-open');await sl(800);await back();await st('演示后按返回');
await a.tap('[data-work]');await sl(800);await st('作品卡');await back();await st('按返回');
await a.go(U+'#photos-1');await sl(1500);await st('直接打开相册');await a.tap('dialog[open] .work__back');await sl(900);await st('←返回演示');await a.tap('dialog[open] .cv__close');await sl(900);await st('点×');
await a.go(U+'#cv');await sl(1500);await a.tap('dialog[open] a[data-mail]');await sl(900);await st('履历→要完整履历');await a.tap('.mail__close');await sl(900);await st('邮件点×');
}catch(e){console.log(e)}end()
