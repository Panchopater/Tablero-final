/* Tablero Final: resultados de básquet en vivo.
   Datos de NBA y NCAA: API pública de ESPN (site.api.espn.com). */
(function () {
  'use strict';

  // ---------- horario: el del dispositivo, o el del país que elija la persona ----------
  // Cada línea: región, y país=zona horaria. Los países con varias horas van con la ciudad o la región.
  var ZONES = [
    ['Sudamérica', 'Argentina=America/Argentina/Buenos_Aires|Bolivia=America/La_Paz|Brasil (Brasilia)=America/Sao_Paulo|Brasil (Manaos)=America/Manaus|Chile=America/Santiago|Chile (Magallanes)=America/Punta_Arenas|Colombia=America/Bogota|Ecuador=America/Guayaquil|Guyana=America/Guyana|Paraguay=America/Asuncion|Perú=America/Lima|Surinam=America/Paramaribo|Uruguay=America/Montevideo|Venezuela=America/Caracas'],
    ['Norteamérica', 'Canadá (Toronto)=America/Toronto|Canadá (Vancouver)=America/Vancouver|Estados Unidos (Este)=America/New_York|Estados Unidos (Centro)=America/Chicago|Estados Unidos (Montaña)=America/Denver|Estados Unidos (Pacífico)=America/Los_Angeles|Estados Unidos (Arizona)=America/Phoenix|México (Centro)=America/Mexico_City|México (Cancún)=America/Cancun|México (Sonora)=America/Hermosillo|México (Tijuana)=America/Tijuana'],
    ['Centroamérica y Caribe', 'Costa Rica=America/Costa_Rica|Cuba=America/Havana|El Salvador=America/El_Salvador|Guatemala=America/Guatemala|Haití=America/Port-au-Prince|Honduras=America/Tegucigalpa|Jamaica=America/Jamaica|Nicaragua=America/Managua|Panamá=America/Panama|Puerto Rico=America/Puerto_Rico|República Dominicana=America/Santo_Domingo|Trinidad y Tobago=America/Port_of_Spain'],
    ['Europa', 'Alemania=Europe/Berlin|Andorra=Europe/Andorra|Austria=Europe/Vienna|Bélgica=Europe/Brussels|Bosnia y Herzegovina=Europe/Sarajevo|Bulgaria=Europe/Sofia|Croacia=Europe/Zagreb|Dinamarca=Europe/Copenhagen|Eslovaquia=Europe/Bratislava|Eslovenia=Europe/Ljubljana|España=Europe/Madrid|España (Canarias)=Atlantic/Canary|Estonia=Europe/Tallinn|Finlandia=Europe/Helsinki|Francia=Europe/Paris|Grecia=Europe/Athens|Hungría=Europe/Budapest|Irlanda=Europe/Dublin|Islandia=Atlantic/Reykjavik|Italia=Europe/Rome|Letonia=Europe/Riga|Lituania=Europe/Vilnius|Montenegro=Europe/Podgorica|Noruega=Europe/Oslo|Países Bajos=Europe/Amsterdam|Polonia=Europe/Warsaw|Portugal=Europe/Lisbon|Reino Unido=Europe/London|República Checa=Europe/Prague|Rumania=Europe/Bucharest|Rusia (Moscú)=Europe/Moscow|Serbia=Europe/Belgrade|Suecia=Europe/Stockholm|Suiza=Europe/Zurich|Turquía=Europe/Istanbul|Ucrania=Europe/Kyiv'],
    ['Asia', 'Arabia Saudita=Asia/Riyadh|China=Asia/Shanghai|Corea del Sur=Asia/Seoul|Emiratos Árabes Unidos=Asia/Dubai|Filipinas=Asia/Manila|India=Asia/Kolkata|Indonesia (Yakarta)=Asia/Jakarta|Israel=Asia/Jerusalem|Japón=Asia/Tokyo|Jordania=Asia/Amman|Líbano=Asia/Beirut|Qatar=Asia/Qatar|Singapur=Asia/Singapore|Tailandia=Asia/Bangkok|Taiwán=Asia/Taipei|Vietnam=Asia/Ho_Chi_Minh'],
    ['África', 'Angola=Africa/Luanda|Cabo Verde=Atlantic/Cape_Verde|Egipto=Africa/Cairo|Guinea Ecuatorial=Africa/Malabo|Marruecos=Africa/Casablanca|Nigeria=Africa/Lagos|Senegal=Africa/Dakar|Sudáfrica=Africa/Johannesburg|Túnez=Africa/Tunis'],
    ['Oceanía', 'Australia (Perth)=Australia/Perth|Australia (Sídney)=Australia/Sydney|Nueva Zelanda=Pacific/Auckland']
  ];
  var TZ_AR = 'America/Argentina/Buenos_Aires';
  function zoneOk(z) { try { new Intl.DateTimeFormat('en', { timeZone: z }); return !!z; } catch (e) { return false; } }
  // Las provincias argentinas y el nombre viejo de la zona son la misma hora.
  function sameZone(z) { return /^America\/(Argentina\/|Buenos_Aires$|Cordoba$|Rosario$|Mendoza$|Jujuy$|Catamarca$)/.test(z) ? TZ_AR : z === 'Europe/Kiev' ? 'Europe/Kyiv' : z === 'Asia/Calcutta' ? 'Asia/Kolkata' : z === 'Asia/Saigon' ? 'Asia/Ho_Chi_Minh' : z; }
  var TZ_DEV = TZ_AR, TZ_PICK = '';
  try { TZ_DEV = sameZone(Intl.DateTimeFormat().resolvedOptions().timeZone || TZ_AR); } catch (e) {}
  if (!zoneOk(TZ_DEV)) TZ_DEV = TZ_AR;
  try { TZ_PICK = localStorage.getItem('tf-horario') || ''; } catch (e) {}
  if (TZ_PICK && !zoneOk(TZ_PICK)) TZ_PICK = '';
  var TZ = TZ_PICK || TZ_DEV;
  function zoneGroup(z) { for (var i = 0; i < ZONES.length; i++) if ((ZONES[i][1] + '|').indexOf('=' + z + '|') >= 0) return ZONES[i][0]; return /^Europe\//.test(z) ? 'Europa' : /^America\//.test(z) ? 'Norteamérica' : ''; }
  function zoneName(z) {
    for (var i = 0; i < ZONES.length; i++) { var l = ZONES[i][1].split('|'); for (var j = 0; j < l.length; j++) { var p = l[j].split('='); if (p[1] === z) return p[0]; } }
    return String(z).split('/').pop().replace(/_/g, ' ');
  }
  var ESPN = 'https://site.api.espn.com/apis/site/v2/sports/basketball/';
  var ESPN_STANDINGS = 'https://site.api.espn.com/apis/v2/sports/basketball/nba/standings';

  // Ligas. "live": tiene fuente conectada. El resto se muestra como próximamente.
  // reg: períodos reglamentarios (para marcar suplementario). period: letra del período.
  var LEAGUES = {
    nba:    { name: 'NBA', abbr: 'NBA', sub: 'Estados Unidos', live: true, path: 'nba', period: 'C', reg: 4 },
    gl:     { name: 'NBA G League', abbr: 'GL', sub: 'Estados Unidos, liga de desarrollo', live: true, path: 'nba-development', period: 'C', reg: 4 },
    ncaa:   { name: 'NCAA', abbr: 'NC', sub: 'Estados Unidos, universitario', live: true, path: 'mens-college-basketball', period: 'T', reg: 2, extra: '&groups=50&limit=300' },
    wnba:   { name: 'WNBA', abbr: 'W', sub: 'Estados Unidos, femenino', live: true, path: 'wnba', period: 'C', reg: 4 },
    ncaaw:  { name: 'NCAA femenina', abbr: 'NCW', sub: 'Estados Unidos, universitario femenino', live: true, path: 'womens-college-basketball', period: 'C', reg: 4, extra: '&groups=50&limit=300' },
    ln:     { name: 'Liga Nacional', abbr: 'LN', sub: 'Argentina, 1ª división', adc: true, period: 'C', reg: 4 },
    la:     { name: 'Liga Argentina', abbr: 'LA', sub: 'Argentina, 2ª división', adc: true, period: 'C', reg: 4 },
    fed:    { name: 'Liga Federal', abbr: 'LF', sub: 'Argentina, 3ª división', off: '2027',
              note: 'La Liga Federal se juega durante el año calendario: la edición 2026 ya terminó y la 2027 todavía no arrancó. Cuando empiece, acá vas a ver sus partidos, resultados y tablas.' },
    ldd:    { name: 'Liga de Desarrollo', abbr: 'LDD', sub: 'Argentina, sub 21', adc: true, period: 'C', reg: 4 },
    lfa:    { name: 'Liga Femenina', abbr: 'LFB', sub: 'Argentina, femenino', adc: true, period: 'C', reg: 4 },
    bcl:    { name: 'BCL Américas', abbr: 'BCL', sub: 'FIBA Américas' },
    lsb:    { name: 'Liga Sudamericana', abbr: 'LSB', sub: 'FIBA Américas' },
    lub:    { name: 'Liga Uruguaya', abbr: 'LUB', sub: 'Uruguay', adc: true, ext: true, box: true, src: 'Federación Uruguaya de Basketball' },
    chi:    { name: 'Liga Nacional de Chile', abbr: 'CHI', sub: 'Chile' },
    nbb:    { name: 'NBB', abbr: 'NBB', sub: 'Brasil' },
    mex:    { name: 'LNBP', abbr: 'MEX', sub: 'México', adc: true, ext: true, dif: true, src: 'lnbp.mx' },
    bsn:    { name: 'BSN', abbr: 'BSN', sub: 'Puerto Rico' },
    eur:    { name: 'Euroliga', abbr: 'EL', sub: 'Europa', adc: true, ext: true, box: true, dif: true, src: 'Euroleague Basketball', el: 'E2026', period: 'C', reg: 4 },
    ecup:   { name: 'EuroCup', abbr: 'EC', sub: 'Europa', adc: true, ext: true, box: true, dif: true, src: 'Euroleague Basketball', el: 'U2026', period: 'C', reg: 4 },
    bcle:   { name: 'Champions League', abbr: 'BCL', sub: 'FIBA Europa' },
    acb:    { name: 'Liga ACB', abbr: 'ACB', sub: 'España', adc: true, ext: true, box: true, dif: true, src: 'acb.com' },
    ita:    { name: 'Lega Serie A', abbr: 'ITA', sub: 'Italia', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    tur:    { name: 'Liga de Turquía', abbr: 'TUR', sub: 'Turquía', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    gre:    { name: 'Liga de Grecia', abbr: 'GRE', sub: 'Grecia', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    fra:    { name: 'Liga de Francia', abbr: 'FRA', sub: 'Francia', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    ger:    { name: 'Liga de Alemania', abbr: 'GER', sub: 'Alemania', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    aba:    { name: 'Liga ABA', abbr: 'ABA', sub: 'Adriática', adc: true, ext: true, src: 'aba-liga.com' },
    ltu:    { name: 'Liga de Lituania', abbr: 'LTU', sub: 'Lituania', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    isr:    { name: 'Liga de Israel', abbr: 'ISR', sub: 'Israel', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    pol:    { name: 'Liga de Polonia', abbr: 'POL', sub: 'Polonia', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    elw:    { name: 'Euroliga femenina', abbr: 'ELW', sub: 'Europa, femenino' },
    lfe:    { name: 'Liga Femenina Endesa', abbr: 'LFE', sub: 'España, femenino', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    cba:    { name: 'CBA', abbr: 'CBA', sub: 'China', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    nbl:    { name: 'NBL', abbr: 'NBL', sub: 'Australia', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    jpn:    { name: 'B.League', abbr: 'JPN', sub: 'Japón', adc: true, ext: true, dif: true, db: true, src: 'TheSportsDB' },
    fiba:   { name: 'Selecciones FIBA', abbr: 'FIBA', sub: 'Eliminatorias y torneos' }
  };
  var REGIONS = [
    ['Principales', ['nba', 'ln', 'la']],
    ['Más de Argentina', ['lfa', 'ldd', 'fed']],
    ['Norteamérica y Caribe', ['gl', 'ncaa', 'mex', 'bsn']],
    ['Sudamérica', ['bcl', 'lsb', 'lub', 'chi', 'nbb']],
    ['Europa', ['eur', 'ecup', 'bcle', 'acb', 'ita', 'tur', 'gre', 'fra', 'ger', 'aba', 'ltu', 'isr', 'pol']],
    ['Asia y Oceanía', ['cba', 'nbl', 'jpn']],
    ['Femenino', ['wnba', 'ncaaw', 'elw', 'lfe']],
    ['Selecciones', ['fiba']]
  ];
  var ESPN_KEYS = ['nba', 'gl', 'ncaa', 'wnba', 'ncaaw'];
  var ADC_KEYS = ['ln', 'la', 'lfa', 'ldd'];
  var EL_KEYS = ['eur', 'ecup'];
  // Usan el mismo formato que las argentinas ("adc") con otra fuente ("ext").
  var EXT_KEYS = Object.keys(LEAGUES).filter(function (k) { return LEAGUES[k].ext; });
  ADC_KEYS.concat(EXT_KEYS).forEach(function (k) { LEAGUES[k].live = true; });
  // Orden de las ligas según el país del horario: siempre la NBA, después las de ese país y después las de su región.
  var US = ['ncaa', 'wnba', 'gl', 'ncaaw'], EU = ['eur', 'acb', 'ecup', 'ita', 'tur', 'gre', 'fra', 'ger', 'aba', 'ltu', 'isr', 'pol'], AR = ['ln', 'la', 'lfa', 'ldd'];
  var HOME = {
    'Argentina': AR.concat('fed'), 'Uruguay': ['lub'], 'Brasil': ['nbb'], 'Chile': ['chi'], 'México': ['mex'], 'Puerto Rico': ['bsn'], 'Estados Unidos': US, 'Canadá': US,
    'España': ['acb', 'eur', 'ecup', 'lfe'], 'Andorra': ['acb', 'eur'], 'Italia': ['ita'], 'Turquía': ['tur'], 'Grecia': ['gre'], 'Francia': ['fra'], 'Alemania': ['ger'], 'Lituania': ['ltu'], 'Polonia': ['pol'], 'Israel': ['isr'],
    'Serbia': ['aba'], 'Croacia': ['aba'], 'Eslovenia': ['aba'], 'Montenegro': ['aba'], 'Bosnia y Herzegovina': ['aba'], 'Emiratos Árabes Unidos': ['eur', 'aba'], 'China': ['cba'], 'Japón': ['jpn'], 'Australia': ['nbl'], 'Nueva Zelanda': ['nbl']
  };
  var COUNTRY = zoneName(TZ).replace(/ \(.*/, ''), ZONE = zoneGroup(TZ);
  var I18 = window.I18N || { lang: 'es', names: { es: 'Español' }, picked: '', auto: 'es', start: function () {}, t: function (x) { return x; }, choose: function () {} };
  I18.start(COUNTRY);
  function placeName(n) { var m = /^(.*?) \((.*)\)$/.exec(n); return m ? I18.t(m[1]) + ' (' + I18.t(m[2]) + ')' : I18.t(n); }
  function uniq(l) { return l.filter(function (k, i) { return LEAGUES[k] && l.indexOf(k) === i; }); }
  var ORDER = uniq(['nba'].concat(HOME[COUNTRY] || [],
    ZONE === 'Europa' ? EU.concat('lfe', US, AR, ['lub', 'mex'])
      : ZONE === 'Norteamérica' ? ['eur', 'acb', 'mex'].concat(US, AR, ['lub'], EU)
      : COUNTRY === 'Argentina' ? ['eur', 'acb', 'lub', 'ecup'].concat(US, ['mex'], EU)
      : ZONE === 'Sudamérica' || ZONE === 'Centroamérica y Caribe' ? ['ln', 'la', 'eur', 'acb', 'lub', 'mex', 'ecup'].concat(US, AR, EU)
      : ['eur', 'acb', 'ncaa'].concat(EU, US, AR), Object.keys(LEAGUES)));
  var CHIP_ORDER = ORDER;
  var LIVE_KEYS = ORDER.filter(function (k) { return LEAGUES[k].live; });
  var STANDINGS_KEYS = LIVE_KEYS.filter(function (k) { return k !== 'ncaa' && k !== 'ncaaw'; });
  // El grupo "Principales" son las primeras del orden; en los demás no se repiten.
  (function () {
    var first = LIVE_KEYS.slice(0, COUNTRY === 'Argentina' ? 3 : 4);
    REGIONS[0][1] = first;
    REGIONS[1] = [first.indexOf('ln') < 0 ? 'Argentina' : 'Más de Argentina', ['ln', 'la'].concat(REGIONS[1][1])];
    REGIONS.slice(1).forEach(function (g) { g[1] = g[1].filter(function (k) { return first.indexOf(k) < 0; }).sort(function (x, y) { return ORDER.indexOf(x) - ORDER.indexOf(y); }); });
    if (ZONE === 'Europa') REGIONS.splice(1, 0, REGIONS.splice(4, 1)[0]);
  })();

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
    stLeague: 'nba',    // liga de la tabla
    arg: null,          // data/argentina.json
    conf: 0,            // grupo dentro de la tabla
    showAll: {},        // ligas con todos los partidos visibles
    q: '',
    games: {},          // key -> lista normalizada
    errors: {},
    injuries: null,     // nombre completo del equipo -> lista
    standings: {},      // key -> grupos, o [] si falló
    news: null,
    newsTag: 'Todas',
    depth: 0, ys: {},   // lugar en el historial y scroll de cada página
    ltab: 'res',        // página de la liga: res | tabla | prox | ult
    lconf: 0,
    lrange: {}          // partidos de varios días de las ligas de ESPN
  };
  var refreshTimer = null;
  var loadToken = 0;
  var paintTimer = null;

  // ---------- utilidades ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }

  var FMT_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  var FMT_TIME = new Intl.DateTimeFormat('es-AR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function zoneParts(date) {
    var p = FMT_DAY.formatToParts(date);
    var o = {};
    p.forEach(function (x) { o[x.type] = x.value; });
    return o;
  }
  function dayDate(offset) {
    var p = zoneParts(new Date());
    var d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day, 15));
    d.setUTCDate(d.getUTCDate() + offset);
    return d;
  }
  function ymd(d) {
    return d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
  }
  var WD = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  var MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  // "2026-12-14" -> "Lun 14 dic"
  function dayLabel(ds) {
    var p = ds.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 15));
    return WD[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MES[d.getUTCMonth()];
  }
  // Hasta dónde se puede ir: desde el arranque de la temporada (septiembre) hasta dos meses adelante.
  var MIN_OFF = -Math.round((dayDate(0) - Date.UTC(2026, 8, 1, 15)) / 864e5);
  var MAX_OFF = 60;
  var MO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var FMT_AMPM = /^(Estados Unidos|Canadá)/.test(zoneName(TZ)) ? new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }) : null;
  function hourIn(iso) { return +FMT_TIME.format(new Date(iso)).slice(0, 2) % 24; }
  function timeIn(iso) {
    return (FMT_AMPM || FMT_TIME).format(new Date(iso));
  }
  function shortDate(iso) {
    if (!iso) return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!m) return '';
    return (+m[3]) + ' ' + MO[+m[2] - 1] + (m[1] !== zoneParts(new Date()).year ? ' ' + m[1] : '');
  }
  // Porcentaje de victorias, igual para todas las ligas: 75,0
  function pctTxt(w, l) { return (w + l ? w / (w + l) * 100 : 0).toFixed(1).replace('.', ','); }
  // Para buscar sin que importen tildes ni mayúsculas.
  function plain(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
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

  var espnColor = {};      // id de equipo de ESPN -> color
  function scoreOf(v) { if (v && typeof v === 'object') v = v.value != null ? v.value : v.displayValue; return v != null && v !== '' ? +v : null; }
  function normTeam(c) {
    var t = c.team || {};
    var rec = (c.records || []).filter(function (r) { return r.type === 'total' || r.name === 'overall' || r.name === 'All Splits'; })[0] || (c.records || [])[0];
    if (t.id && t.color) espnColor[t.id] = t.color;
    return {
      id: t.id || c.id || '',
      name: t.shortDisplayName || t.name || t.displayName || '',
      full: t.displayName || '',
      abbr: (t.abbreviation || t.shortDisplayName || '').slice(0, 3).toUpperCase(),
      color: t.color || espnColor[t.id || c.id],
      score: scoreOf(c.score),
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
      label = comp.timeValid === false ? 'A conf.' : timeIn(ev.date);
      if (type.name === 'STATUS_POSTPONED') label = 'Postergado';
    }
    var venue = comp.venue || {};
    return {
      id: key + ev.id,
      eid: ev.id,
      key: key,
      date: ev.date,
      // Sin hora confirmada, ESPN pone la medianoche de Nueva York: vale solo el día.
      day: comp.timeValid === false ? new Date(Date.parse(ev.date) - 4 * 3600e3).toISOString().slice(0, 10) : undefined,
      timed: comp.timeValid !== false,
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
  // El sitio oficial escribe algunos nombres sin tilde o distinto según la liga.
  var NAMES = {
    'La Union Fsa': 'La Unión (Formosa)', 'La Union Fsa.': 'La Unión (Formosa)', 'Olimpico (LB)': 'Olímpico (LB)', 'Barrio Jardin (T)': 'Barrio Jardín (T)',
    'Hindu (C)': 'Hindú (C)', 'Jujuy Basquet': 'Jujuy Básquet', 'Pergamino Basquet': 'Pergamino Básquet', 'San Jose (MZA)': 'San José (MZA)', 'Union (SF)': 'Unión (SF)',
    'Union Bahia': 'Unión Bahía', 'Velez': 'Vélez', 'Pico Fc': 'Pico FC', 'Mitre (POSADAS)': 'Mitre (Posadas)', 'El Bigua (NQN)': 'El Biguá (NQN)'
  };
  function canon(n) { return NAMES[n] || n; }
  function canonGames(gs) { gs.forEach(function (x) { x.home = canon(x.home); x.away = canon(x.away); }); return gs; }
  function canonTables(ts) { ts.forEach(function (t) { t.rows.forEach(function (r) { r.team = canon(r.team); }); }); return ts; }
  // Siglas para los que se repiten, y colores de los clubes que conocemos.
  var CLUBS = {
    'Boca': ['BOC', '0B3A8F'], 'River': ['RIV', 'D0202E'], 'San Lorenzo': ['SLO', '1B3F8B'], 'Ferro': ['FER', '0B7A3B'], 'Platense': ['PLA', '5B3A29'],
    'Lanús': ['LAN', '7A1F3D'], 'Obras': ['OBR', '2B2B2B'], 'Instituto': ['INS', 'C8102E'], 'Atenas (C)': ['ATE', '0B7A3B'], 'Peñarol (MDP)': ['PEÑ', '1D4F9E'],
    'Vélez': ['VEL', '1D4F9E'], 'Gimnasia (LP)': ['GLP', '1B2F5E'], 'Gimnasia (CR)': ['GCR', '0B7A3B'], 'San Martín (C)': ['SMC', 'C8102E'],
    'Racing (CH)': ['RCH', '6CB4EE'], 'Racing (A)': ['RAC', '6CB4EE'], 'Unión (SF)': ['USF', 'C8102E'], 'Unión (MDP)': ['UMP'], 'Unión Florida': ['UFL'], 'Unión Bahía': ['UBA'],
    'La Unión (Formosa)': ['LUF'], 'La Unión (C)': ['LUC'], 'Regatas (C)': ['REG'], 'Regatas (SN)': ['RSN'], 'Independiente (O)': ['IOL'], 'Independiente (SDE)': ['ISE'],
    'Independiente (NQN)': ['INQ'], 'Barrio Parque': ['BPA'], 'Barrio Jardín (T)': ['BJA'], 'Villa Mitre (BB)': ['VMI'], 'Villa San Martín': ['VSM'], 'San Isidro': ['SIS']
  };
  function argTeam(name, score, other) {
    var h = 0; for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    var w = name.replace(/\(.*?\)/g, '').trim().split(/\s+/);
    var abbr = (w.length > 1 ? w[0][0] + w[1][0] + (w[2] ? w[2][0] : (w[1][1] || '')) : w[0].slice(0, 3)).toUpperCase();
    var club = CLUBS[name] || [];
    return { name: name, full: name, abbr: club[0] || abbr, color: club[1] || ARG_COLORS[h % ARG_COLORS.length].slice(1), score: score, record: '', home: false };
  }
  function cleanGroup(name) {
    return String(name || '').replace(/SERIE REGULAR · /i, '').replace(/^SERIE REGULAR$/i, 'Fase regular').replace(/ \| /g, ', ').replace(/ · /g, ', ')
      .toLowerCase().replace(/^\S/, function (m) { return m.toUpperCase(); }).replace(/(Grupo) ([a-z])$/i, function (m, g, l) { return g + ' ' + l.toUpperCase(); });
  }
  // Índice de la temporada de una liga argentina: resultados de cada equipo y su lugar en la tabla.
  var argIdx = {}, argRev = 0, argIdxRev = -1;
  function argIndex(key) {
    var lg = state.arg && state.arg.leagues && state.arg.leagues[key];
    if (!lg) return null;
    if (argIdxRev !== argRev) { argIdx = {}; argIdxRev = argRev; }
    if (argIdx[key]) return argIdx[key];
    var teams = {};
    function T(n) { return teams[n] || (teams[n] = []); }
    lg.games.forEach(function (x) {
      if (x.hs == null) return;
      T(x.home).push({ date: x.date, day: dayOf(x), time: x.time, opp: x.away, home: true, us: x.hs, them: x.as, win: x.hs > x.as });
      T(x.away).push({ date: x.date, day: dayOf(x), time: x.time, opp: x.home, home: false, us: x.as, them: x.hs, win: x.as > x.hs });
    });
    Object.keys(teams).forEach(function (n) { teams[n].sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; }); });
    var pos = {};
    (lg.tables || []).forEach(function (t) {
      t.rows.forEach(function (r, i) { if (!pos[r.team]) pos[r.team] = { pos: r.pos || i + 1, group: cleanGroup(t.name), of: t.rows.length, multi: (lg.tables || []).length > 1 }; });
    });
    return (argIdx[key] = { teams: teams, pos: pos, games: lg.games });
  }
  // Cómo viene un equipo hasta una fecha (sin contar ese día, salvo que inclusive sea true).
  function formOf(key, team, until, inclusive) {
    var ix = argIndex(key);
    var all = ix && ix.teams[team] || [];
    var res = all.filter(function (r) { return !until || r.date < until || (inclusive && r.date === until); });
    var f = tally(team, res);
    f.pos = ix && ix.pos[team] || null;
    return f;
  }
  function tally(team, res) {
    var f = { team: team, res: res, n: res.length, w: 0, l: 0, pf: 0, pa: 0, hw: 0, hl: 0, aw: 0, al: 0, streak: 0, swin: null };
    res.forEach(function (r) {
      if (r.win) f.w++; else f.l++;
      f.pf += r.us; f.pa += r.them;
      if (r.home) { if (r.win) f.hw++; else f.hl++; } else { if (r.win) f.aw++; else f.al++; }
    });
    for (var i = res.length - 1; i >= 0; i--) {
      if (f.swin === null) f.swin = res[i].win;
      if (res[i].win !== f.swin) break;
      f.streak++;
    }
    f.ppf = f.n ? f.pf / f.n : 0; f.ppa = f.n ? f.pa / f.n : 0;
    return f;
  }
  function argNorm(key, x) {
    var now = Date.now();
    var start = x.time ? Date.parse(x.date + 'T' + x.time + ':00-03:00') : null;
    var st, label, cls;
    var lv = live[key + '|' + x.date + '|' + x.home + '|' + x.away];
    if (lv && lv.status === 'vivo' && now < lv.until) {
      x = Object.assign({}, x, { hs: lv.hs, as: lv.as });
      st = 'in'; cls = 'live'; label = lv.label || (lv.periods && lv.periods.length ? (lv.periods.length <= 4 ? lv.periods.length + 'C' : 'Suplementario') : 'En juego');
    }
    else if (x.hs != null || (lv && lv.status === 'final')) {
      if (x.hs == null) x = Object.assign({}, x, { hs: lv.hs, as: lv.as });
      st = 'post'; cls = 'fin'; label = 'Final';
    }
    else if (start && now >= start && now < start + 3 * 3600000) { st = 'in'; cls = 'live'; label = 'En juego'; }
    else if (start && now >= start + 3 * 3600000) { st = 'pre'; cls = 'pre'; label = 'Sin resultado'; }
    else { st = 'pre'; cls = 'pre'; label = start ? timeIn(start) : 'A conf.'; }
    var home = argTeam(x.home, x.hs), away = argTeam(x.away, x.as);
    home.home = true;
    var today = ymdDash(dayDate(0));
    [home, away].forEach(function (t) {
      var f = formOf(key, t.name, x.date, x.hs != null);
      t.record = f.n ? f.w + '-' + f.l : '';
      if (f.pos && dayOf(x) >= today) t.record += (t.record ? ', ' : '') + f.pos.pos + 'º';
    });
    var eid = x.date + '|' + x.home + '|' + x.away;
    return { id: key + eid, eid: eid, key: key, date: start ? new Date(start).toISOString() : x.date + 'T12:00:00-03:00', day: dayOf(x), timed: !!start, tvEs: x.tv,
      state: st, cls: cls, label: label, home: home, away: away, venue: x.venue, official: x.url };
  }
  // Las ligas guardan día y hora de Argentina. dayOf: qué día es ese partido en el horario elegido.
  var dayMemo = {};
  function dayOf(x) {
    if (!x.time || TZ === TZ_AR) return x.date;
    var k = x.date + x.time;
    return dayMemo[k] || (dayMemo[k] = gameDay({ date: gameStart(x) }));
  }
  function argGames(key, dateStr) {
    var lg = state.arg && state.arg.leagues && state.arg.leagues[key];
    if (!lg) return [];
    return lg.games.filter(function (x) { return dayOf(x) === dateStr; }).map(function (x) { return argNorm(key, x); });
  }
  // Servidor de Cloudflare (worker/): datos del momento de las ligas argentinas. Vacío: solo lo que guarda el bot de GitHub.
  var API = 'https://tablero-final.paterlinifrancisco.workers.dev';
  var live = {};          // partido -> { status: 'vivo' | 'final', hs, as, periods }
  var tablaAt = 0;
  function loadArg() {
    return getJSON('data/argentina.json?t=' + Math.floor(Date.now() / 120000)).then(function (j) {
      Object.keys(j.leagues || {}).forEach(function (k) { canonGames(j.leagues[k].games || []); canonTables(j.leagues[k].tables || []); });
      state.arg = j; attachEl();
    }).catch(function () { state.arg = state.arg || { leagues: {} }; attachEl(); })
      .then(function () { if (API) return loadArgLive(); });
  }
  function gameStart(x) { return x.time ? Date.parse(x.date + 'T' + x.time + ':00-03:00') : null; }
  // Mezcla los partidos que trae el servidor con la temporada guardada.
  function mergeArg(key, games, tables) {
    var lg = state.arg.leagues[key] || (state.arg.leagues[key] = { games: [], tables: [] });
    if (games) {
      canonGames(games);
      var idx = {};
      lg.games.forEach(function (x, i) { idx[x.date + '|' + x.home + '|' + x.away] = i; });
      games.forEach(function (x) {
        var i = idx[x.date + '|' + x.home + '|' + x.away];
        if (i == null) lg.games.push(x); else lg.games[i] = x;
      });
    }
    if (tables && tables.length) lg.tables = canonTables(tables);
    argRev++;
  }
  function loadArgLive() {
    var withTables = Date.now() - tablaAt > 300000;
    if (withTables) tablaAt = Date.now();
    return Promise.all(ADC_KEYS.map(function (k) {
      return Promise.all([
        getJSON(API + '/vivo?liga=' + k).catch(function () { return null; }),
        withTables ? getJSON(API + '/tabla?liga=' + k).catch(function () { return null; }) : null
      ]).then(function (r) { mergeArg(k, r[0] && r[0].games, r[1] && r[1].tables); });
    })).then(loadLiveBoxes);
  }
  // Para los partidos que empezaron hace menos de 4 horas, la planilla dice si siguen en juego y cómo van.
  // La liga manda siempre los cuatro cuartos, con 0-0 en los que faltan: se sacan los que no empezaron.
  function playedPeriods(ps) {
    ps = (ps || []).slice();
    while (ps.length > 1 && !(+ps[ps.length - 1][0]) && !(+ps[ps.length - 1][1])) ps.pop();
    return ps;
  }
  function loadLiveBoxes() {
    var now = Date.now(), jobs = [];
    ADC_KEYS.forEach(function (k) {
      var lg = state.arg.leagues[k];
      (lg ? lg.games : []).forEach(function (x) {
        var st = gameStart(x), id = k + '|' + x.date + '|' + x.home + '|' + x.away;
        if (!st || now < st || now > st + 4 * 3600e3 || !/\/partido\//.test(x.url || '')) return;
        if (live[id] && live[id].status === 'final') return;
        jobs.push(getJSON(API + '/ficha?url=' + encodeURIComponent(x.url)).then(function (f) {
          if (!f || !f.home || !f.home.totals) return;
          live[id] = { status: f.status, until: st + 4 * 3600e3, hs: f.home.totals.pts, as: f.away.totals.pts, periods: playedPeriods(f.periods) };
        }).catch(function () {}).then(function () {
          // El fixture trae el tanteador parcial: mientras se juega no cuenta como resultado.
          if (live[id] ? live[id].status !== 'final' : now < st + 2 * 3600e3) { x.hs = null; x.as = null; }
        }));
      });
    });
    return Promise.all(jobs).then(function () { argRev++; });
  }

  // ---------- Euroliga y EuroCup: la temporada la guarda el bot (data/euroliga.json); el vivo y las planillas salen de la fuente oficial ----------
  var EL_LIVE = 'https://live.euroleague.net/api/';
  var el = {}, elClubs = {}, elAt = 0, elJob = null, dbAt = {};
  function argOn(key) { return !!state.arg && (!LEAGUES[key].ext || !!el[key]); }
  function hasBox(x) { return !!x.boxed || /\/partido\//.test(x.url || ''); }
  function attachEl() {
    if (state.arg) EXT_KEYS.forEach(function (k) { if (el[k]) state.arg.leagues[k] = el[k]; });
    argRev++;
  }
  function loadEl() {
    if (elJob) return elJob;
    function take(k, lg) {
      if (LEAGUES[k].box) lg.games.forEach(function (x) { x.boxed = true; });
      el[k] = lg; delete state.errors[k];
    }
    // La sigla de la Euroliga manda, llegue primero o después.
    function club(name, abbr, color, top) { var c = CLUBS[name] || []; if (c[2] && !top) return; CLUBS[name] = [abbr || c[0], color || c[1], top]; }
    // Si falta uno de los archivos, sus ligas quedan vacías y se intenta de nuevo en la próxima vuelta.
    function file(name, keys, use) {
      return getJSON('data/' + name + '.json?t=' + Math.floor(Date.now() / 120000)).then(use).catch(function () { elAt = 0; })
        .then(function () { keys.forEach(function (k) { if (!el[k]) { el[k] = { games: [], tables: [] }; state.errors[k] = !LEAGUES[k].db; } }); attachEl(); });
    }
    var base = Promise.resolve();
    if (Date.now() - elAt >= 600000) {
      elAt = Date.now();
      var own = EXT_KEYS.filter(function (k) { return EL_KEYS.indexOf(k) < 0 && !LEAGUES[k].db; }), db = EXT_KEYS.filter(function (k) { return LEAGUES[k].db; });
      base = Promise.all([
        file('euroliga', EL_KEYS, function (j) {
          elClubs = j.clubs || {};
          Object.keys(elClubs).forEach(function (c) { var x = elClubs[c]; club(x[0], x[1], x[2], true); });
          EL_KEYS.forEach(function (k) { if (j.leagues[k]) take(k, j.leagues[k]); });
        }),
        file('ligas', own, function (j) {
          own.forEach(function (k) { if (!j.leagues[k]) return; var cs = j.clubs[k] || {}; Object.keys(cs).forEach(function (n) { club(n, cs[n][0], cs[n][1]); }); take(k, j.leagues[k]); });
        }),
        file('otras', db, function (j) { db.forEach(function (k) { if (j.leagues[k]) take(k, j.leagues[k]); }); })
      ]);
    }
    elJob = base.then(function () { attachEl(); return loadElLive(); }).then(attachEl).then(function () { elJob = null; });
    return elJob;
  }
  // Los que ya empezaron y todavía no figuran con resultado se preguntan de a uno.
  function loadElLive() {
    var now = Date.now(), jobs = [];
    EXT_KEYS.filter(function (k) { return LEAGUES[k].box; }).forEach(function (k) {
      el[k].games.forEach(function (x) {
        var st = gameStart(x);
        if (!st || x.hs != null || now < st || now > st + 96 * 3600e3) return;
        if (!LEAGUES[k].el) {
          jobs.push(getJSON(API + '/planilla?liga=' + k + '&id=' + x.code).then(function (f) {
            if (!f || !f.score || !(f.score[0] + f.score[1])) return;
            var fin = f.status === 'final';
            live[k + '|' + x.date + '|' + x.home + '|' + x.away] = { status: fin ? 'final' : 'vivo', until: st + 4 * 3600e3, hs: f.score[0], as: f.score[1], periods: f.periods, label: f.label };
            if (fin) settle(k, x, f.score[0], f.score[1]);
          }).catch(function () {}));
          return;
        }
        jobs.push(getJSON(EL_LIVE + 'Header?gamecode=' + x.code + '&seasoncode=' + LEAGUES[k].el).then(function (h) {
          var hs = +h.ScoreA || 0, as = +h.ScoreB || 0, ps = elPeriods(h);
          if (!h.Live && !(hs + as)) return;
          // Al terminar, la fuente lo deja "en vivo" unos minutos con el reloj en cero: con diferencia en el tanteador ya es final.
          var final = hs !== as && parseInt(h.GameTime, 10) >= 40 && (!h.Live || /^0?0:00$/.test(String(h.RemainingPartialTime || '').trim()));
          live[k + '|' + x.date + '|' + x.home + '|' + x.away] = { status: final ? 'final' : 'vivo', until: st + 4 * 3600e3, hs: hs, as: as, periods: ps, label: elLabel(h, ps) };
          if (final) settle(k, x, hs, as);
        }).catch(function () {}));
      });
    });
    // Ligas sin vivo: si un partido ya tendría que haber terminado, se pide su jornada (pocas por vez y cada 10 minutos).
    var asked = 0;
    LIVE_KEYS.forEach(function (k) {
      if (!LEAGUES[k].db) return;
      var rounds = {};
      el[k].games.forEach(function (x) { var st = gameStart(x); if (st && x.hs == null && now > st + 1.8 * 3600e3 && now < st + 96 * 3600e3) rounds[x.round] = true; });
      Object.keys(rounds).forEach(function (n) {
        var id = k + n;
        if (asked >= 5 || now - (dbAt[id] || 0) < 600000) return;
        asked++; dbAt[id] = now;
        jobs.push(getJSON(API + '/jornada?liga=' + k + '&r=' + n).then(function (j) {
          var by = {};
          el[k].games.forEach(function (x) { by[x.code] = x; });
          (j.games || []).forEach(function (e) { if (by[e[0]]) settle(k, by[e[0]], e[1], e[2]); });
        }).catch(function () {}));
      });
    });
    return Promise.all(jobs);
  }
  // Terminó un partido que los datos guardados todavía no tienen: se anota el resultado y se suma en la tabla.
  function settle(k, x, hs, as) {
    if (x.hs != null) return;
    x.hs = hs; x.as = as;
    el[k].tables.forEach(function (t) {
      var h = t.rows.filter(function (r) { return r.team === x.home; })[0], a = t.rows.filter(function (r) { return r.team === x.away; })[0];
      if (!h || !a) return;
      [[h, hs, as], [a, as, hs]].forEach(function (z) {
        var r = z[0], w = z[1] > z[2];
        if (w) r.pg++; else r.pp++;
        r.pf += z[1]; r.pc += z[2];
        if (!LEAGUES[k].dif) r.pts = +r.pts + (w ? 2 : 1);
        else r.pts = typeof r.pts === 'number' ? r.pf - r.pc : (r.pf > r.pc ? '+' : '') + (r.pf - r.pc);
      });
      var pct = function (r) { return r.pg / Math.max(1, r.pg + r.pp); }, was = t.rows.slice();
      t.rows.sort(function (p, q) { return (LEAGUES[k].dif ? pct(q) - pct(p) : q.pts - p.pts) || was.indexOf(p) - was.indexOf(q); }).forEach(function (r, i) { r.pos = i + 1; });
    });
  }
  // El encabezado trae el acumulado al final de cada cuarto: se pasa a puntos por cuarto.
  function elPeriods(h) {
    var out = [], pa = 0, pb = 0;
    [1, 2, 3, 4].forEach(function (q) {
      var a = +h['ScoreQuarter' + q + 'A'] || 0, b = +h['ScoreQuarter' + q + 'B'] || 0;
      if (a < pa || b < pb || a + b === pa + pb) return;
      out.push([a - pa, b - pb]); pa = a; pb = b;
    });
    var ea = (+h.ScoreA || 0) - pa, eb = (+h.ScoreB || 0) - pb;
    if (ea + eb > 0 && ea >= 0 && eb >= 0) out.push([ea, eb]);
    return out;
  }
  function elLabel(h, ps) {
    var q = parseInt(h.Quarter, 10) || ps.length, c = String(h.RemainingPartialTime || '').trim();
    if (!q) return 'En juego';
    if (/^0?0:00$/.test(c)) return q === 2 ? 'Entretiempo' : 'Fin ' + (q > 4 ? 'TS' : q + 'C');
    return (q > 4 ? 'TS' : q + 'C') + (/^\d+:\d\d$/.test(c) ? ' ' + c.replace(/^0(\d:)/, '$1') : '');
  }
  // "BUTLER, JARED" -> "Jared Butler"
  function elName(n) {
    var p = String(n || '').split(',').map(function (x) { return x.trim(); });
    return [p[1], p[0]].filter(Boolean).join(' ').toLowerCase().replace(/(^|[\s'.-])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); })
      .replace(/\bMc(\S)/g, function (m, a) { return 'Mc' + a.toUpperCase(); }).replace(/ (Ii|Iii|Iv)$/, function (m) { return m.toUpperCase(); });
  }
  var elBoxes = {};
  // Planilla de la Euroliga con la forma de las argentinas.
  function elBox(key, x) {
    var id = key + x.code;
    if (elBoxes[id]) return Promise.resolve(elBoxes[id]);
    if (!LEAGUES[key].el) return getJSON(API + '/planilla?liga=' + key + '&id=' + x.code).then(function (f) {
      if (!f || !f.home || !f.away) throw new Error('sin planilla');
      if (f.status === 'final') elBoxes[id] = f;
      return f;
    });
    return getJSON(EL_LIVE + 'Boxscore?gamecode=' + x.code + '&seasoncode=' + LEAGUES[key].el).then(function (j) {
      if (!j || !j.Stats || j.Stats.length < 2) throw new Error('sin planilla');
      function line(p) {
        return { pts: +p.Points || 0, reb: +p.TotalRebounds || 0, ast: +p.Assistances || 0, rob: +p.Steals || 0, per: +p.Turnovers || 0, tap: +p.BlocksFavour || 0, mm: +p.Plusminus || 0,
          t2: (p.FieldGoalsMade2 || 0) + '/' + (p.FieldGoalsAttempted2 || 0), t3: (p.FieldGoalsMade3 || 0) + '/' + (p.FieldGoalsAttempted3 || 0), tl: (p.FreeThrowsMade || 0) + '/' + (p.FreeThrowsAttempted || 0),
          ro: +p.OffensiveRebounds || 0, rd: +p.DefensiveRebounds || 0, fp: +p.FoulsCommited || 0, val: +p.Valuation || 0 };
      }
      function side(s) {
        return { coach: elName(s.Coach), totals: line(s.totr || {}), players: (s.PlayersStats || []).map(function (p) {
          var o = line(p); o.n = String(p.Dorsal || '').trim(); o.name = elName(p.Player); o.st = p.IsStarter ? 1 : 0; o.min = String(p.Minutes || '').trim(); o.dnp = !/\d:\d/.test(o.min); return o;
        }) };
      }
      var flip = ((((j.Stats[1].PlayersStats || [])[0] || {}).Team || '').trim() === x.hc) ? 1 : 0, Q = j.ByQuarter || [], ks = ['Quarter1', 'Quarter2', 'Quarter3', 'Quarter4', 'Extra1', 'Extra2', 'Extra3', 'Extra4', 'Extra5'];
      var b = { home: side(j.Stats[flip]), away: side(j.Stats[1 - flip]), periods: Q.length < 2 ? [] : ks.filter(function (q) { return Q[0][q] != null; }).map(function (q) { return [+Q[flip][q] || 0, +Q[1 - flip][q] || 0]; }) };
      var ended = x.hs != null || (!j.Live && b.home.totals.pts !== b.away.totals.pts && Date.now() > gameStart(x) + 100 * 60000);
      b.status = ended ? 'final' : 'vivo';
      if (ended) elBoxes[id] = b;
      return b;
    });
  }
  function ymdDash(d) { return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }

  // Empezó después de medianoche, antes de las 4: para la gente es parte de la noche anterior.

  function loadDay() {
    var token = ++loadToken;
    var ds = ymdDash(dayDate(state.offset)), isToday = state.offset === 0;
    // Cada partido va en un solo día (ver gameDay). Los de anoche que no terminaron van en "Hoy", y al terminar pasan a "Ayer".
    function open(g) { return g.state === 'in' || (g.state === 'pre' && g.timed !== false && +new Date(g.date) > Date.now() - 6 * 3600e3); }
    function other(g) { return state.offset === -1 && open(g); }
    function dayGames(k) {
      return (isToday ? argGames(k, ymdDash(dayDate(-1))).filter(open) : []).concat(argGames(k, ds).filter(function (g) { return !other(g); }));
    }
    var argJob = loadArg().then(function () {
      if (token !== loadToken) return;
      ADC_KEYS.forEach(function (k) {
        state.games[k] = dayGames(k);
      });
      soon();
    });
    // Dibuja cada liga apenas llega, sin esperar a las demás.
    function soon() {
      clearTimeout(paintTimer);
      paintTimer = setTimeout(function () { if (token === loadToken) renderAll(); }, 80);
    }
    var elLoad = loadEl().then(function () {
      if (token !== loadToken) return;
      // Hace falta la base argentina para dibujar: si todavía no llegó, se espera.
      return (state.arg ? Promise.resolve() : argJob).then(function () {
        if (token !== loadToken) return;
        EXT_KEYS.forEach(function (k) { state.games[k] = dayGames(k); });
        soon();
      });
    });
    var jobs = [argJob, elLoad].concat(ESPN_KEYS.map(function (key) {
      var L = LEAGUES[key];
      // ESPN agrupa por fecha de Estados Unidos: se piden dos días y se arma el día con hora argentina.
      function ask(o) { return getJSON(ESPN + L.path + '/scoreboard?dates=' + ymd(dayDate(o)) + (L.extra || '')); }
      return Promise.all([ask(state.offset - 1).catch(function () { return {}; }), ask(state.offset)])
        .then(function (two) {
          if (token !== loadToken) return;
          var seen = {};
          state.games[key] = (two[0].events || []).concat(two[1].events || []).map(function (ev) { return normEvent(ev, key); })
            .filter(function (g) {
              if (seen[g.id] || other(g) || !(gameDay(g) === ds || (isToday && open(g) && gameDay(g) === ymdDash(dayDate(-1))))) return false;
              return (seen[g.id] = true);
            })
            .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
          delete state.errors[key];
        })
        .catch(function () {
          if (token !== loadToken) return;
          state.errors[key] = true;
          if (!state.games[key]) state.games[key] = [];
        }).then(function () { if (token === loadToken) soon(); });
    }));
    return Promise.all(jobs).then(function () {
      if (token !== loadToken) return;
      clearTimeout(paintTimer);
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
            id: (e.team || {}).id || '',
            team: (e.team || {}).shortDisplayName || (e.team || {}).displayName || '',
            seed: s.playoffSeed ? +s.playoffSeed.value : 99,
            w: w, l: l,
            pct: pctTxt(w, l),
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
  function isOut(i) { return /^(out|suspen)/i.test(String(i.status)); }
  function injRowHTML(i) {
    var s = statusEs(i.status);
    var ret = i.ret ? ', vuelve aprox. ' + shortDate(i.ret) : '';
    return '<div class="inj">' + crest(i.team) +
      '<div class="inj-txt"><b>' + esc(i.player) + '</b><span>, ' + esc(partEs(i.part)) + esc(ret) + '</span></div>' +
      '<span class="pill ' + s[1] + '">' + esc(s[0]) + '</span></div>';
  }

  // ---------- render ----------
  // ---------- buscador: por equipo, en todas las ligas y en toda la temporada ----------
  function searching() { return plain(state.q).length >= 2; }
  function searchHTML() {
    var q = plain(state.q);
    return teamCards(function (key, t) { return plain(t.name + ' ' + t.full).indexOf(q) >= 0 || plain(t.abbr) === q; }, q, 8, 5) ||
      '<div class="card empty">' + (state.arg && state.lrange.nbaprox && state.lrange.nbault ? 'No encontramos ningún equipo con “' + esc(state.q) + '”.' : 'Buscando…') + '</div>';
  }
  // Una tarjeta por equipo con lo que viene y lo último que jugó.
  function teamCards(match, q, max, nLast) {
    var found = {}, order = [];
    function add(key, t, g) {
      if (!match(key, t)) return;
      var id = key + '|' + t.full;
      if (!found[id]) { found[id] = { key: key, id: LEAGUES[key].adc ? t.name : t.id, href: teamHref(key, t.name, t.id), name: LEAGUES[key].adc ? t.name : t.full || t.name, games: {} }; order.push(id); }
      found[id].games[g.id] = g;
    }
    LIVE_KEYS.forEach(function (k) {
      var list = [];
      if (LEAGUES[k].adc) {
        var lg = argOn(k) && state.arg.leagues[k];
        list = (lg ? lg.games : []).filter(function (x) { return match(k, argTeam(x.home)) || match(k, argTeam(x.away)); }).map(function (x) { return argNorm(k, x); });
      } else {
        // NBA y G League: diez días para cada lado. Universitarias y WNBA: el día elegido.
        if (k === 'nba' || k === 'gl') ['prox', 'ult'].forEach(function (w) { list = list.concat(leagueList(k, w) || []); });
        list = list.concat(state.games[k] || []);
      }
      list.forEach(function (g) { add(k, g.home, g); add(k, g.away, g); });
    });
    order.sort(function (a, b) {
      var A = plain(found[a].name).indexOf(q) === 0 ? 0 : 1, B = plain(found[b].name).indexOf(q) === 0 ? 0 : 1;
      return A - B || LIVE_KEYS.indexOf(found[a].key) - LIVE_KEYS.indexOf(found[b].key);
    });
    return order.slice(0, max).map(function (id) {
      var f = found[id], L = LEAGUES[f.key];
      var gs = Object.keys(f.games).map(function (i) { return f.games[i]; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      var next = gs.filter(function (g) { return g.state !== 'post' && g.label !== 'Sin resultado'; }).slice(0, 3);
      var last = gs.filter(function (g) { return g.state === 'post'; }).slice(-nLast).reverse();
      function block(title, l) { return l.length ? '<h3 class="s-sub">' + title + '</h3>' + l.map(function (g) { return gameHTML(g, true); }).join('') : ''; }
      return '<div class="card group"><div class="ghead"><span class="lg-badge">' + esc(L.abbr) + '</span><h2>' + esc(f.name) + '</h2><span class="gsub">' + esc(L.name) + '</span>' + (f.id ? starHTML(f.key, f.id, f.name) : '') + '</div>' +
        block('Próximos partidos', next) + block('Últimos resultados', last) +
        (f.href ? '<a class="more" href="' + f.href + '">Ver la página de ' + esc(f.name) + '</a>' : '') + '</div>';
    }).join('');
  }

  // ---------- favoritos: se guardan en este navegador ----------
  var favs = [];
  try { favs = JSON.parse(localStorage.getItem('tf-favoritos') || '[]').filter(function (f) { return f && LEAGUES[f.key]; }); } catch (e) { favs = []; }
  function favIndex(key, id) { for (var i = 0; i < favs.length; i++) if (favs[i].key === key && String(favs[i].id) === String(id)) return i; return -1; }
  function toggleFav(key, id, name) {
    var i = favIndex(key, id);
    if (i >= 0) favs.splice(i, 1); else favs.push({ key: key, id: id, name: name });
    try { localStorage.setItem('tf-favoritos', JSON.stringify(favs)); } catch (e) {}
  }
  function starHTML(key, id, name) {
    return '<button type="button" class="star" data-fav="' + key + '" data-fid="' + esc(id) + '" data-fname="' + esc(name) + '" aria-pressed="' + (favIndex(key, id) >= 0) + '" aria-label="Seguir a ' + esc(name) + '"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1.1 5.900-5.300-2.900-5.300 2.900 1.100-5.900L3.500 9.700l5.900-.8z"/></svg></button>';
  }
  // Los partidos del día de los equipos que seguís, arriba de todo en la portada.
  function renderMine() {
    var mine = [];
    if (favs.length && state.view === 'scores' && state.league === 'all' && state.filter === 'all' && !searching()) LIVE_KEYS.forEach(function (k) {
      (state.games[k] || []).forEach(function (g) {
        if ([g.home, g.away].some(function (t) { return favIndex(k, LEAGUES[k].adc ? t.name : t.id) >= 0; })) mine.push(g);
      });
    });
    $('mine').innerHTML = mine.length ? '<div class="card group"><div class="ghead"><h2>Tus equipos</h2><span class="gsub">' + gp(mine.length, 'partido', 'partidos') + '</span></div>' + mine.map(function (g) { return gameHTML(g); }).join('') + '</div>' : '';
  }
  function renderFavs() {
    var head = '<div class="card pad lv-head"><h2>Favoritos</h2><p class="muted">' + (favs.length ? 'Tus equipos, con lo que viene y su último partido.' : 'Todavía no elegiste equipos.') + '</p></div>';
    if (!favs.length) {
      $('favView').innerHTML = head + '<div class="card empty">Buscá un equipo, entrá a su página y tocá la estrella para seguirlo desde acá.</div>';
      return;
    }
    var cards = teamCards(function (k, t) { return favIndex(k, LEAGUES[k].adc ? t.name : t.id) >= 0; }, '\u0000', 30, 1);
    // Los que no tienen partidos cerca igual aparecen, con el link a su página.
    var rest = favs.filter(function (f) { return cards.indexOf('href="' + teamHref(f.key, f.name, f.id) + '"') < 0; });
    $('favView').innerHTML = head + cards + rest.map(function (f) { return '<div class="card group"><div class="ghead"><span class="lg-badge">' + esc(LEAGUES[f.key].abbr) + '</span><h2>' + esc(f.name) + '</h2>' + starHTML(f.key, f.id, f.name) + '</div><a class="more" href="' + teamHref(f.key, f.name, f.id) + '">Ver la página de ' + esc(f.name) + '</a></div>'; }).join('');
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

  // Las que todavía no tienen datos se ven solo en la sección Ligas.
  function inMenu(k) { return LEAGUES[k].live || LEAGUES[k].off || curLeague() === k; }
  // La liga que se está mirando: la elegida, o la del equipo o partido abierto.
  function curLeague() { return state.view === 'game' ? detail.key : state.view === 'team' ? team.key : state.view === 'player' ? player.key : state.view === 'scores' ? state.league : ''; }
  function renderChips() {
    var html = '<button class="chip" type="button" data-league="all" aria-pressed="' + (curLeague() === 'all') + '">Todas</button>';
    CHIP_ORDER.forEach(function (k) {
      var L = LEAGUES[k];
      if (!inMenu(k)) return;
      html += '<button class="chip" type="button" data-league="' + k + '" aria-pressed="' + (curLeague() === k) + '">' + esc(L.name) + (L.live ? '' : ' <span class="soon">' + (L.off || 'pronto') + '</span>') + '</button>';
    });
    $('chips').innerHTML = html;
  }

  function renderSide() {
    var html = '<button class="lg-btn" type="button" data-league="all" aria-pressed="' + (curLeague() === 'all') + '"><span class="lg-badge">TF</span><span class="lg-name">Todas las ligas</span></button>';
    REGIONS.forEach(function (r) {
      var ks = r[1].filter(inMenu);
      if (!ks.length) return;
      html += '<div class="region">' + esc(r[0]) + '</div>';
      ks.forEach(function (k) {
        var L = LEAGUES[k];
        var n = L.live ? (state.games[k] || []).length : null;
        html += '<button class="lg-btn" type="button" data-league="' + k + '" aria-pressed="' + (curLeague() === k) + '">' +
          '<span class="lg-badge">' + esc(L.abbr) + '</span><span class="lg-name">' + esc(L.name) + '</span>' +
          (L.live ? '<span class="lg-count">' + (n || '—') + '</span>' : '<span class="lg-count soon">' + (L.off || 'Pronto') + '</span>') + '</button>';
      });
    });
    $('side').innerHTML = html + '<button class="link-btn side-more" type="button" data-view="leagues">Ver todas las ligas</button>';
  }

  function renderDays() {
    var tags = { '-1': 'Ayer', '0': 'Hoy', '1': 'Mañana' };
    // Siete días alrededor del elegido; las flechas mueven de a un día y el calendario salta a cualquier fecha.
    var c = Math.max(MIN_OFF + 3, Math.min(MAX_OFF - 3, state.offset));
    var html = '<button type="button" class="dnav" data-offset="' + Math.max(MIN_OFF, state.offset - 1) + '" aria-label="Día anterior"' + (state.offset <= MIN_OFF ? ' disabled' : '') + '>' +
      '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m15 6-6 6 6 6"/></svg></button>';
    for (var o = c - 3; o <= c + 3; o++) {
      var d = dayDate(o);
      var tag = tags[o] || WD[d.getUTCDay()];
      var far = Math.abs(o - c) === 3 ? ' far' : Math.abs(o - c) === 2 ? ' mid' : '';
      html += '<button type="button" class="dday' + far + '" data-offset="' + o + '" aria-pressed="' + (state.offset === o) + '"><span class="t">' + tag + '</span><span class="d">' + d.getUTCDate() + ' <small>' + MES[d.getUTCMonth()] + '</small></span></button>';
    }
    html += '<button type="button" class="dnav" data-offset="' + Math.min(MAX_OFF, state.offset + 1) + '" aria-label="Día siguiente"' + (state.offset >= MAX_OFF ? ' disabled' : '') + '>' +
      '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m9 6 6 6-6 6"/></svg></button>' +
      '<label class="dcal" title="Elegir fecha"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>' +
      '<span class="sr">Elegir fecha</span><input type="date" id="dpick" value="' + ymdDash(dayDate(state.offset)) + '" min="' + ymdDash(dayDate(MIN_OFF)) + '" max="' + ymdDash(dayDate(MAX_OFF)) + '"></label>';
    if (state.offset !== 0) html += '<button type="button" class="dtoday" data-offset="0">Hoy</button>';
    $('days').innerHTML = html;
    var F = [['all', 'Todos'], ['live', 'En vivo'], ['next', 'Próximos'], ['fin', 'Finalizados']];
    $('filters').innerHTML = F.map(function (f) {
      return '<button type="button" data-filter="' + f[0] + '" aria-pressed="' + (state.filter === f[0]) + '">' + f[1] + '</button>';
    }).join('');
  }

  // Una fila por partido: toda la fila abre la ficha.
  function gameHTML(g, withDate) {
    var inj = g.state === 'post' ? [] : injuriesFor(g), outs = inj.filter(isOut).length;
    var tv = tvOf(g);
    var injTxt = outs ? gp(outs, 'baja', 'bajas') : inj.length ? inj.length + ' en duda' : '';
    function line(t, other) {
      var res = g.state === 'post' && t.score != null && other.score != null ? (t.score > other.score ? ' won' : t.score < other.score ? ' lost' : '') : '';
      return '<span class="line' + res + '">' + crest(t) + '<span class="tname">' + esc(t.name) + '</span><span class="trec">' + esc(t.record) + '</span>' +
        '<span class="tscore">' + (g.state === 'pre' || t.score == null ? '' : t.score) + '</span></span>';
    }
    return '<a class="game ' + g.cls + (withDate === true ? ' wd' : '') + '" href="#partido/' + g.key + '/' + encodeURIComponent(g.eid) + '">' +
      '<span class="st ' + g.cls + '">' + (withDate === true ? '<span class="gd">' + esc(dayLabel(gameDay(g))) + '</span>' : '') + '<b>' + esc(g.label) + '</b>' + (injTxt ? '<small>' + injTxt + '</small>' : '') + '</span>' +
      '<span class="lines">' + line(g.home, g.away) + line(g.away, g.home) + (tv ? '<span class="tv"><svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="5" width="18" height="12" rx="1.500"/><path d="M8 21h8"/></svg>' + esc(tv) + '</span>' : '') + '</span></a>';
  }

  // ---------- dónde se ve en Argentina (data/tv.json, lo arma scripts/tv.mjs) ----------
  function loadTV() { return getJSON('data/tv.json?t=' + Math.floor(Date.now() / 600000)).then(function (j) { state.tv = j.games || []; }).catch(function () { state.tv = state.tv || []; }); }
  function sameTeam(key, t, name) {
    if (key === 'nba') return plain(t.full || t.name).split(' ').pop() === plain(name).split(' ').pop();
    var base = function (n) { return plain(n).replace(/\(.*?\)/g, '').trim(); };
    return base(t.name) === base(name);
  }
  // Canal de un partido. '' si no hay nada confiable para decir.
  function tvOf(g) {
    // Los canales que tenemos son los de Argentina: con otro horario no se muestran.
    if (g.state === 'post') return '';
    // La ACB publica dónde se ve en España.
    if (g.tvEs && COUNTRY === 'España') return g.tvEs.join(', ');
    if (TZ !== TZ_AR) return '';
    if (g.key === 'la' || g.key === 'lfa' || g.key === 'ldd') return 'Basket.tv';
    if (LEAGUES[g.key].ext) return elTV(g);
    if (g.key !== 'nba' && g.key !== 'ln') return '';
    var start = Date.parse(g.date) / 1000;
    var hit = (state.tv || []).filter(function (x) { return Math.abs(x.ini - start) < 3 * 3600 && sameTeam(g.key, g.home, x.home) && sameTeam(g.key, g.away, x.away); })[0];
    // League Pass da todos los partidos de la NBA; en la Liga Nacional el canal se anuncia semana a semana.
    return hit ? hit.tv.join(', ') : g.key === 'nba' ? 'NBA League Pass' : 'Canal a confirmar';
  }
  // La agenda escribe distinto los clubes de Europa: alcanza con que coincida una palabra propia de alguno de los dos.
  function elTV(g) {
    var start = Date.parse(g.date) / 1000, skip = /^(basket|basketball|club|city|aviv|bursa|real)$/;
    var words = function (n) { return plain(n).split(/[^a-z0-9]+/).filter(function (w) { return w.length > 3 && !skip.test(w); }); };
    var full = function (n) { var c = Object.keys(elClubs).filter(function (k) { return elClubs[k][0] === n; })[0]; return words(n + ' ' + (c ? elClubs[c][3] : '')); };
    var same = function (t, n) { var w = full(t.name); return words(n).some(function (y) { return w.indexOf(y) >= 0; }); };
    var hit = (state.tv || []).filter(function (x) { return (LEAGUES[g.key].el ? /euro/i : g.key === 'acb' ? /acb|endesa/i : /^$/).test(x.comp || '-') && Math.abs(x.ini - start) < 3 * 3600 && (same(g.home, x.home) || same(g.away, x.away)); })[0];
    return hit ? hit.tv.join(', ') : g.key === 'eur' ? 'Canal a confirmar' : '';
  }

  var FOLD = Math.max(8, (HOME[COUNTRY] || []).length + 5);
  function renderGames() {
    renderMine();
    if (searching()) { $('games').innerHTML = searchHTML(); return; }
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
      var list = (state.games[k] || []).filter(passFilter);
      // en vivo primero, después próximos, después terminados
      var rank = { 'in': 0, 'pre': 1, 'post': 2 };
      list.sort(function (a, b) { return rank[a.state] - rank[b.state] || (a.date < b.date ? -1 : 1); });
      if (!list.length) {
        if (state.errors[k]) html += '<div class="card group"><div class="ghead"><h2>' + esc(L.name) + '</h2></div><div class="empty">No pudimos cargar los partidos. Reintentamos en unos minutos.</div></div>';
        return;
      }
      var nLive = list.filter(function (g) { return g.state === 'in'; }).length;
      // La NCAA tiene decenas de partidos por día: en la portada va plegada.
      // En la portada, las ligas de más abajo en el orden del país también van plegadas.
      var limit = state.league === 'all' && state.filter === 'all' && !state.showAll[k] && LIVE_KEYS.indexOf(k) >= FOLD ? 0 : (k === 'ncaa' || k === 'ncaaw') && !state.showAll[k] ? (state.league === 'all' && state.filter === 'all' ? 0 : 10) : list.length;
      html += '<div class="card group"><div class="ghead"><span class="lg-badge">' + esc(L.abbr) + '</span><h2>' + esc(L.name) + '</h2><span class="gsub">' + esc(L.sub) + ', ' + gp(list.length, 'partido', 'partidos') + '</span>' + (nLive ? '<span class="tag on">' + nLive + ' en vivo</span>' : '') + '</div>' +
        list.slice(0, limit).map(function (g) { return gameHTML(g); }).join('') +
        (limit < list.length ? '<button class="more" type="button" data-more="' + k + '">Ver los ' + list.length + ' partidos</button>' : '') + '</div>';
    });
    if (!html) {
      var any = keys.some(function (k) { return state.games[k]; });
      html = '<div class="card empty">' + (!any ? 'Cargando partidos…' : state.league !== 'all' && state.filter === 'all' ? 'No hay partidos de esta liga el ' + dayLabel(ymdDash(dayDate(state.offset))).toLowerCase() + '. Mirá lo que viene más abajo.' : state.filter === 'live' ? 'No hay partidos en vivo en este momento.' : 'No hay partidos con este filtro para el día elegido.') + '</div>';
    }
    $('games').innerHTML = html;
  }

  function renderStandings() {
    $('stSel').innerHTML = STANDINGS_KEYS.map(function (k) {
      return '<option value="' + k + '"' + (state.stLeague === k ? ' selected' : '') + '>' + esc(LEAGUES[k].name) + '</option>';
    }).join('');
    $('stLegend').style.display = state.stLeague === 'nba' ? '' : 'none';
    var confs = confsFor(state.stLeague);
    if (!confs) { $('standings').innerHTML = '<p class="muted">Cargando…</p>'; $('confTabs').innerHTML = ''; return; }
    if (!confs.length) { $('standings').innerHTML = '<p class="muted">No pudimos cargar la tabla.</p>'; $('confTabs').innerHTML = ''; return; }
    $('confTabs').innerHTML = confs.length > 1 ? confs.map(function (c, i) {
      return '<button type="button" data-conf="' + i + '" aria-pressed="' + (state.conf === i) + '">' + esc(c.name) + '</button>';
    }).join('') : '';
    $('standings').innerHTML = standingsTable(state.stLeague, confs[state.conf] || confs[0], false);
  }
  // Grupos de la tabla de una liga: null si todavía carga, [] si no hay.
  function confsFor(key) {
    if (LEAGUES[key].adc) {
      var lg = state.arg && state.arg.leagues && state.arg.leagues[key];
      return !argOn(key) ? null : !lg ? [] : (lg.tables || []).map(function (t) {
        return { name: cleanGroup(t.name), rows: t.rows.map(function (r) { return { team: r.team, w: r.pg, l: r.pp, pct: pctTxt(+r.pg, +r.pp), gb: r.pts, pf: r.pf, pc: r.pc }; }) };
      });
    }
    if (STANDINGS_KEYS.indexOf(key) < 0) return [];
    return state.standings[key] || null;
  }
  function teamHref(key, name, id) { return LEAGUES[key].adc ? '#equipo/' + key + '/' + encodeURIComponent(name) : id ? '#equipo/' + key + '/' + id : ''; }
  function teamLink(key, name, id) { var h = teamHref(key, name, id); return h ? '<a class="tlink" href="' + h + '">' + esc(name) + '</a>' : esc(name); }
  function standingsTable(key, c, big) {
    var isNba = key === 'nba', isAdc = !!LEAGUES[key].adc;
    var form = big && isAdc;
    return '<table class="t' + (big ? ' big-t' : '') + '"><thead><tr><th scope="col" class="l" style="width:9%">#</th><th scope="col" class="l">Equipo</th>' +
      '<th scope="col" title="Ganados">G</th><th scope="col" title="Perdidos">P</th><th scope="col" title="Porcentaje de victorias">%</th>' +
      (form ? '<th scope="col" class="hide-s" title="Puntos a favor">PF</th><th scope="col" class="hide-s" title="Puntos en contra">PC</th><th scope="col" class="l hide-s">Últimos 5</th>' : '') +
      '<th scope="col" title="' + (LEAGUES[key].dif ? 'Diferencia de puntos' : isAdc ? 'Puntos en la tabla' : 'Diferencia con el primero') + '">' + (isAdc && !LEAGUES[key].dif ? 'Pts' : 'Dif') + '</th></tr></thead><tbody>' +
      c.rows.map(function (r, i) {
        var cls = !isNba ? '' : i < 6 ? 'po' : i < 10 ? 'pi' : '';
        return '<tr class="' + cls + '"><td class="seed">' + (i + 1) + '</td><th scope="row">' + teamLink(key, r.team, r.id) + '</th><td>' + r.w + '</td><td>' + r.l + '</td><td>' + esc(r.pct) + '</td>' +
          (form ? '<td class="hide-s">' + esc(r.pf) + '</td><td class="hide-s">' + esc(r.pc) + '</td><td class="l hide-s">' + formDots(formOf(key, r.team).res.slice(-5)) + '</td>' : '') +
          '<td>' + esc(r.gb) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  function formDots(res) {
    if (!res.length) return '<span class="muted">Sin partidos</span>';
    return '<span class="dots">' + res.map(function (r) {
      return '<span class="dot ' + (r.win ? 'w' : 'l') + '" title="' + esc((r.win ? 'Ganó ' : 'Perdió ') + r.us + '-' + r.them + (r.home ? ' contra ' : ' en cancha de ') + r.opp) + '">' + (r.win ? 'G' : 'P') + '</span>';
    }).join('') + '</span>';
  }

  // ---------- página de un equipo ----------
  var team = { key: null, id: null };
  function fixPlayer(n) { return String(n || '').replace(/ (Ii|Iii|Iv)$/, function (m) { return m.toUpperCase(); }); }
  function openTeam(key, id) {
    if (team.key === key && team.id === id) return;
    team = { key: key, id: id, all: {}, events: null, roster: null, error: false };
    if (LEAGUES[key].adc) { if (argOn(key)) loadArgSquad(team); return; }
    var me = team, base = ESPN + LEAGUES[key].path + '/teams';
    var colors = getJSON(base + '?limit=500').then(function (j) {
      ((((j.sports || [])[0] || {}).leagues || [])[0] || { teams: [] }).teams.forEach(function (t) { if (t.team && t.team.color) espnColor[t.team.id] = t.team.color; });
    }).catch(function () {});
    colors.then(function () { return getJSON(base + '/' + encodeURIComponent(id) + '/schedule'); }).then(function (j) {
      me.info = j.team || {};
      me.events = (j.events || []).map(function (ev) { return normEvent(ev, key); });
    }).catch(function () { me.error = true; }).then(function () { if (team === me) teamReady(); });
    getJSON(base + '/' + encodeURIComponent(id) + '/roster').then(function (j) {
      var list = j.athletes || [];
      if (list[0] && list[0].items) list = list.reduce(function (a, g) { return a.concat(g.items || []); }, []);
      var c = (j.coach || [])[0];
      me.coach = c ? [c.firstName, c.lastName].filter(Boolean).join(' ') : '';
      me.roster = list;
    }).catch(function () { me.roster = []; }).then(function () { if (team === me) teamReady(); });
  }
  // Plantel argentino: se suman las planillas de los partidos jugados.
  function loadArgSquad(me) {
    if (me.squadReq) return;
    me.squadReq = true;
    var lg = state.arg.leagues[me.key], P = {}, got = 0;
    var games = (lg ? lg.games : []).filter(function (x) { return x.hs != null && (x.home === me.id || x.away === me.id) && hasBox(x); })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    function add(x, bx) {
      var side = x.home === me.id ? bx.home : bx.away;
      if (!side || !side.players) return;
      got++;
      if (side.coach) me.coach = side.coach;
      side.players.forEach(function (p) {
        var n = fixPlayer(p.name), o = P[n] || (P[n] = { name: n, n: p.n, pj: 0, sec: 0, pts: 0, reb: 0, ast: 0, rob: 0, tap: 0, val: 0, t3: 0, sh: [0, 0, 0, 0, 0, 0], games: [] });
        o.n = p.n || o.n;
        if (p.dnp) return;
        var m = /(\d+):(\d+)/.exec(p.min || '');
        o.pj++; o.sec += m ? +m[1] * 60 + +m[2] : 0;
        ['pts', 'reb', 'ast', 'rob', 'tap', 'val'].forEach(function (k) { o[k] += +p[k] || 0; });
        o.t3 += +String(p.t3).split('/')[0] || 0;
        [p.t2, p.t3, p.tl].forEach(function (t, k) { var q = String(t).split('/'); o.sh[k * 2] += +q[0] || 0; o.sh[k * 2 + 1] += +q[1] || 0; });
        var h = x.home === me.id, us = h ? x.hs : x.as, th = h ? x.as : x.hs, two = String(p.t2).split('/'), three = String(p.t3).split('/');
        o.games.push({ date: dayOf(x), opp: h ? x.away : x.home, home: h, us: us, them: th, win: us > th, href: '#partido/' + me.key + '/' + encodeURIComponent(x.date + '|' + x.home + '|' + x.away),
          min: Math.round((m ? +m[1] * 60 + +m[2] : 0) / 60), pts: +p.pts || 0, reb: +p.reb || 0, ast: +p.ast || 0, stl: +p.rob || 0, blk: +p.tap || 0,
          fg: ((+two[0] || 0) + (+three[0] || 0)) + '-' + ((+two[1] || 0) + (+three[1] || 0)), t3: String(p.t3).replace('/', '-'), ft: String(p.tl).replace('/', '-') });
      });
    }
    // De a cuatro, en orden; primero lo guardado y, si falta, el servidor.
    var i = 0;
    function next() {
      if (i >= games.length) return Promise.resolve();
      var x = games[i++];
      return (x.boxed ? elBox(me.key, x) : getJSON(boxFile(me.key, x)).then(function (b) { if (b.status !== 'final') throw new Error('parcial'); return b; })
        .catch(function () { return API ? getJSON(API + '/ficha?url=' + encodeURIComponent(x.url)) : null; }))
        .then(function (b) { if (b && b.home) add(x, b); }).catch(function () {}).then(next);
    }
    Promise.all([next(), next(), next(), next()]).then(function () {
      me.squad = Object.keys(P).map(function (k) { return P[k]; }).filter(function (o) { return o.pj; })
        .sort(function (a, b) { return b.pts / b.pj - a.pts / a.pj; });
      me.squadGames = got; me.squadOf = games.length;
      if (team === me) teamReady();
    });
  }
  function teamReady() { if (state.view === 'player') renderPlayer(); else renderTeam(); pageTitle(); }
  function renderTeam() {
    var el = $('teamView'), key = team.key, L = LEAGUES[key], adc = !!L.adc;
    var back = '<button class="back-btn" type="button" data-back="1"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m15 6-6 6 6 6"/></svg>Volver</button>';
    function msg(t) { el.innerHTML = back + '<div class="card empty">' + t + '</div>'; }
    var games, me, f, pos = null;
    if (adc) {
      if (!argOn(key)) return msg('Cargando el equipo…');
      loadArgSquad(team);
      var lg = state.arg.leagues[key];
      games = (lg ? lg.games : []).filter(function (x) { return x.home === team.id || x.away === team.id; }).map(function (x) { return argNorm(key, x); });
      if (!games.length) return msg('No encontramos este equipo en la ' + esc(L.name) + '.');
      me = argTeam(team.id);
      f = formOf(key, team.id); pos = f.pos;
    } else {
      if (team.error) return msg('No pudimos cargar este equipo. Probá de nuevo en un rato.');
      if (!team.events) return msg('Cargando el equipo…');
      // Los de hoy se toman de la lista en vivo, que está más al día.
      var fresh = {}; (state.games[key] || []).forEach(function (g) { fresh[g.eid] = g; });
      games = team.events.map(function (g) { return fresh[g.eid] || g; });
      me = { name: team.info.displayName || '', abbr: (team.info.abbreviation || '').slice(0, 3), color: team.info.color || espnColor[team.id] };
      var res = [];
      games.forEach(function (g) {
        if (g.state !== 'post' || g.home.score == null || g.away.score == null || !(g.home.score + g.away.score)) return;
        var h = String(g.home.id) === String(team.id), us = h ? g.home : g.away, th = h ? g.away : g.home;
        res.push({ date: gameDay(g), opp: th.name, home: h, us: us.score, them: th.score, win: us.score > th.score });
      });
      f = tally(me.name, res);
      (state.standings[key] || []).forEach(function (c) { c.rows.forEach(function (r, i) { if (String(r.id) === String(team.id)) pos = { pos: i + 1, group: c.name, multi: true }; }); });
    }
    games.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var today = ymdDash(dayDate(0));
    var live = games.filter(function (g) { return g.state === 'in'; });
    var next = games.filter(function (g) { return g.state === 'pre' && (gameDay(g) >= today || Date.parse(g.date) > Date.now()) && g.label !== 'Sin resultado'; });
    var last = games.filter(function (g) { return g.state === 'post'; }).reverse();
    var cc = crestColors(me.color);
    function tile(k, v) { return '<div class="ttile"><span>' + k + '</span><b>' + v + '</b></div>'; }
    var html = back + '<section class="card pad thead"><div class="thead-top"><span class="crest big" style="background:' + cc.bg + ';color:' + cc.fg + '">' + esc(me.abbr) + '</span><div><h1>' + esc(me.name) + '</h1>' +
      '<p>' + '<button type="button" class="link-btn" data-league="' + key + '">' + esc(L.name) + '</button>' + (pos ? ', ' + pos.pos + 'º ' + (pos.multi ? 'en ' + esc(pos.group) : 'en la tabla') : '') + (team.coach ? '. Entrenador: ' + esc(team.coach) : '') + '</p></div>' +
      starHTML(key, team.id, me.name) + '</div>' +
      (f.n ? '<div class="ttiles">' + tile('Ganados y perdidos', f.w + '-' + f.l) + tile('De local', f.hw + '-' + f.hl) + tile('De visitante', f.aw + '-' + f.al) +
        tile('Puntos por partido', fmt1(f.ppf)) + tile('Le hacen', fmt1(f.ppa)) + tile(f.swin ? 'Triunfos seguidos' : 'Derrotas seguidas', f.streak) + '</div><div class="tform"><span>Últimos 5</span>' + formDots(f.res.slice(-5)) + '</div>' : '') + '</section>';
    function block(id, title, list, n, none) {
      if (!list.length && !none) return '';
      var all = team.all[id];
      return '<div class="card group"><div class="ghead"><h2>' + title + '</h2></div>' + (list.length ? (all ? list : list.slice(0, n)).map(function (g) { return gameHTML(g, true); }).join('') : '<div class="empty">' + none + '</div>') +
        (list.length > n && !all ? '<button class="more" type="button" data-tall="' + id + '">Ver los ' + list.length + '</button>' : '') + '</div>';
    }
    html += block('live', 'En juego', live, 3) + block('next', 'Próximos partidos', next, 4, 'No hay partidos programados por ahora.') + block('last', 'Resultados', last, 5, 'Todavía no jugó en esta temporada.');
    html += '<div class="card pad"><div class="card-head"><h2>Plantel</h2></div>' + (adc ? argSquadHTML() : espnSquadHTML()) + '</div>';
    if (adc) {
      var also = LIVE_KEYS.filter(function (k) { return LEAGUES[k].adc && k !== key && state.arg.leagues[k] && state.arg.leagues[k].games.some(function (x) { return x.home === team.id || x.away === team.id; }); });
      if (also.length) html += '<div class="card pad talso"><b>' + esc(me.name) + ' también juega en</b> ' + also.map(function (k) { return '<a href="' + teamHref(k, team.id) + '">' + esc(LEAGUES[k].name) + '</a>'; }).join(', ') + '</div>';
    }
    el.innerHTML = html;
  }
  function argSquadHTML() {
    if (!team.squad) return '<p class="muted">Sumando las planillas de la temporada…</p>';
    if (!team.squad.length) return '<p class="muted">' + (LEAGUES[team.key].ext && !LEAGUES[team.key].box ? 'De esta liga todavía no tenemos las planillas de los jugadores.' : 'Todavía no hay planillas de este equipo.') + '</p>';
    var cols = [['PJ', 'Partidos jugados'], ['MIN', 'Minutos por partido'], ['PTS', 'Puntos por partido'], ['REB', 'Rebotes por partido'], ['AST', 'Asistencias por partido'], ['ROB', 'Robos por partido'], ['TAP', 'Tapones por partido'], ['3P', 'Triples por partido'], ['VAL', 'Valoración por partido']];
    return '<div class="scroll"><table class="t box-t sq-t"><thead><tr><th scope="col" class="l pl">Jugador</th>' + cols.map(function (c) { return '<th scope="col" title="' + c[1] + '">' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      team.squad.map(function (p) {
        var a = function (v) { return fmt1(v / p.pj); };
        return '<tr><th scope="row" class="l pl"><span class="pn">' + playerLink(team.key, team.id + '|' + p.name, p.name) + '</span><span class="pp">#' + esc(p.n) + '</span></th><td>' + p.pj + '</td><td>' + a(p.sec / 60) + '</td><td class="pts">' + a(p.pts) + '</td><td>' + a(p.reb) + '</td><td>' + a(p.ast) + '</td><td>' + a(p.rob) + '</td><td>' + a(p.tap) + '</td><td>' + a(p.t3) + '</td><td>' + a(p.val) + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="muted small">Promedios por partido, con ' + (team.squadGames < team.squadOf ? team.squadGames + ' de ' : '') + gp(team.squadOf, 'planilla', 'planillas') + ' de la temporada. Incluye a los que ya no están en el equipo.</p>';
  }
  var POS_ES = { G: 'Base o escolta', PG: 'Base', SG: 'Escolta', F: 'Alero', SF: 'Alero', PF: 'Ala-pivote', C: 'Pivote' };
  function espnSquadHTML() {
    if (!team.roster) return '<p class="muted">Cargando el plantel…</p>';
    if (!team.roster.length) return '<p class="muted">No pudimos cargar el plantel.</p>';
    return '<table class="t sq-t"><thead><tr><th scope="col" class="l" style="width:12%">#</th><th scope="col" class="l">Jugador</th><th scope="col" class="l">Puesto</th><th scope="col">Altura</th><th scope="col" class="hide-s">Edad</th></tr></thead><tbody>' +
      team.roster.map(function (a) {
        var h = /(\d+)'\s*(\d+)?/.exec(a.displayHeight || ''), pa = (a.position || {}).abbreviation || '';
        return '<tr><td class="seed">' + esc(a.jersey || '-') + '</td><th scope="row">' + playerLink(team.key, a.id, a.displayName) + '</th><td class="l">' + esc(POS_ES[pa] || pa || '-') + '</td><td>' + (h ? ((+h[1] * 30.48 + (+h[2] || 0) * 2.54) / 100).toFixed(2).replace('.', ',') : '-') + '</td><td class="hide-s">' + esc(a.age || '-') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  // ---------- página de un jugador ----------
  var ATHLETES = 'https://site.web.api.espn.com/apis/common/v3/sports/basketball/';
  var player = { key: null, id: null };
  function hasPlayers(key) { return key === 'nba' || key === 'wnba' || !!LEAGUES[key].adc; }
  function playerLink(key, id, name) { return id && hasPlayers(key) ? '<a class="tlink" href="#jugador/' + key + '/' + encodeURIComponent(id) + '">' + esc(name) + '</a>' : esc(name); }
  function openPlayer(key, id) {
    if (player.key === key && player.id === id && !player.error) return;
    player = { key: key, id: id, all: false };
    if (LEAGUES[key].adc) { openTeam(key, canon(id.split('|')[0])); return; }
    var me = player, base = ATHLETES + LEAGUES[key].path + '/athletes/' + encodeURIComponent(id), fails = 0;
    function part(url, set) {
      getJSON(url).then(set).catch(function () { fails++; if (fails > 2) me.error = true; }).then(function () { me.got = (me.got || 0) + 1; if (player === me && state.view === 'player') { renderPlayer(); pageTitle(); } });
    }
    part(base, function (j) { me.info = j.athlete || {}; });
    part(base + '/stats', function (j) { me.seasons = espnSeasons(j); });
    part(base + '/gamelog', function (j) { me.log = espnLog(j, key); });
  }
  // Promedios de cada temporada, de la más nueva a la más vieja.
  function espnSeasons(j) {
    var c = (j.categories || []).filter(function (x) { return x.name === 'averages'; })[0];
    if (!c) return { rows: [] };
    var L = c.labels || [], at = function (n, d) { var i = L.indexOf(n); return i >= 0 ? i : d; };
    var ix = { gp: at('GP', 0), min: at('MIN', 2), fg: at('FG%', 4), t3: at('3P%', 6), ft: at('FT%', 8), reb: at('REB', 11), ast: at('AST', 12), blk: at('BLK', 13), stl: at('STL', 14), pts: at('PTS', 17) };
    var row = function (st) { var o = {}; Object.keys(ix).forEach(function (k) { o[k] = st && st[ix[k]] != null ? String(st[ix[k]]) : ''; }); return o; };
    var teams = j.teams || {};
    return {
      rows: (c.statistics || []).map(function (x) {
        var t = teams[x.teamId] || {}, o = row(x.stats);
        o.season = (x.season || {}).displayName || ''; o.year = (x.season || {}).year || 0;
        o.team = t.abbreviation || String(x.teamSlug || '').split('-').pop().replace(/^./, function (m) { return m.toUpperCase(); });
        return o;
      }).reverse(),
      career: c.totals && c.totals.length ? row(c.totals) : null
    };
  }
  // Partido por partido de la temporada regular y los playoffs, del más nuevo al más viejo.
  function espnLog(j, key) {
    var L = j.labels || [], out = [], evs = j.events || {};
    (j.seasonTypes || []).forEach(function (st) {
      if (/preseason/i.test(st.displayName || '')) return;
      (st.categories || []).forEach(function (c) {
        (c.events || []).forEach(function (e) {
          var ev = evs[e.eventId], v = function (n) { return (e.stats || [])[L.indexOf(n)] || ''; };
          if (!ev || !(e.stats || []).length) return;
          var sc = String(ev.score || '').split('-').map(Number), win = ev.gameResult === 'W';
          out.push({ date: gameDay({ date: ev.gameDate }), at: ev.gameDate, opp: (ev.opponent || {}).displayName || '', home: ev.atVs !== '@', win: win,
            us: win ? Math.max(sc[0], sc[1]) : Math.min(sc[0], sc[1]), them: win ? Math.min(sc[0], sc[1]) : Math.max(sc[0], sc[1]), href: '#partido/' + key + '/' + e.eventId,
            min: v('MIN'), pts: +v('PTS') || 0, reb: +v('REB') || 0, ast: +v('AST') || 0, stl: +v('STL') || 0, blk: +v('BLK') || 0, fg: v('FG'), t3: v('3PT'), ft: v('FT') });
        });
      });
    });
    return out.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  }
  function meters(h) { var m = /(\d+)'\s*(\d+)?/.exec(h || ''); return m ? ((+m[1] * 30.48 + (+m[2] || 0) * 2.54) / 100).toFixed(2).replace('.', ',') + ' m' : ''; }
  function renderPlayer() {
    var el = $('playerView'), key = player.key, L = LEAGUES[key], adc = !!L.adc;
    var back = '<button class="back-btn" type="button" data-back="1"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m15 6-6 6 6 6"/></svg>Volver</button>';
    function msg(t) { el.innerHTML = back + '<div class="card empty">' + t + '</div>'; }
    var es = function (v) { return String(v === '' || v == null ? '-' : v).replace('.', ','); };
    var name, num, line, tiles, log, seasons = null, teamA, color;
    if (adc) {
      var tn = canon(player.id.split('|')[0]);
      if (argOn(key)) loadArgSquad(team);
      if (!argOn(key) || !team.squad) return msg('Sumando las planillas de la temporada…');
      var o = team.squad.filter(function (p) { return p.name === player.id.split('|')[1]; })[0];
      if (!o) return msg('No encontramos a este jugador en las planillas de ' + esc(tn) + '.');
      name = o.name; num = o.n; color = argTeam(tn).color; teamA = teamLink(key, tn); line = esc(L.name);
      var a = function (v) { return fmt1(v / o.pj); }, pc = function (x, y) { return y ? fmt1(x / y * 100) : '-'; };
      tiles = [['Puntos', a(o.pts)], ['Rebotes', a(o.reb)], ['Asistencias', a(o.ast)], ['Robos', a(o.rob)], ['Tapones', a(o.tap)], ['Minutos', a(o.sec / 60)],
        ['% de campo', pc(o.sh[0] + o.sh[2], o.sh[1] + o.sh[3])], ['% de triples', pc(o.sh[2], o.sh[3])], ['% de libres', pc(o.sh[4], o.sh[5])]];
      log = o.games.slice().sort(function (x, y) { return x.date < y.date ? 1 : -1; });
    } else {
      if (player.error) return msg('No pudimos cargar los números de este jugador. Probá de nuevo en un rato.');
      if ((player.got || 0) < 3) return msg('Cargando los números del jugador…');
      var i = player.info || {}, t = i.team || {};
      name = i.displayName || 'Jugador'; num = i.jersey; color = t.color; teamA = t.displayName ? teamLink(key, t.displayName, t.id) : '';
      line = [POS_ES[(i.position || {}).abbreviation] || '', meters(i.displayHeight), i.age ? i.age + ' años' : ''].filter(Boolean).map(esc).join(', ');
      log = player.log || []; seasons = player.seasons || { rows: [] };
      var c = seasons.rows[0];
      if (c) tiles = [['Puntos', es(c.pts)], ['Rebotes', es(c.reb)], ['Asistencias', es(c.ast)], ['Robos', es(c.stl)], ['Tapones', es(c.blk)], ['Minutos', es(c.min)], ['% de campo', es(c.fg)], ['% de triples', es(c.t3)], ['% de libres', es(c.ft)]];
    }
    var cc = crestColors(color), n = adc ? log.length : seasons.rows[0] ? seasons.rows[0].gp : log.length;
    var html = back + '<section class="card pad thead"><div class="thead-top"><span class="crest big" style="background:' + cc.bg + ';color:' + cc.fg + '">' + esc(num || '-') + '</span><div><h1>' + esc(name) + '</h1><p>' + [teamA, line].filter(Boolean).join(', ') + '</p></div></div>' +
      (tiles ? '<h2 class="p-sub">Temporada ' + esc(adc ? '2026-27' : seasons.rows[0].season) + ', ' + gp(+n, 'partido', 'partidos') + '</h2><div class="ttiles">' + tiles.map(function (x) { return '<div class="ttile"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div>' : '') + '</section>';
    // Últimos cinco
    var five = log.slice(0, 5);
    if (five.length) {
      var sum = five.reduce(function (z, g) { return z + g.pts; }, 0), avg = sum / five.length, tot = log.reduce(function (z, g) { return z + g.pts; }, 0) / log.length, dif = avg - tot, top = Math.max.apply(null, five.map(function (g) { return g.pts; }).concat(1));
      html += '<div class="card pad"><div class="card-head"><h2>' + (five.length === 5 ? 'Últimos 5 partidos' : 'Últimos partidos') + '</h2></div>' +
        '<p class="p-line">Metió ' + sum + ' puntos en total, ' + fmt1(avg) + ' por partido.' + (log.length > 5 ? (Math.abs(dif) < 0.5 ? ' Es lo mismo que viene haciendo en la temporada.' : ' Son ' + fmt1(Math.abs(dif)) + (dif > 0 ? ' más' : ' menos') + ' que su promedio de la temporada.') : '') + '</p>' +
        '<div class="p-bars" aria-hidden="true">' + five.slice().reverse().map(function (g) {
          return '<div><b>' + g.pts + '</b><i style="height:' + Math.max(3, Math.round(g.pts / top * 84)) + 'px"></i><span>' + esc(dayLabel(g.date).split(' ').slice(1).join(' ')) + '</span></div>';
        }).join('') + '</div></div>';
    }
    // Partido por partido
    var show = player.all ? log : log.slice(0, 5);
    html += '<div class="card pad"><div class="card-head"><h2>Partido por partido</h2></div>' + (log.length ? '<div class="scroll"><table class="t box-t p-t"><thead><tr><th scope="col" class="l pl">Rival</th>' +
      [['PTS', 'Puntos'], ['REB', 'Rebotes'], ['AST', 'Asistencias'], ['ROB', 'Robos'], ['TAP', 'Tapones'], ['MIN', 'Minutos'], ['TC', 'Tiros de campo'], ['T3', 'Triples'], ['TL', 'Tiros libres']].map(function (x) { return '<th scope="col" title="' + x[1] + '">' + x[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      show.map(function (g) {
        return '<tr><th scope="row" class="l pl"><a class="tlink pn" href="' + g.href + '">' + (g.home ? 'vs ' : 'en ') + esc(g.opp) + '</a><span class="pp">' + esc(dayLabel(g.date).split(' ').slice(1).join(' ')) + ', ' + (g.win ? 'ganó ' : 'perdió ') + g.us + '-' + g.them + '</span></th><td class="pts">' + g.pts + '</td><td>' + g.reb + '</td><td>' + g.ast + '</td><td>' + g.stl + '</td><td>' + g.blk + '</td><td>' + esc(g.min) + '</td><td>' + esc(g.fg) + '</td><td>' + esc(g.t3) + '</td><td>' + esc(g.ft) + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (log.length > 5 && !player.all ? '<button class="more" type="button" data-pall="1">Ver los ' + log.length + ' partidos</button>' : '') : '<p class="muted">Todavía no jugó en esta temporada.</p>') + '</div>';
    // Carrera
    if (seasons && seasons.rows.length) {
      var srow = function (x, h) { return '<tr><th scope="row" class="l pl"><span class="pn">' + h + '</span>' + (x.team ? '<span class="pp">' + esc(x.team) + '</span>' : '') + '</th><td>' + esc(x.gp) + '</td><td class="pts">' + es(x.pts) + '</td><td>' + es(x.reb) + '</td><td>' + es(x.ast) + '</td><td>' + es(x.stl) + '</td><td>' + es(x.blk) + '</td><td>' + es(x.min) + '</td><td>' + es(x.fg) + '</td><td>' + es(x.t3) + '</td><td>' + es(x.ft) + '</td></tr>'; };
      html += '<div class="card pad"><div class="card-head"><h2>Temporada por temporada</h2></div><div class="scroll"><table class="t box-t p-t"><thead><tr><th scope="col" class="l pl">Temporada</th>' +
        ['PJ', 'PTS', 'REB', 'AST', 'ROB', 'TAP', 'MIN', 'TC%', 'T3%', 'TL%'].map(function (x) { return '<th scope="col">' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + seasons.rows.map(function (x) { return srow(x, esc(x.season)); }).join('') + '</tbody>' +
        (seasons.career ? '<tfoot>' + srow(seasons.career, 'Carrera') + '</tfoot>' : '') + '</table></div><p class="muted small">Promedios por partido en temporada regular.</p></div>';
    }
    html += '<p class="note">' + (adc ? 'Con ' + (team.squadGames < team.squadOf ? team.squadGames + ' de ' : '') + gp(team.squadOf, 'planilla', 'planillas') + ' de ' + esc(tn) + (L.ext ? '. De esta liga tenemos solo la temporada actual.' : '. De las ligas argentinas tenemos solo esta temporada.') : 'Datos: ESPN.') + '</p>';
    el.innerHTML = html;
  }

  // ---------- sección Ligas: todas las ligas para entrar a cada una ----------
  function leagueCardInfo(k) {
    var L = LEAGUES[k], out = [];
    var n = (state.games[k] || []).length;
    var lv = (state.games[k] || []).filter(function (g) { return g.state === 'in'; }).length;
    out.push(lv ? '<span class="lc-live">' + gp(lv, 'partido', 'partidos') + ' en vivo</span>' : n ? gp(n, 'partido', 'partidos') + ' ' + (state.offset === 0 ? 'hoy' : 'el día elegido') : 'Sin partidos ' + (state.offset === 0 ? 'hoy' : 'ese día'));
    var confs = STANDINGS_KEYS.indexOf(k) >= 0 ? confsFor(k) : null;
    if (confs && confs.length) {
      var shortNames = confs.length <= 2 && confs.every(function (c) { return c.name.length <= 22; });
      var lead = shortNames ? confs.map(function (c) {
        var r = c.rows[0];
        return r ? (confs.length > 1 ? esc(c.name) + ': ' : 'Puntero: ') + esc(r.team) + ' ' + r.w + '-' + r.l : '';
      }).filter(Boolean) : ['Punteros: ' + confs.slice(0, 3).map(function (c) { return c.rows[0] ? esc(c.rows[0].team) : ''; }).filter(Boolean).join(', ')];
      if (lead.length) out.push(lead.join('<br>'));
    }
    return out;
  }
  function renderLeaguesView() {
    var html = '<div class="card pad lv-head"><h2>Ligas</h2><p class="muted">Entrá a una liga para ver sus partidos, la tabla de posiciones y lo que viene.</p></div>';
    var soon = [], seen = {};
    REGIONS.forEach(function (r) {
      var keys = r[1].filter(function (k) { if (seen[k]) return false; seen[k] = 1; return true; });
      var live = keys.filter(function (k) { return LEAGUES[k].live; });
      keys.forEach(function (k) { if (!LEAGUES[k].live) soon.push(k); });
      if (!live.length) return;
      html += '<h3 class="sec-title">' + esc(r[0]) + '</h3><div class="lv-grid">' + live.map(function (k) {
        var L = LEAGUES[k];
        return '<button type="button" class="lv-card" data-league="' + k + '"><span class="lv-top"><span class="lg-badge">' + esc(L.abbr) + '</span>' +
          '<span><b>' + esc(L.name) + '</b><small>' + esc(L.sub) + '</small></span>' +
          '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m9 6 6 6-6 6"/></svg></span>' +
          '<span class="lv-info">' + leagueCardInfo(k).map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</span></button>';
      }).join('') + '</div>';
    });
    if (soon.length) html += '<h3 class="sec-title">Próximamente</h3><div class="card pad lv-soon">' + soon.map(function (k) {
      var L = LEAGUES[k];
      return '<button type="button" class="lv-chip" data-league="' + k + '"><span class="lg-badge">' + esc(L.abbr) + '</span>' + esc(L.name) + (L.off ? ' <small>(' + esc(L.off) + ')</small>' : '') + '</button>';
    }).join('') + '</div>';
    $('leaguesView').innerHTML = html;
    STANDINGS_KEYS.forEach(function (k) { if (!LEAGUES[k].adc && state.standings[k] === undefined) { state.standings[k] = null; loadStandings(k).then(function () { if (state.view === 'leagues') renderLeaguesView(); }); } });
  }

  // ---------- página de una liga ----------
  // La noche es una sola: el que empieza a las 00:30 cuenta para el día anterior. En Europa, donde la NBA va hasta más tarde, el corte es a las 6.
  var NIGHT = (ZONE === 'Europa' || ZONE === 'África' ? 6 : 4) * 3600e3;
  function gameDay(g) {
    if (g.day) return g.day;
    var p = zoneParts(new Date(+new Date(g.date) - NIGHT));
    return p.year + '-' + p.month + '-' + p.day;
  }
  // En la ficha de un partido por jugarse va la fecha del almanaque, para no confundir la noche.
  function realDay(d) { var p = zoneParts(new Date(d)); return p.year + '-' + p.month + '-' + p.day; }
  // Próximos (prox) o últimos resultados (ult) de una liga. null mientras carga.
  function leagueList(key, which) {
    var today = ymdDash(dayDate(0));
    if (LEAGUES[key].adc) {
      var lg = state.arg && state.arg.leagues && state.arg.leagues[key];
      if (!argOn(key)) return null;
      if (!lg) return [];
      var list = lg.games.filter(function (x) { return which === 'prox' ? x.hs == null && (dayOf(x) >= today || gameStart(x) > Date.now()) : x.hs != null; });
      list.sort(function (a, b) { var A = a.date + (a.time || '99'), B = b.date + (b.time || '99'); return which === 'prox' ? (A < B ? -1 : 1) : (A < B ? 1 : -1); });
      return list.map(function (x) { return argNorm(key, x); });
    }
    var ck = key + which;
    if (state.lrange[ck]) return state.lrange[ck];
    if (state.lrange[ck] === undefined) {
      state.lrange[ck] = null;
      var from = which === 'prox' ? -1 : -10, to = which === 'prox' ? 10 : 0;
      getJSON(ESPN + LEAGUES[key].path + '/scoreboard?dates=' + ymd(dayDate(from)) + '-' + ymd(dayDate(to)) + (LEAGUES[key].extra || '&limit=300'))
        .then(function (j) {
          var gs = (j.events || []).map(function (ev) { return normEvent(ev, key); })
            .filter(function (g) { return which === 'prox' ? g.state === 'in' || (g.state === 'pre' && (gameDay(g) >= today || Date.parse(g.date) > Date.now())) : g.state === 'post'; });
          gs.sort(function (a, b) { return which === 'prox' ? (a.date < b.date ? -1 : 1) : (a.date < b.date ? 1 : -1); });
          state.lrange[ck] = gs;
        })
        .catch(function () { state.lrange[ck] = []; })
        .then(function () { renderLeague(); if (searching()) renderGames(); if (state.view === 'favs') renderFavs(); });
    }
    return null;
  }
  function byDayHTML(games, max) {
    var html = '', cur = null, open = false;
    games.slice(0, max).forEach(function (g) {
      var d = gameDay(g);
      if (d !== cur) {
        if (open) html += '</div>';
        var rel = d === ymdDash(dayDate(0)) ? 'Hoy, ' : d === ymdDash(dayDate(1)) ? 'Mañana, ' : d === ymdDash(dayDate(-1)) ? 'Ayer, ' : '';
        html += '<div class="card group"><div class="ghead"><h2>' + rel + esc(dayLabel(d)) + '</h2></div>';
        cur = d; open = true;
      }
      html += gameHTML(g);
    });
    return html + (open ? '</div>' : '');
  }
  // Las tablas que se arman con los resultados quedan cortas si a la fuente le falta alguno: se avisa.
  function missing(key) {
    var lg = LEAGUES[key].db && argOn(key) && state.arg.leagues[key], lim = ymdDash(dayDate(-1));
    return lg ? lg.games.filter(function (x) { return x.hs == null && x.date < lim; }).length : 0;
  }
  function leagueTableHTML(key, compact) {
    var confs = confsFor(key);
    if (confs === null) {
      if (!LEAGUES[key].adc && state.standings[key] === undefined) { state.standings[key] = null; loadStandings(key).then(renderLeague); }
      return '<div class="card loading">Cargando la tabla…</div>';
    }
    if (!confs.length) return '<div class="card empty">' + (STANDINGS_KEYS.indexOf(key) < 0 ? 'Esta liga no tiene una tabla única: se juega por conferencias universitarias.' : 'Todavía no hay tabla de posiciones.') + '</div>';
    var ci = Math.min(state.lconf, confs.length - 1);
    return '<div class="card pad"><div class="card-head"><h2>Posiciones</h2>' + (compact ? '<button class="link-btn" type="button" data-ltab="tabla">Ver tabla completa</button>' : '') + '</div>' +
      (confs.length > 1 ? '<div class="tabs sub wrap-tabs confsw' + (confs.length === 2 ? ' two' : '') + '" role="group" aria-label="Elegir ' + (key === 'nba' || key === 'wnba' || key === 'gl' ? 'conferencia' : 'grupo') + '">' + confs.map(function (c, i) {
        return '<button type="button" data-lconf="' + i + '" aria-pressed="' + (ci === i) + '">' + esc(c.name) + '</button>';
      }).join('') + '</div>' : '') +
      '<div class="scroll">' + standingsTable(key, compact ? { name: confs[ci].name, rows: confs[ci].rows.slice(0, 8) } : confs[ci], !compact) + '</div>' +
      (missing(key) ? '<p class="muted small">' + (missing(key) === 1 ? 'Tabla provisoria: falta cargar 1 resultado.' : 'Tabla provisoria: falta cargar ' + missing(key) + ' resultados.') + '</p>' : '') +
      (key === 'nba' && !compact ? '<div class="legend"><span class="lg po"></span>Playoffs <span class="lg pi"></span>Play-in</div>' : '') + '</div>';
  }
  function renderLeague() {
    var k = state.league, L = LEAGUES[k];
    var sq = searching();
    var on = !sq && k !== 'all' && L && L.live && state.view === 'scores';
    var tab = on ? state.ltab : 'res';
    $('lhead').hidden = !on;
    ['controls', 'mine', 'games'].forEach(function (id) { $(id).hidden = tab !== 'res' || (sq && id !== 'games'); });
    // En la página de una liga la tabla ya está en el centro.
    $('stCard').hidden = !!on && STANDINGS_KEYS.indexOf(k) >= 0;
    if (!on) { $('lpage').innerHTML = ''; return; }
    var T = [['res', 'Partidos'], ['tabla', 'Posiciones'], ['prox', 'Próximos'], ['ult', 'Resultados']];
    $('lhead').innerHTML = '<div class="lh-top"><span class="lg-badge">' + esc(L.abbr) + '</span><div><h2>' + esc(L.name) + '</h2><span class="gsub">' + esc(L.sub) + '</span></div></div>' +
      '<div class="tabs ltabs" role="group" aria-label="Sección de la liga">' + T.map(function (t) {
        return '<button type="button" data-ltab="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + '</button>';
      }).join('') + '</div>';
    var html = '';
    if (tab === 'res') {
      var next = leagueList(k, 'prox');
      var sel = ymdDash(dayDate(state.offset));
      html += leagueTableHTML(k, false);
      html += '<h3 class="sec-title">Lo que viene</h3>' + (next === null ? '<div class="card loading">Cargando…</div>'
        : next.filter(function (g) { return gameDay(g) !== sel; }).length ? byDayHTML(next.filter(function (g) { return gameDay(g) !== sel; }), 6) + '<button class="more solo" type="button" data-ltab="prox">Ver todos los próximos partidos</button>'
        : '<div class="card empty">No hay más partidos programados por ahora.</div>');
    } else if (tab === 'tabla') {
      html += leagueTableHTML(k, false);
    } else {
      var list = leagueList(k, tab);
      var max = k === 'ncaa' || k === 'ncaaw' ? 60 : 40;
      html += list === null ? '<div class="card loading">Cargando partidos…</div>'
        : list.length ? byDayHTML(list, max) : '<div class="card empty">' + (tab === 'prox' ? 'No hay partidos programados por ahora.' : 'Todavía no hay resultados en esta temporada.') + '</div>';
    }
    $('lpage').innerHTML = html;
  }

  // Las bajas de la NBA se ven solo adentro de la NBA: en su página o en la ficha de un partido de la NBA.
  function toggleOuts() {
    $('outsCard').hidden = !(state.view === 'game' ? detail.key === 'nba' : state.view === 'team' ? team.key === 'nba' : state.view === 'player' ? player.key === 'nba' : state.view === 'scores' && state.league === 'nba');
  }
  function renderOuts() {
    toggleOuts();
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
          id: ath.id || '',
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
      if (!detail.data) { detail.error = true; renderDetail(); }
      clearTimeout(detail.timer);
      detail.timer = setTimeout(loadDetail, 30000);
    });
  }

  function num(v) { var n = parseFloat(String(v).replace('+', '')); return isNaN(n) ? -Infinity : n; }

  // ---------- ficha de un partido de las ligas argentinas (armada con los datos de la temporada) ----------
  function fmt1(x) { return (Math.round(x * 10) / 10).toFixed(1).replace('.', ','); }
  function gp(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function teamStory(f, isHome) {
    if (!f.n) return f.team + ' todavía no jugó en esta temporada.';
    var s = f.team + ' llega con ' + gp(f.w, 'ganado', 'ganados') + ' y ' + gp(f.l, 'perdido', 'perdidos');
    if (f.pos) s += ', ' + f.pos.pos + 'º ' + (f.pos.multi ? 'en ' + f.pos.group : 'en la tabla');
    s += '. ';
    var last = f.res[f.res.length - 1];
    if (f.streak >= 2) s += 'Viene de ' + f.streak + (f.swin ? ' triunfos seguidos. ' : ' derrotas seguidas. ');
    else s += 'En su último partido ' + (last.win ? 'le ganó a ' : 'perdió con ') + last.opp + ' ' + last.us + ' a ' + last.them + '. ';
    if (isHome && f.hw + f.hl) s += 'En su cancha ganó ' + f.hw + ' de ' + (f.hw + f.hl) + '. ';
    if (!isHome && f.aw + f.al) s += 'De visitante ganó ' + f.aw + ' de ' + (f.aw + f.al) + '. ';
    return s + 'Mete ' + fmt1(f.ppf) + ' puntos por partido y le hacen ' + fmt1(f.ppa) + '.';
  }
  function argH2H(key, a, b, x) {
    var ix = argIndex(key);
    return (ix ? ix.games : []).filter(function (g) {
      return !(g.date === x.date && g.home === x.home && g.away === x.away) && g.hs != null && ((g.home === a && g.away === b) || (g.home === b && g.away === a));
    }).sort(function (p, q) { return p.date < q.date ? -1 : 1; });
  }
  // Planilla guardada por el bot (scripts/fichas.mjs): data/partidos/<liga>/<fecha>_<partido>.json
  function boxFile(key, x) {
    var slug = (String(x.url || '').split('/').pop() || 'partido').replace(/[^a-z0-9-]/gi, '').slice(0, 80);
    return 'data/partidos/' + key + '/' + x.date + '_' + slug + '.json';
  }
  function loadArgBox(key, x) {
    var eid = detail.eid, lid = key + '|' + x.date + '|' + x.home + '|' + x.away;
    if (!hasBox(x)) { detail.box = null; return; }
    var file = function () { return getJSON(boxFile(key, x) + '?t=' + Math.floor(Date.now() / 60000)); };
    // Primero el servidor (al momento); si no responde, la planilla que guardó el bot.
    var job = x.boxed ? elBox(key, x) : API ? getJSON(API + '/ficha?url=' + encodeURIComponent(x.url)).then(function (j) { if (!j || !j.home) throw new Error('sin planilla'); return j; }).catch(file) : file();
    job.then(function (j) {
      if (detail.eid !== eid) return;
      if (j.status !== 'final') j.periods = playedPeriods(j.periods);
      else if (x.hs == null && j.home.totals) { x.hs = j.home.totals.pts; x.as = j.away.totals.pts; argRev++; }
      if (j.home.totals && live[lid]) { live[lid].status = j.status; live[lid].hs = j.home.totals.pts; live[lid].as = j.away.totals.pts; live[lid].periods = j.periods; }
      detail.box = j; renderDetail();
      clearTimeout(detail.timer);
      if (j.status !== 'final') detail.timer = setTimeout(function () { loadArgBox(key, x); }, API ? 30000 : 120000);
    }).catch(function () { 
      if (detail.eid !== eid) return;
      if (!detail.box) { detail.box = null; renderDetail(); }
      clearTimeout(detail.timer);
      detail.timer = setTimeout(function () { loadArgBox(key, x); }, 60000);
    });
  }
  var ARG_COLS = [['min', 'MIN', 'Minutos'], ['pts', 'PTS', 'Puntos'], ['reb', 'REB', 'Rebotes'], ['ast', 'AST', 'Asistencias'], ['rob', 'ROB', 'Robos'],
    ['per', 'PÉR', 'Pérdidas'], ['tap', 'TAP', 'Tapones'], ['mm', '+/-', 'Más/menos'], ['t2', 'T2', 'Dobles'], ['t3', 'T3', 'Triples'], ['tl', 'TL', 'Tiros libres'],
    ['ro', 'RO', 'Rebotes ofensivos'], ['rd', 'RD', 'Rebotes defensivos'], ['fp', 'FP', 'Faltas personales'], ['val', 'VAL', 'Valoración']];
  function argBoxHTML(bx, g) {
    var html = '';
    var teams = [{ t: bx.home, c: g.home }, { t: bx.away, c: g.away }];
    // Destacados
    var cats = [['pts', 'Máximo goleador', 'pts'], ['reb', 'Más rebotes', 'reb'], ['ast', 'Más asistencias', 'ast'], ['rob', 'Más robos', 'rob'], ['tap', 'Más tapones', 'tap'], ['val', 'Mejor valoración', 'val']];
    var leaders = cats.map(function (c) {
      var best = null;
      teams.forEach(function (tm) { tm.t.players.forEach(function (p) { if (!p.dnp && (!best || p[c[0]] > best.p[c[0]])) best = { p: p, tm: tm.c }; }); });
      if (!best || best.p[c[0]] <= 0) return '';
      var cc = crestColors(best.tm.color);
      return '<div class="leader"><span class="lcat">' + c[1] + '</span><span class="lval">' + esc(best.p[c[0]]) + '<small>' + c[2] + '</small></span>' +
        '<span class="lwho"><span class="crest" style="background:' + cc.bg + ';color:' + cc.fg + '">' + esc(best.tm.abbr) + '</span>' + esc(best.p.name) + '</span></div>';
    }).join('');
    if (leaders) html += '<div class="card pad"><div class="card-head"><h2>Destacados del partido</h2></div><div class="leaders">' + leaders + '</div></div>';
    // Comparación de equipos
    var A = bx.home.totals, B = bx.away.totals;
    if (A && B) {
      var pct = function (s) { var m = /(\d+)\/(\d+)/.exec(s || ''); return m && +m[2] ? Math.round(+m[1] / +m[2] * 100) : 0; };
      var rows = [['% Dobles', pct(A.t2), pct(B.t2), true, '%'], ['% Triples', pct(A.t3), pct(B.t3), true, '%'], ['% Tiros libres', pct(A.tl), pct(B.tl), true, '%'],
        ['Triples convertidos', +String(A.t3).split('/')[0], +String(B.t3).split('/')[0], true, ''],
        ['Rebotes', A.reb, B.reb, true, ''], ['Rebotes ofensivos', A.ro, B.ro, true, ''], ['Asistencias', A.ast, B.ast, true, ''], ['Robos', A.rob, B.rob, true, ''],
        ['Tapones', A.tap, B.tap, true, ''], ['Pérdidas', A.per, B.per, false, ''], ['Faltas', A.fp, B.fp, false, ''], ['Valoración', A.val, B.val, true, '']];
      html += '<div class="card pad"><div class="card-head"><h2>Comparación</h2><span class="muted small cmp-teams">' + esc(g.home.abbr) + ', ' + esc(g.away.abbr) + '</span></div>' + rows.map(function (r) {
        var tot = Math.max(1, Math.abs(r[1]) + Math.abs(r[2]));
        var aB = r[3] ? r[1] > r[2] : r[1] < r[2], bB = r[3] ? r[2] > r[1] : r[2] < r[1];
        return '<div class="cmp"><span class="cv' + (aB ? ' best' : '') + '">' + r[1] + r[4] + '</span><span class="cl">' + r[0] + '</span><span class="cv r' + (bB ? ' best' : '') + '">' + r[2] + r[4] + '</span>' +
          '<span class="bar"><span style="width:' + Math.round(Math.abs(r[1]) / tot * 100) + '%"></span></span></div>';
      }).join('') + '</div>';
    }
    // Planilla
    var ti = Math.min(detail.team, 1);
    var tm = teams[ti].t;
    var plRow = function (p) {
      if (p.dnp) return '<tr class="dnp"><th scope="row" class="l pl"><span class="pn">' + playerLink(detail.key, teams[ti].c.name + '|' + fixPlayer(p.name), p.short || p.name) + '</span><span class="pp">#' + esc(p.n) + '</span></th><td colspan="' + ARG_COLS.length + '" class="l">No jugó</td></tr>';
      return '<tr' + (p.st ? ' class="starter"' : '') + '><th scope="row" class="l pl"><span class="pn">' + playerLink(detail.key, teams[ti].c.name + '|' + fixPlayer(p.name), p.short || p.name) + '</span><span class="pp">#' + esc(p.n) + (p.st ? ', titular' : '') + '</span></th>' +
        ARG_COLS.map(function (c) { var v = p[c[0]]; if (c[0] === 'mm' && v > 0) v = '+' + v; if (c[0] === 'min') v = String(v).replace(/^0(\d:)/, '$1'); return '<td' + (c[0] === 'pts' ? ' class="pts"' : '') + '>' + esc(v) + '</td>'; }).join('') + '</tr>';
    };
    var played = tm.players.filter(function (p) { return !p.dnp; }), dnp = tm.players.filter(function (p) { return p.dnp; });
    played.sort(function (x, y) { return (y.st - x.st) || (y.pts - x.pts); });
    html += '<div class="card pad"><div class="card-head"><h2>Planilla</h2></div>' +
      '<div class="tabs" role="group" aria-label="Equipo">' + teams.map(function (x, k) {
        return '<button type="button" data-dteam="' + k + '" aria-pressed="' + (k === ti) + '">' + esc(x.c.name) + '</button>';
      }).join('') + '</div>' +
      (tm.coach ? '<p class="muted small coach">Entrenador: ' + esc(tm.coach) + '</p>' : '') +
      '<div class="scroll"><table class="t box-t"><thead><tr><th scope="col" class="l pl">Jugador</th>' +
      ARG_COLS.map(function (c) { return '<th scope="col" title="' + esc(c[2]) + '">' + esc(c[1]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      played.map(plRow).join('') + dnp.map(plRow).join('') + '</tbody>' +
      (tm.totals ? '<tfoot><tr><th scope="row" class="l pl">Total</th>' + ARG_COLS.map(function (c) { return '<td>' + (c[0] === 'min' || c[0] === 'mm' ? '' : esc(tm.totals[c[0]])) + '</td>'; }).join('') + '</tr></tfoot>' : '') +
      '</table></div>' +
      '<p class="muted small glossary">T2: dobles. T3: triples. TL: tiros libres (convertidos/intentados). RO y RD: rebotes ofensivos y defensivos. ROB: robos. PÉR: pérdidas. TAP: tapones. FP: faltas personales. VAL: valoración.</p></div>';
    return html;
  }

  // Reparte las secciones de la ficha en pestañas según su título.
  var TAB_OF = { 'Cómo fue': 'Resumen', 'Destacados del partido': 'Resumen', 'Planilla': 'Planilla', 'Comparación': 'Estadísticas', 'Bajas': 'Previa' };
  function tabify(el) {
    var groups = {}, order = ['Resumen', 'Planilla', 'Estadísticas', 'Previa'];
    Array.prototype.forEach.call(el.children, function (n) {
      if (!n.classList.contains('card')) return;
      var h = n.querySelector('h2'), t = n.classList.contains('official') ? 'Planilla' : TAB_OF[h ? h.textContent : ''] || 'Previa';
      (groups[t] = groups[t] || []).push(n);
    });
    var have = order.filter(function (t) { return groups[t]; });
    if (have.length < 2) return;
    var on = have.indexOf(detail.tab) >= 0 ? detail.tab : have[0];
    have.forEach(function (t) { groups[t].forEach(function (n) { n.hidden = t !== on; }); });
    var bar = document.createElement('div');
    bar.className = 'gtabs'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Sección de la ficha');
    bar.innerHTML = have.map(function (t) { return '<button type="button" data-gtab="' + t + '" aria-pressed="' + (t === on) + '">' + t + '</button>'; }).join('');
    el.insertBefore(bar, el.querySelector('.detail-hero').nextSibling);
  }
  function renderArgDetail() {
    var el = $('gameView');
    var key = detail.key, L = LEAGUES[key];
    var back = '<button class="back-btn" type="button" data-back="1"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m15 6-6 6 6 6"/></svg>Volver</button>';
    if (!argOn(key)) { el.innerHTML = back + '<div class="card empty">Cargando la ficha…</div>'; return; }
    var p = String(detail.eid).split('|');
    if (p.length === 3) { p[1] = canon(p[1]); p[2] = canon(p[2]); }
    var lg = state.arg.leagues && state.arg.leagues[key];
    var x = lg && lg.games.filter(function (g) { return g.date === p[0] && g.home === p[1] && g.away === p[2]; })[0];
    if (!x) { el.innerHTML = back + '<div class="card empty">No encontramos este partido. Puede que la liga lo haya reprogramado.</div>'; return; }
    var g = argNorm(key, x);
    var post = x.hs != null;
    if (detail.box === undefined && !detail.boxReq && g.state !== 'pre') { detail.boxReq = true; loadArgBox(key, x); }
    var bx = detail.box || null;
    var fh = formOf(key, x.home, x.date, false), fa = formOf(key, x.away, x.date, false);
    if (post) { fh.pos = null; fa.pos = null; }      // la tabla guardada es la de hoy, no la de aquel día

    function side(t, f, cls) {
      var cc = crestColors(t.color);
      var sub = (t.home ? 'Local' : 'Visitante') + (f.n ? ', ' + f.w + '-' + f.l : '') + (f.pos ? ', ' + f.pos.pos + 'º' : '');
      return '<div class="dteam ' + cls + '"><span class="crest" style="background:' + cc.bg + ';color:' + cc.fg + '">' + esc(t.abbr) + '</span>' +
        '<div><div class="hname">' + teamLink(key, t.name) + '</div><div class="hsub">' + esc(sub) + '</div></div>' + starHTML(key, t.name, t.name) + '</div>';
    }
    var live = !post && bx && bx.home.totals;
    var score = post ? x.hs + ' - ' + x.as : live ? bx.home.totals.pts + ' - ' + bx.away.totals.pts : esc(x.time ? timeIn(gameStart(x)) : 'A conf.');
    var lines = '';
    if (bx && bx.periods && bx.periods.length) {
      var heads = bx.periods.map(function (q, i) { return '<th scope="col">' + (i < 4 ? (i + 1) + 'C' : 'TS' + (bx.periods.length > 5 ? i - 3 : '')) + '</th>'; }).join('');
      var lrow = function (t, k, tot) { return '<tr><th scope="row" class="l">' + esc(t.abbr) + '</th>' + bx.periods.map(function (q) { return '<td>' + esc(q[k]) + '</td>'; }).join('') + '<td class="tot">' + esc(tot) + '</td></tr>'; };
      lines = '<div class="scroll"><table class="t lines-t"><thead><tr><th scope="col" class="l">Equipo</th>' + heads + '<th scope="col">Total</th></tr></thead><tbody>' +
        lrow(g.home, 0, post ? x.hs : bx.home.totals ? bx.home.totals.pts : '') + lrow(g.away, 1, post ? x.as : bx.away.totals ? bx.away.totals.pts : '') + '</tbody></table></div>';
    }
    var html = back + '<section class="hero detail-hero">' +
      '<div class="hero-top"><span class="kicker">' + (g.state === 'in' ? 'En juego' : post ? 'Finalizado' : 'Previa') + '</span><span class="muted small">' + esc(L.name) + (x.venue ? ', ' + esc(x.venue) : '') + '</span></div>' +
      (tvOf(g) ? '<p class="tvline">Dónde verlo: ' + esc(tvOf(g)) + '</p>' : '') +
      '<div class="hero-mid">' + side(g.home, fh, 'home') +
      '<div class="hcenter"><div class="hscore' + (live ? ' live' : '') + '">' + score + '</div><div class="hstat">' + esc(dayLabel(x.hs == null && x.time ? realDay(gameStart(x)) : dayOf(x))) + '</div></div>' +
      side(g.away, fa, 'away') + '</div>' + lines + '</section>';

    // El relato: previa o resumen
    var h2h = argH2H(key, x.home, x.away, x);
    var story = [];
    if (post) {
      var hw = x.hs > x.as, W = hw ? x.home : x.away, Lo = hw ? x.away : x.home, ws = Math.max(x.hs, x.as), ls = Math.min(x.hs, x.as), diff = ws - ls;
      var aw = formOf(key, W, x.date, true), al = formOf(key, Lo, x.date, true);
      var s1 = W + ' le ganó a ' + Lo + ' ' + ws + ' a ' + ls + (hw ? ' en su cancha.' : ' de visitante.');
      if (diff <= 5) s1 += ' Se definió por ' + gp(diff, 'punto', 'puntos') + '.';
      else if (diff >= 20) s1 += ' Ganó con amplitud, por ' + diff + '.';
      story.push(s1);
      var s2 = 'Con este resultado, ' + W + ' queda ' + aw.w + '-' + aw.l + ' y ' + Lo + ' ' + al.w + '-' + al.l + '.';
      if (aw.streak >= 3) s2 += ' ' + W + ' suma ' + aw.streak + ' triunfos seguidos.';
      if (al.streak >= 3) s2 += ' ' + Lo + ' encadena ' + al.streak + ' derrotas.';
      if (fh.n && fa.n) {
        var fav = (fh.w / fh.n) >= (fa.w / fa.n) ? x.home : x.away;
        if (Math.abs(fh.w / fh.n - fa.w / fa.n) >= 0.2 && fav !== W) s2 += ' Fue un golpe: ' + Lo + ' llegaba con mejor campaña.';
      }
      story.push(s2);
    } else {
      story.push(teamStory(fh, true));
      story.push(teamStory(fa, false));
      if (fh.n >= 3 && fa.n >= 3) {
        var ph = fh.w / fh.n, pa = fa.w / fa.n;
        story.push(Math.abs(ph - pa) < 0.15 ? 'Por lo hecho hasta acá, llegan parejos.'
          : (ph > pa ? x.home : x.away) + ' llega con mejor campaña' + ((ph > pa) ? ' y además juega de local.' : ', aunque le toca jugar de visitante.'));
      }
    }
    var lastMeet = h2h.filter(function (m) { return m.date < x.date; }).pop();
    if (lastMeet) story.push('La última vez que se cruzaron esta temporada, el ' + dayLabel(dayOf(lastMeet)).toLowerCase() + ', ganó ' + (lastMeet.hs > lastMeet.as ? lastMeet.home : lastMeet.away) + ' ' + Math.max(lastMeet.hs, lastMeet.as) + ' a ' + Math.min(lastMeet.hs, lastMeet.as) + '.');
    else if (!post) story.push('Es el primer cruce entre ellos en la temporada.');
    html += '<div class="card pad story"><div class="card-head"><h2>' + (post ? 'Cómo fue' : 'La previa') + '</h2></div>' + story.map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('') + '</div>';
    if (bx) html += argBoxHTML(bx, g);
    else if (detail.box === undefined && g.state !== 'pre') html += '<div class="card empty">Cargando la planilla…</div>';

    // Comparación de campañas
    if (fh.n || fa.n) {
      var cmpRow = function (label, a, b, na, nb, higher) {
        var bar = '';
        var aB = false, bB = false;
        if (na != null && nb != null) {
          var tot = Math.max(0.001, Math.abs(na) + Math.abs(nb));
          bar = '<span class="bar"><span style="width:' + Math.round(Math.abs(na) / tot * 100) + '%"></span></span>';
          aB = higher ? na > nb : na < nb; bB = higher ? nb > na : nb < na;
        }
        return '<div class="cmp' + (bar ? '' : ' nobar') + '"><span class="cv' + (aB ? ' best' : '') + '">' + a + '</span><span class="cl">' + label + '</span><span class="cv r' + (bB ? ' best' : '') + '">' + b + '</span>' + bar + '</div>';
      };
      var pctOf = function (f) { return f.n ? f.w / f.n : 0; };
      var streakTxt = function (f) { return f.n ? (f.swin ? 'Ganó ' : 'Perdió ') + f.streak : '-'; };
      html += '<div class="card pad"><div class="card-head"><h2>' + (post ? 'Cómo llegaban' : 'Cómo llegan') + '</h2><span class="muted small cmp-teams">' + esc(g.home.abbr) + ', ' + esc(g.away.abbr) + '</span></div>' +
        cmpRow('Campaña', fh.w + '-' + fh.l, fa.w + '-' + fa.l, pctOf(fh), pctOf(fa), true) +
        (fh.pos || fa.pos ? cmpRow('Posición', fh.pos ? fh.pos.pos + 'º' : '-', fa.pos ? fa.pos.pos + 'º' : '-', null, null) : '') +
        cmpRow('Racha', streakTxt(fh), streakTxt(fa), null, null) +
        cmpRow('Últimos 5', formDots(fh.res.slice(-5)), formDots(fa.res.slice(-5)), null, null) +
        cmpRow('De local, de visitante', fh.hw + '-' + fh.hl, fa.aw + '-' + fa.al, (fh.hw + fh.hl) ? fh.hw / (fh.hw + fh.hl) : 0, (fa.aw + fa.al) ? fa.aw / (fa.aw + fa.al) : 0, true) +
        cmpRow('Puntos a favor', fmt1(fh.ppf), fmt1(fa.ppf), fh.ppf, fa.ppf, true) +
        cmpRow('Puntos en contra', fmt1(fh.ppa), fmt1(fa.ppa), fh.ppa, fa.ppa, false) +
        cmpRow('Diferencia por partido', (fh.ppf >= fh.ppa ? '+' : '') + fmt1(fh.ppf - fh.ppa), (fa.ppf >= fa.ppa ? '+' : '') + fmt1(fa.ppf - fa.ppa), null, null) +
        '</div>';
    }

    // Últimos partidos de cada uno
    var lastList = function (f) {
      var rs = f.res.slice(-5).reverse();
      return '<div><div class="inj-title">' + esc(f.team) + '</div>' + (rs.length ? rs.map(function (r) {
        return '<div class="inj"><div class="inj-txt"><span>' + esc(dayLabel(r.day || r.date)) + '</span><br><b>' + (r.home ? 'vs ' : 'en ') + esc(r.opp) + '</b></div>' +
          '<span class="pill ' + (r.win ? 'win' : 'loss') + '">' + (r.win ? 'G ' : 'P ') + r.us + '-' + r.them + '</span></div>';
      }).join('') : '<div class="inj"><div class="inj-txt"><span>Sin partidos todavía</span></div></div>') + '</div>';
    };
    html += '<div class="card pad"><div class="card-head"><h2>Últimos partidos</h2></div><div class="pre-leaders">' + lastList(fh) + lastList(fa) + '</div></div>';

    // Cara a cara
    if (h2h.length) {
      html += '<div class="card pad"><div class="card-head"><h2>Cara a cara esta temporada</h2></div>' + h2h.map(function (m) {
        return '<div class="inj"><div class="inj-txt"><span>' + esc(dayLabel(dayOf(m))) + (m.venue ? ', ' + esc(m.venue) : '') + '</span><br><b>' + esc(m.home) + ' ' + m.hs + ', ' + esc(m.away) + ' ' + m.as + '</b></div></div>';
      }).join('') + '</div>';
    }

    if (post && x.url && !bx) html += '<a class="card pad official" href="' + esc(x.url) + '" target="_blank" rel="noopener"><span><b>Planilla de jugadores</b><small>Puntos, rebotes y asistencias de cada jugador, en el sitio oficial de la liga</small></span>' + EXT + '</a>';
    html += '<p class="note">Datos: ' + (L.ext ? L.src + '.' : 'Asociación de Clubes (laliganacional.com.ar).') + (L.ext && !L.box && !post ? ' El resultado aparece un rato después de que termina el partido.' : '') + (post ? '' : ' La previa se arma con los resultados de la temporada.') + (live ? ' La planilla se actualiza sola.' : '') + '</p>';
    el.innerHTML = html;
    tabify(el);
  }

  function renderDetail() {
    if (LEAGUES[detail.key] && LEAGUES[detail.key].adc) return renderArgDetail();
    var el = $('gameView');
    var L = LEAGUES[detail.key] || {};
    var back = '<button class="back-btn" type="button" data-back="1"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m15 6-6 6 6 6"/></svg>Volver</button>';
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
        '<div><div class="hname">' + teamLink(detail.key, t.name, t.id) + '</div><div class="hsub">' + (t.home ? 'Local' : 'Visitante') + (t.record ? ', ' + esc(t.record) : '') + '</div></div>' + (t.id ? starHTML(detail.key, t.id, t.full || t.name) : '') + '</div>';
    }
    var recOf = function (c) { var r = (c.record || [])[0]; return r ? (r.summary || r.displayValue || '') : ''; };
    g.home.record = g.home.record || recOf(home); g.away.record = g.away.record || recOf(away);
    var score = stState === 'pre' ? esc(g.label) : esc(g.home.score) + ' - ' + esc(g.away.score);
    var html = back + '<section class="hero detail-hero">' +
      '<div class="hero-top"><span class="kicker">' + (stState === 'in' ? 'En vivo' : stState === 'post' ? 'Finalizado' : 'Previa') + '</span><span class="muted small">' + esc(L.name) + (g.venue ? ', ' + esc(g.venue) : '') + '</span></div>' +
      (tvOf(g) ? '<p class="tvline">Dónde verlo: ' + esc(tvOf(g)) + '</p>' : '') +
      '<div class="hero-mid">' + side(g.home, home, 'home') +
      '<div class="hcenter"><div class="hscore' + (stState === 'in' ? ' live' : '') + '">' + score + '</div><div class="hstat">' + (stState === 'pre' ? esc(dayLabel(comp.timeValid === false ? new Date(Date.parse(comp.date) - 4 * 3600e3).toISOString().slice(0, 10) : realDay(comp.date))) : esc(g.label)) + '</div></div>' +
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
        if (p.dnp) return '<tr class="dnp"><th scope="row" class="l pl"><span class="pn">' + playerLink(detail.key, p.id, p.name) + '</span><span class="pp">' + esc(p.pos) + '</span></th><td colspan="' + cols.length + '" class="l">No jugó' + (p.reason ? ', ' + esc(p.reason.toLowerCase()) : '') + '</td></tr>';
        return '<tr' + (p.starter ? ' class="starter"' : '') + '><th scope="row" class="l pl"><span class="pn">' + playerLink(detail.key, p.id, p.name) + '</span><span class="pp">' + esc(p.pos) + (p.starter ? ', titular' : '') + '</span></th>' +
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
    tabify(el);
  }

  function route(e) {
    var m = /^#partido\/([a-z]+)\/([^/]+)$/.exec(location.hash);
    var tm = /^#equipo\/([a-z]+)\/([^/]+)$/.exec(location.hash);
    var pm = /^#jugador\/([a-z]+)\/([^/]+)$/.exec(location.hash);
    if (pm && LEAGUES[pm[1]] && hasPlayers(pm[1])) tm = pm; else pm = null;
    if (tm && !(LEAGUES[tm[1]] && LEAGUES[tm[1]].live)) tm = null;
    // Cada página guarda su lugar en el historial: así "Volver" nunca sale del sitio y se recupera el scroll.
    var y = 0;
    if (e) state.ys[state.depth] = window.scrollY;
    if (history.state && history.state.d != null) { state.depth = history.state.d; y = state.ys[state.depth] || 0; }
    else { state.depth = e ? state.depth + 1 : 0; history.replaceState({ d: state.depth }, ''); }
    if (tm) {
      clearTimeout(detail.timer); detail.eid = null;
      if (pm) openPlayer(pm[1], decodeURIComponent(pm[2]));
      else openTeam(tm[1], LEAGUES[tm[1]].adc ? canon(decodeURIComponent(tm[2])) : decodeURIComponent(tm[2]));
      if (STANDINGS_KEYS.indexOf(tm[1]) >= 0 && state.stLeague !== tm[1]) {
        state.stLeague = tm[1]; state.conf = 0; renderStandings();
      }
      if (!LEAGUES[tm[1]].adc && STANDINGS_KEYS.indexOf(tm[1]) >= 0 && state.standings[tm[1]] === undefined) { state.standings[tm[1]] = null; loadStandings(tm[1]).then(renderAll); }
      state.view = pm ? 'player' : 'team';
      renderView(); renderLeague(); window.scrollTo(0, y);
      return;
    }
    if (m && LEAGUES[m[1]] && LEAGUES[m[1]].adc) {
      if (detail.key !== m[1] || detail.eid !== decodeURIComponent(m[2])) {
        clearTimeout(detail.timer);
        detail = { key: m[1], eid: decodeURIComponent(m[2]), data: null, error: false, team: 0, timer: null, box: undefined, boxReq: false };
      }
      if (!argOn(m[1])) Promise.all([state.arg || loadArg(), LEAGUES[m[1]].ext && loadEl()]).then(function () { if (detail.key === m[1]) { renderDetail(); renderStandings(); } });
      if (state.stLeague !== m[1]) { state.stLeague = m[1]; state.conf = 0; renderStandings(); }
      state.view = 'game';
      renderDetail();
    } else if (m && ESPN_KEYS.indexOf(m[1]) >= 0) {
      if (detail.eid !== decodeURIComponent(m[2]) || detail.key !== m[1]) {
        detail = { key: m[1], eid: decodeURIComponent(m[2]), data: null, error: false, team: 0, timer: null };
        loadDetail();
      }
      state.view = 'game';
      renderDetail();
    } else {
      clearTimeout(detail.timer);
      detail.eid = null;
      var lm = /^#liga\/([a-z]+)$/.exec(location.hash);
      if (lm && LEAGUES[lm[1]]) {
        if (state.league !== lm[1]) { state.league = lm[1]; state.ltab = 'res'; state.lconf = 0; state.filter = 'all'; }
        if (STANDINGS_KEYS.indexOf(lm[1]) >= 0) { state.stLeague = lm[1]; state.conf = 0; }
        state.view = 'scores';
        renderAll();
      } else {
        if (state.view === 'game') state.view = 'scores';
        if (state.league !== 'all') { state.league = 'all'; renderAll(); }
      }
    }
    renderView();
    renderLeague();
    window.scrollTo(0, y);
  }

  function pageTitle() {
    var t = '';
    if (state.view === 'team' || state.view === 'player') { var h = document.querySelector('#' + state.view + 'View h1'); t = h ? h.textContent : ''; }
    else if (state.view === 'game') t = Array.prototype.map.call(document.querySelectorAll('#gameView .hname'), function (n) { return n.textContent; }).join(' - ');
    else if (state.view === 'scores' && state.league !== 'all') t = LEAGUES[state.league].name;
    document.title = t ? (state.view === 'scores' ? I18.t(t) : t) + ' | Tablero Final' : I18.t('Tablero Final: resultados de básquet en vivo');
  }
  function renderView() {
    $('gameView').hidden = state.view !== 'game';
    $('teamView').hidden = state.view !== 'team';
    $('playerView').hidden = state.view !== 'player';
    if (state.view === 'player') renderPlayer();
    renderChips(); renderSide();
    var act = document.querySelector('#chips [aria-pressed="true"]'), bar = $('chips');
    if (act && (act.offsetLeft < bar.scrollLeft || act.offsetLeft + act.offsetWidth > bar.scrollLeft + bar.clientWidth)) bar.scrollLeft = act.offsetLeft - 20;
    $('favView').hidden = state.view !== 'favs';
    if (state.view === 'team') renderTeam();
    if (state.view === 'favs') renderFavs();
    pageTitle();
    $('scoresView').hidden = state.view !== 'scores';
    $('newsView').hidden = state.view !== 'news';
    $('leaguesView').hidden = state.view !== 'leagues';
    if (state.view === 'leagues') renderLeaguesView();
    toggleOuts();
    Array.prototype.forEach.call(document.querySelectorAll('#views button, #bnav button'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.view === state.view));
    });
  }

  function listURL() { return state.league === 'all' ? location.pathname + location.search : '#liga/' + state.league; }
  function clearSearch() { state.q = ''; $('q').value = ''; document.body.classList.remove('s-open'); $('searchBtn').setAttribute('aria-expanded', 'false'); }
  // Selector de país: en la portada y al pie de todas las páginas.
  function renderZones() {
    var now = new Date();
    function at(z) { try { return new Intl.DateTimeFormat('es-AR', { timeZone: z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now); } catch (e) { return ''; } }
    var html = '<option value="">' + esc(placeName(zoneName(TZ_DEV))) + ' (' + ({ es: 'automático', pt: 'automático', fr: 'automatique', it: 'automatico', de: 'automatisch' }[I18.lang] || 'automatic') + ')</option>' + ZONES.map(function (r) {
      return '<optgroup label="' + esc(I18.t(r[0])) + '">' + r[1].split('|').map(function (l) {
        var p = l.split('='), t = at(p[1]);
        return t ? '<option value="' + p[1] + '"' + (TZ_PICK === p[1] ? ' selected' : '') + '>' + esc(placeName(p[0])) + ', ' + t + '</option>' : '';
      }).join('') + '</optgroup>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('.tzsel'), function (n) { n.innerHTML = html; n.value = TZ_PICK; });
    Array.prototype.forEach.call(document.querySelectorAll('.tzname'), function (n) { n.textContent = placeName(zoneName(TZ)); });
    Array.prototype.forEach.call(document.querySelectorAll('.langsel'), function (n) { n.innerHTML = Object.keys(I18.names).map(function (k) { return '<option value="' + k + '">' + I18.names[k] + '</option>'; }).join(''); n.value = I18.lang; });
    Array.prototype.forEach.call(document.querySelectorAll('.langname'), function (n) { n.textContent = I18.names[I18.lang]; });
  }
  function renderAll() {
    renderView();
    renderNews();
    renderDays();
    renderGames();
    renderStandings();
    renderLeague();
    renderOuts();
    $('liveTxt').textContent = 'En vivo: ' + countLive();
    $('liveBtn').classList.toggle('on', countLive() > 0);
  }

  // ---------- eventos ----------
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.back) { if (state.depth > 0) history.back(); else location.hash = '#liga/' + (state.view === 'team' ? team.key : state.view === 'player' ? player.key : detail.key); return; }
    if (b.dataset.pall) { player.all = true; renderPlayer(); return; }
    if (b.dataset.fav) {
      toggleFav(b.dataset.fav, b.dataset.fid, b.dataset.fname);
      var isOn = favIndex(b.dataset.fav, b.dataset.fid) >= 0;
      Array.prototype.forEach.call(document.querySelectorAll('.star'), function (x) { if (x.dataset.fav === b.dataset.fav && x.dataset.fid === b.dataset.fid) x.setAttribute('aria-pressed', String(isOn)); });
      renderMine();
      return;
    }
    if (b.dataset.tall) { team.all[b.dataset.tall] = true; renderTeam(); return; }
    if (b.dataset.gtab) { detail.tab = b.dataset.gtab; renderDetail(); return; }
    if (b.dataset.dteam != null) { detail.team = +b.dataset.dteam; renderDetail(); return; }
    if (b.dataset.view) { if (/^#(partido|equipo|jugador)/.test(location.hash)) history.replaceState({ d: state.depth }, '', listURL()); clearSearch(); renderGames(); state.view = b.dataset.view; renderLeague(); renderView(); window.scrollTo(0, 0); return; }
    if (b.dataset.ntag) { state.newsTag = b.dataset.ntag; renderNews(); return; }
    if (b.dataset.league) {
      if (/^#(partido|equipo|jugador)/.test(location.hash)) history.replaceState({ d: state.depth }, '', location.pathname + location.search);
      clearSearch();
      state.league = b.dataset.league; state.view = 'scores'; state.ltab = 'res'; state.lconf = 0;
      if (STANDINGS_KEYS.indexOf(state.league) >= 0) {
        state.stLeague = state.league; state.conf = 0;
        if (!LEAGUES[state.league].adc && state.standings[state.league] === undefined) { state.standings[state.league] = null; loadStandings(state.league).then(renderAll); }
      }
      var h = state.league === 'all' ? '' : '#liga/' + state.league;
      if (location.hash !== h) history.pushState({ d: ++state.depth }, '', h || location.pathname + location.search);
      renderAll(); renderView(); window.scrollTo(0, 0); return;
    }
    if (b.dataset.ltab) { state.ltab = b.dataset.ltab; state.lconf = 0; renderLeague(); if (b.classList.contains('more') || b.classList.contains('link-btn')) window.scrollTo(0, 0); return; }
    if (b.dataset.lconf != null) { state.lconf = +b.dataset.lconf; renderLeague(); return; }
    if (b.dataset.offset != null) {
      state.offset = +b.dataset.offset; state.filter = 'all'; state.games = {};
      renderAll(); loadDay(); return;
    }
    if (b.dataset.filter) { state.filter = b.dataset.filter; renderAll(); return; }
    if (b.dataset.more) { state.showAll[b.dataset.more] = true; renderGames(); return; }
    if (b.dataset.conf != null) { state.conf = +b.dataset.conf; renderStandings(); return; }
    if (b.id === 'searchBtn') { var so = document.body.classList.toggle('s-open'); b.setAttribute('aria-expanded', String(so)); if (so) $('q').focus(); else { clearSearch(); renderGames(); renderLeague(); } return; }
    if (b.id === 'liveBtn') {
      var reload = state.offset !== 0;
      clearSearch();
      state.offset = 0; state.filter = 'live'; state.league = 'all'; state.view = 'scores';
      if (location.hash) history.pushState({ d: ++state.depth }, '', location.pathname + location.search);
      window.scrollTo(0, 0);
      if (reload) { state.games = {}; renderAll(); loadDay(); } else renderAll();
    }
  });
  $('q').addEventListener('input', function (e) { 
    state.q = e.target.value.trim();
    if (searching() && state.view !== 'scores') {
      if (/^#(partido|equipo|jugador)/.test(location.hash)) history.replaceState({ d: state.depth }, '', listURL());
      state.view = 'scores'; renderView();
    }
    renderGames(); renderLeague();
  });
  document.addEventListener('click', function (e) {
    var cal = e.target.closest && e.target.closest('.dcal');
    if (!cal) return;
    var inp = cal.querySelector('input');
    if (inp && inp.showPicker) { e.preventDefault(); try { inp.showPicker(); } catch (err) { inp.focus(); } }
  });
  $('stSel').addEventListener('change', function (e) {
    state.stLeague = e.target.value; state.conf = 0; renderStandings();
    if (!LEAGUES[state.stLeague].adc && state.standings[state.stLeague] === undefined) { state.standings[state.stLeague] = null; loadStandings(state.stLeague).then(renderStandings); }
  });
  // El logo lleva al inicio: se recarga la portada desde arriba de todo.
  document.querySelector('.brand').addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    try { history.scrollRestoration = 'manual'; } catch (err) {}
    window.scrollTo(0, 0);
  });
  document.addEventListener('change', function (e) {
    if (e.target.classList.contains('langsel')) { I18.choose(e.target.value === I18.auto ? '' : e.target.value); return; }
    if (e.target.classList.contains('tzsel')) {
      // Cambian las horas y también los días: se vuelve a armar la página en el mismo lugar.
      try { if (e.target.value) localStorage.setItem('tf-horario', e.target.value); else localStorage.removeItem('tf-horario'); } catch (err) {}
      location.reload();
      return;
    }
    if (e.target.id !== 'dpick' || !e.target.value) return;
    var p = e.target.value.split('-');
    var o = Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2], 15) - dayDate(0)) / 864e5);
    o = Math.max(MIN_OFF, Math.min(MAX_OFF, o));
    if (o === state.offset) return;
    state.offset = o; state.filter = 'all'; state.games = {};
    renderAll(); loadDay();
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && state.offset === 0) loadDay(); });

  window.addEventListener('hashchange', route);

  // ---------- inicio ----------
  renderZones();
  renderAll();
  route();
  loadDay();
  state.standings.nba = null;
  Promise.all([loadInjuries(), loadStandings('nba'), loadNews(), loadTV()]).then(function () { renderAll(); if (state.view === 'game') renderDetail(); });
  setInterval(function () {
    loadInjuries().then(function () { renderGames(); renderOuts(); });
    loadNews().then(renderNews);
    loadTV();
  }, 600000);
})();
