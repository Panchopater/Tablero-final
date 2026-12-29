// Servidor de Tablero Final en Cloudflare Workers.
// Trae los datos del momento del sitio oficial de la Asociación de Clubes y los guarda unos segundos,
// así la página no depende de los horarios de GitHub. Rutas (todas GET, responden JSON):
//   /vivo?liga=ln|la|lfa|ldd   partidos desde dos días atrás hasta dos adelante
//   /tabla?liga=ln|la|lfa|ldd  tablas de posiciones
//   /jornada?liga=tur&r=N          resultados de una jornada (TheSportsDB)
//   /planilla?liga=acb|lub&id=N  planilla y vivo de la ACB y la Liga Uruguaya
//   /ficha?url=<link oficial>  planilla de un partido: estado (vivo o final), cuartos y jugadores
import { BASE, LEAGUES, get, parseGames, fixtureURL, tables, parseFicha } from '../scripts/adc.mjs';
import { BOX } from '../scripts/planillas.mjs';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS' };

function json(body, seconds, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=' + seconds }
  });
}

// Fecha de Argentina (UTC-3) corrida n días.
function day(n) {
  return new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
}

async function vivo(key) {
  const slug = LEAGUES[key];
  const games = parseGames(await get(fixtureURL(slug, day(-2), day(2))), slug);
  return json({ updated: new Date().toISOString(), liga: key, games }, 30);
}

async function tabla(key) {
  return json({ updated: new Date().toISOString(), liga: key, tables: await tables(LEAGUES[key]) }, 300);
}

async function ficha(raw) {
  let u;
  try { u = new URL(raw, BASE); } catch { return json({ error: 'Link inválido' }, 3600, 400); }
  // Solo fichas de partidos del sitio oficial: el servidor no sirve para pedir cualquier otra página.
  const slugs = Object.values(LEAGUES).join('|');
  if (u.origin !== BASE || !new RegExp('^/(' + slugs + ')/partido/[^/]+/[a-z0-9-]+$', 'i').test(u.pathname)) {
    return json({ error: 'Solo partidos de laliganacional.com.ar' }, 3600, 400);
  }
  const f = parseFicha(await get(u.origin + u.pathname));
  if (!f) return json({ status: 'pre' }, 60);
  f.updated = new Date().toISOString();
  // Terminado: se guarda un día. En juego: 30 segundos.
  return json(f, f.status === 'final' ? 86400 : 30);
}

// Resultados de una jornada de las ligas de TheSportsDB: [código, local, visitante] de los terminados.
async function jornada(key, r) {
  if (!DB[key] || !/^\d{1,2}$/.test(r || '')) return json({ error: 'Jornada inválida' }, 3600, 400);
  const res = await fetch(`https://www.thesportsdb.com/api/v1/json/123/eventsround.php?id=${DB[key]}&r=${r}&s=2026-2027`, { headers: { 'User-Agent': 'TableroFinalBot/1.0 (+https://panchopater.github.io/Tablero-final/)' } });
  if (!res.ok) return json({ games: [], error: 'HTTP ' + res.status }, 120);
  const games = ((await res.json()) || {}).events || [];
  return json({ games: games.filter((e) => /^(FT|AOT|AET)$|finished/i.test(e.strStatus || '') && +e.intHomeScore !== +e.intAwayScore).map((e) => [+e.idEvent, +e.intHomeScore, +e.intAwayScore]) }, 600);
}
const DB = { tur: 4475, ita: 4433, ger: 4441, fra: 4423, gre: 4452, ltu: 4478, isr: 4474, pol: 4578, lfe: 5486, jpn: 4977, cba: 4442, nbl: 4434 };

async function planilla(key, id) {
  if (!BOX[key] || !/^\d{3,9}$/.test(id || '')) return json({ error: 'Partido inválido' }, 3600, 400);
  const f = await BOX[key](id);
  if (!f || f.status === 'pre') return json({ status: 'pre' }, 60);
  return json(f, f.status === 'final' && f.home ? 86400 : 30);
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (request.method !== 'GET') return json({ error: 'Solo GET' }, 0, 405);
    const url = new URL(request.url);
    const cache = caches.default;
    const hit = await cache.match(request);
    if (hit) return hit;

    let res;
    try {
      const key = url.searchParams.get('liga');
      if (url.pathname === '/vivo' || url.pathname === '/tabla') {
        if (!LEAGUES[key]) return json({ error: 'Liga desconocida' }, 3600, 400);
        res = url.pathname === '/vivo' ? await vivo(key) : await tabla(key);
      } else if (url.pathname === '/ficha') {
        res = await ficha(url.searchParams.get('url') || '');
      } else if (url.pathname === '/jornada') {
        res = await jornada(key, url.searchParams.get('r'));
      } else if (url.pathname === '/planilla') {
        res = await planilla(key, url.searchParams.get('id'));
      } else if (url.pathname === '/') {
        return json({ ok: true, rutas: ['/vivo?liga=ln', '/tabla?liga=ln', '/ficha?url=...'] }, 60);
      } else {
        return json({ error: 'No existe' }, 3600, 404);
      }
    } catch (e) {
      return json({ error: 'No se pudo leer el sitio de la liga', detalle: String(e.message || e) }, 15, 502);
    }
    if (res.ok) ctx.waitUntil(cache.put(request, res.clone()));
    return res;
  }
};
