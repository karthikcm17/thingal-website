/* Festival rules — every date is derived from the panchangam of the chosen reference location.
 * Rule kinds: solar (Tamil month + day), star (Tamil month + nakshatra, nearest full moon),
 * thithi (lunar month + thithi, at sunrise / sunset / midnight), recurring vrathams, Gregorian.
 */
(function (root) {
  const P = root.Panchang || require('./panchang.js');
  const A = root.Astronomy || require('astronomy-engine');

  // Thithi index 0..29: 0-14 Shukla (14 = Pournami), 15-29 Krishna (29 = Amavasai)
  const RULES = [
    // ----- Solar-month festivals -----
    { id: 'bhogi', kind: 'solar', month: 9, day: 0, ta: 'போகி', en: 'Bhogi', cat: 'major' },
    { id: 'pongal', kind: 'solar', month: 9, day: 1, ta: 'தைப் பொங்கல்', en: 'Thai Pongal', cat: 'major' },
    { id: 'mattu', kind: 'solar', month: 9, day: 2, ta: 'மாட்டுப் பொங்கல் · திருவள்ளுவர் தினம்', en: 'Mattu Pongal · Thiruvalluvar Day', cat: 'major' },
    { id: 'kaanum', kind: 'solar', month: 9, day: 3, ta: 'காணும் பொங்கல் · உழவர் திருநாள்', en: 'Kaanum Pongal · Uzhavar Thirunal', cat: 'major' },
    { id: 'puthandu', kind: 'solar', month: 0, day: 1, ta: 'தமிழ்ப் புத்தாண்டு', en: 'Tamil New Year (Puthandu)', cat: 'major' },
    { id: 'aadiperukku', kind: 'solar', month: 3, day: 18, ta: 'ஆடிப் பெருக்கு', en: 'Aadi Perukku', cat: 'festival' },
    // ----- Star festivals (Tamil month + nakshatra) -----
    { id: 'thaipusam', kind: 'star', month: 9, star: 7, ta: 'தைப்பூசம்', en: 'Thaipusam', cat: 'major' },
    { id: 'maasimagam', kind: 'star', month: 10, star: 9, ta: 'மாசி மகம்', en: 'Maasi Magam', cat: 'festival' },
    { id: 'panguniuthiram', kind: 'star', month: 11, star: 11, ta: 'பங்குனி உத்திரம்', en: 'Panguni Uthiram', cat: 'festival' },
    { id: 'vaikasivisakam', kind: 'star', month: 1, star: 15, ta: 'வைகாசி விசாகம்', en: 'Vaikasi Visakam', cat: 'festival' },
    { id: 'aanithiru', kind: 'star', month: 2, star: 11, ta: 'ஆனி திருமஞ்சனம்', en: 'Aani Thirumanjanam', cat: 'festival' },
    { id: 'aadipooram', kind: 'star', month: 3, star: 10, ta: 'ஆடிப் பூரம்', en: 'Aadi Pooram', cat: 'festival' },
    { id: 'deepam', kind: 'star', month: 7, star: 2, at: 'set', ta: 'திருக்கார்த்திகை தீபம்', en: 'Karthigai Deepam', cat: 'major' },
    { id: 'arudra', kind: 'star', month: 8, star: 5, ta: 'ஆருத்ரா தரிசனம்', en: 'Arudra Darisanam', cat: 'festival' },
    // ----- Thithi festivals in a Tamil solar month -----
    { id: 'chithrapournami', kind: 'sthithi', month: 0, thithi: 14, ta: 'சித்ரா பௌர்ணமி', en: 'Chithra Pournami', cat: 'festival' },
    { id: 'aadiamavasai', kind: 'sthithi', month: 3, thithi: 29, at: 'daytime', ta: 'ஆடி அமாவாசை', en: 'Aadi Amavasai', cat: 'festival' },
    { id: 'thaiamavasai', kind: 'sthithi', month: 9, thithi: 29, at: 'daytime', ta: 'தை அமாவாசை', en: 'Thai Amavasai', cat: 'festival' },
    { id: 'vaikunta', kind: 'sthithi', month: 8, thithi: 10, ta: 'வைகுண்ட ஏகாதசி', en: 'Vaikunta Ekadasi', cat: 'major' },
    { id: 'hanuman', kind: 'sthithi', month: 8, thithi: 29, ta: 'அனுமன் ஜெயந்தி', en: 'Hanuman Jayanthi', cat: 'festival' },
    // ----- Thithi festivals in a lunar (amanta) month: 0 Chaitra … 11 Phalguna -----
    { id: 'ugadi', kind: 'lthithi', lmonth: 0, thithi: 0, ta: 'யுகாதி', en: 'Ugadi (Telugu-Kannada New Year)', cat: 'festival' },
    { id: 'ramanavami', kind: 'lthithi', lmonth: 0, thithi: 8, ta: 'ஸ்ரீ ராம நவமி', en: 'Sri Rama Navami', cat: 'festival' },
    { id: 'krishna', kind: 'lthithi', lmonth: 4, thithi: 22, at: 'midnight', ta: 'கிருஷ்ண ஜெயந்தி', en: 'Krishna Jayanthi', cat: 'major' },
    { id: 'vinayagar', kind: 'lthithi', lmonth: 5, thithi: 3, at: 'madhyahna', ta: 'விநாயகர் சதுர்த்தி', en: 'Vinayagar Chathurthi', cat: 'major' },
    { id: 'mahalaya', kind: 'lthithi', lmonth: 5, thithi: 29, at: 'daytime', ta: 'மகாளய அமாவாசை', en: 'Mahalaya Amavasai', cat: 'festival' },
    { id: 'navaratri', kind: 'lthithi', lmonth: 6, thithi: 0, ta: 'நவராத்திரி ஆரம்பம்', en: 'Navaratri begins', cat: 'festival' },
    { id: 'ayudha', kind: 'lthithi', lmonth: 6, thithi: 8, at: 'aparahna', ta: 'சரஸ்வதி · ஆயுத பூஜை', en: 'Saraswathi · Ayudha Pooja', cat: 'major' },
    { id: 'vijaya', kind: 'lthithi', lmonth: 6, thithi: 9, at: 'aparahna', ta: 'விஜயதசமி', en: 'Vijayadasami', cat: 'major' },
    { id: 'deepavali', kind: 'lthithi', lmonth: 6, thithi: 28, ta: 'தீபாவளி', en: 'Deepavali', cat: 'major' },
    { id: 'skanda', kind: 'lthithi', lmonth: 7, thithi: 5, ta: 'கந்த சஷ்டி · சூரசம்ஹாரம்', en: 'Skanda Sashti · Soorasamharam', cat: 'major' },
    { id: 'shivaratri', kind: 'lthithi', lmonth: 10, thithi: 28, at: 'midnight', ta: 'மகா சிவராத்திரி', en: 'Maha Shivaratri', cat: 'major' }
  ];

  const VRATHAM = {
    amavasai: { ta: 'அமாவாசை', en: 'Amavasai' }, pournami: { ta: 'பௌர்ணமி', en: 'Pournami' },
    ekadasi: { ta: 'ஏகாதசி', en: 'Ekadasi' }, pradosham: { ta: 'பிரதோஷம்', en: 'Pradosham' },
    sankatahara: { ta: 'சங்கடஹர சதுர்த்தி', en: 'Sankatahara Chathurthi' }, sashti: { ta: 'சஷ்டி விரதம்', en: 'Sashti' },
    karthigai: { ta: 'கிருத்திகை', en: 'Karthigai (monthly)' }, thiruvonam: { ta: 'திருவோணம்', en: 'Thiruvonam' },
    chathurthi: { ta: 'சதுர்த்தி', en: 'Chathurthi' }, aadivelli: { ta: 'ஆடி வெள்ளி', en: 'Aadi Velli' }, shivaratri: { ta: 'மாத சிவராத்திரி', en: 'Masa Shivaratri' }
  };

  // Gregorian-fixed or computed Christian dates (shown for every region)
  function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return [y, mo, da]; }

  // Main: build every event of a Gregorian year for a location
  function buildYear(loc, year) {
    const days = []; let [y, m, d] = [year, 1, 1];
    // Include the tail of the previous year so Tamil months that started in December resolve
    while (y === year) { days.push([y, m, d]); [y, m, d] = P.addDays(y, m, d, 1); }
    const info = days.map(([yy, mm, dd]) => ({ ymd: [yy, mm, dd], key: `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`, p: P.day(loc, yy, mm, dd), t: P.tamilDate(loc, yy, mm, dd) }));
    const events = {}; const add = (key, ev) => (events[key] = events[key] || []).push(ev);
    const lunarCache = {}; const lunar = i => lunarCache[i] ?? (lunarCache[i] = P.lunarMonth(loc, ...info[i].ymd));
    const thithiAtSunset = i => Math.floor(P.phase(info[i].p.set) / 12);
    const thithiAtMidnight = i => { const [a, b, c] = P.addDays(...info[i].ymd, 1); return Math.floor(P.phase(P.localToUtc(loc.tz, a, b, c, 0, 0)) / 12); };
    const thithiAtMoonrise = i => info[i].p.moonRise ? Math.floor(P.phase(info[i].p.moonRise) / 12) : -1;
    // Sunrise thithi, treating a skipped (kshaya) thithi as observed on the day it begins
    const kshaya = (i, t) => { const nx = info[i + 1]; return !!nx && info[i].p.thithi.idx === (t + 29) % 30 && nx.p.thithi.idx === (t + 1) % 30; };
    const sunriseHas = (i, t) => info[i].p.thithi.idx === t || kshaya(i, t);
    const thithiAtNoon = (i) => { const p = info[i].p; return Math.floor(P.phase((p.rise + p.set) / 2) / 12); };
    // Share of a daytime window (fractions of sunrise→sunset) during which thithi t runs, 0..1.
    // Madhyahna = 2/5–3/5 of daytime (midday), Aparahna = 3/5–4/5 (afternoon), the windows the shastra rules use.
    const share = (i, t, a, b) => { const x = info[i]; if (!x) return 0; const p = x.p, D = p.set - p.rise; let n = 0;
      for (let k = 0; k <= 8; k++) if (Math.floor(P.phase(p.rise + D * (a + (b - a) * k / 8)) / 12) === t) n++; return n / 9; };
    const madhyahna = (i, t) => share(i, t, 0.4, 0.6), aparahna = (i, t) => share(i, t, 0.6, 0.8), daytime = (i, t) => share(i, t, 0, 1);
    // Share of a night-time window (fractions of sunset→next sunrise): pradosha kaal = the first 1/5 of the night
    const nshare = (i, t, a, b) => { const x = info[i]; if (!x) return 0; const s0 = x.p.set, s1 = info[i + 1] ? info[i + 1].p.rise : s0 + 12 * 3600e3, N = s1 - s0; let n = 0;
      for (let k = 0; k <= 8; k++) if (Math.floor(P.phase(s0 + N * (a + (b - a) * k / 8)) / 12) === t) n++; return n / 9; };
    const pradoshaKaal = (i, t) => nshare(i, t, 0, 0.2), night = (i, t) => nshare(i, t, 0, 1);
    // The one day of an occurrence that covers a window best (ties → the earlier day); none covered → the sunrise day
    const best = (i, t, f) => { const c = (j) => f(j, t); return (c(i) > 0 && !(c(i - 1) >= c(i)) && !(c(i + 1) > c(i))) || (sunriseHas(i, t) && !(i > 0 && sunriseHas(i - 1, t)) && !c(i - 1) && !c(i) && !c(i + 1)); };
    const starAt = (t) => Math.floor(P.sidMoon(t) / (360 / 27));
    // Share of the day (sunrise→sunset) and of the night (sunset→next sunrise) during which star s is up, 0..1 each
    const sDay = (j, s) => { const x = info[j]; if (!x) return 0; const p = x.p, D = p.set - p.rise; let n = 0; for (let k = 0; k <= 12; k++) if (starAt(p.rise + D * k / 12) === s) n++; return n / 13; };
    const sNight = (j, s) => { const x = info[j]; if (!x) return 0; const s0 = x.p.set, s1 = info[j + 1] ? info[j + 1].p.rise : s0 + 12 * 3600e3, N = s1 - s0; let n = 0; for (let k = 0; k <= 12; k++) if (starAt(s0 + N * k / 12) === s) n++; return n / 13; };
    // The one day of a star's stay that scores best (ties → the earlier day)
    const bestS = (i, s, f) => { const c = (j) => f(j, s); return c(i) > 0 && !(c(i - 1) >= c(i)) && !(c(i + 1) > c(i)); };
    const starAtNight = (i) => { const p = info[i].p, nr = info[i + 1] ? info[i + 1].p.rise : p.set + 12 * 3600e3; return starAt((p.set + nr) / 2); };
    // Aparahna (afternoon) — the time Vijayadasami & Saraswathi Pooja are reckoned at
    const thithiAtAparahna = i => { const p = info[i].p; return Math.floor(P.phase(p.rise + 0.7 * (p.set - p.rise)) / 12); };

    for (const r of RULES) {
      let hits = [];
      if (r.kind === 'solar') {
        info.forEach((x, i) => { if (r.day === 0) { const n = info[i + 1]; if (n && n.t.monthIdx === r.month && n.t.day === 1) hits.push(i); }
          else if (x.t.monthIdx === r.month && x.t.day === r.day) hits.push(i); });
      } else if (r.kind === 'star') {
        const groups = {};
        info.forEach((x, i) => { if (x.t.monthIdx !== r.month) return;
          const st = t => Math.floor(P.sidMoon(t) / (360 / 27));
          const hit = r.at === 'set' ? st(x.p.set) === r.star : (st(x.p.rise) === r.star || st(x.p.set) === r.star);
          if (hit) { const g = x.t.year[1]; (groups[g] = groups[g] || []).push(i); } });
        // When the star occurs twice in the month, take the one nearest the full moon
        Object.values(groups).forEach(list => { const mid = j => (info[j].p.rise + info[j].p.set) / 2; list.sort((a, b) => Math.abs(P.phase(mid(a)) - 180) - Math.abs(P.phase(mid(b)) - 180)); hits.push(list[0]); });
      } else if (r.kind === 'sthithi') {
        info.forEach((x, i) => { const ok = r.at === 'daytime' ? best(i, r.thithi, daytime) : sunriseHas(i, r.thithi); if (x.t.monthIdx === r.month && ok && !(i > 0 && hits.includes(i - 1))) hits.push(i); });
      } else if (r.kind === 'lthithi') {
        info.forEach((x, i) => {
          const ok = r.at === 'midnight' ? thithiAtMidnight(i) === r.thithi : r.at === 'aparahna' ? thithiAtAparahna(i) === r.thithi
            : r.at === 'madhyahna' ? best(i, r.thithi, madhyahna) : r.at === 'daytime' ? best(i, r.thithi, daytime) : sunriseHas(i, r.thithi);
          // A skipped thithi belongs to the lunar month of the following day
          const lm = (r.at || !kshaya(i, r.thithi)) ? lunar(i) : (info[i + 1] ? lunar(i + 1) : -1);
          if (ok && !(i > 0 && hits.includes(i - 1)) && lm === r.lmonth) hits.push(i);
        });
      }
      hits.forEach(i => add(info[i].key, { id: r.id, ta: r.ta, en: r.en, cat: r.cat }));
    }

    // v1.16.3 · Parigaram vratams (married women's nombus)
    // Karadaiyan Nombu: the day (sunrise to next sunrise) in which the sun enters Meenam (Maasi ends, Panguni begins).
    // `at` = the exact month-change moment (the thread is tied then; it can fall after midnight).
    info.forEach((x, i) => { const n = info[i + 1]; if (!n) return;
      if (Math.floor(P.sidSun(x.p.rise) / 30) === 10 && Math.floor(P.sidSun(n.p.rise) / 30) === 11)
        add(x.key, { id: 'karadaiyan', ta: 'காரடையான் நோன்பு', en: 'Karadaiyan Nombu', cat: 'festival', at: P.nextCrossing(P.sidSun, 330, x.p.rise, 1.2) }); });
    // Varalakshmi Viratham: the Friday on or before the Shravana (Aavani) Pournami (Pournami at sunrise; 2026: 28 Aug, 2027: 13 Aug).
    info.forEach((x, i) => { if (!sunriseHas(i, 14) || (i > 0 && sunriseHas(i - 1, 14)) || lunar(i) !== 4) return;
      for (let k = i; k >= 0 && k > i - 7; k--) { const [yy, mm, dd] = info[k].ymd; if (new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay() === 5) { add(info[k].key, { id: 'varalakshmi', ta: 'வரலட்சுமி விரதம்', en: 'Varalakshmi Viratham', cat: 'festival' }); break; } } });
    // Kedara Gowri Nombu: Deepavali Amavasai — the first day of Aswayuja (lunar month 6) on which Amavasai holds at sunset.
    { let done = false; info.forEach((x, i) => { if (!done && thithiAtSunset(i) === 29 && lunar(i) === 6) { done = true; add(x.key, { id: 'kedaragowri', ta: 'கேதார கௌரி நோன்பு', en: 'Kedara Gowri Nombu', cat: 'festival' }); } }); }

    // Recurring vrathams
    info.forEach((x, i) => {
      // When a thithi spans two sunrises (vriddhi), the vratham is kept on the first day
      const first = (i, t) => sunriseHas(i, t) && !(i > 0 && sunriseHas(i - 1, t));
      // Amavasai: the day Amavasai covers more of the daytime (sunrise → sunset), as Tamil calendars mark it
      if (best(i, 29, daytime)) add(x.key, { id: 'amavasai', ...VRATHAM.amavasai, cat: 'vratham' });
      // Pournami viratham: the day Pournami covers midday (madhyahna)
      if (best(i, 14, madhyahna)) add(x.key, { id: 'pournami', ...VRATHAM.pournami, cat: 'vratham' });
      // Ekadasi (Smartha, as Tamil homes keep it): the last day Ekadasi holds at sunrise (a skipped one: the day it runs),
      // moved one day earlier when Dwadasi is already gone by the next sunrise, so the fast can still be broken on Dwadasi
      for (const t of [10, 25]) {
        const day = (j) => !!info[j] && sunriseHas(j, t) && !(info[j + 1] && sunriseHas(j + 1, t));
        const noDw = (j) => !!info[j + 1] && info[j + 1].p.thithi.idx !== t + 1;
        if ((day(i) && !noDw(i)) || (day(i + 1) && noDw(i + 1) && !day(i))) add(x.key, { id: 'ekadasi', ...VRATHAM.ekadasi, cat: 'vratham' });
      }
      // Pradosham: the day Trayodasi covers pradosha kaal (the evening after sunset) best; none → the day it holds at sunrise
      if (best(i, 12, pradoshaKaal) || best(i, 27, pradoshaKaal)) add(x.key, { id: 'pradosham', ...VRATHAM.pradosham, cat: 'vratham' });
      // Sankatahara: the evening Theipirai Chathurthi holds at moonrise (the fast ends on seeing the moon).
      // At moonrise on two evenings → the earlier one; at neither → the day it holds at sunrise.
      // (2027 check: the evening rule below matches the Tamil Nadu calendars 12/12; moonrise alone missed one)
      if (best(i, 18, pradoshaKaal)) add(x.key, { id: 'sankatahara', ...VRATHAM.sankatahara, cat: 'vratham' });
      // Sashti of both fortnights (Skanda Sashti rule): the day Sashti begins between sunrise and sunset, else the day it holds at sunrise
      // As Tamil Nadu calendars mark it: Valarpirai Sashti on the day it holds at sunrise (first day if two);
      // Theipirai Sashti on the day it covers midday (madhyahna) best
      if (first(i, 5) || best(i, 20, madhyahna)) add(x.key, { id: 'sashti', ...VRATHAM.sashti, cat: 'vratham' });
      // Valarpirai Chathurthi (Vinayagar): the day it covers more of madhyahna (the middle fifth of daytime), the classic rule;
      // if it misses madhyahna on both days, the day it holds at sunrise
      if (best(i, 3, madhyahna)) add(x.key, { id: 'chathurthi', ...VRATHAM.chathurthi, cat: 'vratham' });
      // Thiruvonam star (Perumal)
      // (the day whose day + following night hold the star longest)
      if (bestS(i, 21, (j, s) => sDay(j, s) + sNight(j, s))) add(x.key, { id: 'thiruvonam', ...VRATHAM.thiruvonam, cat: 'vratham' });
      // Fridays of Aadi (Amman)
      if (x.t.monthIdx === 3 && new Date(Date.UTC(...x.ymd.map((v, j) => j === 1 ? v - 1 : v))).getUTCDay() === 5) add(x.key, { id: 'aadivelli', ...VRATHAM.aadivelli, cat: 'vratham' });
      // Kiruthigai
      // (lamp night: the day whose night, sunset → next sunrise, holds the star longest)
      if (bestS(i, 2, sNight)) add(x.key, { id: 'karthigai', ...VRATHAM.karthigai, cat: 'vratham' });
      // Masik Sivaratri: Theipirai Chathurdasi at midnight (Nishita); one that misses every midnight → the night it covers most
      { const md = (j) => !!info[j] && thithiAtMidnight(j) === 28;
        if ((md(i) && !md(i - 1)) || (!md(i - 1) && !md(i) && !md(i + 1) && best(i, 28, night))) add(x.key, { id: 'shivaratri_m', ...VRATHAM.shivaratri, cat: 'vratham' }); }
    });

    // One mark per occurrence: a viratham found again within 3 days (an evening rule meeting a sunrise rule,
    // or moonrise quirks far from the equator) keeps only its first day, so reminders never ring twice
    { const once = ['ekadasi', 'sankatahara', 'chathurthi', 'karthigai', 'amavasai', 'pournami', 'thiruvonam', 'sashti', 'shivaratri_m', 'pradosham'], last = {};
      Object.keys(events).sort().forEach((k) => { const day = Date.parse(k) / 864e5;
        events[k] = events[k].filter((e) => { if (!once.includes(e.id)) return true; const ok = !(last[e.id] != null && day - last[e.id] <= 3); if (ok) last[e.id] = day; return ok; });
        if (!events[k].length) delete events[k]; }); }

    // Tamil Nadu calendar corrections (Indian cities only). A few days in a year cannot come from any single rule, because
    // the Tamil Nadu calendars work from Vakya thithi times; those days are pinned here, checked against the published
    // 2027 monthly sheets. [day to mark, viratham id, day to remove (or null), second day of a two-day viratham]
    // Add a new year's corrections only after comparing every day of that year against a printed Tamil calendar (see the handover).
    const FIX = {
      2027: [['2027-01-06', 'shivaratri_m', '2027-01-05'], ['2027-12-26', 'shivaratri_m', '2027-12-25'], ['2027-01-13', 'sashti', '2027-01-14'],
        ['2027-07-16', 'pradosham', '2027-07-15'], ['2027-10-18', 'karthigai', '2027-10-17'], ['2027-05-05', 'amavasai', null, true],
        ['2027-01-19', 'ekadasi', null, true], ['2027-06-15', 'ekadasi', null, true], ['2027-08-13', 'ekadasi', null, true]],
    };
    if (loc.tz === 'Asia/Kolkata' && FIX[year]) for (const [on, id, off, alt] of FIX[year]) {
      if (off && events[off]) { events[off] = events[off].filter((e) => e.id !== id); if (!events[off].length) delete events[off]; }
      if (!(events[on] || []).some((e) => e.id === id)) add(on, { id, ...VRATHAM[id === 'shivaratri_m' ? 'shivaratri' : id], cat: 'vratham', ...(alt ? { alt: true } : {}) });
    }

    // Christian observances shared by Tamil Christians everywhere
    const [ey, em, ed] = easter(year); const gf = P.addDays(ey, em, ed, -2);
    const k = (a, b, c) => `${a}-${String(b).padStart(2, '0')}-${String(c).padStart(2, '0')}`;
    add(k(...gf), { id: 'goodfriday', ta: 'புனித வெள்ளி', en: 'Good Friday', cat: 'festival' });
    add(k(ey, em, ed), { id: 'easter', ta: 'ஈஸ்டர்', en: 'Easter', cat: 'festival' });
    add(k(year, 9, 8), { id: 'velankanni', ta: 'வேளாங்கண்ணி மாதா திருவிழா', en: 'Velankanni Feast', cat: 'festival' });
    add(k(year, 12, 25), { id: 'christmas', ta: 'கிறிஸ்துமஸ்', en: 'Christmas', cat: 'festival' });
    return { info, events };
  }

  root.Festivals = { RULES, buildYear, easter };
  if (typeof module !== 'undefined') module.exports = root.Festivals;
})(typeof globalThis !== 'undefined' ? globalThis : this);
