// Simple white planes, built from their real length and span. Nose points along +X, right wing along +Z.
window.PLANE=(p,accent)=>{
  const T=THREE,g=new T.Group(),L=p.len,B=p.span,r=p.light?.62:L*(p.tail?.037:p.engines>2?.052:.047);
  const white=new T.MeshStandardMaterial({color:0xffffff,roughness:.5,side:T.DoubleSide}),acc=new T.MeshStandardMaterial({color:accent,roughness:.5,side:T.DoubleSide}),dark=new T.MeshStandardMaterial({color:0x0a1c5c,roughness:.4});
  const add=(geo,m)=>{const o=new T.Mesh(geo,m);g.add(o);return o};
  const body=[[-.5,.12],[-.42,.38],[-.3,.78],[-.2,1],[.33,1],[.41,.86],[.46,.6],[.49,.28],[.5,0]].map(([x,q])=>new T.Vector2(Math.max(.001,q*r),x*L));
  const f=add(new T.LatheGeometry(body,28),white);f.rotation.z=-Math.PI/2;
  // flat tapered panel: root and tip leading edges and chords, then a rise at the tip
  const panel=(x0,c0,x1,c1,z0,z1,y0,y1,t,m,up)=>{
    const v=[],q=(x,c,s,y,k)=>[[x,0],[x-c*.35,t*k],[x-c,0],[x-c*.35,-t*k]].map(([a,b])=>up?[a,s,b]:[a,y+b,s]);
    const A=q(x0,c0,z0,y0,1),C=q(x1,c1,z1,y1,c1/c0);const tri=(a,b,c)=>v.push(...a,...b,...c);
    for(let i=0;i<4;i++){const j=(i+1)%4;tri(A[i],A[j],C[j]);tri(A[i],C[j],C[i])}tri(C[0],C[1],C[2]);tri(C[0],C[2],C[3]);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.computeVertexNormals();return add(geo,m)};
  if(p.light){for(const s of[1,-1]){panel(1.3,1.6,1.15,1.15,0,s*B/2,.85,1,.13,white);panel(-L*.36,1,-L*.38,.7,0,s*1.7,.1,.1,.06,white)}
    panel(-L*.34,1.3,-L*.44,.7,.1,1.75,0,0,.06,acc,true);const pr=add(new T.BoxGeometry(.05,1.9,.16),dark);pr.position.x=L*.5;g.userData.prop=pr;
    for(const [x,z]of[[1.9,0],[-.2,1.2],[-.2,-1.2]]){const w=add(new T.CylinderGeometry(.22,.22,.16,14),dark);w.rotation.x=Math.PI/2;w.position.set(x,-1.15,z)}
    const cab=add(new T.SphereGeometry(.62,18,12),dark);cab.scale.set(1.7,.75,.9);cab.position.set(.7,.42,0);return g}
  const c0=B*.2,sw=B*.27,x0=L*.13;
  for(const s of[1,-1]){panel(x0,c0,x0-sw,c0*.26,s*r*.5,s*B/2,-r*.45,B*.035,c0*.055,white);
    panel(x0-sw,c0*.24,x0-sw-c0*.2,c0*.08,s*B/2,s*(B/2+.02*B),B*.035,B*.085,.12,acc);
    panel(-L*(p.tail?.43:.38),B*.09,-L*(p.tail?.48:.455),B*.04,0,s*B*.17,p.tail?B*.2:r*.35,p.tail?B*.2:r*.5,.18,white)
    const en=p.tail?[[-L*.24,r*.35,r*1.75]]:p.engines>2?[[x0-sw*.12,-r*1.05,B*.17],[x0-sw*.52,-r*.5,B*.32]]:[[x0-sw*.08,-r*1.05,B*.165]];
    for(const [x,y,z]of en){const er=r*(p.tail?.5:p.engines>2?.42:.55),el=er*3.1,e=add(new T.CylinderGeometry(er,er*.68,el,22),white);e.rotation.z=-Math.PI/2;e.position.set(x+el*.25,y,s*z);const h=add(new T.CircleGeometry(er*.85,22),dark);h.rotation.y=Math.PI/2;h.position.set(x+el*.755,y,s*z)}}
  panel(-L*.33,B*.17,-L*.445,B*.065,r*.5,r+B*.175,0,0,.35,acc,true);
  const w=add(new T.SphereGeometry(r*.52,18,10),dark);w.scale.set(1.2,.42,1.25);w.position.set(L*.425,r*.48,0);
  return g};
