{const W=WAKE,T=THREE,$=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const S={mode:'air',lead:'b777',foll:'crj9',load:100,kt:149,air:0,dist:4,dz:0,dy:0,sep:3,wind:0,view:'you',arrows:true};
const D=180/Math.PI,GP=Math.tan(3/D),AIM=300,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),APP={c172:90,crj9:135,b738:144};
let sq=20,ws,tr=[],K=null,P=null; // ws wake numbers, tr trace by age, K vortex pair at your position, P approach run
const lead=()=>W.LEADERS[S.lead],foll=()=>W.FOLLOWERS[S.foll];

/* scene */
const cv=$('gl');let R,flat=false;try{R=new T.WebGLRenderer({canvas:cv,antialias:true})}catch(e){flat=true;R={domElement:cv,setPixelRatio(){},setSize(){},render(){}}}R.outputColorSpace=T.SRGBColorSpace;
const sc=new T.Scene(),cam=new T.PerspectiveCamera(42,1,1,9000);sc.fog=new T.Fog(0x2f62dc,900,4200);
sc.add(new T.HemisphereLight(0xffffff,0x3a62d8,2.1));const sun=new T.DirectionalLight(0xffffff,2.2);sun.position.set(-300,700,400);sc.add(sun);
{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);[[0,'#001a6b'],[.42,'#002fa7'],[.56,'#3f74ee'],[.62,'#0a3cbe'],[1,'#001f73']].forEach(a=>g.addColorStop(...a));x.fillStyle=g;x.fillRect(0,0,4,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.SphereGeometry(6000,24,24),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false}));m.renderOrder=-9;sc.add(m);sc.userData.sky=m}
const line=(pts,col,op,dash)=>{const g=new T.BufferGeometry().setFromPoints(pts),m=dash?new T.LineDashedMaterial({color:col,transparent:true,opacity:op,dashSize:dash,gapSize:dash}):new T.LineBasicMaterial({color:col,transparent:true,opacity:op}),l=new T.LineSegments(g,m);if(dash)l.computeLineDistances();return l};
// clouds, for a sense of speed
const puff=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const airG=new T.Group(),appG=new T.Group();sc.add(airG,appG);
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,clouds=[];
for(let i=0;i<26;i++){const cx=rnd()*4200-2600,cz=(rnd()-.5)*3400,cy=-480-rnd()*160;for(let j=0;j<6;j++){const s=new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,opacity:.34,depthWrite:false}));s.position.set(cx+(rnd()-.5)*300,cy+rnd()*30,cz+(rnd()-.5)*220);const k=130+rnd()*190;s.scale.set(k,k*.42,1);airG.add(s);clouds.push(s)}}
const levels=[0,-500,-900].map(f=>{const l=line([new T.Vector3(0,f*.3048,0),new T.Vector3(-1000,f*.3048,0)],0xffffff,f?.45:.7,f?9:0);airG.add(l);return l});
// ground for the approach, true widths, length squeezed 6 times
{const flat=(w,h,col,x,y,z,o=1)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:col,transparent:o<1,opacity:o,polygonOffset:true,polygonOffsetFactor:-y*4}));m.rotation.x=-Math.PI/2;m.position.set(x,y*.12,z);m.renderOrder=y;appG.add(m)};
 flat(9000,9000,0x0b3cb4,0,-2,0);const G=[];for(let i=-20;i<=20;i++){G.push(new T.Vector3(-1500,-.1,i*100),new T.Vector3(1500,-.1,i*100),new T.Vector3(i*75,-.1,-2000),new T.Vector3(i*75,-.1,2000))}appG.add(line(G,0x9db7ff,.2));
 flat(500,60,0x001248,250,1,0);for(let i=0;i<16;i++)flat(12,1.2,0xffffff,30+i*29,2,0);for(let i=0;i<8;i++)for(const s of[1,-1])flat(9,2,0xffffff,8,2,s*(5+i*3));for(const s of[1,-1]){flat(9,9,0xffffff,AIM/6,2,s*12);flat(500,.9,0xffffff,250,2,s*28.5)}
 for(let i=1;i<9;i++)flat(1.6,i==4?44:16,0xf5b72e,-i*8,2,0)}
const path=line([new T.Vector3(-820,(AIM+820*6)*GP,0),new T.Vector3(AIM/6,0,0)],0xffffff,.8,7);appG.add(path);

/* wake: two families of particles that ride back along the vortices */
const N=5200,part=[];for(let i=0;i<N;i++){const q=rnd();part.push({s:i%2?1:-1,u:rnd(),r:.25+q*q*4.2,f:Math.floor(rnd()*4)*Math.PI/2+rnd()*.35,o:rnd()})}
const pg=new T.BufferGeometry(),pp=new Float32Array(N*3),pc=new Float32Array(N*4),ps=new Float32Array(N);
pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('c',new T.BufferAttribute(pc,4));pg.setAttribute('s',new T.BufferAttribute(ps,1));
const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:800}},vertexShader:'attribute vec4 c;attribute float s;varying vec4 k;uniform float h;void main(){k=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(s*h/-m.z,1.6,26.);k.a*=smoothstep(6.,40.,-m.z);}',fragmentShader:'varying vec4 k;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(k.rgb,k.a*smoothstep(.5,.25,d));\n#include <colorspace_fragment>\n}'});
const pts=new T.Points(pg,pm);pts.frustumCulled=false;pts.renderOrder=5;sc.add(pts);
const gold=new T.Color(0xf5b72e),rose=new T.Color(0xff6a9c);
// cores as ribbons of tube
const SEG=90,RING=8,cores=[-1,1].map(s=>{const g=new T.BufferGeometry(),n=(SEG+1)*RING,a=new Float32Array(n*3),c=new Float32Array(n*4),ix=[];for(let i=0;i<SEG;i++)for(let j=0;j<RING;j++){const p=i*RING+j,q=i*RING+(j+1)%RING;ix.push(p,q,p+RING,q,q+RING,p+RING)}g.setIndex(ix);g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('color',new T.BufferAttribute(c,4));const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));m.frustumCulled=false;m.renderOrder=4;sc.add(m);return{s,a,c,g}});
// arrows of air in the slice you are flying through
const AY=17,AZ=11,arr=new T.InstancedMesh(new T.ConeGeometry(.16,1,6),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55}),AY*AZ);arr.frustumCulled=false;sc.add(arr);
let mL,mF;const blob=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x000a33,transparent:true,opacity:.45,depthWrite:false}));blob.rotation.x=-Math.PI/2;appG.add(blob);

/* where the wake is */
const tipIn=t=>1+(4/Math.PI-1)*Math.exp(-t/5); // starts at the tips, draws in as it rolls up
const at=age=>{const n=tr.length-1,f=clamp(age/tr.dt,0,n),i=Math.min(n-1,f|0),q=f-i,a=tr[i],b=tr[i+1];return{l:a.l+(b.l-a.l)*q,r:a.r+(b.r-a.r)*q,z:a.z+(b.z-a.z)*q,g:a.g+(b.g-a.g)*q}};
function build(){ws=W.setup(lead(),S.load/100,S.mode=='air'?S.kt:lead().kt,S.air);
  if(S.mode=='air'){const max=10.6*W.NM/ws.V;tr=[];tr.dt=max/140;const e=W.trace;let a=[];W.trace(ws,3000,max,0,(t,l,r,z,g)=>a.push({t,l,r,z:z-3000,g}));for(let i=0;i<=140;i++){const t=i*tr.dt,j=Math.min(a.length-1,Math.round(t/(max/(a.length-1))));tr.push(a[j])}
    const n=a.length-1;for(let i=0;i<=140;i++){const f=i/140*n,j=Math.min(n-1,f|0),q=f-j,A=a[j],B=a[j+1];tr[i]={l:A.l+(B.l-A.l)*q,r:A.r+(B.r-A.r)*q,z:A.z+(B.z-A.z)*q,g:A.g+(B.g-A.g)*q}}}}
const X0=-2.7*W.NM,ST=54;let grid=[]; // approach: a trace for each station along the path, by age
function buildApp(){build();grid=[];const amax=340;for(let i=0;i<=ST;i++){const x=X0+(AIM-X0)*i/ST,h=Math.max(6,(AIM-x)*GP),a=[];W.trace(ws,h,amax,S.wind*W.KT,(t,l,r,z,g)=>a.push([l,r,z,g]));grid.push({x,h,a,dt:amax/(a.length-1)})}}
function wakeAt(x,t){ // approach: vortex pair at distance x (metres, threshold = 0) at time t since the leader crossed the threshold
  if(x>AIM)return null;const age=t-x/ws.V;if(age<0||age>339)return null;const f=clamp((x-X0)/(AIM-X0)*ST,0,ST-1e-6),i=f|0,q=f-i,s=k=>{const G=grid[k],u=age/G.dt,j=Math.min(G.a.length-2,u|0),w=u-j;return[0,1,2,3].map(n=>G.a[j][n]+(G.a[j+1][n]-G.a[j][n])*w)};
  const a=s(i),b=s(i+1),m=a.map((v,n)=>v+(b[n]-v)*q);return{l:m[0],r:m[1],z:m[2],g:m[3],age}}

/* approach run */
const kf=()=>APP[S.foll]*W.KT,SPD=2.2;
function reset(){const d=2.5*W.NM;P={x:-d,t:(S.sep*W.NM-d)/kf(),y:0,dz:P&&P.keep||0,ty:0,tz:P&&P.keep||0,bank:0,vy:0,vz:0,run:false,max:0,done:null};P.keep=0}
function start(){if(P.run){reset();sync();return}if(P.done)reset();P.tz=P.dz;P.run=true;S.view=='run'&&view('you');sync();if(innerWidth<981)$('stage').scrollIntoView({block:'start',behavior:calm?'auto':'smooth'})}
const key={up:0,down:0,left:0,right:0};
function step(dt){const f=foll(),h=(AIM-P.x)*GP+P.dz;P.t+=dt;P.x+=kf()*dt;
  P.tz=clamp(P.tz+(key.up-key.down)*7*dt,-120,130);P.ty=clamp(P.ty+(key.right-key.left)*9*dt,-150,150);
  const k=wakeAt(P.x,P.t),q=k?W.roll(ws,k,f.span,P.y,h,P.bank,true):{p:0,w:0},c=f.ctrl/D,p=q.p;K=k;
  const load=Math.abs(p)/c;P.max=Math.max(P.max,load);
  P.bank+=(p-clamp(P.bank*1.3,-c,c))*dt;P.vy+=(-9.81*Math.sin(P.bank)*.7-P.vy*.5)*dt;P.vz+=(q.w*.5-P.vz*.6)*dt;
  P.y+=(P.vy+clamp((P.ty-P.y)*.35,-6,6))*dt;P.dz+=(P.vz+clamp((P.tz-P.dz)*.5,-5,5))*dt;
  const H=(AIM-P.x)*GP+P.dz,tilt=Math.abs(P.bank)*D;let e=null;
  if(tilt>60||(H<f.span*.45&&tilt>22))e=['Rolled past the limit',`The wake asked for ${load.toFixed(1)} times the roll your controls can hold off${H<60?', with no height left to recover':''}. A real pilot would go around long before this. Try staying higher, or leave a bigger gap.`];
  else if(H<=0){if(P.x<0)e=['Landed short of the runway','Aim to cross the runway edge about 50 ft up.'];else if(Math.abs(P.y)>30)e=['Off the side of the runway','Steer back towards the centre line before you cross the runway edge.'];
    else{const past=Math.round((P.x-AIM)/W.FT/50)*50,where=past>200?`${past.toLocaleString()} ft beyond where the ${lead().name} touched down`:past<-200?`${(-past).toLocaleString()} ft before where the ${lead().name} touched down`:`about where the ${lead().name} touched down`;
      e=P.x>1700?['Down, but too far along','You stayed out of the wake but used up a lot of runway.']:P.max<.12?['Clean landing',`No wake felt, and down ${where}.`]:P.max<.5?['Down, with some bumps',`The wake used up to ${Math.round(P.max*100)}% of your roll control. Down ${where}.`]:['Down, but too close',`The wake used up to ${Math.round(P.max*100)}% of your roll control near the ground. A real crew would have gone around.`]}}
  if(e){P.done=e;P.run=false;if(H<0)P.dz-=H;for(const k in key)key[k]=0;sync()}}

/* verdict */
function judge(q){const f=foll(),r=Math.abs(q.p)*D/f.ctrl,fpm=q.w/W.FT*60,side=q.p>0?'left':'right',n=Math.abs(q.p)*D;
  const push=Math.abs(fpm)>120?` The air is also carrying you ${fpm<0?'down':'up'} at about ${Math.round(Math.abs(fpm)/50)*50} ft a minute.`:'';
  if(r<.06)return Math.abs(fpm)>250?[fpm<0?'Pushed down':'Pushed up',`The wings stay level, but the air is moving ${fpm<0?'down':'up'} at about ${Math.round(Math.abs(fpm)/50)*50} ft a minute.`,r]:['Clear air','The wake is somewhere else, or it has faded.',r];
  return[r<.35?'A few bumps':r<1?'A hard roll':'More than you can hold',`The air is rolling you ${side} at ${n.toFixed(0)}° a second. Full controls can hold off about ${f.ctrl}°.${push}`,r]}

/* camera */
const VIEWS={you:['Behind you'],side:['Whole trail'],lead:['Plane in front'],run:['Look from behind']};
const C={yaw:0,p:.2,d:200,t:new T.Vector3},G={yaw:0,p:.2,d:200,t:new T.Vector3};let mode='you',snap=true;
function view(v){S.view=mode=v;const a=S.mode=='air',B=foll().span,narrow=cv.clientWidth<600?1.5:1;
  if(v=='you'){G.yaw=a?.42:.3;G.p=a?.16:.2;G.d=Math.max(75,B*3.7)*narrow}
  if(v=='side'){G.yaw=a?1.15:1.2;G.p=a?.2:.24;G.d=(a?640:900)*narrow}
  if(v=='lead'){G.yaw=.55;G.p=.24;G.d=lead().span*3.3*narrow}
  if(v=='run'){G.yaw=0;G.p=.03;G.d=Math.max(70,B*2.6)*narrow}
  document.querySelectorAll('#views [data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v))}
{let d=null;const ptr=new Map;cv.addEventListener('pointerdown',e=>{ptr.set(e.pointerId,e);cv.setPointerCapture(e.pointerId);d={x:e.clientX,y:e.clientY}});
 cv.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;if(ptr.size==2){const o=[...ptr].find(a=>a[0]!=e.pointerId)[1],was=ptr.get(e.pointerId),q=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);G.d*=clamp(q(was,o)/Math.max(20,q(e,o)),.8,1.25)}else if(d){G.yaw-=(e.clientX-d.x)*.006;G.p=clamp(G.p+(e.clientY-d.y)*.005,-.5,1.45)}ptr.set(e.pointerId,e);d={x:e.clientX,y:e.clientY}});
 for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{ptr.delete(e.pointerId);d=null});
 cv.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();G.d*=Math.exp(e.deltaY*.006)},{passive:false})}

/* labels */
const tag=(c)=>{const d=document.createElement('div');d.className='tag '+c;$('tags').append(d);return d},tl=tag('pl'),ty=tag('pl you'),tv=[0,1,2].map(()=>tag(''));
ty.textContent='You';tv[0].textContent='Same height as the plane in front';tv[1].textContent='500 ft below';tv[2].textContent='900 ft below';
const V=new T.Vector3,put=(el,x,y,z,ox=0,oy=0,on=true)=>{V.set(x,y,z).project(cam);const w=cv.clientWidth,h=cv.clientHeight,sx=(V.x+1)/2*w+ox,sy=(1-V.y)/2*h+oy;const ok=on&&V.z<1&&sx>4&&sx<w-20&&sy>(w<600?260:245)&&sy<h-(w<600?100:60);el.style.visibility=ok?'':'hidden';if(ok)el.style.transform=`translate(${Math.min(sx,w-el.offsetWidth-8)}px,${sy}px)`};

/* draw one frame */
const M=new T.Matrix4,Q=new T.Quaternion,UP=new T.Vector3(0,1,0),dir=new T.Vector3,ps3=new T.Vector3,scl=new T.Vector3;let clock=0,bankAir=0,hist=-9;
function ribbon(o,fn,col){const {s,a,c,g}=o;for(let i=0;i<=SEG;i++){const k=fn(i/SEG),R0=k?ws.rc*.45:0;for(let j=0;j<RING;j++){const n=(i*RING+j),f=j/RING*Math.PI*2;a[n*3]=k?k.X:0;a[n*3+1]=k?k.z+Math.sin(f)*R0:-9999;a[n*3+2]=k?(s>0?k.r:k.l)+Math.cos(f)*R0:0;c[n*4]=col.r;c[n*4+1]=col.g;c[n*4+2]=col.b;c[n*4+3]=k?.3*k.g*k.fade:0}}g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true}
function draw(dt){
  clock+=dt;const air=S.mode=='air',f=foll();let fx,fy,fz,bank,q;
  if(air){const age=S.dist*W.NM/ws.V;K=at(age);const kk=K;q=W.roll(ws,kk,f.span,S.dy*W.FT,S.dz*W.FT,0,false);const r=q.p*D/f.ctrl;
    if(Math.abs(r)<1){bankAir=((bankAir+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;const goal=r*.42+(calm?0:Math.sin(clock*7)*Math.sin(clock*4.3)*.06*Math.min(1,Math.abs(r)*3));bankAir+=(goal-bankAir)*Math.min(1,dt*3)}else bankAir=calm?Math.sign(r)*1.1:bankAir+(q.p-Math.sign(r)*f.ctrl/D*.6)*dt;
    fx=-S.dist*W.NM/sq;fy=S.dz*W.FT;fz=S.dy*W.FT;bank=bankAir}
  else{if(P.run){let n=Math.min(8,Math.ceil(dt*SPD/.02)),h=dt*SPD/n;while(n--&&P.run)step(h)}
    fx=P.x/sq;fy=Math.max(0,(AIM-P.x)*GP+P.dz);fz=P.y;bank=P.bank;K=wakeAt(P.x,P.t);q=K?W.roll(ws,K,f.span,P.y,fy,P.bank,true):{p:0,w:0}}
  const lift=air?0:(f.light?1.4:f.span*.09);mF.position.set(fx,fy+lift,fz);mF.rotation.set(-bank,0,air?.03:.05,'YXZ');if(mF.userData.prop)mF.userData.prop.rotation.x=clock*30;
  let lx=0,ly=0,lOn=true;if(!air){const X=P.t*ws.V;const roll=X>AIM?AIM+1500*(1-Math.exp(-(X-AIM)/1500)):X;lx=roll/sq;ly=Math.max(0,(AIM-X)*GP)+lead().span*.075;lOn=P.t<75}
  mL.visible=lOn;mL.position.set(lx,ly,0);mL.rotation.z=air?.03:(P.t*ws.V<AIM?.05:0);
  blob.position.set(fx,.3,fz);blob.scale.set(f.len*.5,f.span*.45,1);
  // wake in scene space: u runs 0 (at the leader) to 1
  const now=P?P.t:0,span=air?10*W.NM:AIM-X0,fn=u=>{if(air){const age=u*span/ws.V,k=at(age);k.X=-u*span/sq;k.fade=Math.min(1,(1-u)*6);const m=tipIn(age),c=(k.l+k.r)/2;k.l=c+(k.l-c)*m;k.r=c+(k.r-c)*m;return k}
    const x=AIM-u*span,k=wakeAt(x,now);if(!k)return null;k.X=x/sq;k.fade=Math.min(1,(1-u)*6);return k};
  ribbon(cores[0],fn,rose);ribbon(cores[1],fn,gold);
  const near=cv.clientWidth<600?1.25:1;
  const focus=mode=='side'?null:mode=='lead'?(air?.06:null):air?S.dist/10:clamp((AIM-P.x)/span,0,1);
  for(let i=0;i<N;i++){const a=part[i];let u=a.u,ed=1;const flow=air&&!calm?clock*ws.V/span:0;
    if(focus!=null&&i%6>1){const w=.13,v=(a.u+flow/w)%1;u=focus+(v-.5)*w;ed=Math.min(1,v*8,(1-v)*8);if(u<0||u>1){u=-1}}else u=(u+flow)%1;const k=u<0?null:fn(u);
    if(!k){pp[i*3+1]=-9999;pc[i*4+3]=0;continue}const age=air?u*span/ws.V:k.age,r=a.r*ws.rc,om=ws.G0/(2*Math.PI*(r*r+ws.rc*ws.rc)),ph=a.s*(a.f+om*(air?age:now)*(air?1:.6)+a.o*.3),s=a.s>0?k.r:k.l;
    let z=k.z+Math.sin(ph)*r;pp[i*3]=k.X;pp[i*3+1]=air?z:Math.max(.5,z);pp[i*3+2]=s+Math.cos(ph)*r*a.s*a.s;const c=a.s>0?gold:rose;pc[i*4]=c.r;pc[i*4+1]=c.g;pc[i*4+2]=c.b;pc[i*4+3]=ed*k.g*k.fade*(a.r<1.6?.95:.6);ps[i]=(.55+ws.rc*.16)*near*(a.r<1.6?1:.75)}
  for(const n of['position','c','s'])pg.attributes[n].needsUpdate=true;
  arr.visible=S.arrows&&!!K&&K.g>.03;if(arr.visible){const cy=(K.l+K.r)/2,hy=(K.r-K.l)/2+ws.b0*.75,hz=ws.b0*.72;let n=0;for(let i=0;i<AY;i++)for(let j=0;j<AZ;j++){const y=cy+(i/(AY-1)*2-1)*hy,z=K.z+(j/(AZ-1)*2-1)*hz,[a,b]=W.air(ws,K,y,z,!air),v=Math.hypot(a,b);dir.set(0,b/v,a/v);Q.setFromUnitVectors(UP,dir);const len=clamp(v*ws.b0*.016,.02,ws.b0*.17);ps3.set(fx,z,y);const th=ws.b0*.028;scl.set(th*2.2,z<.5&&!air||v<.9?0:len,th*2.2);M.compose(ps3,Q,scl);arr.setMatrixAt(n++,M)}arr.instanceMatrix.needsUpdate=true}
  if(!calm)for(const c of clouds){c.position.x-=dt*26;if(c.position.x<-2700)c.position.x+=4200}
  // camera
  if(mode=='lead')G.t.set(lx-lead().len*.5,ly,0);else if(mode=='side')air?G.t.set(-230,-70,0):G.t.set(-300,40,0);else if(mode=='run')G.t.set(fx+20,fy+4,fz);else G.t.set(fx+(air?f.span*.4:f.span*.5),fy+f.span*(cv.clientWidth<600?.05:-.1),fz);
  G.d=clamp(G.d,25,2600);const e=snap?1:1-Math.exp(-dt*4.5);snap=false;for(const k of['yaw','p','d'])C[k]+=(G[k]-C[k])*e;C.t.lerp(G.t,mode=='you'||mode=='run'?Math.max(e,.18):e);
  cam.position.set(C.t.x-C.d*Math.cos(C.p)*Math.cos(C.yaw),C.t.y+C.d*Math.sin(C.p),C.t.z+C.d*Math.cos(C.p)*Math.sin(C.yaw));if(!air&&cam.position.y<4)cam.position.y=4;cam.lookAt(C.t);cam.updateMatrixWorld();sc.userData.sky.position.copy(cam.position);
  R.render(sc,cam);
  put(tl,lx,ly+lead().span*.2,0,-30,-34,lOn&&mode!='run');put(ty,fx,fy+f.span*.16+3,fz,-14,-32,mode=='side'||mode=='lead');
  tv.forEach((t,i)=>put(t,air?-S.dist*W.NM/sq*(i?.02:.8):0,[0,-500,-900][i]*W.FT,0,6,-22,air&&mode=='side'));
  wing(q,fy,fz,bank,air);if(clock-hist>.15||snap){hist=clock;say(q)}}
let lastV='';
function say(q){let r;if(S.mode=='app'){const f=foll(),h=(AIM-P.x)*GP+P.dz;
    if(P.done)r=P.done;else if(!P.run)r=['Ready',`The ${lead().name} is ${S.sep} miles ahead of you. Press start, then steer with the arrow keys or the buttons.`];
    else{r=judge(q);r=[r[0],`${Math.max(0,Math.round(h/W.FT/10)*10).toLocaleString()} ft up, ${P.x<0?(-P.x/W.NM).toFixed(1)+' miles to the runway':'over the runway'}. ${r[2]>.06?r[1]:Math.abs(P.dz)>3?`You are ${Math.round(Math.abs(P.dz)/W.FT/10)*10} ft ${P.dz>0?'above':'below'} its path.`:'You are on the same path that it flew.'}`]}}
  else r=judge(q);const s=r[0]+r[1];if(s!=lastV){lastV=s;$('v').textContent=r[0];$('vd').textContent=r[1]}}
function wing(q,h,y,bank,air){const c=$('wing'),w=c.clientWidth,H=c.clientHeight,k=Math.min(2,devicePixelRatio||1);if(c.width!=w*k|0||c.height!=H*k|0){c.width=w*k;c.height=H*k}const x=c.getContext('2d');x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,w,H);
  const f=foll(),m=H/2-9,n=19,b=air?0:bank;x.strokeStyle='#fff';x.lineWidth=3;x.lineCap='round';x.beginPath();x.moveTo(w*.06,m);x.lineTo(w*.94,m);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(w/2,m,6,0,7);x.fill();
  if(K)for(let i=0;i<n;i++){const e=i/(n-1)*2-1;if(Math.abs(e)<.06)continue;const [u,v0]=W.air(ws,K,y+e*f.span/2*Math.cos(b),h+e*f.span/2*Math.sin(b),!air),v=clamp(v0*3.2,-m+7,m-7),X=w/2+e*w*.44;if(Math.abs(v)<1)continue;x.strokeStyle=x.fillStyle=v>0?'#8fdcff':'#f5b72e';x.lineWidth=2;x.beginPath();x.moveTo(X,m-Math.sign(v)*3);x.lineTo(X,m-v);x.stroke();if(Math.abs(v)>7){x.beginPath();const s=Math.sign(v);x.moveTo(X-4,m-v+s*5);x.lineTo(X,m-v-s);x.lineTo(X+4,m-v+s*5);x.fill()}}
  x.fillStyle='#d5deff';x.font='13px "Helvetica Neue",Helvetica,Arial,sans-serif';x.textAlign='center';x.fillText('Air on your wing, from behind',w/2,H-5)}

/* panel */
const opts=(id,o,get,set)=>{$(id).innerHTML=o.map(([k,n])=>`<button data-k="${k}">${n}</button>`).join('');$(id).onclick=e=>{const b=e.target.closest('button');if(b){set(b.dataset.k);sync(true)}};$(id).get=get};
opts('lead',Object.entries(W.LEADERS).map(([k,p])=>[k,p.name.replace(/Airbus |Boeing /,'')]),()=>S.lead,k=>{S.lead=k;S.kt=lead().kt;if(S.mode=='air'&&S.spot)place(S.spot);swap()});
opts('foll',Object.entries(W.FOLLOWERS).map(([k,p])=>[k,p.name.replace('Boeing ','')]),()=>S.foll,k=>{S.foll=k;swap();view(S.view)});
opts('air',[[0,'Calm'],[1,'Rough']],()=>S.air,k=>{S.air=+k;if(S.spot)place(S.spot)});
opts('spots',[['same','Level with it'],['core','In one tube'],['mid','Between the two'],['over','500 ft above']],()=>S.spot,place);
function place(k){S.spot=k;build();const a=at(S.dist*W.NM/ws.V);S.dz=k=='same'?0:k=='over'?300:a.z/W.FT;S.dy=k=='core'?a.r/W.FT:0}
function swap(){if(mL)sc.remove(mL);if(mF)sc.remove(mF);mL=PLANE(lead(),0xff6a9c);mF=PLANE(foll(),0xf5b72e);sc.add(mL,mF);bankAir=0;tl.textContent=lead().name}
const sl=(id,k,fm,after)=>{const i=$(id);i.oninput=()=>{S[k]=+i.value;after&&after();sync(true)};i.show=()=>{i.value=S[k];$('o-'+id).textContent=fm(S[k])}};
const ft=v=>Math.round(v/5)*5;
sl('dist','dist',v=>v.toFixed(1)+' miles',()=>{if(S.spot)place(S.spot)});sl('dz','dz',v=>Math.abs(v)<3?'level with it':ft(Math.abs(v))+' ft '+(v>0?'above':'below'),()=>S.spot=null);sl('dy','dy',v=>Math.abs(v)<2?'in line':Math.round(Math.abs(v))+' ft '+(v>0?'right':'left'),()=>S.spot=null);
sl('sep','sep',v=>v+' miles');sl('wind','wind',v=>v+' knots');sl('load','load',v=>Math.round(lead().mlw*v/100)+' tonnes',()=>S.mode=='air'&&S.spot&&place(S.spot));sl('kt','kt',v=>v+' knots',()=>S.spot&&place(S.spot));
const minSep=()=>(W.SEP[lead().cat]||{})[foll().cat]||null;
function sync(changed){const a=S.mode=='air';sq=a?20:6;
  if(a)build();else if(changed||!grid.length){buildApp();reset()}
  for(const i of['dist','dz','dy','sep','wind','load','kt'])$(i).show();for(const i of['lead','foll','air','spots'])for(const b of $(i).children)b.setAttribute('aria-pressed',b.dataset.k==$(i).get());
  $('airc').hidden=!a;$('appc').hidden=a;$('ktl').hidden=!a;$('pad').hidden=a||!(P&&P.run);$('stage').classList.toggle('fly',!$('pad').hidden);airG.visible=a;appG.visible=!a;$('sq').textContent=sq;
  $('t-air').setAttribute('aria-selected',a);$('t-app').setAttribute('aria-selected',!a);
  if(!a){$('start').textContent=P.run?'Start again':P.done?'Try again':'Start the approach';const m=minSep();$('rule').textContent=m?`The FAA minimum for this pair is ${m} miles.${S.sep<m?' You are too close.':''}`:'The FAA sets no extra wake gap for this pair.'}
  $('say').textContent=flat?'This browser could not start 3D graphics. The numbers and everything below still work.':a?'Every plane leaves two spinning tubes of air behind it.':'The jet has landed. The air it stirred up is still there.';
  const e=at(S.dist*W.NM/ws.V),w=w=>Math.round(w/W.FT*60/10)*10;$('facts').innerHTML=[['Strength at the start',Math.round(ws.G0)+' m²/s'],['Sinks at first by',w(ws.w0)+' ft a minute'],...(a?[['Age where you are',Math.round(S.dist*W.NM/ws.V)+' seconds'],['Has sunk by',ft(-e.z/W.FT)+' ft'],['Strength left',Math.round(e.g*100)+'%']]:[['Age when you arrive',Math.round(S.sep*W.NM/kf())+' seconds']])].map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}
function go(m){S.mode=m;lastV='';hist=-9;if(m=='app')P=null;sync(true);view(m=='app'?'side':'you');snap=true}
$('t-air').onclick=()=>go('air');$('t-app').onclick=()=>go('app');$('start').onclick=()=>{const was=P.run;start();if(!was)view('you')};
$('views').innerHTML=Object.entries(VIEWS).map(([k,v])=>`<button data-v="${k}">${v[0]}</button>`).join('')+'<button id="ar" aria-pressed="true">Air arrows</button><button class="z" data-z=".75" aria-label="Zoom in">+</button><button class="z" data-z="1.33" aria-label="Zoom out">−</button>';
$('views').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v)view(b.dataset.v);else if(b.dataset.z)G.d*=+b.dataset.z;else{S.arrows=!S.arrows;b.setAttribute('aria-pressed',S.arrows)}};
const KEY={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
addEventListener('keydown',e=>{const k=KEY[e.key];if(k&&S.mode=='app'&&P.run){e.preventDefault();key[k]=1}});addEventListener('keyup',e=>{const k=KEY[e.key];if(k)key[k]=0});addEventListener('blur',()=>{for(const k in key)key[k]=0});
for(const b of $('pad').querySelectorAll('button')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);key[b.dataset.k]=1};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>key[b.dataset.k]=0;b.oncontextmenu=e=>e.preventDefault()}
document.querySelector('.rules').onclick=e=>{const r=e.target.dataset.r;if(!r)return;Object.assign(S,{lead:'b777',foll:r=='gap'?'c172':'b738',load:100,air:0,wind:3,sep:r=='gap'?6:3});swap();go('app');if(r=='above'){P.keep=55;reset()}sync();$('stage').scrollIntoView({behavior:calm?'auto':'smooth'})};

/* lower sections */
{const a=Object.values(W.LEADERS).map(p=>({p,s:W.setup(p,1,p.kt,0)})),m=a[0].s.G0,fpm=s=>Math.round(s.w0/W.FT*60);
 $('str').innerHTML=a.map(({p,s})=>`<div><span>${p.name}</span><i style="width:${s.G0/m*100}%"></i><span>${Math.round(s.G0)} m²/s, from ${p.mlw} tonnes on a ${p.span} m wing at ${p.kt} knots</span></div>`).join('');
 const lo=a.map(({s})=>(3000-W.trace(s,3000,400,0).z)/W.FT),gr=a.map(({s})=>(W.trace(s,60,100,0).r-W.trace(s,60,90,0).r)/10/W.KT),mm=(x,r)=>`${Math.round(Math.min(...x)/r)*r} to ${Math.round(Math.max(...x)/r)*r}`,sk=a.map(x=>fpm(x.s));
 $('chk').innerHTML=[['Sinking at first',mm(sk,10)+' ft a minute','300 to 500 ft a minute (FAA)'],['Levels off below the plane',mm(lo,10)+' ft','About 500 to 900 ft for large aircraft (FAA)'],['Sideways drift near the ground, no wind',gr.reduce((q,v)=>Math.min(q,v),9).toFixed(1)+' to '+Math.max(...gr).toFixed(1)+' knots','2 to 3 knots (FAA)'],['Gap between the two tubes','79% of the wingspan','A bit less than the wingspan (FAA)']].map(r=>'<tr>'+r.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('');
 $('ctl').textContent=Object.values(W.FOLLOWERS).map(f=>`${f.ctrl}° a second for the ${f.name}`).join(', ')}

/* run */
const feel=document.querySelector('.feel');
function size(){cv.style.height=$('stage').clientHeight-feel.offsetHeight+'px';const w=cv.clientWidth,h=cv.clientHeight;R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.setSize(w,h,false);cam.aspect=w/h;const low=cv.clientWidth<600?-.02:-.01;cam.setViewOffset(w,h,0,h*low,w,h);cam.updateProjectionMatrix();pm.uniforms.h.value=R.domElement.height*1.1}
S.dist=4;place('core');swap();sync();view('you');size();draw(0);const ro=new ResizeObserver(()=>{size();draw(0)});ro.observe($('stage'));ro.observe(feel);
let last=performance.now(),seen=true;const io=new IntersectionObserver(e=>seen=e[0].isIntersecting);io.observe(cv);
window.LAB={S,P:()=>P,hold:false,go,view,sync,start,draw,key,place,swap,step,snap:()=>{snap=true;draw(0)},judge,reset};
(function loop(n){requestAnimationFrame(loop);const dt=Math.min(.05,(n-last)/1000||0);last=n;if(seen&&!LAB.hold)draw(dt)})(last)}
