// Planillas de los partidos de las ligas de la AdC: lee la ficha oficial de cada partido terminado
// (o en juego) y guarda data/partidos/<liga>/<fecha>_<partido>.json con los cuartos y la planilla.
// Lo corre GitHub Actions después de scripts/argentina.mjs. Node 18+ sin dependencias.
import { writeFile, readFile, mkdir, readdir } from 'node:fs/promises';

const UA = { 'User-Agent': 'Mozilla/5.0 (TableroFinal; resultados de básquet)' };
const MAX_PER_RUN = 45;          // fichas nuevas por corrida, para no cargar el sitio de la liga
const PAUSE_MS = 800;

const ent = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const strip = (s) => ent(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const nice = (s) => s.toLowerCase().replace(/(^|[\s.-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
  .replace(/\(([^)]*)\)/g, (m, x) => '(' + x.toUpperCase() + ')');
// "THORNTON, WILLIE ALFORD" -> "Willie Thornton"; "THORNTON, W." -> "W. Thornton"
function person(s) {
  if (!s) return '';
  const [last, first] = s.split(',').map((x) => (x || '').trim());
  const f = first ? first.split(/\s+/)[0] : '';
  return nice((f ? f + ' ' : '') + last);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function fileName(game) {
  const slug = (game.url.split('/').pop() || 'partido').replace(/[^a-z0-9-]/gi, '').slice(0, 80);
  return game.date + '_' + slug + '.json';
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
  let done = 0, saved = 0;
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
    } catch (e) { console.warn(t.key, t.file, e.message); }
    await sleep(PAUSE_MS);
  }
  console.log(`Fichas: ${todo.length} pendientes, ${done} leídas, ${saved} guardadas.`);
}

if (process.argv[1] && process.argv[1].endsWith('fichas.mjs')) await main();
