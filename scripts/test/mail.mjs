// 写信：提醒、发送、备用通道、失败提示、发完再打开是空白信纸。fetch 和 sendBeacon 都换成假的，不会真的发信
import {phone,end,sl} from './browser.mjs';setTimeout(()=>{console.log('超时');end()},90000);
const U=process.argv[2]||process.env.U||'http://127.0.0.1:8961/';const a=await phone('写信',9631,390,750,2);
const st=async t=>console.log(t.padEnd(14),'|',await a.ev(`JSON.stringify({开:document.querySelector('.mail').open,状态:document.querySelector('.mail__status').textContent.replace(/\\S+@\\S+/,'<邮箱>'),按钮:document.querySelector('.mail__send').textContent,亮:document.querySelector('.mail__send').classList.contains('is-ready'),回执:!document.querySelector('.mail__sent').hidden,标题:document.querySelector('.mail__subject').value,正文:document.querySelector('.mail__body').value,请求:window.__n,记录:window.__log})`));
const fake=ok=>a.ev(`window.__n=0;window.__log=[];navigator.sendBeacon=u=>{__log.push(decodeURIComponent(u.split('r=')[1]));return true};window.fetch=async()=>{const good=${JSON.stringify(ok)}[__n++];return{ok:good,status:good?200:500,json:async()=>({success:good})}};1`);
const fill=(n,v)=>a.ev(`(()=>{const f=document.querySelector('.mail__form').elements['${n}'];f.value='${v}';f.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
const send=async()=>{await a.ev(`document.querySelector('.mail__form').requestSubmit();1`);await sl(500)};
try{
for(const [name,ok] of [['直发成功',[true]],['备用成功',[false,true]],['都失败',[false,false]]]){
await a.go('about:blank');await sl(200);await a.go(U);await a.until(`!!document.querySelector('.paths')`);await sl(800);await fake(ok);
await a.tap('.socials [data-mail]');await sl(700);
if(name=='直发成功'){await a.ev(`document.querySelector('.mail__form').noValidate=true;1`);await send();await st('空着就发');await fill('message','hi');await send();await st('没填邮箱')}
await fill('message','hi');await fill('email','test@example.com');await st('填好');await send();await st(name);
if(name=='直发成功'){await send();await sl(500);await st('点好的');await a.tap('.socials [data-mail]');await sl(700);await st('再打开');await a.tap('.mail__close');await sl(700);await a.tap('[data-cv-open]');await sl(700);await a.tap('dialog[open] a[data-mail]');await sl(700);await st('从履历来')}
}}catch(e){console.log(e)}end()
