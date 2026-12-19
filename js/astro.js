/* Thingal — astrology engine: jathagam (rasi & navamsa charts, planets, dasa) and the 10 thirumana poruthams.
   Everything is calculated on the phone from the same astronomy library as the panchangam.
   Sidereal positions use the Lahiri (Chitrapaksha) ayanamsa, the one Tamil Thirukanitha panchangams use.
   Rahu/Ketu use the mean node, the common default in Tamil horoscope software.

   Porutham rules follow the common Tamil (South Indian 10-porutham) practice:
   counts run from the bride's star / rasi to the groom's. Where schools differ (Stree Deergham cut-off,
   Vasya table), we use the most widely printed Tamil version and the app says "confirm with your astrologer". */
(function (root) {
  'use strict';
  const A = root.Astronomy, P = root.Panchang, D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const norm = (x) => ((x % 360) + 360) % 360;
  const STAR = 360 / 27, PADA = STAR / 4;

  /* ---------- Planets ---------- */
  // index: 0 Sun 1 Moon 2 Mars 3 Mercury 4 Jupiter 5 Venus 6 Saturn 7 Rahu 8 Ketu
  const PL = [['சூரியன்', 'Sun', 'சூ', 'Su'], ['சந்திரன்', 'Moon', 'சந்', 'Mo'], ['செவ்வாய்', 'Mars', 'செ', 'Ma'], ['புதன்', 'Mercury', 'பு', 'Me'],
    ['குரு', 'Jupiter', 'கு', 'Ju'], ['சுக்கிரன்', 'Venus', 'சுக்', 'Ve'], ['சனி', 'Saturn', 'சனி', 'Sa'], ['ராகு', 'Rahu', 'ரா', 'Ra'], ['கேது', 'Ketu', 'கே', 'Ke']];
  const BODY = [null, null, 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

  function tropLon(i, ms) {
    const d = new Date(ms);
    if (i === 0) return A.SunPosition(d).elon;
    if (i === 1) return A.EclipticGeoMoon(d).lon;
    if (i === 7 || i === 8) {                    // mean lunar node (Meeus 47.7)
      const T = (ms - 946728000000) / (36525 * 864e5);
      const om = norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T * T * T / 467441);
      return i === 7 ? om : norm(om + 180);
    }
    return A.Ecliptic(A.GeoVector(A.Body[BODY[i]], d, true)).elon;
  }
  const sid = (i, ms) => norm(tropLon(i, ms) - P.ayanamsa(ms));

  // Ascendant (lagnam): the ecliptic point rising in the east, from local sidereal time and latitude
  function lagna(ms, lat, lon) {
    const T = (ms - 946728000000) / (36525 * 864e5);
    const eps = (23.4392911 - 0.0130042 * T) * D2R;
    const lst = norm(A.SiderealTime(new Date(ms)) * 15 + lon) * D2R, phi = lat * D2R;
    const asc = Math.atan2(Math.cos(lst), -(Math.sin(lst) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))) * R2D;
    return norm(norm(asc) - P.ayanamsa(ms));
  }

  /* chart(ms, lat, lon) → { lagna, planets:[{i, lon, sign, star, pada, nav, retro}], moon } */
  function chart(ms, lat, lon) {
    const lg = lagna(ms, lat, lon);
    const planets = PL.map((_, i) => {
      const L = sid(i, ms), L2 = sid(i, ms + 864e5);
      const retro = i >= 2 && i <= 6 && norm(L2 - L + 180) - 180 < 0;
      return { i, lon: L, sign: Math.floor(L / 30), deg: L % 30, star: Math.floor(L / STAR), pada: Math.floor((L % STAR) / PADA) + 1, nav: Math.floor(L * 9 / 30) % 12, retro: retro || i === 7 || i === 8 };
    });
    return { lagna: { lon: lg, sign: Math.floor(lg / 30), deg: lg % 30, star: Math.floor(lg / STAR), pada: Math.floor((lg % STAR) / PADA) + 1, nav: Math.floor(lg * 9 / 30) % 12 }, planets, moon: planets[1] };
  }

  /* ---------- Vimshottari dasa ---------- */
  const DASA = [8, 5, 0, 1, 2, 7, 4, 6, 3];                 // Ketu Venus Sun Moon Mars Rahu Jupiter Saturn Mercury
  const DY = [7, 20, 6, 10, 7, 18, 16, 19, 17];
  const YEAR = 365.25 * 864e5;
  function dasa(moonLon, birthMs) {
    const nk = Math.floor(moonLon / STAR), done = (moonLon % STAR) / STAR, k0 = nk % 9;
    let t = birthMs - done * DY[k0] * YEAR; const out = [];
    for (let j = 0; j < 9; j++) {
      const k = (k0 + j) % 9, len = DY[k] * YEAR, md = { pl: DASA[k], start: t, end: t + len, sub: [] };
      let s = t; for (let q = 0; q < 9; q++) { const kk = (k + q) % 9, l2 = len * DY[kk] / 120; md.sub.push({ pl: DASA[kk], start: s, end: s + l2 }); s += l2; }
      out.push(md); t += len;
    }
    return { list: out, balance: (1 - done) * DY[k0] };
  }

  /* ---------- 10 poruthams ---------- */
  // per star (Aswini … Revathi): gana 0 Deva 1 Manushya 2 Rakshasa · yoni animal · rajju 0 Pada 1 Kati 2 Nabhi 3 Kanta 4 Siro
  const GANA = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0];
  const YONI = ['horse', 'elephant', 'sheep', 'serpent', 'serpent', 'dog', 'cat', 'sheep', 'cat', 'rat', 'rat', 'cow', 'buffalo', 'tiger', 'buffalo', 'tiger', 'deer', 'deer', 'dog', 'monkey', 'mongoose', 'monkey', 'lion', 'horse', 'lion', 'cow', 'elephant'];
  const RAJJU = [0, 1, 2, 3, 4, 3, 2, 1, 0, 0, 1, 2, 3, 4, 3, 2, 1, 0, 0, 1, 2, 3, 4, 3, 2, 1, 0];
  const YONI_ENEMY = [['horse', 'buffalo'], ['elephant', 'lion'], ['sheep', 'monkey'], ['serpent', 'mongoose'], ['dog', 'deer'], ['cat', 'rat'], ['cow', 'tiger']];
  const VEDHA = [[0, 17], [1, 16], [2, 15], [3, 14], [4, 13], [5, 12], [6, 11], [7, 10], [8, 9], [18, 26], [19, 25], [20, 24], [21, 23], [4, 22], [13, 22]];
  const DINA_SAME_OK = [3, 5, 9, 12, 15, 20, 21, 26];          // same star accepted for these (Rohini, Thiruvathirai, Magam, Hastham, Visakam, Uthiradam, Thiruvonam, Revathi)
  const RASI_LORD = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4];
  const FRIEND = { 0: [1, 2, 4], 1: [0, 3], 2: [0, 1, 4], 3: [0, 5], 4: [0, 1, 2], 5: [3, 6], 6: [3, 5] };
  const ENEMY = { 0: [5, 6], 1: [], 2: [3], 3: [1], 4: [3, 5], 5: [0, 1], 6: [0, 1, 2] };
  const VASYA = { 0: [4, 7], 1: [3, 6], 2: [5], 3: [7, 8], 4: [9], 5: [1, 11], 6: [9], 7: [3, 5], 8: [11], 9: [0, 10], 10: [0], 11: [9] };
  const rel = (a, b) => (FRIEND[a].includes(b) ? 1 : ENEMY[a].includes(b) ? -1 : 0);

  // g, b: { star 0..26, rasi 0..11 } for the bride and the groom. Score: 1 = uthamam, 0.5 = mathimam, 0 = no.
  function porutham(g, b) {
    const n = ((b.star - g.star + 27) % 27) + 1, rc = ((b.rasi - g.rasi + 12) % 12) + 1;
    const R = [];
    // 1 Dinam — health and long life
    R.push({ id: 'dina', s: n === 1 ? (DINA_SAME_OK.includes(g.star) ? 0.5 : 0) : [2, 4, 6, 8, 0].includes(n % 9) ? 1 : 0, note: n });
    // 2 Ganam — temperament
    const ga = GANA[g.star], gb = GANA[b.star];
    R.push({ id: 'gana', s: ga === gb ? 1 : ga !== 2 && gb !== 2 ? 0.5 : 0, note: [ga, gb] });
    // 3 Mahendram — children and prosperity
    R.push({ id: 'mahendra', s: [4, 7, 10, 13, 16, 19, 22, 25].includes(n) ? 1 : 0, note: n });
    // 4 Stree Deergham — the bride's welfare: groom's star well ahead of the bride's
    R.push({ id: 'stree', s: n > 13 ? 1 : n > 7 ? 0.5 : 0, note: n });
    // 5 Yoni — physical harmony
    const ya = YONI[g.star], yb = YONI[b.star], enemy = YONI_ENEMY.some(([p, q]) => (p === ya && q === yb) || (p === yb && q === ya));
    R.push({ id: 'yoni', s: ya === yb ? 1 : enemy ? 0 : 0.5, note: [ya, yb] });
    // 6 Rasi — family growth: count from the bride's rasi to the groom's
    R.push({ id: 'rasi', s: rc === 1 ? (b.star !== g.star ? 0.5 : 0) : [2, 6, 8, 12].includes(rc) ? 0 : 1, note: rc });
    // 7 Rasi Athipathi — friendship of the two rasi lords
    const la = RASI_LORD[g.rasi], lb = RASI_LORD[b.rasi], r1 = rel(la, lb), r2 = rel(lb, la);
    R.push({ id: 'athipathi', s: la === lb || (r1 === 1 && r2 === 1) ? 1 : r1 === -1 || r2 === -1 ? 0 : 0.5, note: [la, lb] });
    // 8 Vasyam — mutual attraction (either rasi drawn to the other)
    R.push({ id: 'vasya', s: VASYA[g.rasi].includes(b.rasi) || VASYA[b.rasi].includes(g.rasi) ? 1 : 0 });
    // 9 Rajju — the most important: both stars must not be in the same rajju
    R.push({ id: 'rajju', s: RAJJU[g.star] !== RAJJU[b.star] ? 1 : 0, note: [RAJJU[g.star], RAJJU[b.star]], must: true });
    // 10 Vedhai — the two stars must not afflict each other
    R.push({ id: 'vedha', s: VEDHA.some(([p, q]) => (p === g.star && q === b.star) || (p === b.star && q === g.star)) ? 0 : 1, must: true });
    const total = R.reduce((a, r) => a + r.s, 0), blocked = R.some((r) => r.must && r.s === 0);
    return { list: R, total, blocked, verdict: blocked ? 'no' : total >= 7 ? 'great' : total >= 5.5 ? 'good' : 'weak' };
  }

  // Chevvai (Mars) dosham, South Indian rule: Mars in the 2nd, 4th, 7th, 8th or 12th from lagnam.
  // Common cancellations: Mars in its own sign (Mesham, Viruchigam) or exalted (Makaram).
  function chevvai(ch) {
    const m = ch.planets[2], h = ((m.sign - ch.lagna.sign + 12) % 12) + 1, hm = ((m.sign - ch.moon.sign + 12) % 12) + 1;
    const inHouse = [2, 4, 7, 8, 12].includes(h), cancel = inHouse && [0, 7, 9].includes(m.sign);
    return { house: h, fromMoon: hm, dosham: inHouse && !cancel, cancelled: cancel };
  }

  // the rasis a star can fall in (stars across two rasis need the padam to decide)
  const rasisOfStar = (s) => { const a = Math.floor((s * STAR) / 30), b = Math.floor(((s + 1) * STAR - 1e-9) / 30); return a === b ? [a] : [a, b]; };

  root.Astro = { PL, chart, dasa, porutham, chevvai, rasisOfStar, GANA, YONI, RAJJU, RASI_LORD };
})(typeof window !== 'undefined' ? window : globalThis);
