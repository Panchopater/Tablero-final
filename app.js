/* Tablero Final: resultados de básquet en vivo.
   Datos de NBA y NCAA: API pública de ESPN (site.api.espn.com). */
(function () {
  'use strict';

  var TZ = 'America/Argentina/Buenos_Aires';
  var ESPN = 'https://site.api.espn.com/apis/site/v2/sports/basketball/';
  var ESPN_STANDINGS = 'https://site.api.espn.com/apis/v2/sports/basketball/nba/standings';

  // Ligas. "live": tiene fuente conectada. El resto se muestra como próximamente.
  // reg: períodos reglamentarios (para marcar suplementario). period: letra del período.
  var LEAGUES = {
    nba:    { name: 'NBA', abbr: 'NBA', sub: 'Estados Unidos', color: '#7AA2FF', live: true, path: 'nba', period: 'C', reg: 4 },
    gl:     { name: 'NBA G League', abbr: 'GL', sub: 'Estados Unidos, liga de desarrollo', color: '#9DB4FF', live: true, path: 'nba-development', period: 'C', reg: 4 },
    ncaa:   { name: 'NCAA', abbr: 'NC', sub: 'Estados Unidos, universitario', color: '#B794F6', live: true, path: 'mens-college-basketball', period: 'T', reg: 2, extra: '&groups=50&limit=300' },
    wnba:   { name: 'WNBA', abbr: 'W', sub: 'Estados Unidos, femenino', color: '#FF9ECF', live: true, path: 'wnba', period: 'C', reg: 4 },
    ncaaw:  { name: 'NCAA femenina', abbr: 'NCW', sub: 'Estados Unidos, universitario femenino', color: '#E3A8FF', live: true, path: 'womens-college-basketball', period: 'C', reg: 4, extra: '&groups=50&limit=300' },
    ln:     { name: 'Liga Nacional', abbr: 'LN', sub: 'Argentina, 1ª división', color: '#4FB3FF', adc: true, period: 'C', reg: 4 },
    la:     { name: 'Liga Argentina', abbr: 'LA', sub: 'Argentina, 2ª división', color: '#39D0C0', adc: true, period: 'C', reg: 4 },
    fed:    { name: 'Liga Federal', abbr: 'LF', sub: 'Argentina, 3ª división', color: '#9BD54B', off: '2027',
              note: 'La Liga Federal se juega durante el año calendario: la edición 2026 ya terminó y la 2027 todavía no arrancó. Cuando empiece, acá vas a ver sus partidos, resultados y tablas.' },
    ldd:    { name: 'Liga de Desarrollo', abbr: 'LDD', sub: 'Argentina, sub 21', color: '#8FD6FF', adc: true, period: 'C', reg: 4 },
    lfa:    { name: 'Liga Femenina', abbr: 'LFB', sub: 'Argentina, femenino', color: '#FFB3D9', adc: true, period: 'C', reg: 4 },
    bcl:    { name: 'BCL Américas', abbr: 'BCL', sub: 'FIBA Américas', color: '#F5C542' },
    lsb:    { name: 'Liga Sudamericana', abbr: 'LSB', sub: 'FIBA Américas', color: '#E8B04A' },
    lub:    { name: 'Liga Uruguaya', abbr: 'LUB', sub: 'Uruguay', color: '#7CC4F2' },
    chi:    { name: 'Liga Nacional de Chile', abbr: 'CHI', sub: 'Chile', color: '#FF7D7D' },
    nbb:    { name: 'NBB', abbr: 'NBB', sub: 'Brasil', color: '#5FD38D' },
    mex:    { name: 'LNBP', abbr: 'MEX', sub: 'México', color: '#4CC9A0' },
    bsn:    { name: 'BSN', abbr: 'BSN', sub: 'Puerto Rico', color: '#6FA8FF' },
    eur:    { name: 'Euroliga', abbr: 'EL', sub: 'Europa', color: '#FF8A45' },
    ecup:   { name: 'EuroCup', abbr: 'EC', sub: 'Europa', color: '#FFA36B' },
    bcle:   { name: 'Champions League', abbr: 'BCL', sub: 'FIBA Europa', color: '#7FD3FF' },
    acb:    { name: 'Liga ACB', abbr: 'ACB', sub: 'España', color: '#FF6B81' },
    ita:    { name: 'Lega Serie A', abbr: 'ITA', sub: 'Italia', color: '#6FD1A8' },
    tur:    { name: 'Liga de Turquía', abbr: 'TUR', sub: 'Turquía', color: '#FF8E8E' },
    gre:    { name: 'Liga de Grecia', abbr: 'GRE', sub: 'Grecia', color: '#8EC5FF' },
    fra:    { name: 'Liga de Francia', abbr: 'FRA', sub: 'Francia', color: '#A3B8FF' },
    ger:    { name: 'Liga de Alemania', abbr: 'GER', sub: 'Alemania', color: '#FFD36B' },
    aba:    { name: 'Liga ABA', abbr: 'ABA', sub: 'Adriática', color: '#9FE0C8' },
    ltu:    { name: 'Liga de Lituania', abbr: 'LTU', sub: 'Lituania', color: '#C7E86B' },
    elw:    { name: 'Euroliga femenina', abbr: 'ELW', sub: 'Europa, femenino', color: '#FFB89E' },
    lfe:    { name: 'Liga Femenina Endesa', abbr: 'LFE', sub: 'España, femenino', color: '#FFA3B5' },
    cba:    { name: 'CBA', abbr: 'CBA', sub: 'China', color: '#FF8C7A' },
    nbl:    { name: 'NBL', abbr: 'NBL', sub: 'Australia', color: '#FFC56B' },
    jpn:    { name: 'B.League', abbr: 'JPN', sub: 'Japón', color: '#FF9AA8' },
    fiba:   { name: 'Selecciones FIBA', abbr: 'FIBA', sub: 'Eliminatorias y torneos', color: '#D7DCE4' }
  };
  var REGIONS = [
    ['Argentina', ['ln', 'la', 'fed', 'ldd', 'lfa']],
    ['Sudamérica', ['bcl', 'lsb', 'lub', 'chi', 'nbb']],
    ['Norteamérica y Caribe', ['nba', 'gl', 'ncaa', 'mex', 'bsn']],
    ['Europa', ['eur', 'ecup', 'bcle', 'acb', 'ita', 'tur', 'gre', 'fra', 'ger', 'aba', 'ltu']],
    ['Asia y Oceanía', ['cba', 'nbl', 'jpn']],
    ['Femenino', ['wnba', 'ncaaw', 'lfa', 'elw', 'lfe']],
    ['Selecciones', ['fiba']]
  ];
  var CHIP_ORDER = ['ln', 'la', 'lfa', 'ldd', 'fed', 'nba', 'gl', 'wnba', 'ncaa', 'ncaaw', 'eur', 'acb', 'bcl', 'lsb', 'lub', 'chi', 'nbb', 'mex', 'bsn', 'ecup', 'bcle', 'ita', 'tur', 'gre', 'fra', 'ger', 'aba', 'ltu', 'elw', 'lfe', 'cba', 'nbl', 'jpn', 'fiba'];
  var ESPN_KEYS = ['nba', 'gl', 'ncaa', 'wnba', 'ncaaw'];
  var ADC_KEYS = ['ln', 'la', 'lfa', 'ldd'];
  var LIVE_KEYS = ADC_KEYS.concat(ESPN_KEYS);   // ligas con datos conectados, en el orden en que se muestran
  ADC_KEYS.forEach(function (k) { LEAGUES[k].live = true; });

  var STANDINGS_KEYS = ['ln', 'la', 'lfa', 'ldd', 'nba', 'gl', 'wnba'];

  // Palabras para mostrar las noticias de cada liga que todavía no tiene resultados conectados.
  var KEYWORDS = {
    ln: ['Liga Nacional'], la: ['Liga Argentina'], fed: ['Liga Federal'], ldd: ['Liga de Desarrollo'], lfa: ['Liga Femenina'],
    bcl: ['BCL Americas', 'BCL Américas', 'Champions League Americas'], lsb: ['Sudamericana'], lub: ['Liga Uruguaya', 'LUB'],
    chi: ['Chile'], nbb: ['NBB'], mex: ['LNBP'], bsn: ['BSN'], eur: ['Euroliga', 'EuroLeague'], ecup: ['EuroCup', 'Eurocopa'],
    bcle: ['Champions League'], acb: ['ACB', 'Liga Endesa'], ita: ['Serie A', 'Lega'], tur: ['Turquía'], gre: ['Grecia'],
    fra: ['Francia'], ger: ['Alemania'], aba: ['ABA'], ltu: ['Lituania'], elw: ['Euroliga femenina', 'EuroLeague Women'],
    lfe: ['Liga Femenina Endesa'], cba: ['CBA', 'China'], nbl: ['NBL', 'Australia'], jpn: ['B.League', 'Japón'], fiba: ['FIBA', 'Selección', 'AmeriCup', 'Eliminatorias']
  };

  var state = {
    view: 'scores',     // scores | news
    offset: 0,          // días desde hoy (Argentina)
    league: 'all',
    filter: 'all',      // all | live | next | fin
    stLeague: 'ln',     // liga de la tabla
    arg: null,          // data/argentina.json
    conf: 0,            // grupo dentro de la tabla
    open: {},           // partidos con bajas desplegadas
    showAll: {},        // ligas con todos los partidos visibles
    q: '',
    games: {},          // key -> lista normalizada
    errors: {},
    injuries: null,     // nombre completo del equipo -> lista
    standings: {},      // key -> grupos, o [] si falló
    news: null,
    newsTag: 'Todas'
  };
  var refreshTimer = null;
  var loadToken = 0;

  // ---------- utilidades ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }

  function artParts(date) {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    var o = {};
    p.forEach(function (x) { o[x.type] = x.value; });
    return o;
  }
  function dayDate(offset) {
    var p = artParts(new Date());
    var d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day, 15));
    d.setUTCDate(d.getUTCDate() + offset);
    return d;
  }
  function ymd(d) {
    return d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
  }
  var WD = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  var MO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function timeART(iso) {
    return new Intl.DateTimeFormat('es-AR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
  }
  function shortDate(iso) {
    if (!iso) return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!m) return '';
    return (+m[3]) + ' ' + MO[+m[2] - 1];
  }
  function crestColors(hex) {
    var c = /^[0-9a-f]{6}$/i.test(hex || '') ? hex : '3A2C23';
    var r = parseInt(c.slice(0, 2), 16) / 255, g = parseInt(c.slice(2, 4), 16) / 255, b = parseInt(c.slice(4, 6), 16) / 255;
    var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return { bg: '#' + c, fg: lum > 0.6 ? '#111111' : '#FFFFFF' };
  }
  function crest(team, cls) {
    var c = crestColors(team.color);
    return '<span class="crest ' + (cls || '') + '" style="background:' + c.bg + ';color:' + c.fg + '">' + esc(team.abbr) + '</span>';
  }

  // ---------- datos ----------
  function getJSON(url) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
    return fetch(url, ctrl ? { signal: ctrl.signal } : {}).then(function (r) {
      if (t) clearTimeout(t);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function normTeam(c) {
    var t = c.team || {};
    var rec = (c.records || []).filter(function (r) { return r.type === 'total' || r.name === 'overall' || r.name === 'All Splits'; })[0] || (c.records || [])[0];
    return {
      name: t.shortDisplayName || t.name || t.displayName || '',
      full: t.displayName || '',
      abbr: t.abbreviation || (t.shortDisplayName || '').slice(0, 3).toUpperCase(),
      color: t.color,
      score: c.score != null && c.score !== '' ? +c.score : null,
      winner: !!c.winner,
      record: rec ? rec.summary : '',
      home: c.homeAway === 'home'
    };
  }

  function normEvent(ev, key) {
    var comp = (ev.competitions || [])[0] || {};
    var cs = comp.competitors || [];
    var home = cs.filter(function (c) { return c.homeAway === 'home'; })[0] || cs[0] || {};
    var away = cs.filter(function (c) { return c.homeAway === 'away'; })[0] || cs[1] || {};
    var st = (comp.status || ev.status || {});
    var type = st.type || {};
    var state = type.state || 'pre';
    var period = st.period || 0;
    var L = LEAGUES[key];
    var label, cls;
    if (state === 'in') {
      cls = 'live';
      if (type.name === 'STATUS_HALFTIME') label = 'Entretiempo';
      else if (type.name === 'STATUS_END_PERIOD') label = 'Fin ' + period + L.period;
      else label = (period > L.reg ? 'TS' : period + L.period) + ' ' + (st.displayClock || '');
    } else if (state === 'post') {
      cls = 'fin';
      label = 'Final' + (period > L.reg ? ' (TS)' : '');
      if (type.name === 'STATUS_POSTPONED') label = 'Postergado';
      if (type.name === 'STATUS_CANCELED') label = 'Cancelado';
    } else {
      cls = 'pre';
      label = timeART(ev.date);
      if (type.name === 'STATUS_POSTPONED') label = 'Postergado';
    }
    var venue = comp.venue || {};
    return {
      id: key + ev.id,
      eid: ev.id,
      key: key,
      date: ev.date,
      state: state,
      cls: cls,
      label: label,
      home: normTeam(home),
      away: normTeam(away),
      venue: (function () {
        var name = venue.fullName || '', city = (venue.address && venue.address.city) || '';
        if (city && name.indexOf(city) >= 0) return name;
        return [name, city].filter(Boolean).join(', ');
      })(),
      note: (comp.notes && comp.notes[0] && comp.notes[0].headline) || ''
    };
  }

  // ---------- ligas argentinas (data/argentina.json, lo arma GitHub Actions) ----------
  var ARG_COLORS = ['#1F4E8C', '#8C1F2B', '#1F6B45', '#6B3FA0', '#B8572A', '#2A6F7F', '#7A5C12', '#3D3D8F', '#8C2F6B', '#2F5D2A'];
  function argTeam(name, score, other) {
    var h = 0; for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    var w = name.replace(/\(.*?\)/g, '').trim().split(/\s+/);
    var abbr = (w.length > 1 ? w[0][0] + w[1][0] + (w[2] ? w[2][0] : (w[1][1] || '')) : w[0].slice(0, 3)).toUpperCase();
    return { name: name, full: name, abbr: abbr, color: ARG_COLORS[h % ARG_COLORS.length].slice(1), score: score, record: '', home: false };
  }
  function argGames(key, dateStr) {
    var lg = state.arg && state.arg.leagues && state.arg.leagues[key];
    if (!lg) return [];
    var now = Date.now();
    return lg.games.filter(function (x) { return x.date === dateStr; }).map(function (x, i) {
      var start = x.time ? Date.parse(x.date + 'T' + x.time + ':00-03:00') : null;
      var st, label, cls;
      if (x.hs != null) { st = 'post'; cls = 'fin'; label = 'Final'; }
      else if (start && now >= start && now < start + 3 * 3600000) { st = 'in'; cls = 'live'; label = 'En juego'; }
      else { st = 'pre'; cls = 'pre'; label = x.time || 'A conf.'; }
      var home = argTeam(x.home, x.hs), away = argTeam(x.away, x.as);
      home.home = true;
      return { id: key + x.date + i, key: key, date: start ? new Date(start).toISOString() : x.date, state: st, cls: cls, label: label,
        home: home, away: away, venue: x.venue, ext: x.url };
    });
  }
  function loadArg() {
    return getJSON('data/argentina.json?t=' + Math.floor(Date.now() / 120000)).then(function (j) { state.arg = j; })
      .catch(function () { state.arg = state.arg || { leagues: {} }; });
  }
  function ymdDash(d) { return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }

  function loadDay() {
    var token = ++loadToken;
    var d = ymd(dayDate(state.offset));
    var argJob = loadArg().then(function () {
      if (token !== loadToken) return;
      var ds = ymdDash(dayDate(state.offset));
      ADC_KEYS.forEach(function (k) { state.games[k] = argGames(k, ds); });
    });
    var jobs = [argJob].concat(ESPN_KEYS.map(function (key) {
      var L = LEAGUES[key];
      return getJSON(ESPN + L.path + '/scoreboard?dates=' + d + (L.extra || ''))
        .then(function (j) {
          if (token !== loadToken) return;
          state.games[key] = (j.events || []).map(function (ev) { return normEvent(ev, key); })
            .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
          delete state.errors[key];
        })
        .catch(function () {
          if (token !== loadToken) return;
          state.errors[key] = true;
          if (!state.games[key]) state.games[key] = [];
        });
    }));
    return Promise.all(jobs).then(function () {
      if (token !== loadToken) return;
      renderAll();
      schedule();
    });
  }

  function loadInjuries() {
    return getJSON(ESPN + 'nba/injuries').then(function (j) {
      var map = {};
      (j.injuries || []).forEach(function (team) {
        map[team.displayName] = (team.injuries || []).map(function (i) {
          var a = i.athlete || {};
          var t = a.team || {};
          var det = i.details || {};
          return {
            team: { abbr: t.abbreviation || '', color: null, full: team.displayName },
            player: a.displayName || '',
            part: det.type || '',
            status: i.status || '',
            ret: det.returnDate || '',
            date: i.date || ''
          };
        });
      });
      state.injuries = map;
    }).catch(function () { state.injuries = state.injuries || {}; });
  }

  function loadStandings(key) {
    var url = ESPN_STANDINGS.replace('/nba/', '/' + LEAGUES[key].path + '/');
    return getJSON(url).then(function (j) {
      var groups = (j.children && j.children.length) ? j.children : [{ name: '', standings: j.standings }];
      var confs = groups.map(function (c) {
        var rows = ((c.standings || {}).entries || []).map(function (e) {
          var s = {};
          (e.stats || []).forEach(function (x) { s[x.name || x.type] = x; });
          var w = s.wins ? +s.wins.value : 0, l = s.losses ? +s.losses.value : 0;
          return {
            team: (e.team || {}).shortDisplayName || (e.team || {}).displayName || '',
            seed: s.playoffSeed ? +s.playoffSeed.value : 99,
            w: w, l: l,
            pct: s.winPercent ? (s.winPercent.displayValue || (+s.winPercent.value).toFixed(3)) : (w + l ? (w / (w + l)).toFixed(3) : '.000'),
            gb: s.gamesBehind ? s.gamesBehind.displayValue : ''
          };
        }).sort(function (a, b) {
          if (a.seed !== 99 || b.seed !== 99) return a.seed - b.seed;
          return (b.w / Math.max(1, b.w + b.l)) - (a.w / Math.max(1, a.w + a.l)) || b.w - a.w;
        });
        var name = (c.name || c.abbreviation || '');
        return { name: /west/i.test(name) ? 'Oeste' : /east/i.test(name) ? 'Este' : name.replace(/ Conference$/i, ''), rows: rows };
      }).filter(function (c) { return c.rows.length; });
      confs.sort(function (a, b) { return a.name === 'Este' ? -1 : b.name === 'Este' ? 1 : 0; });
      state.standings[key] = confs;
    }).catch(function () { state.standings[key] = []; });
  }

  function loadNews() {
    return getJSON('data/news.json?t=' + Math.floor(Date.now() / 300000)).then(function (j) {
      state.news = j || { items: [] };
    }).catch(function () { state.news = state.news || { items: [] }; });
  }

  // Recarga automática: cada 30 s si hay partidos en vivo; si no, cada 5 min.
  function schedule() {
    clearTimeout(refreshTimer);
    var anyLive = LIVE_KEYS.some(function (k) { return (state.games[k] || []).some(function (g) { return g.state === 'in'; }); });
    refreshTimer = setTimeout(function () {
      if (document.hidden) { schedule(); return; }
      loadDay();
    }, anyLive ? 30000 : 300000);
  }

  // ---------- bajas ----------
  var STATUS_ES = {
    'out': ['Afuera', 'out'], 'day-to-day': ['Día a día', 'dtd'], 'questionable': ['En duda', 'dtd'],
    'doubtful': ['Dudoso', 'dtd'], 'probable': ['Probable', 'ok'], 'suspension': ['Suspendido', 'out'], 'suspended': ['Suspendido', 'out']
  };
  var PART_ES = {
    knee: 'Rodilla', ankle: 'Tobillo', foot: 'Pie', hamstring: 'Isquiotibial', calf: 'Pantorrilla', groin: 'Ingle', back: 'Espalda',
    shoulder: 'Hombro', hip: 'Cadera', wrist: 'Muñeca', hand: 'Mano', thumb: 'Pulgar', finger: 'Dedo', illness: 'Enfermedad',
    achilles: 'Tendón de Aquiles', concussion: 'Conmoción', elbow: 'Codo', quadriceps: 'Cuádriceps', thigh: 'Muslo', toe: 'Dedo del pie',
    neck: 'Cuello', rest: 'Descanso', personal: 'Motivos personales', 'not injury related': 'No es lesión', abdomen: 'Abdomen',
    chest: 'Pecho', face: 'Cara', eye: 'Ojo', nose: 'Nariz', head: 'Cabeza', leg: 'Pierna', 'lower leg': 'Pierna', ribs: 'Costillas', oblique: 'Oblicuo', heel: 'Talón', shin: 'Tibia', jaw: 'Mandíbula', undisclosed: 'Sin informar'
  };
  function statusEs(s) { return STATUS_ES[String(s).toLowerCase()] || [s || 'Sin dato', 'dtd']; }
  function partEs(p) { return PART_ES[String(p).toLowerCase()] || p || 'Sin informar'; }
  function injuriesFor(g) {
    if (g.key !== 'nba' || !state.injuries) return [];
    var out = [];
    [g.home, g.away].forEach(function (t) {
      (state.injuries[t.full] || []).forEach(function (i) {
        out.push({ team: { abbr: t.abbr, color: t.color }, player: i.player, part: i.part, status: i.status, ret: i.ret });
      });
    });
    return out;
  }
  function injRowHTML(i) {
    var s = statusEs(i.status);
    var ret = i.ret ? ', vuelve aprox. ' + shortDate(i.ret) : '';
    return '<div class="inj">' + crest(i.team) +
      '<div class="inj-txt"><b>' + esc(i.player) + '</b><span>, ' + esc(partEs(i.part)) + esc(ret) + '</span></div>' +
      '<span class="pill ' + s[1] + '">' + esc(s[0]) + '</span></div>';
  }

  // ---------- render ----------
  function matchesQuery(g) {
    if (!state.q) return true;
    var q = state.q.toLowerCase();
    return [g.home.name, g.home.full, g.away.name, g.away.full, g.home.abbr, g.away.abbr].join(' ').toLowerCase().indexOf(q) >= 0;
  }
  function passFilter(g) {
    if (state.filter === 'live') return g.state === 'in';
    if (state.filter === 'next') return g.state === 'pre';
    if (state.filter === 'fin') return g.state === 'post';
    return true;
  }
  function countLive() {
    return LIVE_KEYS.reduce(function (n, k) { return n + (state.games[k] || []).filter(function (g) { return g.state === 'in'; }).length; }, 0);
  }

  function renderChips() {
    var html = '<button class="chip" type="button" data-league="all" aria-pressed="' + (state.league === 'all') + '"><span class="cdot" style="background:#F7F1EC"></span>Todas</button>';
    CHIP_ORDER.forEach(function (k) {
      var L = LEAGUES[k];
      html += '<button class="chip" type="button" data-league="' + k + '" aria-pressed="' + (state.league === k) + '"><span class="cdot" style="background:' + L.color + '"></span>' + esc(L.name) + (L.live ? '' : ' <span class="soon">' + (L.off || 'pronto') + '</span>') + '</button>';
    });
    $('chips').innerHTML = html;
  }

  function renderSide() {
    var html = '<button class="lg-btn" type="button" data-league="all" aria-pressed="' + (state.league === 'all') + '"><span class="lg-badge" style="background:#F7F1EC">TF</span><span class="lg-name">Todas las ligas</span></button>';
    REGIONS.forEach(function (r) {
      html += '<div class="region">' + esc(r[0]) + '</div>';
      r[1].forEach(function (k) {
        var L = LEAGUES[k];
        var n = L.live ? (state.games[k] || []).length : null;
        html += '<button class="lg-btn" type="button" data-league="' + k + '" aria-pressed="' + (state.league === k) + '">' +
          '<span class="lg-badge" style="background:' + L.color + '">' + esc(L.abbr) + '</span><span class="lg-name">' + esc(L.name) + '</span>' +
          (L.live ? '<span class="lg-count">' + (n || '—') + '</span>' : '<span class="lg-count soon">' + (L.off || 'Pronto') + '</span>') + '</button>';
      });
    });
    $('side').innerHTML = html;
  }

  function renderDays() {
    var tags = { '-1': 'Ayer', '0': 'Hoy', '1': 'Mañana' };
    var html = '';
    for (var o = -1; o <= 2; o++) {
      var d = dayDate(o);
      var tag = tags[o] || WD[d.getUTCDay()];
      html += '<button type="button" data-offset="' + o + '" aria-pressed="' + (state.offset === o) + '"><span class="t">' + tag + '</span><span class="d">' + WD[d.getUTCDay()] + ' ' + d.getUTCDate() + '</span></button>';
    }
    $('days').innerHTML = html;
    var F = [['all', 'Todos'], ['live', 'En vivo'], ['next', 'Próximos'], ['fin', 'Finalizados']];
    $('filters').innerHTML = F.map(function (f) {
      return '<button type="button" data-filter="' + f[0] + '" aria-pressed="' + (state.filter === f[0]) + '">' + f[1] + '</button>';
    }).join('');
  }

  function gameHTML(g) {
    var inj = injuriesFor(g);
    var open = !!state.open[g.id];
    function line(t, other) {
      var res = g.state === 'post' && t.score != null && other.score != null ? (t.score > other.score ? ' won' : t.score < other.score ? ' lost' : '') : '';
      return '<div class="line' + res + '">' + crest(t) +
        '<span class="tname">' + esc(t.name) + '</span>' +
        '<span class="trec">' + esc(t.record) + '</span>' +
        '<span class="tscore">' + (g.state === 'pre' || t.score == null ? '' : t.score) + '</span></div>';
    }
    var html = '<div class="game ' + g.cls + '"><div class="grow">' +
      '<div class="st ' + g.cls + '">' + (g.state === 'in' ? '<span class="vivo">En vivo</span>' : '') + esc(g.label) + '</div>' +
      (g.ext ? (g.state === 'pre' ? '<div class="lines">' : '<a class="lines" href="' + esc(g.ext) + '" target="_blank" rel="noopener">') : '<a class="lines" href="#partido/' + g.key + '/' + encodeURIComponent(g.eid) + '">') +
        line(g.home, g.away) + line(g.away, g.home) + (g.ext && g.state === 'pre' ? '</div>' : '</a>') +
      '<div class="gright">' + (inj.length ? '<button class="inj-btn" type="button" data-inj="' + g.id + '" aria-expanded="' + open + '">' +
        '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FF8A45" stroke-width="2.6"><path d="M12 5v14M5 12h14"/></svg>' +
        (open ? 'Ocultar' : inj.length + (inj.length === 1 ? ' baja' : ' bajas')) + '</button>' : '') +
        (g.ext
          ? (g.state === 'pre' ? '' : '<a class="ficha-btn" href="' + esc(g.ext) + '" target="_blank" rel="noopener" title="Estadísticas en el sitio oficial de la liga">Ficha' +
            '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>')
          : '<a class="ficha-btn" href="#partido/' + g.key + '/' + encodeURIComponent(g.eid) + '">' + (g.state === 'pre' ? 'Previa' : 'Ficha') +
            '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m9 6 6 6-6 6"/></svg></a>') +
        '</div></div>';
    if (open && inj.length) {
      html += '<div class="inj-panel">' + inj.map(injRowHTML).join('') + '<div class="src">Fuente: partes de lesiones publicados por ESPN</div></div>';
    }
    return html + '</div>';
  }

  function pickFeatured() {
    var list = (state.games.nba || []).slice();
    if (!list.length) return null;
    var live = list.filter(function (g) { return g.state === 'in'; });
    if (live.length) return live[0];
    function pct(r) { var m = /(\d+)-(\d+)/.exec(r || ''); return m ? (+m[1]) / Math.max(1, (+m[1]) + (+m[2])) : 0; }
    var pre = list.filter(function (g) { return g.state === 'pre'; });
    var pool = pre.length ? pre : list;
    pool.sort(function (a, b) { return (pct(b.home.record) + pct(b.away.record)) - (pct(a.home.record) + pct(a.away.record)); });
    return pool[0];
  }

  function renderHero() {
    var show = (state.league === 'all' || state.league === 'nba') && (state.filter === 'all') && !state.q;
    var g = show ? pickFeatured() : null;
    if (!g) { $('hero').innerHTML = ''; return; }
    var inj = injuriesFor(g);
    var score = g.state === 'pre' ? esc(g.label) : (g.home.score + ' - ' + g.away.score);
    var stat = g.state === 'pre' ? (state.offset === 0 ? 'Hoy' : WD[dayDate(state.offset).getUTCDay()] + ' ' + dayDate(state.offset).getUTCDate()) : esc(g.label);
    function team(t, side) {
      var info = '<div><div class="hname">' + esc(t.name) + '</div><div class="hsub">' + (t.home ? 'Local' : 'Visitante') + (t.record ? ', ' + esc(t.record) : '') + '</div></div>';
      var c = crestColors(t.color);
      var cr = '<span class="crest" style="background:' + c.bg + ';color:' + c.fg + '">' + esc(t.abbr) + '</span>';
      return '<div class="hteam ' + side + '">' + (side === 'home' ? cr + info : info + cr) + '</div>';
    }
    function teamInj(t) {
      var list = inj.filter(function (i) { return i.team.abbr === t.abbr; });
      return '<div><div class="inj-title">Bajas ' + esc(t.name) + '</div>' +
        (list.length ? list.map(injRowHTML).join('') : '<div class="inj"><div class="inj-txt"><span>Sin bajas informadas</span></div></div>') + '</div>';
    }
    $('hero').innerHTML = '<section class="hero" aria-label="Partido destacado">' +
      '<svg class="hoop" aria-hidden="true" width="300" height="260" viewBox="0 0 300 260"><rect x="20" y="10" width="260" height="150" rx="6"/><rect x="105" y="70" width="90" height="62"/><path d="M150 160v14"/><ellipse cx="150" cy="184" rx="46" ry="10"/><path d="M108 188l12 60M126 193l8 57M150 194v58M174 193l-8 57M192 188l-12 60M114 214h72M120 236h60"/></svg>' +
      '<div class="hero-top"><span class="kicker">' + (g.state === 'in' ? 'En vivo' : 'Partido destacado') + '</span><span class="muted small">NBA' + (g.venue ? ', ' + esc(g.venue) : '') + '</span></div>' +
      '<div class="hero-mid">' + team(g.home, 'home') +
      '<div class="hcenter"><div class="hscore' + (g.state === 'in' ? ' live' : '') + '">' + score + '</div><div class="hstat">' + stat + '</div></div>' +
      team(g.away, 'away') + '</div>' +
      (state.injuries ? '<div class="hero-inj">' + teamInj(g.home) + teamInj(g.away) + '</div>' : '') +
      '</section>';
  }

  function renderGames() {
    var keys = state.league === 'all' ? LIVE_KEYS : [state.league];
    var L0 = LEAGUES[state.league];
    if (L0 && !L0.live) {
      var kw = KEYWORDS[state.league] || [];
      var related = ((state.news && state.news.items) || []).filter(function (i) {
        var t = i.title.toLowerCase();
        return kw.some(function (k) { return t.indexOf(k.toLowerCase()) >= 0; });
      }).slice(0, 8);
      $('games').innerHTML = '<div class="card soon-card"><h2>' + esc(L0.name) + '</h2><p>' + esc(L0.note || 'Estamos sumando los resultados de esta liga. Muy pronto vas a ver acá sus partidos en vivo, el historial de la temporada y la tabla de posiciones.') + '</p></div>' +
        '<div class="card"><div class="ghead"><h2>Noticias de ' + esc(L0.name) + '</h2></div>' +
        (related.length ? related.map(function (i) {
          return '<a class="news-item" href="' + esc(i.url) + '" target="_blank" rel="noopener"><span><b>' + esc(i.title) + '</b><small>' + esc(i.source || 'Fuente') + ', ' + esc(ago(i.date)) + '</small></span>' + EXT + '</a>';
        }).join('') : '<div class="empty">Por ahora no hay noticias recientes de esta liga.</div>') + '</div>';
      return;
    }
    var html = '';
    keys.forEach(function (k) {
      var L = LEAGUES[k];
      var list = (state.games[k] || []).filter(passFilter).filter(matchesQuery);
      // en vivo primero, después próximos, después terminados
      var rank = { 'in': 0, 'pre': 1, 'post': 2 };
      list.sort(function (a, b) { return rank[a.state] - rank[b.state] || (a.date < b.date ? -1 : 1); });
      if (!list.length) {
        if (state.errors[k]) html += '<div class="card group"><div class="ghead"><h2>' + esc(L.name) + '</h2></div><div class="empty">No pudimos cargar los partidos. Reintentamos en unos minutos.</div></div>';
        return;
      }
      var limit = (k === 'ncaa' || k === 'ncaaw') && !state.showAll[k] && !state.q ? 10 : list.length;
      html += '<div class="card group"><div class="ghead"><span class="lg-badge" style="background:' + L.color + '">' + esc(L.abbr) + '</span><h2>' + esc(L.name) + '</h2><span class="gsub">' + esc(L.sub) + ', ' + list.length + (list.length === 1 ? ' partido' : ' partidos') + '</span><span class="tag">' + (L.adc ? 'Oficial' : 'En vivo') + '</span></div>' +
        list.slice(0, limit).map(gameHTML).join('') +
        (limit < list.length ? '<button class="more" type="button" data-more="' + k + '">Ver los ' + list.length + ' partidos</button>' : '') + '</div>';
    });
    if (!html) {
      var any = keys.some(function (k) { return state.games[k]; });
      html = '<div class="card empty">' + (any ? 'No hay partidos con este filtro para el día elegido.' : 'Cargando partidos…') + '</div>';
    }
    $('games').innerHTML = html;
  }

  function renderStandings() {
    $('stLeagues').innerHTML = STANDINGS_KEYS.map(function (k) {
      return '<button type="button" data-st="' + k + '" aria-pressed="' + (state.stLeague === k) + '">' + esc(LEAGUES[k].name) + '</button>';
    }).join('');
    var isNba = state.stLeague === 'nba';
    var isAdc = !!LEAGUES[state.stLeague].adc;
    $('stLegend').style.display = isNba ? '' : 'none';
    var confs = state.standings[state.stLeague];
    if (isAdc) {
      var lg = state.arg && state.arg.leagues && state.arg.leagues[state.stLeague];
      confs = !state.arg ? null : !lg ? [] : (lg.tables || []).map(function (t) {
        return { name: t.name.replace(/SERIE REGULAR · /i, '').replace(/^SERIE REGULAR$/i, 'Fase regular').replace(/ \| /g, ', ').replace(/ · /g, ', ').toLowerCase().replace(/^\S/, function (m) { return m.toUpperCase(); }),
          rows: t.rows.map(function (r) { return { team: r.team, w: r.pg, l: r.pp, pct: r.pct, gb: r.pts }; }) };
      });
    }
    if (!confs) { $('standings').innerHTML = '<p class="muted">Cargando…</p>'; $('confTabs').innerHTML = ''; return; }
    if (!confs.length) { $('standings').innerHTML = '<p class="muted">No pudimos cargar la tabla.</p>'; $('confTabs').innerHTML = ''; return; }
    $('confTabs').innerHTML = confs.length > 1 ? confs.map(function (c, i) {
      return '<button type="button" data-conf="' + i + '" aria-pressed="' + (state.conf === i) + '">' + esc(c.name) + '</button>';
    }).join('') : '';
    var c = confs[state.conf] || confs[0];
    $('standings').innerHTML = '<table class="t"><thead><tr><th scope="col" class="l" style="width:9%">#</th><th scope="col" class="l" style="width:43%">Equipo</th><th scope="col" style="width:12%">G</th><th scope="col" style="width:12%">P</th><th scope="col" style="width:12%">%</th><th scope="col" style="width:12%">' + (isAdc ? 'Pts' : 'Dif') + '</th></tr></thead><tbody>' +
      c.rows.map(function (r, i) {
        var cls = !isNba ? '' : i < 6 ? 'po' : i < 10 ? 'pi' : '';
        return '<tr class="' + cls + '"><td class="seed">' + (i + 1) + '</td><th scope="row">' + esc(r.team) + '</th><td>' + r.w + '</td><td>' + r.l + '</td><td>' + esc(r.pct) + '</td><td>' + esc(r.gb) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  function renderOuts() {
    if (!state.injuries) return;
    // Solo equipos que juegan el día elegido; si no juega nadie, todos.
    var playing = {};
    (state.games.nba || []).forEach(function (g) { playing[g.home.full] = 1; playing[g.away.full] = 1; });
    var teams = Object.keys(state.injuries).filter(function (t) { return playing[t]; });
    if (!teams.length) teams = Object.keys(state.injuries);
    var all = [];
    teams.forEach(function (team) {
      state.injuries[team].forEach(function (i) { if (String(i.status).toLowerCase() === 'out') all.push(i); });
    });
    all.sort(function (a, b) { return (b.ret || '9') < (a.ret || '9') ? -1 : 1; });
    var colors = {};
    LIVE_KEYS.forEach(function (k) { (state.games[k] || []).forEach(function (g) { colors[g.home.abbr] = g.home.color; colors[g.away.abbr] = g.away.color; }); });
    $('outs').innerHTML = all.length ? all.slice(0, 10).map(function (i) {
      var t = { abbr: i.team.abbr, color: colors[i.team.abbr] };
      return '<div class="out-row">' + crest(t) + '<div><b>' + esc(i.player) + '</b><small>' + esc(partEs(i.part)) + (i.ret ? ', vuelve aprox. ' + esc(shortDate(i.ret)) : ', sin fecha de regreso') + '</small></div><span class="pill out">Afuera</span></div>';
    }).join('') : '<p class="muted">Sin bajas informadas.</p>';
  }

  function ago(iso) {
    var m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    if (m < 60) return 'hace ' + Math.max(1, m) + ' min';
    var h = Math.round(m / 60);
    if (h < 24) return 'hace ' + h + ' h';
    var d = Math.round(h / 24);
    return 'hace ' + d + (d === 1 ? ' día' : ' días');
  }
  var EXT = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#A89A8F" stroke-width="2"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  function renderNews() {
    var n = state.news;
    if (!n) return;
    var items = n.items || [];
    var tags = ['Todas'];
    items.forEach(function (i) { if (tags.indexOf(i.tag) < 0) tags.push(i.tag); });
    $('newsTags').innerHTML = tags.length > 2 ? tags.map(function (t) {
      return '<button type="button" data-ntag="' + esc(t) + '" aria-pressed="' + (state.newsTag === t) + '">' + esc(t) + '</button>';
    }).join('') : '';
    var list = items.filter(function (i) { return state.newsTag === 'Todas' || i.tag === state.newsTag; });
    $('newsList').innerHTML = list.length ? list.map(function (i) {
      return '<a class="news-item" href="' + esc(i.url) + '" target="_blank" rel="noopener"><span class="ntag">' + esc(i.tag) + '</span>' +
        '<span><b>' + esc(i.title) + '</b><small>' + esc(i.source || 'Fuente') + ', ' + esc(ago(i.date)) + '</small></span>' + EXT + '</a>';
    }).join('') : '<div class="empty">Las noticias se están cargando. Volvé en unos minutos.</div>';
    $('newsMini').innerHTML = items.length ? items.slice(0, 5).map(function (i) {
      return '<a class="mini-news" href="' + esc(i.url) + '" target="_blank" rel="noopener"><b>' + esc(i.title) + '</b><small>' + esc(i.source || 'Fuente') + ', ' + esc(ago(i.date)) + '</small></a>';
    }).join('') : '<p class="muted small">Muy pronto, los titulares del día.</p>';
  }

  // ---------- ficha del partido ----------
  var detail = { key: null, eid: null, data: null, error: false, team: 0, timer: null };

  var BOX_COLS = [
    ['MIN', 'MIN', ['minutes']], ['PTS', 'PTS', ['points']], ['REB', 'REB', ['rebounds']], ['AST', 'AST', ['assists']],
    ['STL', 'ROB', ['steals']], ['TO', 'PÉR', ['turnovers']], ['BLK', 'TAP', ['blocks']], ['+/-', '+/-', ['plusMinus']],
    ['FG', 'TC', ['fieldGoalsMade-fieldGoalsAttempted']], ['3PT', 'T3', ['threePointFieldGoalsMade-threePointFieldGoalsAttempted']],
    ['FT', 'TL', ['freeThrowsMade-freeThrowsAttempted']], ['OREB', 'RO', ['offensiveRebounds']], ['DREB', 'RD', ['defensiveRebounds']], ['PF', 'FP', ['fouls']]
  ];
  var COL_TITLE = { MIN: 'Minutos', PTS: 'Puntos', REB: 'Rebotes', AST: 'Asistencias', ROB: 'Robos', 'PÉR': 'Pérdidas', TAP: 'Tapones', '+/-': 'Más/menos',
    TC: 'Tiros de campo', T3: 'Triples', TL: 'Tiros libres', RO: 'Rebotes ofensivos', RD: 'Rebotes defensivos', FP: 'Faltas personales' };
  var TEAM_STATS = [
    ['fieldGoalPct', '% Tiros de campo', true], ['threePointFieldGoalPct', '% Triples', true], ['freeThrowPct', '% Tiros libres', true],
    ['totalRebounds', 'Rebotes', true], ['offensiveRebounds', 'Rebotes ofensivos', true], ['assists', 'Asistencias', true],
    ['steals', 'Robos', true], ['blocks', 'Tapones', true], ['turnovers', 'Pérdidas', false], ['fastBreakPoints', 'Puntos de contraataque', true],
    ['pointsInPaint', 'Puntos en la pintura', true], ['turnoverPoints', 'Puntos tras pérdidas', true], ['largestLead', 'Mayor ventaja', true]
  ];

  function parseBox(j) {
    var teams = ((j.boxscore || {}).players || []).map(function (p) {
      var s = (p.statistics || [])[0] || {};
      var labels = (s.labels || s.names || []).map(function (x) { return String(x).toUpperCase(); });
      var keys = s.keys || [];
      var idx = BOX_COLS.map(function (c) {
        var i = labels.indexOf(c[0]);
        if (i < 0) c[2].forEach(function (k) { if (i < 0) i = keys.indexOf(k); });
        return i;
      });
      var t = p.team || {};
      var players = (s.athletes || []).map(function (a) {
        var ath = a.athlete || {};
        var stats = a.stats || [];
        return {
          name: ath.shortName || ath.displayName || '',
          full: ath.displayName || '',
          pos: (ath.position || {}).abbreviation || '',
          num: ath.jersey || '',
          starter: !!a.starter,
          dnp: !!a.didNotPlay || !stats.length,
          reason: a.reason || '',
          v: idx.map(function (i) { return i >= 0 && stats[i] != null ? String(stats[i]) : ''; })
        };
      });
      var totals = idx.map(function (i) { return i >= 0 && (s.totals || [])[i] != null ? String(s.totals[i]) : ''; });
      return { team: { abbr: t.abbreviation || '', name: t.shortDisplayName || t.displayName || '', color: t.color }, players: players, totals: totals };
    });
    return teams;
  }

  function loadDetail() {
    var key = detail.key, eid = detail.eid;
    if (!key || ESPN_KEYS.indexOf(key) < 0) return;
    getJSON(ESPN + LEAGUES[key].path + '/summary?event=' + encodeURIComponent(eid)).then(function (j) {
      if (detail.eid !== eid) return;
      detail.data = j; detail.error = false;
      renderDetail();
      clearTimeout(detail.timer);
      var st = ((((j.header || {}).competitions || [])[0] || {}).status || {}).type || {};
      if (st.state === 'in') detail.timer = setTimeout(function () { if (!document.hidden) loadDetail(); else detail.timer = setTimeout(loadDetail, 30000); }, 30000);
    }).catch(function () {
      if (detail.eid !== eid) return;
      detail.error = true; renderDetail();
    });
  }

  function num(v) { var n = parseFloat(String(v).replace('+', '')); return isNaN(n) ? -Infinity : n; }

  function renderDetail() {
    var el = $('gameView');
    var L = LEAGUES[detail.key] || {};
    var back = '<button class="back-btn" type="button" data-back="1"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m15 6-6 6 6 6"/></svg>Volver a los partidos</button>';
    if (detail.error) { el.innerHTML = back + '<div class="card empty">No pudimos cargar la ficha de este partido. Probá de nuevo en un rato.</div>'; return; }
    var j = detail.data;
    if (!j) { el.innerHTML = back + '<div class="card empty">Cargando la ficha…</div>'; return; }

    var comp = ((j.header || {}).competitions || [])[0] || {};
    var cs = comp.competitors || [];
    var home = cs.filter(function (c) { return c.homeAway === 'home'; })[0] || cs[0] || {};
    var away = cs.filter(function (c) { return c.homeAway === 'away'; })[0] || cs[1] || {};
    var g = normEvent({ id: detail.eid, date: comp.date, competitions: [{ competitors: [home, away], status: comp.status, venue: (j.gameInfo || {}).venue }] }, detail.key);
    var stState = g.state;

    // Marcador
    function side(t, c, cls) {
      var cc = crestColors(t.color);
      return '<div class="dteam ' + cls + '"><span class="crest" style="background:' + cc.bg + ';color:' + cc.fg + '">' + esc(t.abbr) + '</span>' +
        '<div><div class="hname">' + esc(t.name) + '</div><div class="hsub">' + (t.home ? 'Local' : 'Visitante') + (t.record ? ', ' + esc(t.record) : '') + '</div></div></div>';
    }
    var recOf = function (c) { var r = (c.record || [])[0]; return r ? (r.summary || r.displayValue || '') : ''; };
    g.home.record = g.home.record || recOf(home); g.away.record = g.away.record || recOf(away);
    var score = stState === 'pre' ? esc(g.label) : esc(g.home.score) + ' - ' + esc(g.away.score);
    var html = back + '<section class="hero detail-hero">' +
      '<div class="hero-top"><span class="kicker">' + (stState === 'in' ? 'En vivo' : stState === 'post' ? 'Finalizado' : 'Previa') + '</span><span class="muted small">' + esc(L.name) + (g.venue ? ', ' + esc(g.venue) : '') + '</span></div>' +
      '<div class="hero-mid">' + side(g.home, home, 'home') +
      '<div class="hcenter"><div class="hscore' + (stState === 'in' ? ' live' : '') + '">' + score + '</div><div class="hstat">' + (stState === 'pre' ? esc(shortDate(comp.date)) : esc(g.label)) + '</div></div>' +
      side(g.away, away, 'away') + '</div>';

    // Resultado por período
    var lh = home.linescores || [], la = away.linescores || [];
    if (lh.length) {
      var n = Math.max(lh.length, la.length);
      var heads = '';
      for (var i = 0; i < n; i++) heads += '<th scope="col">' + (i < L.reg ? (i + 1) + L.period : 'TS' + (n - L.reg > 1 ? (i - L.reg + 1) : '')) + '</th>';
      var row = function (t, ls) {
        var cells = '';
        for (var k = 0; k < n; k++) cells += '<td>' + esc((ls[k] || {}).displayValue != null ? ls[k].displayValue : (ls[k] || {}).value != null ? ls[k].value : '') + '</td>';
        return '<tr><th scope="row" class="l">' + esc(t.abbr) + '</th>' + cells + '<td class="tot">' + esc(t.score) + '</td></tr>';
      };
      html += '<div class="scroll"><table class="t lines-t"><thead><tr><th scope="col" class="l">Equipo</th>' + heads + '<th scope="col">Total</th></tr></thead><tbody>' + row(g.home, lh) + row(g.away, la) + '</tbody></table></div>';
    }
    html += '</section>';

    var box = parseBox(j);
    var hasBox = box.some(function (b) { return b.players.some(function (p) { return !p.dnp; }); });

    // Destacados
    if (hasBox) {
      var cats = [['PTS', 1, 'Máximo goleador', 'pts'], ['REB', 2, 'Más rebotes', 'reb'], ['AST', 3, 'Más asistencias', 'ast'], ['ROB', 4, 'Más robos', 'rob'], ['TAP', 6, 'Más tapones', 'tap']];
      html += '<div class="card pad"><div class="card-head"><h2>Destacados del partido</h2></div><div class="leaders">' + cats.map(function (c) {
        var best = null;
        box.forEach(function (b) { b.players.forEach(function (p) { if (!p.dnp && (!best || num(p.v[c[1]]) > num(best.p.v[c[1]]))) best = { p: p, t: b.team }; }); });
        if (!best || num(best.p.v[c[1]]) <= 0) return '';
        var cc = crestColors(best.t.color);
        return '<div class="leader"><span class="lcat">' + c[2] + '</span><span class="lval">' + esc(best.p.v[c[1]]) + '<small>' + c[3] + '</small></span>' +
          '<span class="lwho"><span class="crest" style="background:' + cc.bg + ';color:' + cc.fg + '">' + esc(best.t.abbr) + '</span>' + esc(best.p.full || best.p.name) + '</span></div>';
      }).join('') + '</div></div>';
    } else if ((j.leaders || []).length) {
      // Previa: promedios de la temporada de cada equipo
      var NAMES = { pointsPerGame: 'Puntos por partido', reboundsPerGame: 'Rebotes por partido', assistsPerGame: 'Asistencias por partido', points: 'Puntos', rebounds: 'Rebotes', assists: 'Asistencias' };
      html += '<div class="card pad"><div class="card-head"><h2>Figuras de la temporada</h2></div><div class="pre-leaders">' + j.leaders.map(function (tl) {
        var t = tl.team || {};
        var cc = crestColors(t.color);
        return '<div><div class="inj-title"><span class="crest" style="background:' + cc.bg + ';color:' + cc.fg + '">' + esc(t.abbreviation || '') + '</span> ' + esc(t.displayName || '') + '</div>' +
          (tl.leaders || []).slice(0, 3).map(function (cat) {
            var l = (cat.leaders || [])[0];
            if (!l) return '';
            return '<div class="inj"><div class="inj-txt"><span>' + esc(NAMES[cat.name] || cat.displayName || '') + '</span><br><b>' + esc((l.athlete || {}).displayName || '') + '</b></div><span class="lval sm">' + esc(l.displayValue || '') + '</span></div>';
          }).join('') + '</div>';
      }).join('') + '</div></div>';
    }

    // Estadísticas por equipo
    var tstats = ((j.boxscore || {}).teams || []);
    if (hasBox && tstats.length === 2) {
      var get = function (t, name) { var s = (t.statistics || []).filter(function (x) { return x.name === name; })[0]; return s ? s.displayValue : null; };
      var tA = tstats.filter(function (t) { return t.homeAway === 'home'; })[0] || tstats[1];
      var tB = tstats.filter(function (t) { return t.homeAway === 'away'; })[0] || tstats[0];
      var rows = TEAM_STATS.map(function (s) {
        var a = get(tA, s[0]), b = get(tB, s[0]);
        if (a == null || b == null) return '';
        var na = num(a), nb = num(b), tot = Math.max(1, Math.abs(na) + Math.abs(nb));
        var wa = Math.round(Math.abs(na) / tot * 100);
        var aBetter = s[2] ? na > nb : na < nb, bBetter = s[2] ? nb > na : nb < na;
        return '<div class="cmp"><span class="cv' + (aBetter ? ' best' : '') + '">' + esc(a) + '</span><span class="cl">' + s[1] + '</span><span class="cv r' + (bBetter ? ' best' : '') + '">' + esc(b) + '</span>' +
          '<span class="bar"><span style="width:' + wa + '%"></span></span></div>';
      }).join('');
      if (rows) html += '<div class="card pad"><div class="card-head"><h2>Comparación</h2><span class="muted small cmp-teams">' + esc(g.home.abbr) + ', ' + esc(g.away.abbr) + '</span></div>' + rows + '</div>';
    }

    // Planilla de jugadores
    if (hasBox) {
      var ti = Math.min(detail.team, box.length - 1);
      var b = box[ti];
      var cols = BOX_COLS.map(function (c) { return c[1]; });
      var plRow = function (p) {
        if (p.dnp) return '<tr class="dnp"><th scope="row" class="l pl"><span class="pn">' + esc(p.name) + '</span><span class="pp">' + esc(p.pos) + '</span></th><td colspan="' + cols.length + '" class="l">No jugó' + (p.reason ? ', ' + esc(p.reason.toLowerCase()) : '') + '</td></tr>';
        return '<tr' + (p.starter ? ' class="starter"' : '') + '><th scope="row" class="l pl"><span class="pn">' + esc(p.name) + '</span><span class="pp">' + esc(p.pos) + (p.starter ? ', titular' : '') + '</span></th>' +
          p.v.map(function (v, k) { return '<td' + (k === 1 ? ' class="pts"' : '') + '>' + esc(v) + '</td>'; }).join('') + '</tr>';
      };
      var played = b.players.filter(function (p) { return !p.dnp; }), dnp = b.players.filter(function (p) { return p.dnp; });
      played.sort(function (x, y) { return (y.starter - x.starter); });
      html += '<div class="card pad"><div class="card-head"><h2>Planilla</h2></div>' +
        '<div class="tabs" role="group" aria-label="Equipo">' + box.map(function (bx, k) {
          return '<button type="button" data-dteam="' + k + '" aria-pressed="' + (k === ti) + '">' + esc(bx.team.name) + '</button>';
        }).join('') + '</div>' +
        '<div class="scroll"><table class="t box-t"><thead><tr><th scope="col" class="l pl">Jugador</th>' +
        cols.map(function (c) { return '<th scope="col" title="' + esc(COL_TITLE[c] || c) + '">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        played.map(plRow).join('') + dnp.map(plRow).join('') + '</tbody>' +
        (b.totals.some(Boolean) ? '<tfoot><tr><th scope="row" class="l pl">Total</th>' + b.totals.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr></tfoot>' : '') +
        '</table></div>' +
        '<p class="muted small glossary">TC: tiros de campo. T3: triples. TL: tiros libres. RO y RD: rebotes ofensivos y defensivos. FP: faltas personales. ROB: robos. PÉR: pérdidas. TAP: tapones.</p></div>';
    } else if (stState === 'pre') {
      html += '<div class="card empty">La planilla con las estadísticas de cada jugador aparece cuando empieza el partido.</div>';
    }

    // Bajas
    var inj = injuriesFor({ key: detail.key, home: { full: (home.team || {}).displayName, abbr: g.home.abbr, color: g.home.color }, away: { full: (away.team || {}).displayName, abbr: g.away.abbr, color: g.away.color } });
    if (inj.length) html += '<div class="card pad"><div class="card-head"><h2>Bajas</h2></div>' + inj.map(injRowHTML).join('') + '<div class="src">Fuente: partes de lesiones publicados por ESPN</div></div>';

    html += '<p class="note">Datos: ESPN' + (stState === 'in' ? '. Se actualiza cada 30 segundos.' : '.') + '</p>';
    el.innerHTML = html;
  }

  function route() {
    var m = /^#partido\/([a-z]+)\/([^/]+)$/.exec(location.hash);
    if (m && ESPN_KEYS.indexOf(m[1]) >= 0) {
      if (detail.eid !== decodeURIComponent(m[2]) || detail.key !== m[1]) {
        detail = { key: m[1], eid: decodeURIComponent(m[2]), data: null, error: false, team: 0, timer: null };
        loadDetail();
      }
      state.view = 'game';
      renderDetail();
    } else {
      clearTimeout(detail.timer);
      detail.eid = null;
      if (state.view === 'game') state.view = 'scores';
    }
    renderView();
    window.scrollTo(0, 0);
  }

  function renderView() {
    $('gameView').hidden = state.view !== 'game';
    $('scoresView').hidden = state.view !== 'scores';
    $('newsView').hidden = state.view !== 'news';
    Array.prototype.forEach.call(document.querySelectorAll('#views button'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.view === state.view));
    });
  }

  function renderAll() {
    renderView();
    renderNews();
    renderChips();
    renderSide();
    renderDays();
    renderHero();
    renderGames();
    renderStandings();
    renderOuts();
    $('liveTxt').textContent = 'En vivo: ' + countLive();
    $('liveBtn').classList.toggle('on', countLive() > 0);
  }

  // ---------- eventos ----------
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.back) { if (history.length > 1 && document.referrer.indexOf(location.host) >= 0) history.back(); else location.hash = ''; return; }
    if (b.dataset.dteam != null) { detail.team = +b.dataset.dteam; renderDetail(); return; }
    if (b.dataset.view) { if (/^#partido/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); state.view = b.dataset.view; renderView(); window.scrollTo(0, 0); return; }
    if (b.dataset.ntag) { state.newsTag = b.dataset.ntag; renderNews(); return; }
    if (b.dataset.st) {
      state.stLeague = b.dataset.st; state.conf = 0; renderStandings();
      if (!LEAGUES[state.stLeague].adc && !state.standings[state.stLeague]) loadStandings(state.stLeague).then(renderStandings);
      return;
    }
    if (b.dataset.league) {
      if (/^#partido/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
      state.league = b.dataset.league; state.view = 'scores'; renderAll(); return;
    }
    if (b.dataset.offset != null) {
      state.offset = +b.dataset.offset; state.filter = 'all'; state.games = {}; state.open = {};
      renderAll(); loadDay(); return;
    }
    if (b.dataset.filter) { state.filter = b.dataset.filter; renderAll(); return; }
    if (b.dataset.inj) { state.open[b.dataset.inj] = !state.open[b.dataset.inj]; renderGames(); return; }
    if (b.dataset.more) { state.showAll[b.dataset.more] = true; renderGames(); return; }
    if (b.dataset.conf != null) { state.conf = +b.dataset.conf; renderStandings(); return; }
    if (b.id === 'liveBtn') {
      var reload = state.offset !== 0;
      state.offset = 0; state.filter = 'live'; state.league = 'all';
      if (reload) { state.games = {}; renderAll(); loadDay(); } else renderAll();
    }
  });
  $('q').addEventListener('input', function (e) { state.q = e.target.value.trim(); renderHero(); renderGames(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && state.offset === 0) loadDay(); });

  window.addEventListener('hashchange', route);

  // ---------- inicio ----------
  renderAll();
  route();
  loadDay();
  Promise.all([loadInjuries(), loadStandings('nba'), loadNews()]).then(renderAll);
  setInterval(function () {
    loadInjuries().then(function () { renderHero(); renderGames(); renderOuts(); });
    loadNews().then(renderNews);
  }, 600000);
})();
