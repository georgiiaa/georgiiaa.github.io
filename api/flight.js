// Relay for the Jet engines page: turns a flight number or registration into the aircraft flying it.
// Browsers cannot read these feeds directly (CORS), so this asks from the server. Input is checked
// against strict patterns and only the fixed hosts below are contacted, so it is not an open proxy.
const UA = { 'User-Agent': 'jet-engines (georgiiaa.github.io)' };
const ICAO = { AA:'AAL', DL:'DAL', UA:'UAL', WN:'SWA', B6:'JBU', AS:'ASA', NK:'NKS', F9:'FFT', G4:'AAY', HA:'HAL', SY:'SCX', MX:'MXY', XP:'VXP',
  AC:'ACA', WS:'WJA', TS:'TSC', PD:'POE', AM:'AMX', Y4:'VOI', VB:'VIV', CM:'CMP', AV:'AVA', LA:'LAN', BA:'BAW', VS:'VIR', AF:'AFR', KL:'KLM',
  LH:'DLH', LX:'SWR', OS:'AUA', SN:'BEL', IB:'IBE', VY:'VLG', TP:'TAP', EI:'EIN', SK:'SAS', AY:'FIN', DY:'NOZ', FI:'ICE', AZ:'ITY', LO:'LOT', OK:'CSA',
  FR:'RYR', U2:'EZY', W6:'WZZ', EW:'EWG', TK:'THY', A3:'AEE', EK:'UAE', QR:'QTR', EY:'ETD', SV:'SVA', LY:'ELY', ET:'ETH', QF:'QFA', NZ:'ANZ',
  SQ:'SIA', CX:'CPA', JL:'JAL', NH:'ANA', KE:'KAL', OZ:'AAR', BR:'EVA', CI:'CAL', AI:'AIC', '6E':'IGO', CA:'CCA', MU:'CES', CZ:'CSN' };
// Regional airlines that fly under a bigger airline's number but use their own callsign
const REGIONAL = { AAL:['ENY','JIA','PDT','RPA','SKW'], DAL:['EDV','RPA','SKW'], UAL:['RPA','SKW','GJS','UCA','ASH'], ASA:['QXE','SKW'], ACA:['JZA'] };

const get = async (url, ms = 4500) => fetch(url, { headers: UA, signal: AbortSignal.timeout(ms) });
const json = async url => { try { const r = await get(url); return r.ok ? await r.json() : null; } catch (e) { return null; } };
const pick = d => (d && (d.ac || d.aircraft) || []).find(a => a.r || a.t);

async function live(kind, id) {
  const a = await json(`https://api.adsb.lol/v2/${kind}/${id}`);
  if (a) return { up: true, ac: pick(a) };
  const b = await json(`https://opendata.adsb.fi/api/v2/${kind}/${id}`);
  return { up: !!b, ac: pick(b) };
}
// The public FAA record names the engine model. Only the engine, model and year are read from it.
async function faa(reg) {
  if (!/^N[1-9]\d{0,4}[A-HJ-NP-Z]{0,2}$/.test(reg)) return null;
  try {
    const r = await get(`https://registry.faa.gov/aircraftinquiry/Search/NNumberResult?nNumberTxt=${reg}`, 6000);
    if (!r.ok) return { status: r.status };
    const t = await r.text();
    return parseFaa(t) || { status: 'unread ' + t.length };
  } catch (e) { return { status: e.name }; }
}
function parseFaa(html) {
  const t = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  const m = (re) => { const x = t.match(re); return x && x[1].trim().length < 40 ? x[1].trim() : null; };
  const o = { engineMaker: m(/Engine Manufacturer (.+?) Classification/), engine: m(/Engine Model (.+?) Category/), model: m(/ Model (.+?) Expiration Date/), year: m(/MFR Year (\d{4})/) };
  return o.engine || o.model ? o : null;
}

async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');
  const send = (code, body, age = 0) => { res.setHeader('Cache-Control', age ? `s-maxage=${age}` : 'no-store'); res.status(code).send(JSON.stringify(body)); };
  const raw = String((req.query && req.query.q) || '').toUpperCase().trim(), s = raw.replace(/[\s.]/g, '');
  if (!/^[A-Z0-9-]{3,9}$/.test(s)) return send(400, { error: 'format' });

  let reg = null, callsign = null, flight = null, found = { up: true, ac: null }, by = null;
  if (/^N[1-9]\d{0,4}[A-Z]{0,2}$/.test(s) || /^[A-Z0-9]{1,2}-[A-Z0-9]{3,5}$/.test(s) && !/^[A-Z0-9]{2}-\d+$/.test(s)) {
    reg = s; found = await live('registration', reg);
  } else {
    const m = s.replace('-', '').match(/^([A-Z]{3}|[A-Z][A-Z0-9]|\d[A-Z])0*(\d{1,4}[A-Z]{0,2})$/);
    if (!m) return send(400, { error: 'format' });
    let code = m[1].length === 3 ? m[1] : ICAO[m[1]];
    if (!code) { const a = await json(`https://api.adsbdb.com/v0/airline/${m[1]}`); code = a && Array.isArray(a.response) && a.response[0] && a.response[0].icao; }
    if (!/^[A-Z]{3}$/.test(code || '')) return send(404, { error: 'airline', code: m[1] });
    flight = m[1] + m[2]; callsign = code + m[2];
    found = await live('callsign', callsign);
    if (!found.ac && REGIONAL[code]) {
      const list = REGIONAL[code].map(c => c + m[2]), hits = await Promise.all(list.map(c => json(`https://api.adsb.lol/v2/callsign/${c}`)));
      const i = hits.findIndex(h => pick(h));
      if (i >= 0) { found = { up: true, ac: pick(hits[i]) }; by = list[i]; }
    }
  }
  const ac = found.ac; if (ac && ac.r) reg = ac.r;
  if (reg && !/^[A-Z0-9-]{3,9}$/.test(reg)) reg = null;
  const [route, plane, reg_] = await Promise.all([
    callsign ? json(`https://api.adsbdb.com/v0/callsign/${by || callsign}`) : null,
    reg ? json(`https://api.adsbdb.com/v0/aircraft/${reg}`) : null,
    reg ? faa(reg) : null]);
  const p = plane && plane.response && plane.response.aircraft, f = route && route.response && route.response.flightroute;
  const port = a => a && { code: a.iata_code, city: a.municipality };
  send(200, { flight, callsign: by || callsign, regional: !!by, feed: found.up, live: ac ? { ground: ac.alt_baro === 'ground', alt: typeof ac.alt_baro === 'number' ? ac.alt_baro : null, speed: ac.gs ?? null } : null,
    reg, type: (ac && ac.t) || (p && p.icao_type) || null, model: (p && p.type) || null, maker: (p && p.manufacturer) || null, owner: (p && p.registered_owner) || null, faa: reg_,
    airline: (f && f.airline && f.airline.name) || null, from: port(f && f.origin), to: port(f && f.destination) }, found.up ? 60 : 0);
}
module.exports = handler;
module.exports.parseFaa = parseFaa;
