import { writeFile, mkdir } from 'node:fs/promises';
const UA = { 'User-Agent': 'Mozilla/5.0 (TableroFinal; resultados de básquet)' };
await mkdir('out', { recursive: true });
const d = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
for (const slug of ['laliga', 'laligaargentina', 'lfb']) {
  const u = `https://www.laliganacional.com.ar/${slug}/fixture?handler=ProximosPartidos&fechaInicio=${d(-3)}&fechaFin=${d(2)}`;
  const t = await (await fetch(u, { headers: UA })).text();
  await writeFile(`out/${slug}.html`, t);
  const page = await (await fetch(`https://www.laliganacional.com.ar/${slug}/fixture`, { headers: UA })).text();
  await writeFile(`out/${slug}-page.html`, page);
}
