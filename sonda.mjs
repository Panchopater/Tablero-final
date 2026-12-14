// Baja una ficha de partido de laliganacional.com.ar para estudiar su estructura.
import { writeFile, mkdir } from 'node:fs/promises';
const UA = { 'User-Agent': 'Mozilla/5.0 (TableroFinal; resultados de básquet)' };
const urls = {
  ln: 'https://www.laliganacional.com.ar/laliga/partido/v2KguKjiiMgjlUfrz47coXuHwLHI859s-tU_DawTRmulGxvljlMVTM-w==/penarol-mdp-vs-obera',
};
await mkdir('out', { recursive: true });
for (const [k, u] of Object.entries(urls)) {
  const r = await fetch(u, { headers: UA });
  const html = await r.text();
  await writeFile(`out/${k}.html`, html);
  const refs = [...new Set([...html.matchAll(/(?:src|href)="([^"]+\.js[^"]*)"/g)].map(m => m[1]))];
  const apis = [...new Set([...html.matchAll(/["'`](\/?(?:api|[a-z]+\/partido)[^"'`\s]{0,160})["'`]/gi)].map(m => m[1]))];
  const handlers = [...new Set([...html.matchAll(/handler=([A-Za-z]+)/g)].map(m => m[1]))];
  await writeFile(`out/${k}.txt`, [r.status, html.length, 'JS:', ...refs, 'API:', ...apis, 'HANDLERS:', ...handlers].join('\n'));
  for (const js of refs.filter(x => !/jquery|bootstrap|google|gtag|cdn/i.test(x)).slice(0, 8)) {
    try {
      const full = js.startsWith('http') ? js : 'https://www.laliganacional.com.ar' + (js.startsWith('/') ? '' : '/') + js;
      const t = await (await fetch(full, { headers: UA })).text();
      await writeFile(`out/${k}-${js.split('/').pop().split('?')[0]}`, t);
    } catch (e) {}
  }
}
