// Abre la página publicada en un navegador de verdad y anota lo que se ve. Se corre a mano desde Actions.
import { chromium } from 'playwright';
const URL = 'https://panchopater.github.io/Tablero-final/';
const b = await chromium.launch();
const say = (...a) => console.log('PAGINA', ...a);
async function page(hash, vp, tz) {
  const ctx = await b.newContext({ viewport: vp || { width: 390, height: 844 }, timezoneId: tz || 'America/Argentina/Buenos_Aires', locale: 'es-AR' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => say('ERROR JS', e.message));
  p.on('response', (r) => { if (r.status() >= 400) say('RESPUESTA', r.status(), r.url().slice(0, 140)); });
  // ESPN no le responde a las máquinas de GitHub: la NBA hay que mirarla en un navegador común.
  p.on('requestfailed', (r) => { if (!r.url().includes('espn.com')) say('FALLO', r.url().slice(0, 140), r.failure()?.errorText); });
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
const t = await page('#equipo/ln/Boca'); say('equipo', (await t.innerText('#teamView')).replace(/\s+/g, ' ').slice(0, 700));
say('plantel', (await t.locator('.sq-t tbody tr').count()) + ' jugadores');
await t.locator('.sq-t .tlink').first().click(); await t.waitForTimeout(2000);
say('jugador', await t.title(), (await t.innerText('#playerView')).replace(/\s+/g, ' ').slice(0, 420));
const eu = await page('#liga/eur'); say('euroliga', (await rows(eu)).join(' / ')); say('tabla', (await eu.innerText('#lpage')).replace(/\s+/g, ' ').slice(0, 160));
const ef = await page('#partido/eur/' + encodeURIComponent('2026-12-22|Virtus Bolonia|Real Madrid')); await ef.click('[data-gtab="Planilla"]'); say('planilla euroliga', (await ef.innerText('#gameView')).replace(/\s+/g, ' ').slice(0, 520));
const et = await page('#equipo/eur/' + encodeURIComponent('Real Madrid')); await et.waitForTimeout(9000); say('plantel euroliga', (await et.locator('.sq-t tbody tr').allInnerTexts()).slice(0, 4).join(' / ').replace(/\s+/g, ' '));
for (const tz of ['America/Montevideo', 'Europe/Madrid', 'Europe/Istanbul', 'America/Sao_Paulo']) {
  const z = await page('', null, tz); say(tz, (await z.innerText('#controls .tzname')) + ' / ' + (await z.innerText('#controls .langname')), (await z.locator('#chips .chip').allInnerTexts()).slice(1, 8).map((x) => x.trim()).join(' > '), '|', (await z.innerText('#games')).replace(/\s+/g, ' ').slice(0, 260));
}
for (const k of ['lub', 'acb', 'tur', 'fra', 'gre', 'ltu', 'isr', 'pol', 'jpn', 'ecup']) { const z = await page('#liga/' + k); say('liga ' + k, (await rows(z)).slice(0, 3).join(' / '), '|', (await z.innerText('#lpage')).replace(/\s+/g, ' ').slice(0, 130)); }
const lu = await page('#liga/lub'); await lu.click('[data-ltab="ult"]'); await lu.locator('#lpage .game').first().click(); await lu.waitForTimeout(5000); say('ficha uruguay', (await lu.innerText('#gameView')).replace(/\s+/g, ' ').slice(0, 330));
const d = await page('', { width: 1360, height: 900 }); await d.screenshot({ path: 'salida/inicio-compu.png' });
await b.close();
