// 三种 iPhone 尺寸下名片一屏放下、不滚动
import {phone,end,sl,SHOTS} from './browser.mjs';setTimeout(()=>{console.log('超时');end()},90000);
const U=process.argv[2]||process.env.U||'http://127.0.0.1:8961/';
for(const [n,W,H,p] of [['iPhone 14/15',390,844,9680],['iPhone Pro Max',430,932,9681],['iPhone SE',375,667,9682]]){
const a=await phone(n,p,W,H,3);
try{await a.go(U);await a.until(`!!document.querySelector('.paths__item')`);await sl(1800);
console.log(n,await a.ev(`(()=>{const q=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.height)]};return JSON.stringify({shell:q('.shell'),cover:q('.cover'),socials:q('.socials'),h1:q('.intro h1'),bio:q('.bio'),proof:q('.proof'),paths:q('.paths'),foot:q('.foot'),icp:q('.site-icp'),zoom:document.querySelector('.shell').style.zoom||1,scroll:document.documentElement.scrollHeight-innerHeight})})()`));
await a.shot('card-'+W);}catch(e){console.log(n,e.message)}}
end()
