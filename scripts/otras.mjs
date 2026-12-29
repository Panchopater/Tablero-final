// Ligas que no tienen una fuente oficial abierta: se arman con TheSportsDB (API gratuita, clave pública "123"), jornada por jornada.
// Guarda data/otras.json. La primera vez baja la temporada entera; después solo las jornadas cercanas, para no abusar.
import { writeFile, readFile } from 'node:fs/promises';

const OUT = 'data/otras.json';
const API = 'https://www.thesportsdb.com/api/v1/json/123/eventsround.php';
const SEASON = '2026-2027';
const LEAGUES = { tur: 4475, ita: 4433, ger: 4441, fra: 4423, gre: 4452, ltu: 4478, isr: 4474, pol: 4578, lfe: 5486, jpn: 4977, cba: 4442, nbl: 4434 };
const STOP = Date.now() + (+process.env.MINUTES || 40) * 60000;      // lo que no entre en una corrida sigue en la próxima

// Un club se llama igual en todas las ligas donde juega.
const SAME = {
  tur: [[/fenerbah/i, 'Fenerbahce'], [/efes/i, 'Anadolu Efes'], [/be[sş]ikta/i, 'Besiktas'], [/bah[cç]e[sş]ehir/i, 'Bahcesehir'], [/t[uü]rk telekom/i, 'Turk Telekom'], [/tofa/i, 'Tofas Bursa'], [/denizli/i, 'Merkezefendi Denizli'], [/esenler/i, 'Esenler Erokspor']],
  ita: [[/virtus/i, 'Virtus Bolonia'], [/milano/i, 'Olimpia Milano'], [/trento/i, 'Trento'], [/derthona/i, 'Derthona'], [/napoli/i, 'Napoli'], [/venezia/i, 'Reyer Venezia'], [/maxima/i, 'Maxima Roma'], [/roma/i, 'Roma']],
  ger: [[/bayern/i, 'Bayern Múnich'], [/ulm/i, 'Ulm'], [/rostock/i, 'Rostock'], [/chemnitz/i, 'Chemnitz'], [/skyliners/i, 'Skyliners Frankfurt'], [/w[uü]rzburg/i, 'Würzburg'], [/hamburg/i, 'Hamburg Towers']],
  fra: [[/paris/i, 'Paris Basketball'], [/villeurbanne|asvel/i, 'ASVEL'], [/le mans/i, 'Le Mans'], [/bourg-en/i, 'JL Bourg'], [/b[ée]arnais/i, 'Élan Béarnais'], [/nancy/i, 'Nancy'], [/roanne/i, 'Roanne'], [/boulazac/i, 'Boulazac']],
  gre: [[/panathinaikos/i, 'Panathinaikos'], [/olympiacos/i, 'Olympiacos'], [/paok/i, 'PAOK'], [/^aris/i, 'Aris']],
  ltu: [[/[zž]algiris/i, 'Zalgiris'], [/lietkabelis/i, 'Lietkabelis'], [/nept[uū]nas/i, 'Neptunas'], [/[sš]iauliai/i, 'Siauliai'], [/rytas/i, 'Rytas']],
  isr: [[/maccabi tel/i, 'Maccabi Tel Aviv'], [/hapoel tel/i, 'Hapoel Tel Aviv'], [/hapoel jerusalem/i, 'Hapoel Jerusalén']],
  pol: [[/[sś]l[aą]sk/i, 'Slask Wroclaw']], jpn: [], cba: [], nbl: [], lfe: []
};
const name = (key, s) => (SAME[key].find((x) => x[0].test(s)) || [0, s.replace(/ Women$/, '').replace(/^BC /, '').replace(/ (Basket-Ball|Basketball|Basketbol|Basket|B\.C\.|BC|SK|BK|KK|-SC|Spor)$/i, '').trim()])[1];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0;
async function round(id, r) {
  for (let i = 0; i < 3; i++) {
    calls++;
    const res = await fetch(`${API}?id=${id}&r=${r}&s=${SEASON}`, { headers: { 'User-Agent': 'TableroFinalBot/1.0 (+https://panchopater.github.io/Tablero-final/)' } });
    await wait(4000);                      // el límite gratuito es de 30 pedidos por minuto
    if (res.status === 429) { await wait(61000); continue; }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return ((await res.json()) || {}).events || [];
  }
  throw new Error('límite de pedidos');
}
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
function norm(key, e, r) {
  if (!e.strTimestamp || !e.strHomeTeam || !e.strAwayTeam || e.strPostponed === 'yes' || /PST|CANC|ABD|AWD/i.test(e.strStatus || '')) return null;
  const known = !/T00:00:00/.test(e.strTimestamp), at = new Date(e.strTimestamp + 'Z');
  const p = Object.fromEntries(fmt.formatToParts(at).map((x) => [x.type, x.value]));
  const hs = e.intHomeScore == null || e.intHomeScore === '' ? null : +e.intHomeScore, as = e.intAwayScore == null || e.intAwayScore === '' ? null : +e.intAwayScore;
  const over = hs != null && as != null && hs !== as && (/^(FT|AOT|AET)$/i.test(e.strStatus || '') || /finished/i.test(e.strStatus || '') || Date.now() > +at + 4 * 3600e3);
  return { date: known ? `${p.year}-${p.month}-${p.day}` : e.dateEvent, time: known ? `${p.hour}:${p.minute}` : '', home: name(key, e.strHomeTeam), away: name(key, e.strAwayTeam),
    hs: over ? hs : null, as: over ? as : null, venue: e.strVenue || '', code: +e.idEvent, round: r };
}
function count(games) {
  const T = {}, t = (n) => (T[n] ||= { team: n, pg: 0, pp: 0, pf: 0, pc: 0 });
  for (const g of games) { t(g.home); t(g.away); if (g.hs != null) for (const [n, us, th] of [[g.home, g.hs, g.as], [g.away, g.as, g.hs]]) { const r = t(n); r.pf += us; r.pc += th; if (us > th) r.pg++; else r.pp++; } }
  const pc = (r) => r.pg / Math.max(1, r.pg + r.pp);
  return Object.values(T).sort((a, b) => pc(b) - pc(a) || b.pf - b.pc - (a.pf - a.pc)).map((r, i) => ({ ...r, pos: i + 1, pts: (r.pf > r.pc ? '+' : '') + (r.pf - r.pc) }));
}

let old = { leagues: {} };
try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
const leagues = JSON.parse(JSON.stringify(old.leagues || {}));
async function save() { if (JSON.stringify(old.leagues) !== JSON.stringify(leagues)) await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), leagues }) + '\n'); }
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
for (const [key, id] of Object.entries(LEAGUES)) {
  const lg = leagues[key] || { games: [], last: 0 };
  const by = {};
  for (const g of lg.games) { g.home = name(key, g.home); g.away = name(key, g.away); }
  for (const g of lg.games) (by[g.round] ||= []).push(g);
  try {
    const todo = [];
    if (!lg.full) for (let r = (lg.next || 1); r <= 60; r++) todo.push(r);
    else {
      for (const r in by) if (by[r].some((g) => (g.hs == null && g.date < day(1) && g.date > day(-21)) || (g.date >= day(-2) && g.date <= day(8)))) todo.push(+r);
      const spin = Math.floor(Date.now() / 18e5) % lg.last + 1;          // una más por corrida, por si reprogramaron algo
      if (!todo.includes(spin)) todo.push(spin);
      if (!todo.includes(lg.last + 1) && Math.floor(Date.now() / 18e5) % 8 === 0) todo.push(lg.last + 1);
    }
    let empty = 0;
    const first = !lg.full;
    for (const r of todo) {
      if (Date.now() > STOP) break;
      const ev = (await round(id, r)).map((e) => norm(key, e, r)).filter(Boolean);
      if (ev.length) { by[r] = ev; empty = 0; lg.last = Math.max(lg.last, r); }
      else if (first && ++empty >= 3) { lg.full = true; break; }
      if (first) { lg.next = r + 1; if (r === 60) lg.full = true; }
    }
  } catch (e) { console.warn('OTRAS', key, e.message); }
  const seen = new Set();
  lg.games = Object.values(by).flat().filter((g) => !seen.has(g.code) && seen.add(g.code)).sort((a, b) => (a.date + a.time + a.code < b.date + b.time + b.code ? -1 : 1));
  lg.tables = lg.games.length ? [{ name: 'Fase regular', rows: count(lg.games) }] : [];
  if (lg.games.length) { if (lg.full) delete lg.next; leagues[key] = lg; }
  await save();
  const late = lg.games.filter((g) => g.hs == null && g.date < day(-1));
  console.log('OTRAS', key, lg.full ? 'completa' : 'parcial hasta ' + lg.last, 'pedidos', calls, '|', lg.games.length, 'partidos,', lg.games.filter((g) => g.hs != null).length, 'jugados,', late.length, 'viejos sin resultado,', lg.tables[0]?.rows.length, 'equipos:', (lg.tables[0]?.rows || []).map((r) => r.team + ' ' + r.pg + '-' + r.pp).join(', '));
}
console.log('OTRAS pedidos:', calls);
