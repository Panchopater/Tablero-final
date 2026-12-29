import { writeFile, mkdir } from 'node:fs/promises';
await mkdir('out', { recursive: true });
for (const [n, u] of [['robots.txt', 'https://www.unocontraunoweb.com/robots.txt'], ['partidos.html', 'https://www.unocontraunoweb.com/partidos/']]) {
  const r = await fetch(u, { headers: { 'User-Agent': 'TableroFinalBot/1.0 (+https://panchopater.github.io/Tablero-final/)' } });
  const t = await r.text(); await writeFile('out/' + n, 'HTTP ' + r.status + '\n' + t);
}
