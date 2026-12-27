// Relay for the River Visual page: fetches live aircraft around Manhattan
// from free ADS-B feeds server-side (browsers are blocked by CORS) and
// returns them with CORS headers. Fixed area only, so it is not an open proxy.
const SOURCES = [
  ['adsb.lol', 'https://api.adsb.lol/v2/point/40.80/-73.95/15'],
  ['adsb.fi', 'https://opendata.adsb.fi/api/v2/lat/40.80/lon/-73.95/dist/15'],
];

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');
  for (const [name, url] of SOURCES) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': 'river-visual (georgiiaa.github.io)' },
        signal: AbortSignal.timeout(6000),
      });
      if (!r.ok) continue;
      const data = await r.json();
      res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');
      return res.status(200).send(JSON.stringify({ _src: name, ac: data.ac || data.aircraft || [] }));
    } catch (e) {}
  }
  res.setHeader('Cache-Control', 'no-store');
  res.status(502).send(JSON.stringify({ error: 'No live feed reachable' }));
};
