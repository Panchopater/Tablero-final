// Planillas y vivo de la ACB y la Liga Uruguaya, con la misma forma que las argentinas. Lo usa el servidor (worker/index.js).
const UA = 'TableroFinalBot/1.0 (+https://panchopater.github.io/Tablero-final/)';
const n = (v) => +v || 0;
const of = (a, b) => n(a) + '/' + n(b);

async function page(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (r.status === 404) return '';
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
}

// Los datos de acb.com vienen dentro de la página, en trozos de texto escapado. Devuelve el trozo que tiene la marca.
export function chunk(html, mark) {
  const at = html.indexOf(mark);
  if (at < 0) return '';
  const open = 'self.__next_f.push([1,', a = html.lastIndexOf(open, at), b = html.indexOf('])</script>', at);
  if (a < 0 || b < 0) return '';
  try { return JSON.parse(html.slice(a + open.length, b)); } catch { return ''; }
}
// El objeto o lista JSON que sigue a "clave":
export function valueOf(text, key) {
  let i = text.indexOf('"' + key + '":');
  if (i < 0) return null;
  i += key.length + 3;
  let depth = 0, str = false;
  for (let k = i; k < text.length; k++) {
    const c = text[k];
    if (str) { if (c === '\\') k++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { if (!--depth) { try { return JSON.parse(text.slice(i, k + 1)); } catch { return null; } } }
  }
  return null;
}

function label(q, clock, half, reg = 4) {
  if (!q) return 'En juego';
  const p = q > reg ? 'TS' : q + 'C';
  if (half) return 'Entretiempo';
  if (/^0?0:00/.test(clock || '')) return q === 2 ? 'Entretiempo' : 'Fin ' + p;
  return p + (/^\d+:\d\d/.test(clock || '') ? ' ' + /^\d+:\d\d/.exec(clock)[0].replace(/^0(\d:)/, '$1') : '');
}

export function parseACB(html) {
  const h = valueOf(chunk(html, 'initialMatchHeader'), 'initialMatchHeader');
  if (!h) return null;
  const pre = /NOT_STARTED|UNSCHEDULED|SCHEDULED|POSTPONED|CANCEL/i.test(h.status || '');
  if (pre) return { status: 'pre' };
  const st = valueOf(chunk(html, 'initialStatistics'), 'initialStatistics');
  const out = {
    status: h.status === 'FINALIZED' ? 'final' : 'vivo', label: label(h.currentQuarter, h.timeLeft, h.isOnHalfTime === true),
    score: [n(h.currentHomeScore), n(h.currentAwayScore)], periods: (h.quarterScores || []).map((q) => [n(q.home), n(q.away)])
  };
  const box = (st && st.teamBoxscores) || [];
  const line = (p) => ({
    pts: n(p.points), reb: n(p.totalRebounds), ast: n(p.assists), rob: n(p.steals), per: n(p.turnovers), tap: n(p.blocks), mm: n(p.plusMinus),
    t2: of(p.twoPointersMade, p.twoPointersAttempted), t3: of(p.threePointersMade, p.threePointersAttempted), tl: of(p.freeThrowsMade, p.freeThrowsAttempted),
    ro: n(p.offRebounds), rd: n(p.defRebounds), fp: n(p.personalFouls), val: n(p.rating)
  });
  const side = (t, pts) => {
    const all = ((t.statsByPeriods || []).find((x) => !x.quarter) || (t.statsByPeriods || [])[0] || {}).stats || {};
    const raw = (all.players || []).filter((p) => p.player);
    const sum = {};
    for (const p of raw) for (const k of Object.keys(p)) if (typeof p[k] === 'number') sum[k] = (sum[k] || 0) + p[k];
    // Los rebotes y pérdidas de equipo vienen aparte: si hay total oficial, manda.
    const total = [all.team, all.total, all.totals, all.teamStats].find((x) => x && typeof x.points === 'number' && x.points === pts) || { ...sum, points: pts };
    return {
      coach: t.headCoach || '', totals: line(total),
      players: raw.map((p) => ({
        ...line(p), n: String(p.player.shirtNumber || ''), name: p.player.nickname || [p.player.firstName, p.player.lastName].filter(Boolean).join(' '),
        st: p.isStarted ? 1 : 0, min: p.playTime || '', dnp: !!p.didNotPlay || !/[1-9]/.test(p.playTime || '')
      }))
    };
  };
  const id = (t) => t && t.team && t.team.id;
  const H = box.find((t) => id(t) === h.teams?.home?.id) || box[0], A = box.find((t) => id(t) === h.teams?.away?.id) || box[1];
  if (H && A && H !== A) { out.home = side(H, out.score[0]); out.away = side(A, out.score[1]); }
  return out;
}

export function parseFLS(text) {
  // El archivo trae también cada jugada: se lee solo la parte de los equipos.
  const cut = text.indexOf('"pbp":');
  const j = JSON.parse(cut > 0 ? text.slice(0, cut).replace(/,\s*$/, '') + '}' : text);
  const a = j.tm && j.tm[1], b = j.tm && j.tm[2];
  if (!a || !b) return null;
  if (!(n(a.score) + n(b.score))) return { status: 'pre' };
  const q = n(j.period) + (n(j.inOT) ? 4 : 0);
  const periods = [];
  for (let i = 1; i <= 4; i++) if (a['p' + i + '_score'] != null || b['p' + i + '_score'] != null) periods.push([n(a['p' + i + '_score']), n(b['p' + i + '_score'])]);
  const ot = [0, 1].map((i) => n([a, b][i].score) - periods.reduce((s, p) => s + p[i], 0));
  if (ot[0] + ot[1] > 0) periods.push(ot);
  const line = (p, x) => ({
    pts: n(p[x + 'Points']), reb: n(p[x + 'ReboundsTotal']), ast: n(p[x + 'Assists']), rob: n(p[x + 'Steals']), per: n(p[x + 'Turnovers']), tap: n(p[x + 'Blocks']), mm: n(p[x + 'PlusMinusPoints']),
    t2: of(p[x + 'TwoPointersMade'], p[x + 'TwoPointersAttempted']), t3: of(p[x + 'ThreePointersMade'], p[x + 'ThreePointersAttempted']), tl: of(p[x + 'FreeThrowsMade'], p[x + 'FreeThrowsAttempted']),
    ro: n(p[x + 'ReboundsOffensive']), rd: n(p[x + 'ReboundsDefensive']), fp: n(p[x + 'FoulsPersonal'])
  });
  // Valoración: la cuenta habitual de FIBA, porque la fuente no la trae.
  const val = (o, p, x) => o.pts + o.reb + o.ast + o.rob + o.tap + n(p[x + 'FoulsOn']) - (n(p[x + 'FieldGoalsAttempted']) - n(p[x + 'FieldGoalsMade'])) - (n(p[x + 'FreeThrowsAttempted']) - n(p[x + 'FreeThrowsMade'])) - o.per - o.fp - n(p[x + 'BlocksReceived']);
  const side = (t) => {
    const tot = line(t, 'tot_s'); tot.pts = n(t.score); tot.val = val(tot, t, 'tot_s');
    return {
      coach: t.coach || '', totals: tot,
      players: Object.values(t.pl || {}).map((p) => {
        const o = line(p, 's'); o.val = val(o, p, 's');
        return { ...o, n: String(p.shirtNumber || ''), name: [p.firstName, p.familyName].filter(Boolean).join(' '), st: n(p.starter), min: p.sMinutes || '', dnp: !/[1-9]/.test(p.sMinutes || '') };
      })
    };
  };
  const zero = /^0?0:00/.test(j.clock || '');
  return { status: 'vivo', done: zero && q >= 4 && n(a.score) !== n(b.score), label: label(q, j.clock), score: [n(a.score), n(b.score)], periods, home: side(a), away: side(b) };
}

export const BOX = {
  acb: async (id) => { const t = await page('https://live.acb.com/es/partidos/' + id + '/estadisticas'); return t ? parseACB(t) : null; },
  lub: async (id) => {
    const t = await page('https://fibalivestats.dcd.shared.geniussports.com/data/' + id + '/data.json');
    const f = t ? parseFLS(t) : null;
    if (f && f.done) f.status = 'final';
    return f;
  }
};
