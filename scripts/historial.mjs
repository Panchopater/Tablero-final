// Base propia de Tablero Final: guarda en data/historial/<liga>.json cada partido terminado que trajo alguna fuente.
// Nunca borra. Si una fuente deja de mostrar partidos (por ejemplo, cuando su sitio pasa a la temporada siguiente),
// acá quedan, con su resultado y la temporada a la que pertenecen.
// Lo corren las actualizaciones de GitHub Actions después de bajar los datos.
// Uso: node scripts/historial.mjs data/ligas.json [data/otras.json ...]   (sin archivos: todos)
import { readFile, writeFile, mkdir } from 'node:fs/promises';

export const DIR = 'data/historial';
const SOURCES = ['data/argentina.json', 'data/euroliga.json', 'data/ligas.json', 'data/otras.json'];

// Temporada que se anota en cada partido nuevo. Cuando una liga arranca otra temporada, se cambia acá
// (y en el script de esa liga). Los partidos ya guardados conservan la suya.
export const SEASON = { default: '2026-27', lfa: '2026', mex: '2026' };
const seasonOf = (liga) => SEASON[liga] || SEASON.default;

// Identidad de un partido. Las fuentes con código propio lo usan; las ligas de la AdC no tienen código
// estable (el link de la ficha cambia en cada lectura), así que van por día y equipos.
export const gameKey = (g) => (g.code != null ? 'c' + g.code : 'd' + g.date + '|' + g.home + '|' + g.away);
export const finished = (g) => g.hs != null && g.as != null;

// Archivo legible y con cambios chicos en git: un partido por renglón.
function serialize(liga, games) {
  return '{"liga":' + JSON.stringify(liga) + ',"partidos":' + games.length + ',"games":[\n' + games.map((g) => JSON.stringify(g)).join(',\n') + '\n]}\n';
}
const byDate = (a, b) => (a.date + (a.time || '') + gameKey(a) < b.date + (b.time || '') + gameKey(b) ? -1 : 1);

export async function load(liga) {
  try { return JSON.parse(await readFile(`${DIR}/${liga}.json`, 'utf8')).games || []; } catch { return []; }
}

// Suma a la base los partidos terminados de una liga. Devuelve cuántos agregó y cuántos corrigió.
export async function addGames(liga, games) {
  const have = await load(liga);
  const map = new Map(have.map((g) => [gameKey(g), g]));
  let added = 0, changed = 0;
  for (const g of games) {
    if (!finished(g)) continue;
    const k = gameKey(g), old = map.get(k);
    const row = { ...g, temp: old ? old.temp : seasonOf(liga) };
    delete row.tv;                                   // dónde verlo no sirve para un partido terminado
    delete row.url;                                  // el link de la AdC vence; las planillas quedan en data/partidos
    if (!old) { map.set(k, row); added++; }
    else if (JSON.stringify(old) !== JSON.stringify(row)) { map.set(k, row); changed++; }
  }
  if (added || changed) {
    await mkdir(DIR, { recursive: true });
    await writeFile(`${DIR}/${liga}.json`, serialize(liga, [...map.values()].sort(byDate)));
  }
  return { added, changed, total: map.size };
}

// Para los scripts que bajan la temporada entera: si la fuente dejó de mostrar partidos ya jugados
// de la misma temporada, se vuelven a poner. Si no queda ninguno en común, la fuente ya pasó a otra
// temporada: la página muestra la nueva y la anterior queda en la base.
export function keepFinished(oldGames, newGames) {
  if (!oldGames || !oldGames.length) return newGames;
  const now = new Set(newGames.map(gameKey));
  if (!oldGames.some((g) => now.has(gameKey(g)))) return newGames;
  const back = oldGames.filter((g) => finished(g) && !now.has(gameKey(g)));
  if (back.length) console.log('HISTORIAL', back.length, 'partidos jugados que la fuente ya no muestra: se conservan');
  return back.length ? [...newGames, ...back].sort(byDate) : newGames;
}

export async function fromFile(file) {
  let data;
  try { data = JSON.parse(await readFile(file, 'utf8')); } catch { console.warn('HISTORIAL sin', file); return; }
  for (const [liga, lg] of Object.entries(data.leagues || {})) {
    const r = await addGames(liga, lg.games || []);
    console.log('HISTORIAL', liga, r.total, 'partidos guardados,', r.added, 'nuevos,', r.changed, 'corregidos');
  }
}

if (process.argv[1] && process.argv[1].endsWith('historial.mjs')) {
  const files = process.argv.slice(2);
  for (const f of files.length ? files : SOURCES) await fromFile(f);
}
