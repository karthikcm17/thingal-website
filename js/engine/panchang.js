/* Tamil Panchangam engine — location & timezone aware.
 * Depends on astronomy-engine (global `Astronomy`).
 * Every value is computed for the user's own sunrise, in their own IANA timezone.
 */
(function (root) {
  const A = root.Astronomy || (typeof require !== 'undefined' ? require('astronomy-engine') : null);
  const DAY = 86400000;
  const norm = d => ((d % 360) + 360) % 360;

  // ---------- Names ----------
  const N = {
    tamilMonths: [
      ['சித்திரை','Chithirai'],['வைகாசி','Vaikasi'],['ஆனி','Aani'],['ஆடி','Aadi'],['ஆவணி','Aavani'],['புரட்டாசி','Purattasi'],
      ['ஐப்பசி','Aippasi'],['கார்த்திகை','Karthigai'],['மார்கழி','Margazhi'],['தை','Thai'],['மாசி','Maasi'],['பங்குனி','Panguni']],
    years: [
      ['பிரபவ','Prabhava'],['விபவ','Vibhava'],['சுக்ல','Shukla'],['பிரமோதூத','Pramodhootha'],['பிரசோற்பத்தி','Prajothpatti'],['ஆங்கீரச','Aangirasa'],
      ['ஸ்ரீமுக','Srimukha'],['பவ','Bhava'],['யுவ','Yuva'],['தாது','Dhaathu'],['ஈஸ்வர','Eeswara'],['வெகுதானிய','Vehudhanya'],
      ['பிரமாதி','Pramathi'],['விக்கிரம','Vikrama'],['விஷு','Vishu'],['சித்திரபானு','Chitrabhanu'],['சுபானு','Subhanu'],['தாரண','Thaarana'],
      ['பார்த்திப','Paarthiba'],['விய','Viya'],['சர்வசித்து','Sarvajith'],['சர்வதாரி','Sarvadhari'],['விரோதி','Virodhi'],['விக்ருதி','Vikruthi'],
      ['கர','Kara'],['நந்தன','Nandhana'],['விஜய','Vijaya'],['ஜய','Jaya'],['மன்மத','Manmatha'],['துன்முகி','Dhunmukhi'],
      ['ஹேவிளம்பி','Hevilambi'],['விளம்பி','Vilambi'],['விகாரி','Vikari'],['சார்வரி','Sharvari'],['பிலவ','Plava'],['சுபகிருது','Subhakruthu'],
      ['சோபகிருது','Sobhakruthu'],['குரோதி','Krodhi'],['விசுவாவசு','Vishvavasu'],['பராபவ','Parabhava'],['பிலவங்க','Plavanga'],['கீலக','Keelaka'],
      ['சௌமிய','Saumya'],['சாதாரண','Sadharana'],['விரோதகிருது','Virodhikruthu'],['பரிதாபி','Paridhabi'],['பிரமாதீச','Pramadheesa'],['ஆனந்த','Aanandha'],
      ['ராட்சச','Rakshasa'],['நள','Nala'],['பிங்கள','Pingala'],['காளயுக்தி','Kalayukthi'],['சித்தார்த்தி','Siddharthi'],['ரௌத்திரி','Raudhri'],
      ['துன்மதி','Dhunmathi'],['துந்துபி','Dhundhubi'],['ருத்ரோத்காரி','Rudhrodhgari'],['ரக்தாட்சி','Raktakshi'],['குரோதன','Krodhana'],['அட்சய','Akshaya']],
    thithi: [
      ['பிரதமை','Prathamai'],['துவிதியை','Dwitiyai'],['திருதியை','Tritiyai'],['சதுர்த்தி','Chathurthi'],['பஞ்சமி','Panchami'],
      ['சஷ்டி','Sashti'],['சப்தமி','Sapthami'],['அஷ்டமி','Ashtami'],['நவமி','Navami'],['தசமி','Dasami'],
      ['ஏகாதசி','Ekadasi'],['துவாதசி','Dwadasi'],['திரயோதசி','Thrayodasi'],['சதுர்த்தசி','Chathurdasi']],
    stars: [
      ['அசுவினி','Aswini'],['பரணி','Bharani'],['கார்த்திகை','Karthigai'],['ரோகிணி','Rohini'],['மிருகசீரிடம்','Mirugaseeridam'],['திருவாதிரை','Thiruvathirai'],
      ['புனர்பூசம்','Punarpoosam'],['பூசம்','Poosam'],['ஆயில்யம்','Ayilyam'],['மகம்','Magam'],['பூரம்','Pooram'],['உத்திரம்','Uthiram'],
      ['அஸ்தம்','Hastham'],['சித்திரை','Chithirai'],['சுவாதி','Swathi'],['விசாகம்','Visakam'],['அனுஷம்','Anusham'],['கேட்டை','Kettai'],
      ['மூலம்','Moolam'],['பூராடம்','Pooradam'],['உத்திராடம்','Uthiradam'],['திருவோணம்','Thiruvonam'],['அவிட்டம்','Avittam'],['சதயம்','Sathayam'],
      ['பூரட்டாதி','Poorattathi'],['உத்திரட்டாதி','Uthirattathi'],['ரேவதி','Revathi']],
    yogam: [
      ['விஷ்கம்பம்','Vishkambam'],['ப்ரீதி','Preethi'],['ஆயுஷ்மான்','Ayushman'],['சௌபாக்கியம்','Saubhagyam'],['சோபனம்','Sobhanam'],['அதிகண்டம்','Athigandam'],
      ['சுகர்மம்','Sukarmam'],['திருதி','Dhruthi'],['சூலம்','Soolam'],['கண்டம்','Gandam'],['விருத்தி','Vruddhi'],['துருவம்','Dhruvam'],
      ['வியாகாதம்','Vyaghatham'],['ஹர்ஷணம்','Harshanam'],['வஜ்ரம்','Vajram'],['சித்தி','Siddhi'],['வியதீபாதம்','Vyatheepatham'],['வரீயான்','Variyan'],
      ['பரிகம்','Parigham'],['சிவம்','Sivam'],['சித்தம்','Siddham'],['சாத்தியம்','Sadhyam'],['சுபம்','Subham'],['சுப்பிரம்','Subhram'],
      ['பிராம்யம்','Brahmam'],['ஐந்திரம்','Aindhram'],['வைதிருதி','Vaidhruthi']],
    karanam: { movable: [['பவம்','Bavam'],['பாலவம்','Balavam'],['கௌலவம்','Kaulavam'],['தைதுலம்','Thaithulam'],['கரசை','Karasai'],['வணிசை','Vanijai'],['பத்திரை','Bhadrai']],
      fixedStart: ['கிம்ஸ்துக்கினம்','Kimsthugnam'], fixedEnd: [['சகுனி','Sakuni'],['சதுஷ்பாதம்','Chathushpadham'],['நாகவம்','Naagavam']] },
    rasi: [['மேஷம்','Mesham'],['ரிஷபம்','Rishabam'],['மிதுனம்','Mithunam'],['கடகம்','Kadagam'],['சிம்மம்','Simmam'],['கன்னி','Kanni'],
      ['துலாம்','Thulam'],['விருச்சிகம்','Viruchigam'],['தனுசு','Dhanusu'],['மகரம்','Magaram'],['கும்பம்','Kumbam'],['மீனம்','Meenam']],
    weekdays: [['ஞாயிறு','Sunday'],['திங்கள்','Monday'],['செவ்வாய்','Tuesday'],['புதன்','Wednesday'],['வியாழன்','Thursday'],['வெள்ளி','Friday'],['சனி','Saturday']],
    gowri: { sun:['உத்தி','Uthi',1], moon:['அமிர்தம்','Amirtham',1], mars:['ரோகம்','Rogam',0], merc:['லாபம்','Laabam',1],
             jup:['தனம்','Dhanam',1], ven:['சுகம்','Sugam',1], sat:['சோரம்','Soram',0], rahu:['விஷம்','Visham',0] },
    soolam: [['மேற்கு','West','வெல்லம்','Jaggery'],['கிழக்கு','East','தயிர்','Curd'],['வடக்கு','North','பால்','Milk'],['வடக்கு','North','பால்','Milk'],
             ['தெற்கு','South','தைலம்','Oil'],['மேற்கு','West','வெல்லம்','Jaggery'],['கிழக்கு','East','தயிர்','Curd']],
    // Lunar (amanta) months, 0 = Chaitra
    lunarMonths: ['Chaitra','Vaisakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashwin','Kartika','Margashira','Pausha','Magha','Phalguna']
  };

  // Day-slot index (1..8, sunrise→sunset) for each weekday, Sun..Sat
  const RAHU = [8, 2, 7, 5, 6, 4, 3];
  const YAMA = [5, 4, 3, 2, 1, 7, 6];
  const KULIGAI = [7, 6, 5, 4, 3, 2, 1];
  const PLANETS = ['sun', 'moon', 'mars', 'merc', 'jup', 'ven', 'sat'];

  // ---------- Time zone helpers (IANA, DST-safe via Intl) ----------
  const fmtCache = {};
  function tzParts(tz, ms) {
    const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    const p = {}; f.formatToParts(new Date(ms)).forEach(x => p[x.type] = x.value);
    return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second };
  }
  function tzOffsetMin(tz, ms) {
    const p = tzParts(tz, ms);
    return (Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000) / 60000;
  }
  // UTC ms of local wall-clock time in tz
  function localToUtc(tz, y, m, d, h = 0, mi = 0) {
    let guess = Date.UTC(y, m - 1, d, h, mi);
    for (let i = 0; i < 2; i++) guess = Date.UTC(y, m - 1, d, h, mi) - tzOffsetMin(tz, guess) * 60000;
    return guess;
  }
  function fmtTime(tz, ms, h12) {
    const p = tzParts(tz, ms);
    if (!h12) return String(p.h).padStart(2, '0') + ':' + String(p.mi).padStart(2, '0');
    const h = p.h % 12 || 12; return h + ':' + String(p.mi).padStart(2, '0') + (p.h < 12 ? ' AM' : ' PM');
  }
  function localDateKey(tz, ms) { const p = tzParts(tz, ms); return p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0'); }

  // ---------- Astronomy ----------
  // Lahiri (Chitrapaksha) ayanamsa — linear fit to Swiss Ephemeris, < 0.01° over 1950–2100
  function ayanamsa(ms) { const T = (ms - 946728000000) / (36525 * DAY); return 23.857092 + 1.396971 * T + 0.000308 * T * T; }
  const sunTrop = ms => A.SunPosition(new Date(ms)).elon;
  const moonTrop = ms => A.EclipticGeoMoon(new Date(ms)).lon;
  const sidSun = ms => norm(sunTrop(ms) - ayanamsa(ms));
  const sidMoon = ms => norm(moonTrop(ms) - ayanamsa(ms));
  const phase = ms => norm(moonTrop(ms) - sunTrop(ms));          // 0..360, drives thithi & karanam
  const yogaLon = ms => norm(sidSun(ms) + sidMoon(ms));

  // Find when an angle function next reaches `target` (deg), searching forward from t0 (max `days`).
  function nextCrossing(fn, target, t0, days) {
    const step = 3 * 3600000; let a = t0, fa = norm(fn(a) - target + 180) - 180;
    for (let t = t0 + step; t <= t0 + days * DAY; t += step) {
      const fb = norm(fn(t) - target + 180) - 180;
      if (fa < 0 && fb >= 0) { let lo = a, hi = t;
        for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; (norm(fn(mid) - target + 180) - 180) < 0 ? lo = mid : hi = mid; }
        return hi; }
      a = t; fa = fb;
    }
    return null;
  }

  const sunCache = new Map();
  function sunEvents(loc, y, m, d) {
    const ck = loc.id + '|' + y + '-' + m + '-' + d; if (sunCache.has(ck)) return sunCache.get(ck);
    const obs = new A.Observer(loc.lat, loc.lon, 0);
    const start = new Date(localToUtc(loc.tz, y, m, d, 0, 0));
    const rise = A.SearchRiseSet(A.Body.Sun, obs, +1, start, 1);
    const set = A.SearchRiseSet(A.Body.Sun, obs, -1, start, 1);
    const moonRise = A.SearchRiseSet(A.Body.Moon, obs, +1, start, 1);
    // Polar fallback: if the sun doesn't rise/set (e.g. Tromsø), use 06:00/18:00 local
    const r = rise ? rise.date.getTime() : localToUtc(loc.tz, y, m, d, 6, 0);
    const s = set ? set.date.getTime() : localToUtc(loc.tz, y, m, d, 18, 0);
    const out = { rise: r, set: s, moonRise: moonRise ? moonRise.date.getTime() : null, polar: !rise || !set };
    sunCache.set(ck, out); return out;
  }
  // Tamil Nadu rule: the Sun's sidereal sign at local sunset decides the solar month of that day
  function monthIdxAt(loc, y, m, d) { return Math.floor(sidSun(sunEvents(loc, y, m, d).set) / 30); }
  function _unused() {
  }

  // ---------- Day computation (memoised) ----------
  const cache = new Map();
  function day(loc, y, m, d) {
    const key = loc.id + '|' + y + '-' + m + '-' + d;
    if (cache.has(key)) return cache.get(key);
    const ev = sunEvents(loc, y, m, d);
    const R = ev.rise, S = ev.set;
    const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();

    // Thithi at sunrise + end time
    const ph = phase(R); const ti = Math.floor(ph / 12);
    const thithiEnd = nextCrossing(phase, (ti + 1) * 12 % 360, R, 2);
    const nextTi = (ti + 1) % 30;
    // When this thithi began (a thithi lasts at most ~27 h, so it began within the 30 h before sunrise)
    const thithiStart = nextCrossing(phase, ti * 12, R - 30 * 3600000, 1.3);
    // Star
    const sm = sidMoon(R); const si = Math.floor(sm / (360 / 27));
    const starEnd = nextCrossing(sidMoon, ((si + 1) * 360 / 27) % 360, R, 2);
    // Yogam
    const yi = Math.floor(yogaLon(R) / (360 / 27));
    const yogaEnd = nextCrossing(yogaLon, ((yi + 1) * 360 / 27) % 360, R, 2);
    // Karanam (half-thithi)
    const ki = Math.floor(ph / 6);
    const karanam = ki === 0 ? N.karanam.fixedStart : ki >= 57 ? N.karanam.fixedEnd[ki - 57] : N.karanam.movable[(ki - 1) % 7];
    // Moon sign + chandrashtamam (the rasi for whom the Moon is in the 8th house)
    const moonRasi = Math.floor(sm / 30);
    const cRasi = (moonRasi + 5) % 12;
    const cStars = []; for (let p = cRasi * 9; p < cRasi * 9 + 9; p++) { const s = Math.floor(p / 4); if (!cStars.includes(s)) cStars.push(s); }
    const moonRasiEnd = nextCrossing(sidMoon, ((moonRasi + 1) * 30) % 360, R, 3);

    // 8 day-slots
    const slot = (S - R) / 8;
    const range = i => [R + (i - 1) * slot, R + i * slot];
    // Gowri: weekday lord's planetary sequence, Visham placed at the Rahu Kalam slot
    const seq = []; for (let k = 0; k < 7; k++) seq.push(PLANETS[(wd + k) % 7]);
    const gowri = []; let p = 0;
    for (let i = 1; i <= 8; i++) { const g = i === RAHU[wd] ? 'rahu' : seq[p++]; const [s0, s1] = range(i); gowri.push({ key: g, name: N.gowri[g], start: s0, end: s1 }); }

    // Tamil solar month (Tamil Nadu rule: Sun's rasi at sunset decides the day)
    const monthIdx = Math.floor(sidSun(S) / 30);

    const out = {
      y, m, d, wd, rise: R, set: S, moonRise: ev.moonRise, polar: ev.polar,
      thithi: { idx: ti, start: thithiStart, end: thithiEnd, next: nextTi }, star: { idx: si, end: starEnd, next: (si + 1) % 27 },
      yogam: { idx: yi, end: yogaEnd }, karanam, moonRasi, moonRasiEnd, chandrashtamam: { rasi: cRasi, stars: cStars },
      rahu: range(RAHU[wd]), yama: range(YAMA[wd]), kuligai: range(KULIGAI[wd]), gowri,
      soolam: N.soolam[wd], monthIdx
    };
    cache.set(key, out);
    return out;
  }

  function addDays(y, m, d, n) { const t = new Date(Date.UTC(y, m - 1, d + n)); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; }

  // Tamil date: month, day number, year names, Thiruvalluvar year
  function tamilDate(loc, y, m, d) {
    const mi = monthIdxAt(loc, y, m, d); let n = 1, cur = [y, m, d];
    while (n < 33) { const prev = addDays(...cur, -1); if (monthIdxAt(loc, ...prev) !== mi) break; cur = prev; n++; }
    const startYear = (mi >= 8 && m <= 4) ? y - 1 : y;          // Tamil year begins Chithirai 1
    const cyc = ((startYear - 1987) % 60 + 60) % 60;
    const tv = mi <= 8 ? startYear + 31 : startYear + 32;      // Thiruvalluvar year turns on Thai 1
    return { monthIdx: mi, month: N.tamilMonths[mi], day: n, year: N.years[cyc], tvYear: tv };
  }

  // Lunar (amanta) month: named from the Sun's sidereal sign at the preceding new moon
  function lunarMonth(loc, y, m, d) {
    const R = day(loc, y, m, d).rise;
    const nm = A.SearchMoonPhase(0, new Date(R - 31 * DAY), 31);
    let t = nm.date.getTime(), last = t;
    while (true) { const n2 = A.SearchMoonPhase(0, new Date(t + DAY), 31); if (!n2 || n2.date.getTime() > R) break; last = t = n2.date.getTime(); }
    return (Math.floor(sidSun(last) / 30) + 1) % 12;
  }

  root.Panchang = { N, day, monthIdxAt, tamilDate, lunarMonth, addDays, fmtTime, localToUtc, localDateKey, tzParts, phase, sidMoon, sidSun, nextCrossing, ayanamsa };
  if (typeof module !== 'undefined') module.exports = root.Panchang;
})(typeof globalThis !== 'undefined' ? globalThis : this);
