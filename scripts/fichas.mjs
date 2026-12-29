// Planillas de los partidos de las ligas de la AdC: lee la ficha oficial de cada partido terminado
// (o en juego) y guarda data/partidos/<liga>/<fecha>_<partido>.json con los cuartos y la planilla.
// Lo corre GitHub Actions después de scripts/argentina.mjs. Node 18+ sin dependencias.
import { writeFile, readFile, mkdir, readdir } from 'node:fs/promises';

import { parseFicha, UA } from './adc.mjs';
export { parseFicha };

const MAX_PER_RUN = 120;         // fichas nuevas por corrida, para no cargar el sitio de la liga
const PAUSE_MS = 800;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function fileName(game) {
  const slug = (game.url.split('/').pop() || 'partido').replace(/[^a-z0-9-]/gi, '').slice(0, 80);
  return game.date + '_' + slug + '.json';
}

async function main() {
  let arg;
  try { arg = JSON.parse(await readFile('data/argentina.json', 'utf8')); } catch { console.warn('Sin data/argentina.json'); return; }
  const now = Date.now();
  const todo = [];
  for (const [key, lg] of Object.entries(arg.leagues || {})) {
    const dir = `data/partidos/${key}`;
    await mkdir(dir, { recursive: true });
    const have = new Set(await readdir(dir));
    for (const g of lg.games) {
      if (!g.url || !/\/partido\//.test(g.url)) continue;
      const start = g.time ? Date.parse(g.date + 'T' + g.time + ':00-03:00') : Date.parse(g.date + 'T23:00:00-03:00');
      const started = now >= start;
      const fresh = now - start < 4 * 3600e3;           // en juego o recién terminado: se vuelve a leer
      const file = fileName(g);
      if (!started) continue;
      if (have.has(file) && !fresh) {
        // Si quedó guardada en vivo y el partido ya terminó, se vuelve a leer una vez.
        if (g.hs == null) continue;
        try { const old = JSON.parse(await readFile(`${dir}/${file}`, 'utf8')); if (old.status === 'final') continue; } catch {}
      }
      todo.push({ key, g, file, fresh, when: start });
    }
  }
  // Primero lo que se está jugando y lo más reciente.
  todo.sort((a, b) => (b.fresh - a.fresh) || (b.when - a.when));
  let done = 0, saved = 0, refused = 0;
  for (const t of todo.slice(0, MAX_PER_RUN)) {
    try {
      const r = await fetch(t.g.url, { headers: UA });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const f = parseFicha(await r.text());
      done++;
      if (f) {
        f.updated = new Date().toISOString();
        await writeFile(`data/partidos/${t.key}/${t.file}`, JSON.stringify(f) + '\n');
        saved++;
      }
      refused = 0;
    } catch (e) {
      console.warn(t.key, t.file, e.message);
      // Si el sitio de la liga rechaza los pedidos, se corta acá y se prueba en la próxima corrida.
      if (/HTTP (403|429)/.test(e.message) && ++refused >= 3) { console.warn('El sitio de la liga está rechazando los pedidos: se corta.'); break; }
    }
    await sleep(PAUSE_MS);
  }
  if (done === 0 && todo.length) { console.error('No se pudo leer ninguna ficha.'); process.exitCode = 1; }
  console.log(`Fichas: ${todo.length} pendientes, ${done} leídas, ${saved} guardadas.`);
}

if (process.argv[1] && process.argv[1].endsWith('fichas.mjs')) await main();
