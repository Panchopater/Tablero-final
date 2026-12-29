// Junta titulares de básquet desde Google Noticias (RSS) y los guarda en data/news.json.
// Solo se guarda el titular, el medio, la fecha y el link: la nota se lee en el sitio del medio.
// Lo corre GitHub Actions cada 30 minutos (.github/workflows/news.yml). Node 18+ sin dependencias.
import { writeFile, readFile, mkdir } from 'node:fs/promises';

// must: el titular tiene que cumplirlo. not: si lo cumple, se descarta.
const OTHER_COUNTRIES = /per[uú]|huancayo|lima\b|paraguay|bolivia|ecuador|colombia|venezuela|m[eé]xico|chile|espa[ñn]a/i;
const FEEDS = [
  { tag: 'Argentina', q: '"Liga Nacional" básquet Argentina', must: /liga nacional|ln\b/i, not: OTHER_COUNTRIES },
  { tag: 'Argentina', q: '"Liga Argentina" básquet OR "Liga Federal" básquet OR "Liga Femenina" básquet OR "Liga de Desarrollo" básquet', not: OTHER_COUNTRIES },
  { tag: 'Sudamérica', q: '"Liga Uruguaya" básquet OR "Liga Nacional" básquetbol Chile OR NBB basquete' },
  { tag: 'Selecciones', q: 'FIBA selección básquet OR AmeriCup OR "Eliminatorias" básquet', must: /fiba|selecci[oó]n|americup|eliminatoria|mundial/i },
  { tag: 'NBA', q: 'NBA básquet', must: /nba|\b(lakers|celtics|warriors|knicks|bulls|heat|spurs|nuggets|thunder|mavericks|bucks|pistons|rockets|suns|cavaliers|76ers|magic|hawks|nets|raptors|hornets|wizards|pacers|grizzlies|pelicans|jazz|timberwolves|kings|clippers|blazers)\b/i },
  { tag: 'Europa', q: 'Euroliga OR "Liga Endesa" básquet' },
  { tag: 'Sudamérica', q: '"BCL Americas" OR "Liga Sudamericana" básquet OR "Liga Uruguaya de Básquetbol"' },
  { tag: 'Femenino', q: 'WNBA OR "básquet femenino" OR "Liga Femenina de Básquet"', must: /wnba|femenin|mujeres|liga femenina/i }
];
// Fuera de tema o de apuestas, en cualquier sección.
const BLOCK = /pron[oó]stico|apuesta|cuota|betting|casino|golf|f[uú]tbol|tenis|predicci[oó]n|hora y tv|en directo|en vivo|d[oó]nde ver|a qu[eé] hora|horario|resultados (de )?(la )?nba\b|resultados en vivo|cl[ií]nic\b|campus de (navidad|verano|b[aá]squet|baloncesto)/i;
const BLOCK_SOURCES = /sportytrader|bet|apuesta|casino/i;
const MAX_AGE_H = 72;
const MAX_ITEMS = 80;

const decode = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .trim();
const pick = (xml, tag) => { const m = new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>').exec(xml); return m ? decode(m[1]) : ''; };

async function fetchFeed({ tag: feedTag, q, must, not }) {
  const url = 'https://news.google.com/rss/search?q=' + encodeURIComponent(q + ' when:3d') + '&hl=es-419&gl=AR&ceid=AR:es-419';
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (TableroFinal news bot)' } });
  if (!res.ok) throw new Error(feedTag + ': HTTP ' + res.status);
  const xml = await res.text();
  const items = xml.split('<item>').slice(1).map((chunk) => {
    let tag = feedTag;
    const source = pick(chunk, 'source');
    let title = pick(chunk, 'title');
    if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
    title = title.replace(/^La Liga (Nacional|Argentina) de B[aá]squetbol \| Noticia \| /i, '');
    const tail = title.lastIndexOf(' | ');
    if (source && tail > 0 && title.slice(tail + 3).trim() === source) title = title.slice(0, tail);
    // Una búsqueda de Europa a veces trae notas argentinas.
    if (tag !== 'Argentina' && /liga nacional de b[aá]s|liga argentina de b[aá]s/i.test(title)) tag = 'Argentina';
    return { tag, title, source, url: pick(chunk, 'link'), date: new Date(pick(chunk, 'pubDate')).toISOString() };
  });
  return items.filter((i) => i.title && i.url && i.date &&
    !BLOCK.test(i.title) && !BLOCK_SOURCES.test(i.source) &&
    (!must || must.test(i.title)) && (!not || !not.test(i.title)));
}

const results = await Promise.allSettled(FEEDS.map(fetchFeed));
let items = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
results.forEach((r) => { if (r.status === 'rejected') console.warn(String(r.reason)); });

const cutoff = Date.now() - MAX_AGE_H * 3600 * 1000;
const seen = new Set();
items = items
  .filter((i) => Date.parse(i.date) >= cutoff)
  .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  .filter((i) => { const k = i.title.toLowerCase().replace(/\W+/g, ' ').slice(0, 80); if (seen.has(k)) return false; seen.add(k); return true; })
  .slice(0, MAX_ITEMS);

if (!items.length) {
  console.warn('Sin titulares nuevos; se deja el archivo anterior.');
  process.exit(0);
}

await mkdir('data', { recursive: true });
let prev = '';
try { prev = JSON.stringify(JSON.parse(await readFile('data/news.json', 'utf8')).items); } catch {}
if (prev === JSON.stringify(items)) { console.log('Sin cambios.'); process.exit(0); }
await writeFile('data/news.json', JSON.stringify({ updated: new Date().toISOString(), items }, null, 1) + '\n');
console.log('Guardados ' + items.length + ' titulares.');
