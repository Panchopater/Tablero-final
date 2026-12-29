// Abre la página publicada en un navegador de verdad y anota lo que se ve. Se corre a mano desde Actions.
import { chromium } from 'playwright';
const URL = 'https://panchopater.github.io/Tablero-final/';
const b = await chromium.launch();
const say = (...a) => console.log('PAGINA', ...a);
async function page(hash, vp) {
  const ctx = await b.newContext({ viewport: vp || { width: 390, height: 844 }, timezoneId: 'America/Argentina/Buenos_Aires', locale: 'es-AR' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => say('ERROR JS', e.message));
  p.on('response', (r) => { if (r.status() >= 400) say('RESPUESTA', r.status(), r.url().slice(0, 140)); });
  p.on('requestfailed', (r) => say('FALLO', r.url().slice(0, 140), r.failure()?.errorText));
  await p.goto(URL + hash); await p.waitForTimeout(9000);
  return p;
}
const rows = (p) => p.evaluate(() => [...document.querySelectorAll('#games .game')].map((e) => e.innerText.replace(/\s+/g, ' ')));
const p = await page('');
say('contador', await p.innerText('#liveTxt'));
const a = await rows(p); a.forEach((x) => say('1', x));
await p.screenshot({ path: 'salida/inicio-cel.png' });
if (await p.locator('.game.live').count()) {
  await p.waitForTimeout(75000);
  const c = await rows(p); say('contador', await p.innerText('#liveTxt'));
  c.filter((x) => !a.includes(x)).forEach((x) => say('CAMBIO', x));
  const h = await p.locator('.game.live').first().getAttribute('href');
  const f = await page(h); say('ficha en vivo', (await f.innerText('#gameView')).replace(/\s+/g, ' ').slice(0, 400)); await f.screenshot({ path: 'salida/ficha-vivo.png' });
}
await p.click('#days [data-offset="-1"]'); await p.waitForTimeout(6000); (await rows(p)).slice(0, 14).forEach((x) => say('ayer', x));
const t = await page('#equipo/nba/2'); say('equipo NBA', (await t.innerText('#teamView')).replace(/\s+/g, ' ').slice(0, 900)); await t.screenshot({ path: 'salida/equipo-nba.png', fullPage: true });
const g = await t.locator('#teamView a.game.fin').first().getAttribute('href');
const n = await page(g); say('ficha NBA', (await n.innerText('#gameView')).replace(/\s+/g, ' ').slice(0, 500)); await n.screenshot({ path: 'salida/ficha-nba.png' });
const d = await page('', { width: 1360, height: 900 }); await d.screenshot({ path: 'salida/inicio-compu.png' });
await b.close();
