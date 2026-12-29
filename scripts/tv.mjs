// Dónde se ve cada partido en Argentina: lee la agenda pública de Uno Contra Uno (su robots.txt lo permite)
// y guarda data/tv.json con el canal de cada partido de la NBA y la Liga Nacional.
// Una sola página por corrida. Si no se puede leer, queda lo que había.
import { writeFile, readFile } from 'node:fs/promises';
import { strip } from './adc.mjs';

const URL = 'https://www.unocontraunoweb.com/partidos/';
const NAME = { 'League Pass': 'NBA League Pass', 'Básquet TV': 'Basket.tv', 'Básquet Pass': 'Basket.tv' };

export function parseTV(html) {
  return html.split('<article class="cb-partido"').slice(1).map((a) => {
    const ini = +(/data-ini="(\d+)"/.exec(a) || [])[1];
    const names = [...a.matchAll(/class="cb-equipo-btn"[^>]*><span>([\s\S]*?)<\/span>/g)].map((m) => strip(m[1]));
    const comp = strip((/Competencia<\/span><span class="cb-det-val">([\s\S]*?)<\/span>/.exec(a) || [])[1] || '');
    const box = (/<div class="cb-hora">([\s\S]*?)<\/div>/.exec(a) || [])[1] || '';
    const tv = [...box.matchAll(/class="cb-tv-logo"[^>]*? alt="([^"]+)"|class="cb-tv-txt">([^<]+)</g)].map((m) => strip(m[1] || m[2])).map((x) => NAME[x] || x);
    if (!ini || names.length < 2 || !tv.length) return null;
    // League Pass tiene todos los partidos: va al final.
    const uniq = [...new Set(tv)].sort((x, y) => (x === 'NBA League Pass') - (y === 'NBA League Pass'));
    return { comp, ini, home: names[0], away: names[1], tv: uniq };
  }).filter(Boolean);
}

if (process.argv[1] && process.argv[1].endsWith('tv.mjs')) {
  const r = await fetch(URL, { headers: { 'User-Agent': 'TableroFinalBot/1.0 (+https://panchopater.github.io/Tablero-final/)' } });
  if (!r.ok) { console.warn('Agenda de TV: HTTP ' + r.status); process.exit(0); }
  const now = parseTV(await r.text());
  let old = [];
  try { old = JSON.parse(await readFile('data/tv.json', 'utf8')).games; } catch {}
  const id = (g) => g.ini + g.home + g.away, have = new Set(now.map(id)), min = Date.now() / 1000 - 3 * 86400;
  const games = now.concat(old.filter((g) => !have.has(id(g)))).filter((g) => g.ini > min).sort((a, b) => a.ini - b.ini);
  if (!now.length) { console.warn('Agenda de TV sin partidos: puede haber cambiado la página.'); process.exit(0); }
  if (JSON.stringify(games) !== JSON.stringify(old)) await writeFile('data/tv.json', JSON.stringify({ source: URL, games }, null, 1) + '\n');
  console.log('Agenda de TV: ' + now.length + ' partidos.');
}
