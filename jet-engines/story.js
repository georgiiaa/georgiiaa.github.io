// The scroll story at the top of the page. It borrows the workshop's 3D engine: the canvas moves into the
// blue panel beside the text, and back to the workshop when the reader gets there.
{
const L=window.LAB,S=L.S,V=L.V,$=i=>document.getElementById(i),fig=$('fig'),stage=$('stage'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const E=ENGINES.find(e=>e.id=='cfm56'),c=L.cycle(E),deg=k=>(Math.round((k-273)/10)*10).toLocaleString('en-US')+' °C',atm=p=>(p<10?p.toFixed(1):Math.round(p))+' atm';
// what the figure does in each chapter. solo: one part alone. sel: one part lit, the rest sinks into the blue
const VIEW={
  whole:{cut:false,yaw:.62,pitch:.22},
  apart:{cut:true,yaw:.5,pitch:.24},
  cowl:{solo:'cowl',yaw:.75,pitch:.2},
  fan:{solo:'fan',cut:false,zoom:1.12,yaw:1.05,pitch:.12,speed:.35,air:['Behind the fan',c.tf,E.fpr]},
  divide:{flow:true,yaw:.3,pitch:.16,speed:.6},
  hpc:{solo:'hpc',yaw:.45,pitch:.24,speed:.4,air:['Leaving the compressor',c.t3,c.p3]},
  burner:{solo:'burner',yaw:.6,pitch:.28,speed:.7,air:['Leaving the flame',c.t4,c.p4]},
  hpt:{solo:'hpt',yaw:-.75,pitch:.2,speed:.3,air:['Arriving at the turbine',c.t4,c.p4]},
  lpt:{solo:'lpt',yaw:-.7,pitch:.2,speed:.35,air:['Leaving the last turbine',c.t5,c.p5]},
  shaft:{hide:['cowl','fancase','burner','exhaust','gearbox'],yaw:.35,pitch:.2,speed:.5,zoom:.85},
  gearbox:{sel:'gearbox',yaw:.5,pitch:-.3,cut:false,hide:['cowl'],zoom:.72},
  exhaust:{solo:'exhaust',yaw:-.95,pitch:.2,cut:false},
  end:{flow:true,yaw:.62,pitch:.24,speed:.9}
};
const chs=[...document.querySelectorAll('.ch')],lab=document.querySelector('.lab'),bar=document.querySelector('#prog i');let on=false,cur=null,labId='cfm56';
const small=()=>innerWidth<900;

function enter(ch){
  cur=ch;const v=VIEW[ch.dataset.v];S.quiz=null;S.explode=0;S.solo=v.solo||null;S.sel=v.sel||null;S.hide=v.hide||null;S.cut=v.cut??true;S.air=!!v.flow;S.speed=still?0:v.speed??.45;S.tint=true;S.ab=false;
  V.zoom=v.zoom||1;V.gy=v.yaw;V.gp=v.pitch;L.paint();
  $('here').hidden=!v.air;if(v.air)$('here').innerHTML=`<span>${v.air[0]}, estimated</span><b>${deg(v.air[1])}</b><b>${atm(v.air[2])}</b>`;
}
function read(){
  const vh=innerHeight,want=lab.getBoundingClientRect().top>vh*.45;
  if(want!==on){
    if(want){labId=S.id;L.move(fig);if(S.id!='cfm56')L.load('cfm56');L.M.parts.forEach(p=>{p.off=0;p.t=0});L.stop()}
    else{V.gy=V.gp=null;V.yaw=.62;V.pitch=.26;V.zoom=1;S.hide=null;L.move(stage);S.speed=still?0:.6;S.cut=true;S.air=false;L.load(labId);L.sync()}
    on=want;cur=null}
  if(!on)return;
  const line=vh*(small()?.78:.55);let ch=chs[0];for(const s of chs)if(s.getBoundingClientRect().top<line)ch=s;
  if(ch!==cur)enter(ch);
  bar.style.transform=`scaleX(${Math.max(0,Math.min(1,scrollY/(lab.offsetTop-vh)))})`;
  if(ch.dataset.v=='apart'){const r=ch.getBoundingClientRect(),p=(line-r.top)/(r.height-vh*.55),e=Math.max(0,Math.min(1,(p-.12)/.5)),x=still?(e>.4?1:0):e*e*(3-2*e);if(Math.abs(x-S.explode)>.002||x!==S.explode&&(x==0||x==1)){S.explode=x;L.frame()}}
}
// words in the text light up the part they name; a click goes to its chapter
const chapterOf=id=>chs.find(s=>s.dataset.v==id||(s.dataset.also||'').split(' ').includes(id));
const light=id=>{if(!on||S.solo||cur?.dataset.v!='apart')return;S.sel=id||VIEW[cur?.dataset.v]?.sel||null;L.paint(true)};
for(const w of document.querySelectorAll('.w')){const id=w.dataset.p;w.onpointerenter=w.onfocus=()=>light(id);w.onpointerleave=w.onblur=()=>light(null);
  w.onclick=e=>{e.preventDefault();const s=chapterOf(id);if(s&&s!==cur)s.scrollIntoView({behavior:still?'auto':'smooth'})}}
L.onPick=id=>{if(!on)return false;const s=id&&chapterOf(id);if(s&&s!==cur)s.scrollIntoView({behavior:still?'auto':'smooth'});return true};
addEventListener('scroll',read,{passive:true});addEventListener('resize',read);
const h=location.hash.slice(1);if(ENGINES.some(e=>e.id==h)){labId=h;lab.scrollIntoView({behavior:'instant'})}
L.ghost(stage);read();
}
