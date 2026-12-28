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
process.exit(bad ? 1 : 0);
