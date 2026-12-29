// Prueba el servidor de Cloudflare ya publicado: partidos, tablas y una planilla de cada liga.
const API = 'https://tablero-final.paterlinifrancisco.workers.dev';
let bad = 0;
async function j(path) {
  const t = Date.now();
  const r = await fetch(API + path);
  const b = await r.text();
  let d = null; try { d = JSON.parse(b); } catch {}
  return { s: r.status, d, ms: Date.now() - t, cors: r.headers.get('access-control-allow-origin'), raw: b.slice(0, 200) };
}
for (const k of ['ln', 'la', 'lfa', 'ldd']) {
  const v = await j('/vivo?liga=' + k), t = await j('/tabla?liga=' + k);
  const g = v.d?.games || [], tb = t.d?.tables || [];
  console.log(`PRUEBA ${k} vivo ${v.s} ${v.ms}ms cors=${v.cors} partidos=${g.length} con-resultado=${g.filter((x) => x.hs != null).length} | tabla ${t.s} ${t.ms}ms grupos=${tb.length} equipos=${tb.reduce((n, x) => n + x.rows.length, 0)}`);
  if (v.s !== 200) { bad++; console.log('PRUEBA', v.raw); }
  if (t.s !== 200) { bad++; console.log('PRUEBA', t.raw); }
  for (const x of g) console.log('PRUEBA  ', x.date, x.time, x.home, x.hs, '-', x.as, x.away);
  const p = g.filter((x) => x.hs != null && x.url.includes('/partido/')).pop();
  if (p) {
    const f = await j('/ficha?url=' + encodeURIComponent(p.url));
    console.log(`PRUEBA   ficha ${f.s} ${f.ms}ms ${f.d?.status} ${JSON.stringify(f.d?.periods)} totales ${f.d?.home?.totals?.pts}-${f.d?.away?.totals?.pts} (tabla ${p.hs}-${p.as})`);
    if (f.s !== 200) { bad++; console.log('PRUEBA', f.raw); }
  }
}
// Partidos que empezaron hace menos de 4 horas: se piden dos veces, con 45 segundos en el medio, para ver si avanzan.
const live = [];
for (const k of ['ln', 'la', 'lfa', 'ldd']) for (const x of (await j('/vivo?liga=' + k)).d?.games || []) {
  const st = Date.parse(x.date + 'T' + x.time + ':00-03:00');
  if (Date.now() >= st && Date.now() < st + 4 * 3600e3) live.push([k, x]);
}
for (let i = 0; i < (live.length ? 2 : 0); i++) {
  if (i) await new Promise((r) => setTimeout(r, 45000));
  for (const [k, x] of live) {
    const f = await j('/ficha?url=' + encodeURIComponent(x.url)), d = f.d || {};
    console.log(`PRUEBA VIVO ${i + 1} ${k} ${x.time} ${x.home}-${x.away} lista=${x.hs}-${x.as} link=${/\/partido\//.test(x.url)} ficha=${f.s} ${d.status} ${d.home?.totals?.pts}-${d.away?.totals?.pts} ${JSON.stringify(d.periods)} ${d.updated || f.raw}`);
  }
}
// ACB y Liga Uruguaya: el último partido terminado de cada una.
for (const k of ['acb', 'lub']) {
  try {
    const d = JSON.parse(await (await import('node:fs/promises')).readFile('data/ligas.json', 'utf8')).leagues[k];
    for (const g of d.games.filter((x) => x.hs != null).slice(-3)) {
      const f = await j('/planilla?liga=' + k + '&id=' + g.code), b = f.d || {};
      const sum = (s) => (s?.players || []).reduce((n, p) => n + p.pts, 0);
      console.log(`PRUEBA ${k} ${g.home}-${g.away} ${g.hs}-${g.as} | ${f.s} ${f.ms}ms ${b.status} ${b.score} ${JSON.stringify(b.periods)} suma ${sum(b.home)}-${sum(b.away)} ${JSON.stringify(b.home?.players?.[0])} totales ${JSON.stringify(b.home?.totals)} ${b.home?.coach}`);
      if (f.s !== 200 || b.score?.[0] !== g.hs) { bad++; console.log('PRUEBA MAL', f.raw); }
    }
  } catch (e) { console.log('PRUEBA', k, e.message); }
}
for (const q of ['ita&r=13', 'pol&r=13', 'ger&r=14']) { const f = await j('/jornada?liga=' + q); console.log('PRUEBA jornada', q, f.s, JSON.stringify(f.d || f.raw).slice(0, 220)); }
process.exit(bad ? 1 : 0);
