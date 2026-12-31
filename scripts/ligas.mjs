// Temporada de otras ligas (ACB, Liga Uruguaya, Liga ABA y LNBP de México) desde sus sitios oficiales.
// Guarda data/ligas.json con el formato de las argentinas: día y hora de Argentina. Solo partidos, resultados y posiciones.
// Si una liga falla, queda lo que había de esa liga.
import { writeFile, readFile } from 'node:fs/promises';
import { chunk, valueOf } from './planillas.mjs';
import { keepFinished } from './historial.mjs';

const OUT = 'data/ligas.json';
const UA = 'TableroFinalBot/1.0 (+https://panchopater.github.io/Tablero-final/)';
async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
  return r.text();
}
const strip = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
const fmt = (tz) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const parts = (tz, d) => Object.fromEntries(fmt(tz).formatToParts(d).map((x) => [x.type, x.value]));
const art = (iso) => { const p = parts('America/Argentina/Buenos_Aires', new Date(iso)); return [`${p.year}-${p.month}-${p.day}`, `${p.hour}:${p.minute}`]; };
// Hora local de una ciudad -> instante.
function fromLocal(y, m, d, h, mi, tz) {
  const guess = Date.UTC(y, m - 1, d, h, mi), p = parts(tz, new Date(guess));
  return new Date(guess - (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - guess)).toISOString();
}
const title = (s) => String(s || '').toLowerCase().replace(/(^|[\s(.'/-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/ (Y|De|Del|La) /g, (m) => m.toLowerCase());
const hex = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c.slice(1).toUpperCase() : '');
const byDate = (a, b) => (a.date + a.time + a.code < b.date + b.time + b.code ? -1 : 1);
function count(games) {
  const T = {};
  const t = (n) => (T[n] ||= { team: n, pg: 0, pp: 0, pf: 0, pc: 0 });
  for (const g of games) if (g.hs != null) for (const [n, us, th] of [[g.home, g.hs, g.as], [g.away, g.as, g.hs]]) { const r = t(n); r.pf += us; r.pc += th; if (us > th) r.pg++; else r.pp++; }
  return Object.values(T).sort((a, b) => b.pg / (b.pg + b.pp) - a.pg / (a.pg + a.pp) || b.pf - b.pc - (a.pf - a.pc)).map((r, i) => ({ ...r, pos: i + 1, pts: (r.pf >= r.pc ? '+' : '') + (r.pf - r.pc) }));
}

// ---------- ACB ----------
const ACB_NAMES = [[/joventut/i, 'Joventut'], [/bar[cç]a|barcelona/i, 'Barcelona'], [/real madrid/i, 'Real Madrid'], [/baskonia/i, 'Baskonia'], [/valencia/i, 'Valencia Basket'], [/manresa/i, 'Manresa'], [/bilbao/i, 'Bilbao Basket'],
  [/tenerife|laguna/i, 'La Laguna Tenerife'], [/burgos/i, 'San Pablo Burgos'], [/breog/i, 'Breogán'], [/gran canaria/i, 'Gran Canaria'], [/murcia/i, 'UCAM Murcia'], [/zaragoza/i, 'Zaragoza'], [/andorra/i, 'Andorra'], [/girona/i, 'Girona'], [/lleida/i, 'Lleida'], [/coru/i, 'Coruña'], [/obradoiro/i, 'Obradoiro'], [/unicaja/i, 'Unicaja']];
const acbName = (t) => (ACB_NAMES.find((x) => x[0].test(t.fullName)) || [0, t.shortName || t.fullName])[1];
async function acb(clubs) {
  const text = chunk(await get('https://www.acb.com/es/liga/calendario'), 'homeTeamScore');
  const at = text.indexOf('"rounds":[{"id"');
  const teams = valueOf(text.slice(Math.max(0, text.lastIndexOf('"teams":[{"id"', at))), 'teams');
  const rounds = valueOf(text.slice(at), 'rounds');
  if (!teams || !rounds) throw new Error('ACB: cambió la página del calendario');
  const team = (r) => (typeof r === 'string' ? teams[+(/:teams:(\d+)$/.exec(r) || [])[1]] : r);
  const games = [];
  for (const r of rounds) for (const m of r.matches || []) {
    const h = team(m.homeTeam), a = team(m.awayTeam);
    if (!h || !a || !/^\d{4}-/.test(m.startDateTime || '') || /UNSCHEDULED/.test(m.matchStatus)) continue;
    for (const t of [h, a]) clubs[acbName(t)] = [t.abbreviatedName, hex(t.displayColor) || hex(t.primaryColorHex)];
    const [date, time] = art(m.startDateTime), fin = m.matchStatus === 'FINALIZED', ch = m.broadcastChannels || {};
    const g = { date, time, home: acbName(h), away: acbName(a), hs: fin ? m.homeTeamScore : null, as: fin ? m.awayTeamScore : null, venue: '', code: m.id, round: r.roundNumber };
    if (!fin) { const tv = [...new Set([...(ch.primary || []), ...(ch.secondary || [])].map((c) => c.name))]; if (tv.length) g.tv = tv; }
    games.push(g);
  }
  const st = chunk(await get('https://www.acb.com/es/liga/clasificacion'), 'positionTrend');
  const rows = [...st.matchAll(/"team":(\{[^{}]*\}),"position":(\d+),"positionTrend":[^,]*,"matchesPlayed":\d+,"wins":(\d+),"losses":(\d+),"winPercentage":[\d.]+,"pointsFor":(\d+),"pointsAgainst":(\d+),"plusMinus":(-?\d+)/g)]
    .map((m) => ({ team: acbName(JSON.parse(m[1])), pos: +m[2], pg: +m[3], pp: +m[4], pf: +m[5], pc: +m[6], pts: (+m[7] > 0 ? '+' : '') + m[7] }));
  const ok = rows.length >= 16 && new Set(rows.map((r) => r.team)).size === rows.length;
  if (!ok) console.warn('ACB: tabla armada con los resultados (', rows.length, 'filas leídas)');
  return { games, tables: [{ name: 'Liga regular', rows: ok ? rows.sort((a, b) => a.pos - b.pos) : count(games) }] };
}

// ---------- Liga Uruguaya (Genius Sports, servicio público de la FUBB) ----------
const LUB_NAMES = { 'D SPORTING': 'Defensor Sporting', BIGUA: 'Biguá', MALVIN: 'Malvín', 'UNION ATLETICA': 'Unión Atlética', 'HEBRAICA Y MACABI': 'Hebraica y Macabi' };
const LUB_COLOR = { Peñarol: 'F2C200', Goes: '7A1F2B', 'Defensor Sporting': '5B2A86', 'Hebraica y Macabi': '1D4F9E', Nacional: '1B3F8B', Aguada: 'B3202C', Biguá: '1D6FB8', 'Urunday Universitario': '1F6B45', Malvín: '2A7FC1', Atenas: '1D4F9E', 'Unión Atlética': '1F6B45', Larrañaga: '3D3D8F' };
const MES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, sept: 9, oct: 10, nov: 11, dic: 12 };
async function lub(clubs) {
  const base = 'https://hosted.dcd.shared.geniussports.com/FUBB/es/competition/48785/';
  const name = (s) => LUB_NAMES[s] || title(s);
  const games = [];
  for (const m of (await get(base + 'schedule')).split('<div class="match-wrap ').slice(1)) {
    const st = /^\w+/.exec(m)[0], t = /match-time">[\s\S]*?<span>(\d+) (\p{L}+)\.? (\d{4}) (\d+):(\d+)</u.exec(m), id = +(/extfix_(\d+)/.exec(m) || [])[1];
    const full = [...m.matchAll(/team-name-full">([^<]*)</g)].map((x) => strip(x[1])), code = [...m.matchAll(/team-name-code">([^<]*)</g)].map((x) => strip(x[1]));
    if (!t || !MES[t[2]] || full.length < 2 || !id || /POSTPONED|CANCEL/.test(st)) continue;
    const sc = ['homescore', 'awayscore'].map((k) => (new RegExp(k + '">\\s*<div class="fake-cell">\\s*(\\d+)').exec(m) || [])[1]);
    const [date, time] = art(fromLocal(+t[3], MES[t[2]], +t[1], +t[4], +t[5], 'America/Montevideo')), fin = st === 'STATUS_COMPLETE' && sc[0] && sc[1];
    full.slice(0, 2).forEach((f, i) => { clubs[name(f)] = [code[i], LUB_COLOR[name(f)] || '']; });
    games.push({ date, time, home: name(full[0]), away: name(full[1]), hs: fin ? +sc[0] : null, as: fin ? +sc[1] : null, venue: strip((/class="venuename">([^<]*)</.exec(m) || [])[1] || ''), code: id });
  }
  const html = await get(base + 'standings'), body = html.slice(html.indexOf('<tbody'), html.indexOf('</tbody'));
  const rows = body.split('<tr').slice(1).map((r) => {
    const c = [...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => strip(x[1])), f = strip((/team-name-full">([^<]*)</.exec(r) || [])[1] || '');
    return { team: name(f), pos: +c[0], pg: +c[4], pp: +c[5], pf: +c[6], pc: +c[7], pts: c[9] };
  }).filter((r) => r.team && r.pos);
  return { games, tables: [{ name: 'Fase clasificatoria', rows }] };
}

// ---------- Liga ABA ----------
const ABA_NAMES = [[/crvena zvezda/i, 'Estrella Roja'], [/partizan/i, 'Partizan'], [/dubai/i, 'Dubai Basketball'], [/bud.*nost/i, 'Buducnost'], [/cedevita/i, 'Cedevita Olimpija'], [/clu[jz]/i, 'U-BT Cluj'], [/bosna/i, 'Bosna']];
async function aba(clubs) {
  const name = (s) => (ABA_NAMES.find((x) => x[0].test(s)) || [0, s])[1];
  const games = [];
  for (const r of (await get('https://www.aba-liga.com/calendar/26/1/')).split('<tr>').slice(1)) {
    if (!/scoretable/.test(r)) continue;
    const id = +(/\/match\/(\d+)\//.exec(r) || [])[1], cell = (k) => strip((new RegExp('class="' + k + '">([\\s\\S]*?)</td>').exec(r) || [])[1] || '');
    const long = strip((/hidden-xs">([\s\S]*?)<\/p>/.exec(r) || [])[1] || '').split(' : '), short = strip((/visible-xs">([\s\S]*?)<\/p>/.exec(r) || [])[1] || '').split(' : ');
    const when = cell('locationtable'), d = /^\w+, (\d\d)\.(\d\d)\.(\d{4})(?: (\d\d):(\d\d))?/.exec(when), sc = /^(\d+) : (\d+)$/.exec(cell('scoretable'));
    if (!d || / - /.test(when) || long.length !== 2 || !id) continue;      // " - ": todavía sin día fijo
    const [date, time] = d[4] ? art(fromLocal(+d[3], +d[2], +d[1], +d[4], +d[5], 'Europe/Belgrade')) : [`${d[3]}-${d[2]}-${d[1]}`, ''];
    long.forEach((x, i) => { if (!clubs[name(x)]) clubs[name(x)] = [short[i], '']; });
    const done = sc && +sc[1] !== +sc[2];
    games.push({ date, time, home: name(long[0]), away: name(long[1]), hs: done ? +sc[1] : null, as: done ? +sc[2] : null, venue: '', code: id });
  }
  const tabs = (await get('https://www.aba-liga.com/standings/26/1/')).split('<tbody').slice(1).map((t) => t.split('</tbody')[0].split('<tr').slice(1).map((r) => {
    const c = [...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => strip(x[1])), p = (c[5] || '').split(':');
    return { team: name(c[1] || ''), pos: +c[0], pg: +c[3], pp: +c[4], pf: +p[0], pc: +p[1], pts: c[7] };
  }).filter((r) => r.pos && r.team && r.pf)).filter((t) => t.length > 3);
  return { games, tables: tabs.map((rows, i) => ({ name: tabs.length > 1 ? 'Grupo ' + 'AB'[i] : 'Fase regular', rows })) };
}

// ---------- LNBP (México) ----------
async function mex(clubs) {
  const text = chunk(await get('https://www.lnbp.mx/calendario'), 'home_team_name');
  const list = valueOf(text, 'games');
  if (!list) throw new Error('LNBP: cambió la página del calendario');
  const name = (s) => s.replace(/ (Básquetbol|del México)$/, '');
  const games = [], reg = [];
  for (const m of list) {
    if (/demo/i.test(m.round_name || '') || !m.scheduled_at || !m.home_team_name || !m.away_team_name) continue;
    const [date, time] = art(m.scheduled_at), fin = m.status === 'closed' && m.home_score + m.away_score > 0;
    for (const s of ['home', 'away']) clubs[name(m[s + '_team_name'])] = [m[s + '_alias'], hex(m[s + '_color'])];
    const g = { date, time, home: name(m.home_team_name), away: name(m.away_team_name), hs: fin ? m.home_score : null, as: fin ? m.away_score : null, venue: title(m.venue_name), code: m.id };
    if (g.hs == null && Date.parse(m.scheduled_at) < Date.now() - 2 * 864e5) continue;
    games.push(g);
    if (m.fixture_type === 'REGULAR') reg.push(g);
  }
  return { games, tables: [{ name: 'Fase regular', rows: count(reg) }] };
}

let old = { clubs: {}, leagues: {} };
try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
const leagues = {}, clubs = {};
for (const [key, fn] of Object.entries({ acb, lub, aba, mex })) {
  try {
    const own = {}, r = await fn(own);
    if (r.games.length < 20 || !r.tables[0]?.rows.length) throw new Error('datos incompletos: ' + r.games.length + ' partidos, ' + (r.tables[0]?.rows.length || 0) + ' en la tabla');
    r.games.sort(byDate);
    // Los partidos ya jugados que el sitio deje de mostrar se conservan, mientras siga la misma temporada.
    if (old.leagues[key]) r.games = keepFinished(old.leagues[key].games, r.games);
    leagues[key] = r; clubs[key] = own;
    const names = new Set(r.games.flatMap((g) => [g.home, g.away])), lost = r.tables.flatMap((t) => t.rows).filter((x) => !names.has(x.team)).map((x) => x.team);
    console.log('LIGA', key, r.games.length, 'partidos,', r.games.filter((g) => g.hs != null).length, 'jugados,', names.size, 'equipos | 1º', JSON.stringify(r.tables.map((t) => [t.name, t.rows.length, t.rows[0]])), lost.length ? 'NO COINCIDEN: ' + lost : '');
  } catch (e) {
    console.warn('LIGA', key, 'falló:', e.message);
    if (old.leagues[key]) { leagues[key] = old.leagues[key]; clubs[key] = old.clubs[key]; }
  }
}
if (JSON.stringify([old.clubs, old.leagues]) !== JSON.stringify([clubs, leagues])) {
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), clubs, leagues }) + '\n');
  console.log('LIGA guardado');
} else console.log('LIGA sin cambios');
