// Lectura del sitio oficial de la Asociación de Clubes (laliganacional.com.ar).
// Lo usan el bot de GitHub (scripts/argentina.mjs, scripts/fichas.mjs) y el servidor de Cloudflare (worker/).
// Sin dependencias: anda en Node 18+ y en Cloudflare Workers.

export const BASE = 'https://www.laliganacional.com.ar';
export const LEAGUES = { ln: 'laliga', la: 'laligaargentina', lfa: 'lfb', ldd: 'ligaproximo' };
export const UA = { 'User-Agent': 'Mozilla/5.0 (TableroFinal; resultados de básquet)' };

export const ent = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
export const strip = (s) => ent(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
export const nice = (s) => s.toLowerCase().replace(/(^|[\s.-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
  .replace(/\(([^)]*)\)/g, (m, x) => '(' + x.toUpperCase() + ')');
// "THORNTON, WILLIE ALFORD" -> "Willie Thornton"; "THORNTON, W." -> "W. Thornton"
export function person(s) {
  if (!s) return '';
  const [last, first] = s.split(',').map((x) => (x || '').trim());
  const f = first ? first.split(/\s+/)[0] : '';
  return nice((f ? f + ' ' : '') + last);
}

export async function get(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(url + ' -> HTTP ' + r.status);
  return r.text();
}

export function parseGames(html, slug) {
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

export function parseTable(html) {
  return html.split('<tr class="datos-estadisticos"').slice(1).map((row) => {
    const tds = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => strip(m[1]));
    if (tds.length < 9) return null;
    const n = (x) => +String(x).replace(',', '.') || 0;
    return { pos: n(tds[0]), team: nice(tds[1]), pj: n(tds[2]), pg: n(tds[3]), pp: n(tds[4]), pf: n(tds[5]), pc: n(tds[6]), pts: n(tds[7]), pct: tds[8] };
  }).filter(Boolean);
}

export function fixtureURL(slug, from, to) {
  return `${BASE}/${slug}/fixture?handler=ProximosPartidos&fechaInicio=${from}&fechaFin=${to}`;
}

// Todas las tablas de posiciones de una liga (cada fase y cada grupo).
export async function tables(slug) {
  const page = await get(`${BASE}/${slug}/tabla-posiciones`);
  const fases = [...page.matchAll(/<option value="(\d+)"[^>]*>([^<]+)<\/option>/g)].map((m) => ({ id: m[1], name: strip(m[2]) }));
  const out = [];
  for (const f of fases) {
    let grupos = [];
    try { grupos = JSON.parse(await get(`${BASE}/api/clasificacion/${f.id}/grupos`)); } catch { continue; }
    const rows = await Promise.all(grupos.map((g) => get(`${BASE}/${slug}/tabla-posiciones?handler=Clasificacion&faseId=${f.id}&grupoId=${g.idGrupo}`).then(parseTable).catch(() => [])));
    grupos.forEach((g, i) => {
      if (rows[i].length) out.push({ name: [f.name, g.nombre].filter((x, k, arr) => x && arr.indexOf(x) === k).join(' · '), rows: rows[i] });
    });
  }
  return out;
}

function rowJSON(tr) {
  const m = /EstadisticasComponente\(([^"]*)\)"/.exec(tr);
  if (!m) return null;
  const s = ent(m[1]);
  const end = s.indexOf("}, '");
  try { return JSON.parse(end > 0 ? s.slice(0, end + 1) : s.slice(0, s.lastIndexOf('}') + 1)); } catch { return null; }
}
function statLine(j) {
  const t = (o) => (o ? (o.Aciertos ?? 0) + '/' + (o.Totales ?? 0) : '0/0');
  return {
    min: j.TiempoJuego || '', pts: j.Puntos ?? 0,
    t2: t(j.TirosDos), t3: t(j.TirosTres), tl: t(j.TirosLibres),
    ro: j.ReboteOfensivo ?? 0, rd: j.ReboteDefensivo ?? 0, reb: j.RebotesTotales ?? 0,
    ast: j.Asistencias ?? 0, rob: j.Recuperaciones ?? 0, per: j.Perdidas ?? 0, tap: j.TaponCometido ?? 0,
    fp: j.FaltaCometida ?? 0, val: j.Valoracion ?? 0, mm: j.MasMenos ?? 0
  };
}

export function parseFicha(html) {
  const start = html.indexOf('contenido-estadisticas');
  if (start < 0) return null;
  const end = html.indexOf('contenido-mejores', start);
  const sec = html.slice(start, end > 0 ? end : undefined);
  const parts = sec.split('class="nombre-equipo').slice(1);
  const teams = parts.slice(0, 2).map((p) => {
    const name = nice(strip((/<strong>([\s\S]*?)<\/strong>/.exec(p) || [])[1] || ''));
    const coach = strip((/class="entrenador[\s\S]*?<span>([\s\S]*?)<\/span>/.exec(p) || [])[1] || '');
    const body = (/<tbody>([\s\S]*?)<\/tbody>/.exec(p) || [])[1] || '';
    const players = body.split('<tr').slice(1).map(rowJSON).filter(Boolean).map((j) => {
      const s = statLine(j);
      const played = s.min && s.min !== '00:00' && s.min !== '0:00';
      return { n: String(j.Dorsal ?? ''), name: person(j.NombreCompleto || j.Nombre), short: person(j.Nombre), st: !!j.CincoInicial, dnp: !played, ...s };
    });
    const foot = /footer-tabla-estadistica[\s\S]*?<\/tr>/.exec(p);
    const tj = foot ? rowJSON(foot[0]) : null;
    return { name, coach: coach ? person(coach) : '', players, totals: tj ? statLine(tj) : null };
  });
  if (teams.length < 2 || !teams[0].players.length) return null;
  let periods = [];
  const pm = /periodos\s*=\s*(\[[\s\S]*?\]);/.exec(html);
  if (pm) { try { periods = JSON.parse(pm[1]).map((x) => [x.tanteo_periodo_local, x.tanteo_periodo_visitante]); } catch {} }
  const status = /Finalizado/.test(html.slice(0, 60000)) ? 'final' : 'vivo';
  return { status, periods, home: teams[0], away: teams[1] };
}

