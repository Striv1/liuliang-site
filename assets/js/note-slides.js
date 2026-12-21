// 演示材料那篇的 WebGL 配图：star 是封面，dawn 是分隔页；fill 为 0 是改前，1 是改后。
// 准备工作分段做，不卡主线程
const idle=()=>new Promise(r=>window.requestIdleCallback?requestIdleCallback(()=>r(),{timeout:120}):setTimeout(r,16));
async function liveSky(cv){
  const gl=cv.getContext("webgl",{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return null;
  const par=gl.getExtension("KHR_parallel_shader_compile"),progs=[];
  const star=cv.dataset.sky==="star",apex=+cv.dataset.apex;let seed=+cv.dataset.seed||7;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const prog=(v,f)=>{const p=gl.createProgram(),sh=[];for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);sh.push(h)}gl.linkProgram(p);progs.push([p,sh]);return p};
  const bg=prog("attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}",`precision highp float;uniform vec2 R;uniform float T,A,K,F;
  float g(float x,float s){return exp(-x*x/(s*s));}
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 p=vec2(gl_FragCoord.x,R.y*K-gl_FragCoord.y)/K;float ay=A*R.y,dx=p.x-R.x*.5,dy=p.y-ay,u=R.y/900.;vec3 c=vec3(0);
  ${star?`
    c+=vec3(.008,.040,.082)*g(dx,R.x*.52)*g(dy-R.y*.14,R.y*.36);
    c+=vec3(.010,.055,.110)*g(dx,R.x*.22)*g(dy-R.y*.02,R.y*.13);
    float q=.94+.06*sin(T*.7),d=length(vec2(dx,dy+3.*u));
    c+=vec3(.16,.46,.85)*(.60*exp(-d/(30.*u))+.20*exp(-d/(80.*u)))*q;
    c+=vec3(.5,.76,1.)*.7*exp(-abs(dx)/(1.*u))*exp(-abs(dy)/(46.*u))*q;
    c+=vec3(.42,.7,1.)*.42*exp(-abs(dy+3.*u)/(1.*u))*exp(-abs(dx)/(66.*u))*q;
    c+=vec3(.86,.94,1.)*.95*g(d,11.*u);
    float an=atan(dy+3.*u,dx);c+=vec3(.30,.62,1.)*.20*exp(-d/(58.*u))*pow(.5+.5*sin(an*17.+sin(an*5.)*2.),6.)*q;`:`
    float Rr=R.x*1.15,o=length(vec2(dx,dy-Rr))-Rr,w=g(dx,R.x*.30),w2=g(dx,R.x*.46),s=.95+.05*sin(dx*.006+T*.35),b=.95+.05*sin(T*.5);
    if(o>0.)c+=vec3(.78,.33,.12)*.40*exp(-o/(R.y*.075))*w*s+vec3(.42,.14,.05)*.46*exp(-o/(R.y*.24))*w2*b;
    else{c+=vec3(.34,.13,.05)*.34*exp(o/(R.y*.03))*w2;c+=(vec3(.100,.040,.014)*g(dx,R.x*.50)*g(dy-R.y*.12,R.y*.36)+vec3(.130,.052,.018)*g(dx,R.x*.24)*g(dy-R.y*.02,R.y*.14))*b*F;}
    c+=vec3(1.,.72,.46)*.72*exp(-abs(o)/(1.3*u))*(w*.85+w2*.22)*s;
    float d=length(vec2(dx,dy));
    c+=vec3(.95,.56,.28)*(.34*exp(-d/(30.*u))+.12*exp(-d/(110.*u)))*b;
    c+=vec3(1.,.9,.78)*.72*g(d,7.*u);`}
    c*=1.-.55*smoothstep(.82,1.,p.y/R.y);c+=(h(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1);}`);
  const pt=prog(`attribute vec4 a,b;uniform vec2 R;uniform float T,A,K;uniform vec3 M;varying vec3 C;varying float G;
  void main(){float ay=A*R.y,u=R.y/900.,al=b.w;vec2 p;G=step(8.,b.x);float tw=.72+.28*sin(T*(.5+b.z*1.3)+b.z*40.);
  ${star?`
    float A0=max(R.x*.64,R.y*.62),B0=R.y*.95;
    if(a.w<.5){float th=a.y+T*.017,s=sqrt(1.-a.x*a.x);vec3 q=vec3(s*cos(th),a.x,s*sin(th));float ct=.94,st=.34;
      float Y=q.y*ct+q.z*st,Z=q.z*ct-q.y*st;p=vec2(R.x*.5+A0*q.x*a.z,ay+B0*(1.-Y*a.z));
      float dep=(p.y-ay)/(R.y-ay),side=1.-min(1.,abs(p.x-R.x*.5)/(R.x*.56));
      al*=smoothstep(-.12,.1,Z)*(.34+.66*side)*mix(1.,.34,clamp(dep,0.,1.));
    }else p=vec2(a.x*R.x,a.y*ay*1.02);`:`
    if(a.w>.5){float Rr=R.x*1.15,x=(fract(a.x+T*.0032)*1.12-.06)*R.x,dx=x-R.x*.5,room=R.y-ay;p=vec2(x,ay+Rr-sqrt(Rr*Rr-dx*dx)+a.y*room*1.02+a.z*u);
      float side=1.-min(1.,abs(dx)/(R.x*.60));al*=(.30+.70*side)*mix(1.,.36,clamp(a.y*1.25,0.,1.))*(1.-.72*smoothstep(.80,.93,p.y/R.y));}else{
    p=vec2(a.x*R.x+sin(T*.1+b.z*20.)*8.,mod(a.y*R.y-T*(1.5+b.z*4.),R.y));
    float o=length(vec2(p.x-R.x*.5,p.y-ay-R.x*1.15))-R.x*1.15;al*=o>0.?(.35+.65*p.y/ay):.5*exp(o/(R.y*.12));}`}
    vec2 m=p-M.xy;float f=exp(-dot(m,m)/(pow(R.y*.17,2.)));p+=(m/(length(m)+18.)*R.y*.085+vec2(0.,R.y*.035))*f*M.z;
    C=b.y<.5?vec3(.36,.66,1.):b.y<1.5?vec3(.80,.91,1.):vec3(1.,.73,.52);if(b.y<1.5)C=mix(C,vec3(.86,.91,1.),.42*exp(-pow((p.x-R.x*.5)/(R.x*.2),2.)));${star?"":"if(a.w>.5)C=b.y<.5?vec3(1.,.50,.20):b.y<1.5?vec3(1.,.84,.66):vec3(1.,.67,.38);"}C*=al*tw;
    gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0,1);gl_PointSize=max(1.,b.x*K*u);}`,
  `precision mediump float;varying vec3 C;varying float G;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float f=G>.5?(1.-smoothstep(.09,.15,d))+.62*exp(-d*5.2)*(1.-d):1.-smoothstep(.45,1.,d);gl_FragColor=vec4(C*f,1);}`);
  const SY=["{}","[]","01","&&","//","=>","!=","==","<>","()","++","::","||","0x","10","11","&","8","%","*","0","1","7","9","+","#","?",";","-","\\","{","]"];
  const gp=star?null:prog(`attribute vec4 a,b;uniform vec2 R;uniform float T,A,K;uniform vec3 M;varying vec2 I;varying float G,Al;varying vec3 C;
  void main(){float ay=A*R.y,u=R.y/900.,z=fract(a.x+T*a.w),e=pow(z,1.35);vec2 o=vec2(R.x*.5,ay+R.y*.05),d=vec2(cos(a.y)*R.x*.66,-abs(sin(a.y))*R.y*.74);
    vec2 p=o+d*(.06+e*a.z);p.y+=sin(T*.25+b.y*6.28)*4.*u;vec2 m=p-M.xy;p+=m/(length(m)+18.)*R.y*.06*exp(-dot(m,m)/(pow(R.y*.15,2.)))*M.z;
    float Rr=R.x*1.15,out_=length(vec2(p.x-R.x*.5,p.y-ay-Rr))-Rr;float nr=1.-min(1.,length((p-o)/vec2(R.x*.5,R.y*.5)));
    Al=smoothstep(0.,.10,z)*(1.-smoothstep(.72,1.,z))*smoothstep(2.,26.*u,out_)*b.z*(.8+.2*sin(T*.8+b.y*30.))*(1.-.92*exp(-pow((p.x-R.x*.5)/(R.x*.19),4.)-pow((p.y-R.y*.172)/(R.y*.062),4.)));
    C=mix(vec3(.62,.52,.46),vec3(1.,.76,.54),nr);G=b.y*1.5-.75+T*.05*(b.y-.5);I=vec2(mod(b.x,8.),floor(b.x/8.));
    gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0,1);gl_PointSize=(13.+b.w*(.35+.65*z))*K*u;}`,
  `precision mediump float;uniform sampler2D X;varying vec2 I;varying float G,Al;varying vec3 C;void main(){vec2 q=gl_PointCoord-.5;float c=cos(G),n=sin(G);q=mat2(c,-n,n,c)*q+.5;if(q.x<.02||q.y<.02||q.x>.98||q.y>.98)discard;gl_FragColor=vec4(C*texture2D(X,(I+q)/vec2(8.,4.)).r*Al,1);}`);
  await idle();
  if(par)while(!progs.every(([p])=>gl.getProgramParameter(p,par.COMPLETION_STATUS_KHR)))await idle();
  for(const[p,sh]of progs)if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw sh.map(h=>gl.getShaderInfoLog(h)).join("")||gl.getProgramInfoLog(p);
  let gb,gn=0,ug,ga,gbb;
  if(gp){const t=document.createElement("canvas");t.width=1024;t.height=512;const x=t.getContext("2d");x.fillStyle="#000";x.fillRect(0,0,1024,512);x.fillStyle="#fff";x.textAlign="center";x.textBaseline="middle";x.font='500 74px "SF Mono",Menlo,Consolas,monospace';SY.forEach((c,i)=>x.fillText(c,i%8*128+64,(i>>3)*128+66));
    const tx_=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx_);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,t);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const g=[];for(let i=0;i<420;i++){const s=r();g.push(r(),r()*3.1416,.35+r()*.95,.006+r()*.012,Math.floor(r()*32),r(),.22+r()*r()*.72,6+s*s*s*62)}gn=420;gb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,gb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g),gl.STATIC_DRAW);
    ug=["R","T","A","K","M"].map(n=>gl.getUniformLocation(gp,n));ga=gl.getAttribLocation(gp,"a");gbb=gl.getAttribLocation(gp,"b")}
  const V=[],add=(...x)=>V.push(...x),col=()=>{const c=r();return c<.06?2:c<.34?1:0};
  await idle();
  if(star){
    for(let i=0;i<26000;i++){if(i%6500===6499)await idle();const s=r();add(.12+r()*.88,r()*6.2832,1+(r()+r()+r()-1.5)*.035,0,1.9+s*s*s*s*3.8,col(),r(),.62+r()*.75)}
    for(let i=0;i<120;i++)add(.12+r()*.88,r()*6.2832,1+(r()-.3)*.17,0,34+r()*r()*84,r()<.5?2:r()<.6?0:1,r(),1.05);
    for(let i=0;i<120;i++)add(r(),.25+r()*.75,0,1,1+r()*1.3,0,r(),.14+r()*.3);
  }else for(let i=0;i<260;i++)add(r(),r(),0,0,1+r()*1.3,r()<.5?2:1,r(),.12+r()*.42);
  if(!star){for(let i=0;i<15000;i++){if(i%6500===6499)await idle();const s=r();add(r(),Math.pow(r(),1.45),(r()+r()-1)*9,1,1.8+s*s*s*s*3.6,col(),r(),.50+r()*.65)}
    for(let i=0;i<80;i++)add(r(),Math.pow(r(),1.3),(r()-.5)*30,1,30+r()*r()*72,r()<.6?2:r()<.5?0:1,r(),.85)}
  await idle();
  const quad=gl.createBuffer(),buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);
  const U=p=>["R","T","A","K","M"].map(n=>gl.getUniformLocation(p,n)),ub=U(bg),up=U(pt),lp=gl.getAttribLocation(bg,"p"),la=gl.getAttribLocation(pt,"a"),lb=gl.getAttribLocation(pt,"b");
  const uF=gl.getUniformLocation(bg,"F");let fill=1,W=1600,H=900,k=1,raf=0,mx=0,my=0,tx=0,ty=0,ms=0,ts=0;addEventListener("pointermove",e=>{if(!raf)return;const b=cv.getBoundingClientRect();tx=(e.clientX-b.left)*W/b.width;ty=(e.clientY-b.top)*H/b.height;if(ms<.02){mx=tx;my=ty}ts=1},{passive:true});document.addEventListener("pointerleave",()=>ts=0);const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frame=t=>{mx+=(tx-mx)*.07;my+=(ty-my)*.07;ms+=(ts-ms)*.05;gl.viewport(0,0,cv.width,cv.height);const set=u=>{gl.uniform2f(u[0],W,H);gl.uniform1f(u[1],t);gl.uniform1f(u[2],apex);gl.uniform1f(u[3],k);if(u[4])gl.uniform3f(u[4],mx,my,ms)};
    gl.disable(gl.BLEND);gl.useProgram(bg);set(ub);gl.uniform1f(uF,fill);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(pt);set(up);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(la);gl.enableVertexAttribArray(lb);gl.vertexAttribPointer(la,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(lb,4,gl.FLOAT,false,32,16);gl.drawArrays(gl.POINTS,0,star||fill>.5?V.length/8:260);
    if(gp){gl.useProgram(gp);set(ug);gl.bindBuffer(gl.ARRAY_BUFFER,gb);gl.enableVertexAttribArray(ga);gl.enableVertexAttribArray(gbb);gl.vertexAttribPointer(ga,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(gbb,4,gl.FLOAT,false,32,16);gl.drawArrays(gl.POINTS,0,gn)}};
  const loop=n=>{frame(n/1000);raf=still?0:requestAnimationFrame(loop)};
  return{size(w,h,s){W=w;H=h;k=s;const a=Math.round(w*s),b=Math.round(h*s);if(cv.width!==a||cv.height!==b){cv.width=a;cv.height=b}},play(){if(!raf)loop(performance.now())},fill(v){fill=v;if(!raf)frame(8)},stop(){cancelAnimationFrame(raf);raf=0},frame}
}

// 快到眼前才准备，离开就停
document.querySelectorAll(".sl-live").forEach((box) => {
  const cv = box.querySelector("canvas");
  const tabs = box.parentElement.querySelectorAll(".sl-tabs button");
  let sky = null, seen = false, fill = null;
  const size = () => { const b = cv.getBoundingClientRect(); if (b.width) sky.size(b.width, b.height, Math.min(2, devicePixelRatio || 1)); };
  const start = async () => {
    try { sky = await liveSky(cv); } catch (e) { sky = null; }
    if (!sky) { box.classList.add("no-gl"); return; }
    size();
    if (fill !== null) sky.fill(fill);
    sky.frame(8);
    if (seen) sky.play();
    new ResizeObserver(() => { size(); sky.frame(8); }).observe(cv);
  };
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); start(); } }, { rootMargin: "100% 0px" });
  near.observe(cv);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (sky) seen ? sky.play() : sky.stop(); }, { threshold: 0.15 }).observe(cv);
  tabs.forEach((b) => b.addEventListener("click", () => {
    tabs.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    fill = +b.dataset.fill;
    if (sky) sky.fill(fill);
  }));
});
