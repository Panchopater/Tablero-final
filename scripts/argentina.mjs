// Partidos y tablas de las ligas de la AdC (laliganacional.com.ar): Liga Nacional, Liga Argentina,
// Liga Femenina y Liga de Desarrollo. Guarda data/argentina.json con la temporada completa.
// Lo corre GitHub Actions; los datos del momento los sirve el servidor de Cloudflare (worker/).
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { BASE, LEAGUES, get, parseGames, fixtureURL, tables } from './adc.mjs';
import { keepFinished } from './historial.mjs';

const SEASON_START = '2026-09-01';
const DAYS_AHEAD = 60;
const iso = (d) => d.toISOString().slice(0, 10);

async function league(key, slug) {
  const to = iso(new Date(Date.now() + DAYS_AHEAD * 864e5));
  const games = parseGames(await get(fixtureURL(slug, SEASON_START, to)), slug);
  return { games, tables: await tables(slug) };
}

let prev = null;
try { prev = JSON.parse(await readFile('data/argentina.json', 'utf8')); } catch {}
const out = { updated: new Date().toISOString(), source: BASE, leagues: {} };
let ok = 0;
for (const [key, slug] of Object.entries(LEAGUES)) {
  try {
    const lg = await league(key, slug);
    // Los partidos ya jugados que el sitio deje de mostrar se conservan.
    if (prev && prev.leagues && prev.leagues[key]) lg.games = keepFinished(prev.leagues[key].games, lg.games);
    out.leagues[key] = lg;
    ok++;
    console.log(key + ': ' + out.leagues[key].games.length + ' partidos, ' + out.leagues[key].tables.length + ' tablas');
  } catch (e) {
    console.warn(key + ': ' + e.message);
  }
}

// Si una liga falló, se conserva lo anterior.
if (prev && prev.leagues) for (const k of Object.keys(LEAGUES)) if (!out.leagues[k] && prev.leagues[k]) out.leagues[k] = prev.leagues[k];
if (!ok) { console.warn('No se pudo leer ninguna liga; se deja el archivo anterior.'); process.exit(0); }
if (prev && JSON.stringify(prev.leagues) === JSON.stringify(out.leagues)) { console.log('Sin cambios.'); process.exit(0); }
await mkdir('data', { recursive: true });
await writeFile('data/argentina.json', JSON.stringify(out) + '\n');
console.log('Guardado data/argentina.json');
