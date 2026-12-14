// Partidos y tablas de las ligas de la AdC (laliganacional.com.ar): Liga Nacional, Liga Argentina,
// Liga Femenina y Liga de Desarrollo. Guarda data/argentina.json. Lo corre GitHub Actions cada 10 minutos.
// Node 18+ sin dependencias.
import { writeFile, readFile, mkdir } from 'node:fs/promises';

const BASE = 'https://www.laliganacional.com.ar';
const LEAGUES = { ln: 'laliga', la: 'laligaargentina', lfa: 'lfb', ldd: 'ligaproximo' };
const SEASON_START = '2026-09-01';
const DAYS_AHEAD = 60;
const UA = { 'User-Agent': 'Mozilla/5.0 (TableroFinal; resultados de básquet)' };

const strip = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// "PEÑAROL (MDP)" -> "Peñarol (MDP)"; lo que va entre paréntesis queda como está.
const nice = (s) => s.toLowerCase().replace(/(^|[\s.-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
  .replace(/\(([^)]*)\)/g, (m, x) => '(' + x.toUpperCase() + ')');
const iso = (d) => d.toISOString().slice(0, 10);
async function get(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(url + ' -> HTTP ' + r.status);
  return r.text();
}

function parseGames(html, slug) {
  return html.split('<tr class="fila-tabla-calendarios').slice(1).map((row) => {
    const names = [...row.matchAll(/class="nombre-equipo">([\s\S]*?)<\/strong>/g)].map((m) => strip(m[1]));
    const scores = [...row.matchAll(/<td class="resultados">([\s\S]*?)<\/td>/g)].map((m) => strip(m[1]));
    const fc = /class="fecha-campo[^"]*">([\s\S]*?)<\/td>/.exec(row);
    const when = fc ? strip((/<strong>([\s\S]*?)<\/strong>/.exec(fc[1]) || [])[1] || '') : '';
    const venue = fc ? nice(strip((/<small>([\s\S]*?)<\/small>/.exec(fc[1]) || [])[1] || '')) : '';
    const link = (/class="btn-estadisticas" href="([^"]+)"/.exec(row) || [])[1] || '';
    const m = /(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/.exec(when);
    if (names.length < 2 || !m) return null;
    let hs = scores[0] !== '' && scores[0] != null ? +scores[0] : null;
    let as = scores[1] !== '' && scores[1] != null ? +scores[1] : null;
    if (!Number.isFinite(hs) || !Number.isFinite(as) || (hs === 0 && as === 0)) { hs = null; as = null; }
    const time = m[4] + ':' + m[5];
    return {
      date: m[3] + '-' + m[2] + '-' + m[1],
      time: time === '00:00' ? '' : time,
      home: nice(names[0]), away: nice(names[1]),
      hs, as,
      venue, url: link ? BASE + link : BASE + '/' + slug + '/fixture'
    };
  }).filter(Boolean);
}

function parseTable(html) {
  return html.split('<tr class="datos-estadisticos"').slice(1).map((row) => {
    const tds = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => strip(m[1]));
    if (tds.length < 9) return null;
    const n = (x) => +String(x).replace(',', '.') || 0;
    return { pos: n(tds[0]), team: nice(tds[1]), pj: n(tds[2]), pg: n(tds[3]), pp: n(tds[4]), pf: n(tds[5]), pc: n(tds[6]), pts: n(tds[7]), pct: tds[8] };
  }).filter(Boolean);
}

async function league(key, slug) {
  const from = SEASON_START;
  const to = iso(new Date(Date.now() + DAYS_AHEAD * 864e5));
  const games = parseGames(await get(`${BASE}/${slug}/fixture?handler=ProximosPartidos&fechaInicio=${from}&fechaFin=${to}`), slug);

  // Fases y grupos de la tabla de posiciones
  const page = await get(`${BASE}/${slug}/tabla-posiciones`);
  const fases = [...page.matchAll(/<option value="(\d+)"[^>]*>([^<]+)<\/option>/g)].map((m) => ({ id: m[1], name: strip(m[2]) }));
  const tables = [];
  for (const f of fases) {
    let grupos = [];
    try { grupos = JSON.parse(await get(`${BASE}/api/clasificacion/${f.id}/grupos`)); } catch { continue; }
    for (const g of grupos) {
      const rows = parseTable(await get(`${BASE}/${slug}/tabla-posiciones?handler=Clasificacion&faseId=${f.id}&grupoId=${g.idGrupo}`));
      if (rows.length) tables.push({ name: [f.name, g.nombre].filter((x, i, a) => x && a.indexOf(x) === i).join(' · '), rows });
    }
  }
  return { games, tables };
}

const out = { updated: new Date().toISOString(), source: BASE, leagues: {} };
let ok = 0;
for (const [key, slug] of Object.entries(LEAGUES)) {
  try {
    out.leagues[key] = await league(key, slug);
    ok++;
    console.log(key + ': ' + out.leagues[key].games.length + ' partidos, ' + out.leagues[key].tables.length + ' tablas');
  } catch (e) {
    console.warn(key + ': ' + e.message);
  }
}

let prev = null;
try { prev = JSON.parse(await readFile('data/argentina.json', 'utf8')); } catch {}
// Si una liga falló, se conserva lo anterior.
if (prev && prev.leagues) for (const k of Object.keys(LEAGUES)) if (!out.leagues[k] && prev.leagues[k]) out.leagues[k] = prev.leagues[k];
if (!ok) { console.warn('No se pudo leer ninguna liga; se deja el archivo anterior.'); process.exit(0); }
if (prev && JSON.stringify(prev.leagues) === JSON.stringify(out.leagues)) { console.log('Sin cambios.'); process.exit(0); }
await mkdir('data', { recursive: true });
await writeFile('data/argentina.json', JSON.stringify(out) + '\n');
console.log('Guardado data/argentina.json');
