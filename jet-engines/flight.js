// Flight lookup: asks the relay which aircraft is flying, then works out its engine.
{
const $=i=>document.getElementById(i),RELAY=/\.vercel\.app$/.test(location.hostname)?'/api/flight':'https://river-visual-relay.vercel.app/api/flight';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),G=SPOT.G,num=n=>Math.round(n).toLocaleString('en-US');
// ICAO type: name, guide entry, length m, span m, max take-off weight t, range nautical miles, typical seats, thrust per engine lbf
const T={
 B737:['Boeing 737-700','737',33.6,35.8,70.1,3010,'126','20,000 to 26,000'],B738:['Boeing 737-800','737',39.5,35.8,79,2935,'162','24,000 to 27,000'],B739:['Boeing 737-900','737',42.1,35.8,85.1,2950],
 B37M:['Boeing 737 MAX 7','737 MAX',35.6,35.9,80.3,3800,'135 to 160'],B38M:['Boeing 737 MAX 8','737 MAX',39.5,35.9,82.6,3500,'160 to 180'],B39M:['Boeing 737 MAX 9','737 MAX',42.2,35.9,88.3,3300,'175 to 195'],B3XM:['Boeing 737 MAX 10','737 MAX',43.8,35.9,89.8,3100,'185 to 210'],
 A319:['Airbus A319','A319',33.8,35.8,75.5,3750,'124','22,000 to 27,000'],A320:['Airbus A320','A319',37.6,35.8,78,3350,'150','22,000 to 27,000'],A321:['Airbus A321','A319',44.5,35.8,93.5,3200,'185','30,000 to 33,000'],
 A19N:['Airbus A319neo','A320neo',33.8,35.8,75.5,3700,'120 to 150'],A20N:['Airbus A320neo','A320neo',37.6,35.8,79,3400,'150 to 180'],A21N:['Airbus A321neo','A320neo',44.5,35.8,97,4000,'180 to 220'],
 BCS1:['Airbus A220-100','A220',35,35.1,63.7,3600,'100 to 120'],BCS3:['Airbus A220-300','A220',38.7,35.1,70.9,3400,'120 to 150'],
 E170:['Embraer E170','E170',29.9,26,38.6,2150,'66','14,200'],E75S:['Embraer E175','E170',31.7,26,40.4,2200,'76','14,200'],E75L:['Embraer E175','E170',31.7,28.7,40.4,2200,'76','14,200'],
 E190:['Embraer E190','E190',36.3,28.7,51.8,2450,'96','20,000'],E195:['Embraer E195','E190',38.7,28.7,52.3,2300,'100','20,000'],
 CRJ7:['CRJ700','CRJ700',32.3,23.2,34,2032,'68 to 78'],CRJ9:['CRJ900','CRJ700',36.2,24.9,38.3,1828,'up to 90','14,510'],
 B752:['Boeing 757-200','757',47.3,38,115.7,3915,'200','36,600 to 43,500'],B753:['Boeing 757-300','757',54.4,38,123.8,3400,'243','36,600 to 43,500'],
 B763:['Boeing 767-300ER','767',54.9,47.6,186.9,5980,'218','56,750 to 61,500'],B764:['Boeing 767-400ER','767',61.4,51.9,204.1,5625,'245','60,600'],
 B772:['Boeing 777-200','777',63.7,60.9,297.6,7065,'301','77,200 to 93,700'],B77L:['Boeing 777-200LR','777',63.7,64.8,347.5,8555,'301','110,000 to 115,300'],B773:['Boeing 777-300','777',73.9,60.9,299.4,6030,'368','98,000'],B77W:['Boeing 777-300ER','777',73.9,64.8,351.5,7370,'365','115,300'],
 B788:['Boeing 787-8','787',56.7,60.1,227.9,8000,'200 to 275'],B789:['Boeing 787-9','787',62.8,60.1,259.2,8300,'250 to 325'],B78X:['Boeing 787-10','787',68.3,60.1,260.4,7500,'300 to 375'],
 A332:['Airbus A330-200','A330',58.8,60.3,242,7260,'246','64,500 to 71,100'],A333:['Airbus A330-300','A330',63.7,60.3,242,6340,'300','64,500 to 71,100'],
 A338:['Airbus A330-800','A330neo',58.4,64,251,8100,'257 to 271'],A339:['Airbus A330-900','A330neo',63.7,64,253,7350,'287 to 303'],
 A359:['Airbus A350-900','A350',66.8,64.8,283,8600,'332 to 352','84,200'],A35K:['Airbus A350-1000','A350',73.8,64.8,324,9100,'375 to 400'],
 B712:['Boeing 717','717',37.8,28.5,49.9,1430,'106','18,920']};
T.E175=T.E75S;
const group=k=>SPOT.P.findIndex(p=>p[0].split(', ')[0]==k||p[0].split(',')[0].startsWith(k+'-')&&k=='737');

// Which engine: the only one offered, then the FAA record, then the middle digit of an Airbus code
function engine(d){
  const t=T[d.type],list=t?SPOT.P[group(t[1])][1]:[];
  if(list.length==1)return{k:list[0],why:d.faa?.engine?'faa':'only'};
  if(/^B77[LW]$/.test(d.type))return{k:'ge90',why:d.faa?.engine?'faa':'only'};
  const e=(d.faa?.engine||'').toUpperCase(),m=[[/^CFM56-?5/,'cfm5'],[/^V25/,'v25'],[/LEAP-?1A/,'leapa'],[/^PW11/,'gtf'],[/535/,'rb'],[/^PW2/,'pw2'],[/^CF6-?80C/,'cf6'],[/^CF6-?80E/,'cf6e'],[/^GE90/,'ge90'],[/^GENX/,'genx'],[/TRENT ?-?8/,'t800'],[/TRENT ?-?10/,'t1000'],[/TRENT ?-?7/,'t700']].find(x=>x[0].test(e));
  let k=m?.[1];if(!k&&/^PW4/.test(e))k=list.find(x=>/^pw/.test(x));
  if(k&&list.includes(k))return{k,why:'faa'};
  const c=[d.faa?.model,d.model].map(x=>String(x||'').match(/A?3\d\d[ -](\d)(\d)\d/)).find(Boolean),dig=c&&c[2];
  k=t&&dig&&(t[1]=='A319'?{1:'cfm5',3:'v25'}:t[1]=='A320neo'?{5:'leapa',7:'gtf'}:t[1]=='A330'?{0:'cf6e',2:'pw100',4:'t700'}:{})[dig];
  return k&&list.includes(k)?{k,why:'code',code:c[0]}:{list};
}
const row=(a,b)=>b?`<dt>${a}</dt><dd>${esc(b)}</dd>`:'';
const note=(h,p)=>$('fres').innerHTML=`<h3>${h}</h3><p>${p}</p>`;
function render(d){
  const out=$('fres'),id=d.flight||d.reg,route=d.from&&d.to?`${esc(d.from.city)} (${esc(d.from.code)}) to ${esc(d.to.city)} (${esc(d.to.code)})`:'';
  const cs=esc(d.callsign),track=d.callsign?`<a href="https://www.flightaware.com/live/flight/${cs}" target="_blank" rel="noopener">look up ${esc(id)} on FlightAware</a>`:'';
  if(!d.type){
    if(!d.feed)return note('The live feed did not answer','Give it a minute and try again, or choose your aircraft type below.');
    if(d.reg)return note(`No record of ${esc(d.reg)}`,'Check the registration, including any dash, or choose your aircraft type below.');
    return note(`${esc(id)} is not showing up right now`,`${route?`Its usual route is ${route}. `:''}A plane only shows up while its transponder is on, usually from shortly before pushback until it parks. Try again at the gate. To check sooner: ${track}, find the aircraft type or the registration, then choose the type below or enter the registration here.`)}
  const t=T[d.type],e=engine(d),g=e.k&&G[e.k],faa=d.faa?.engine,name=t?t[0]:[d.maker,d.model].filter(Boolean).join(' ')||'type '+d.type;
  if(t)SPOT.show(group(t[1]));
  const names=e.list?.map(k=>G[k].name)||[],eng=g?g.name:names.length?names.slice(0,-1).join(', ')+' or '+names.at(-1):faa||'';
  const src=e.why=='faa'||!g&&faa?`The FAA registry lists the engine as ${esc([d.faa.engineMaker,faa].filter(Boolean).join(' '))}.`:e.why=='only'?'This aircraft type only comes with this engine.':e.why=='code'?`Read from the type code ${esc(e.code)}: the middle digit is the engine maker.`:names.length?'The records do not say which engine this one has. Compare the options below and count the blades.':'This type is not in the spotting guide yet.';
  const now=d.live?(d.live.ground?'On the ground now':`In the air now${d.live.alt?` at ${num(d.live.alt)} feet`:''}`):d.flight?'':'Not broadcasting right now';
  out.innerHTML=`<div class="fr">${g?`<div class="pic">${SPOT.front(g)}${SPOT.side(g)}</div>`:''}<div><h3>${esc(id)} is ${/^[AE]/.test(name)?'an':'a'} ${esc(name)}${eng?`, with ${esc(eng)} engines`:''}</h3>
    <p>${[route&&'Usual route: '+route,now].filter(Boolean).join('. ')}${route||now?'.':''}</p>${d.regional?`<p class="k">Flown by a regional airline under the callsign ${cs}. Different brands can share these numbers, so check that the route is yours.</p>`:''}<p class="k">${src}</p>
    <div class="cols"><dl><dt class="hd">Aircraft</dt>${row('Registration',d.reg)}${row('Built',d.faa?.year)}${t?row('Length',`${t[2]} m (${num(t[2]*3.2808)} ft)`)+row('Wingspan',`${t[3]} m (${num(t[3]*3.2808)} ft)`)+row('Heaviest take-off',`${num(t[4])} t (${(Math.round(t[4]*2.20462)*1000).toLocaleString('en-US')} lb)`)+row('Range',`${num(t[5])} nautical miles`)+row('Typical seats',t[6]):''}</dl>
    <dl><dt class="hd">Engine</dt>${row('Model',faa||g?.name)}${g?row('Fan diameter',`${(g.d*.0254).toFixed(2)} m (${g.d} in)`)+row('Fan blades',g.n||'Not confirmed'):''}${t?row('Thrust, each',t[7]&&t[7]+' lbf'):''}</dl></div>
    ${g?`<p>${g.tell}</p>`:''}${g?.go?`<div class="act"><button data-go="${g.go}">Take this engine apart in 3D</button></div>`:''}</div></div>`;
}
$('ff').onsubmit=async ev=>{ev.preventDefault();const q=$('fq').value.trim();if(!q)return $('fq').focus();
  $('fgo').disabled=true;note('Looking for '+esc(q.toUpperCase()),'This takes a few seconds.');
  try{const r=await fetch(RELAY+'?q='+encodeURIComponent(q)),d=await r.json();
    if(d.error=='format')note('That does not look like a flight number','Use the airline code and number from your booking, such as UA78 or DL2312. A registration such as N646JB works too.');
    else if(d.error=='airline')note(`I do not know the airline code ${esc(d.code)}`,'Try the three-letter code, such as UAL78, or enter the registration.');
    else if(d.error)throw 0;else render(d)}
  catch(e){if(/github\.io$|vercel\.app$|^localhost$/.test(location.hostname))note('The lookup did not answer','Check your connection and try again, or choose your aircraft type below.');
    else note('The live lookup does not run in this preview','It needs an outside connection that this page is not allowed here. It works at <a href="https://georgiiaa.github.io/jet-engines/#spot">georgiiaa.github.io/jet-engines</a>.')}
  $('fgo').disabled=false};
$('fres').onclick=e=>{const b=e.target.closest('[data-go]');if(b){LAB.go(b.dataset.go);$('stage').scrollIntoView()}};
window.FLIGHT={render,engine,T,group};
}
