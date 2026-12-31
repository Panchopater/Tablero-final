// Temporada de la Euroliga y la EuroCup desde la fuente pública de la Euroleague: partidos, resultados y tablas.
// Guarda data/euroliga.json con el mismo formato que las ligas argentinas. El vivo y las planillas los pide la página.
import { writeFile, readFile } from 'node:fs/promises';
import { keepFinished } from './historial.mjs';

const API = 'https://api-live.euroleague.net';
const OUT = 'data/euroliga.json';
const COMPS = { eur: ['E', 'E2026'], ecup: ['U', 'U2026'] };

// Nombre como se lo conoce acá y color, por código de club.
const CLUB = {
  BAR: ['Barcelona', 'A50044'], MAD: ['Real Madrid', '1E3A7A'], BAS: ['Baskonia', 'B5121B'], PAM: ['Valencia Basket', 'E0701A'],
  PAR: ['Partizan', '1A1A1A'], RED: ['Estrella Roja', 'C8102E'], OLY: ['Olympiacos', 'C8102E'], PAN: ['Panathinaikos', '007A3D'],
  BES: ['Besiktas', '1A1A1A'], IST: ['Anadolu Efes', '0A5EB0'], ULK: ['Fenerbahce', '0B2A6B'], VIR: ['Virtus Bolonia', '1A1A1A'], MIL: ['Olimpia Milano', 'C8102E'],
  DUB: ['Dubai Basketball'], ASV: ['ASVEL', '2B2B2B'], PRS: ['Paris Basketball', '0B1E3F'], MUN: ['Bayern Múnich', 'DC052D'],
  TEL: ['Maccabi Tel Aviv', 'F6C500'], HTA: ['Hapoel Tel Aviv', 'D6001C'], ZAL: ['Zalgiris', '0B7A3B'],
  TNF: ['La Laguna Tenerife', 'F6C500'], BGS: ['San Pablo Burgos'], LEM: ['Le Mans'], JER: ['Hapoel Jerusalén', 'C8102E'], BOS: ['Bosna'], MAN: ['Manresa'],
  BUD: ['Buducnost'], BOU: ['JL Bourg'], LJU: ['Cedevita Olimpija'], RTK: ['Rostock'], VNC: ['Reyer Venezia'], LLI: ['London Lions'], WRO: ['Slask Wroclaw'], BUR: ['Tofas Bursa'],
  RIG: ['Rigas Zelli'], CLU: ['U-BT Cluj'], MRO: ['Maxima Roma'], FRA: ['Skyliners Frankfurt']
};
const title = (s) => String(s || '').trim().toLowerCase().replace(/(^|[\s(.'/-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const art = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

async function get(path) {
  const r = await fetch(API + path, { headers: { Accept: 'application/json', 'User-Agent': 'TableroFinalBot/1.0 (+https://panchopater.github.io/Tablero-final/)' } });
  if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + path);
  return r.json();
}

const clubs = {};
const nameOf = (c) => {
  const n = (CLUB[c.code] || [])[0] || String(c.abbreviatedName || c.name).trim();
  clubs[c.code] = [n, c.tvCode || c.code, (CLUB[c.code] || [])[1] || '', c.name];
  return n;
};

let old = null;
try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
const leagues = {};
for (const [key, [comp, season]] of Object.entries(COMPS)) {
  const base = `/competitions/${comp}/seasons/${season}`;
  const { data } = await get(`/v2${base}/games?limit=600`);
  if (!data || !data.length) throw new Error('Sin partidos en ' + season);
  let games = data.filter((g) => g.local?.club && g.road?.club && !g.local.club.isVirtual && !g.road.club.isVirtual).map((g) => {
    const p = Object.fromEntries(art.formatToParts(new Date(g.utcDate)).map((x) => [x.type, x.value]));
    return {
      date: `${p.year}-${p.month}-${p.day}`, time: g.confirmedHour ? `${p.hour}:${p.minute}` : '', home: nameOf(g.local.club), away: nameOf(g.road.club),
      hs: g.played ? g.local.score : null, as: g.played ? g.road.score : null, venue: title(g.venue?.name), code: g.gameCode, round: g.round, hc: g.local.club.code
    };
  }).sort((a, b) => (a.date + a.time + a.code < b.date + b.time + b.code ? -1 : 1));
  const done = games.filter((g) => g.hs != null);
  let tables = [];
  if (done.length) {
    const st = await get(`/v3${base}/rounds/${Math.max(...done.map((g) => g.round))}/basicstandings`);
    const by = {};
    for (const t of st.teams || []) (by[t.groupName] ||= []).push(t);
    tables = Object.keys(by).sort().map((n) => ({
      name: /regular/i.test(n) ? 'Fase regular' : 'Grupo ' + n,
      rows: by[n].sort((a, b) => a.position - b.position).map((t) => ({ team: nameOf(t.club), pos: t.position, pg: t.gamesWon, pp: t.gamesLost, pf: t.pointsFor, pc: t.pointsAgainst, pts: t.pointsDifference }))
    }));
  }
  // Los partidos ya jugados que la fuente deje de mostrar se conservan, si es la misma temporada.
  if (old && old.leagues && old.leagues[key] && old.leagues[key].season === season) games = keepFinished(old.leagues[key].games, games);
  leagues[key] = { season, games, tables };
  console.log(key, games.length, 'partidos,', done.length, 'jugados,', tables.map((t) => t.name + ' ' + t.rows.length).join(', '));
}
const sameName = Object.values(clubs).map((c) => c[0]).filter((n, i, a) => a.indexOf(n) !== i);
if (sameName.length) console.warn('Nombres repetidos:', sameName);
if (!old || JSON.stringify([old.clubs, old.leagues]) !== JSON.stringify([clubs, leagues])) {
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), clubs, leagues }) + '\n');
  console.log('Guardado.');
} else console.log('Sin cambios.');
