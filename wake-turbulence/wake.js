// The physics. Metres, seconds, kilograms. Across (y) is positive to the pilot's right, up is z.
// A wing's lift rolls up into two vortices about pi/4 of the span apart. Strength: weight / (air density x speed x spacing).
window.WAKE={
  RHO:1.225, KT:.514444, NM:1852, FT:.3048,
  LEADERS:{ // span m, max landing weight t, typical approach knots, FAA wake category, length m
    a380:{name:'Airbus A380',span:79.8,mlw:386,kt:138,cat:'A',len:72.7,engines:4},
    b777:{name:'Boeing 777-300ER',span:64.8,mlw:251,kt:149,cat:'B',len:73.9,engines:2},
    b767:{name:'Boeing 767-300',span:47.6,mlw:145,kt:145,cat:'C',len:54.9,engines:2},
    b757:{name:'Boeing 757-200',span:38,mlw:90,kt:137,cat:'E',len:47.3,engines:2},
    b737:{name:'Boeing 737-800',span:35.8,mlw:66,kt:144,cat:'F',len:39.5,engines:2}},
  FOLLOWERS:{ // ctrl = roll the pilot can hold off, degrees a second (an assumption, not a published figure)
    c172:{name:'Cessna 172',span:11,len:8.3,cat:'I',ctrl:45,light:true},
    crj9:{name:'CRJ900',span:24.9,len:36.2,cat:'G',ctrl:35,engines:2,tail:true},
    b738:{name:'Boeing 737-800',span:35.8,len:39.5,cat:'F',ctrl:25,engines:2}},
  // FAA minimum on approach, nautical miles, leader category then follower category
  SEP:{A:{F:7,G:7,I:8},B:{F:5,G:5,I:6},C:{F:3.5,G:3.5,I:6},E:{I:4},F:{I:4}},

  setup(p,load,kt,air){ // air 0 = still, 1 = bumpy
    const V=kt*this.KT,b0=Math.PI/4*p.span,G0=p.mlw*1000*load*9.81/(this.RHO*V*b0),w0=G0/(2*Math.PI*b0);
    return{V,b0,G0,w0,t0:b0/w0,rc:.058*p.span,life:5-2.6*air}},
  left(s,t){return Math.exp(-Math.pow(t/s.t0/s.life,2.4))},           // share of strength left after t seconds
  // Follow the pair as it sinks. Near the ground its mirror image pushes the two apart.
  trace(s,h,age,wind,each){
    let y=s.b0/2,z=h,drift=0;const n=Math.max(1,Math.ceil(age/1.5)),dt=age/n;each&&each(0,-y,y,z,1);
    for(let i=1;i<=n;i++){const t=i*dt,G=s.G0*this.left(s,t-dt/2)/(4*Math.PI),q=y*y+z*z;
      const lo=s.b0/2,e=Math.max(z,lo),q2=y*y+e*e; // a pair laid down very low lifts back to about half its spacing
      const dz=z<lo?(lo-z)/12:-G*z*z/(y*q),dy=G*y*y/(e*q2);z=Math.max(2,z+dz*dt);y+=dy*dt;drift+=wind*dt;each&&each(t,drift-y,drift+y,z,this.left(s,t))}
    return{l:drift-y,r:drift+y,z,g:this.left(s,age)}},
  // Air speed at a point, from both vortices and their reflections in the ground
  air(s,k,y,z,ground){const c=s.G0*k.g/(2*Math.PI),r2=s.rc*s.rc;let u=0,w=0;
    const add=(cy,cz,sg)=>{const a=y-cy,b=z-cz,d=a*a+b*b+r2;u-=sg*c*b/d;w+=sg*c*a/d};
    add(k.r,k.z,1);add(k.l,k.z,-1);if(ground){add(k.r,-k.z,-1);add(k.l,-k.z,1)}return[u,w]},
  // Roll the air asks of a wing: the average twist in the up-and-down flow along the span. Radians a second, right wing up is positive.
  roll(s,k,span,y,z,bank,ground){let a=0,b=0,m=0;const n=24,h=span/2;
    for(let i=0;i<n;i++){const e=(i+.5)/n*2-1,l=e*h,[u,w]=this.air(s,k,y+l*Math.cos(bank),z+l*Math.sin(bank),ground),v=w*Math.cos(bank)-u*Math.sin(bank);a+=v*l;b+=l*l;m+=w}
    return{p:a/b,w:m/n}}
};
