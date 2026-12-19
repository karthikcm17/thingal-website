/* Thingal — core: turns the panchangam engine's raw results into what the screens show.
   Depends on (loaded before this file): astronomy.browser.min.js, engine/panchang.js, engine/festivals.js, engine/data.js */
(function () {
  const P = window.Panchang, F = window.Festivals, D = window.TCData;
  const N = P.N;

  const CITIES = D.CITIES;
  const DEFAULT_CITY = 'trichy';
  const cityById = (id) => CITIES.find((c) => c.id === id) || CITIES.find((c) => c.id === DEFAULT_CITY);
  const fmt = (tz, ms) => P.fmtTime(tz, ms, true);

  function nowIn(tz, ms) { const p = P.tzParts(tz, ms); return { y: p.y, m: p.m, d: p.d, ms }; }
  function addDays(y, m, d, n) { const t = new Date(Date.UTC(y, m - 1, d + n)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
  const keyOf = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  function thithiName(i) { if (i === 14) return ['பௌர்ணமி', 'Pournami']; if (i === 29) return ['அமாவாசை', 'Amavasai']; return N.thithi[i % 15]; }
  const overlaps = (a, s, e) => s < a[1] && e > a[0];

  /** 8 Gowri slots with a plain verdict each. */
  function slotsOf(p) {
    return p.gowri.map((g) => {
      const [ta, en, good] = g.name;
      let tone = good ? 'good' : 'avoid', title = good ? 'Good time' : 'Avoid';
      let note = good ? `${en} Gowri. Nalla Neram, good for new work, travel and purchases.` : `${en} Gowri. Not for important starts.`;
      // use: one plain line in both languages, shown to people ("what can I do now?")
      let use = good ? ['Good for new work, travel and buying', 'புது வேலை, பயணம், பொருள் வாங்க நல்லது'] : ['Not for important starts', 'முக்கிய காரியம் தொடங்க வேண்டாம்'];
      if (g.key === 'rahu') { tone = 'avoid'; title = 'Avoid'; note = 'Rahu Kalam. Do not begin anything new.'; use = ['Do not begin anything new', 'புதிதாக எதுவும் தொடங்க வேண்டாம்']; }
      else if (overlaps(p.yama, g.start, g.end)) { tone = 'mixed'; title = 'Mixed'; note = `${en} Gowri, but Yamagandam. Keep new starts for later.`; use = ['Yamagandam too — keep new starts for later', 'எமகண்டமும் உண்டு — புது தொடக்கம் பிறகு']; }
      else if (!good && overlaps(p.kuligai, g.start, g.end)) { note = `${en} Gowri, with Kuligai. Routine work only.`; use = ['Kuligai too — routine work only', 'குளிகையும் உண்டு — வழக்கமான வேலை மட்டும்']; }
      return { key: g.key, ta, en, start: g.start, end: g.end, tone, title, note, use };
    });
  }

  /* Festivals: one year takes ~1 s to compute, so it runs after the first paint and is cached in memory and on the phone. */
  const yearCache = new Map();
  // Bump EV_V whenever the viratham/festival rules change, so phones recompute instead of showing stored dates.
  // v3 (v1.15.2): one engine with the textbook rules published online panchangams use (see festivals.js).
  const EV_V = 'v6';
  try { Object.keys(localStorage).filter((k) => k.startsWith('nn.ev.') && !k.endsWith('.' + EV_V)).forEach((k) => localStorage.removeItem(k)); } catch (e) {}
  function eventsFor(city, y) {
    const k = city.id + '|' + y;
    if (yearCache.has(k)) return yearCache.get(k);
    try { const raw = localStorage.getItem('nn.ev.' + k + '.' + EV_V); if (raw) { const v = JSON.parse(raw); yearCache.set(k, v); return v; } } catch (e) {}
    return null;
  }
  function computeYear(city, y) {
    const k = city.id + '|' + y;
    if (!yearCache.has(k)) {
      const ev = F.buildYear(city, y).events;
      yearCache.set(k, ev);
      try { localStorage.setItem('nn.ev.' + k + '.' + EV_V, JSON.stringify(ev)); } catch (e) {}
    }
    return yearCache.get(k);
  }
  /* Same work in a background worker (falls back to the page if workers are not available). */
  let worker = null, wid = 0; const waits = new Map();
  function getWorker() {
    if (worker !== null) return worker;
    try {
      worker = new Worker('js/fest-worker.js');
      worker.onmessage = (e) => { const { id, k, ev } = e.data || {}, w = waits.get(id); if (!w) return; waits.delete(id); if (ev) { yearCache.set(k, ev); try { localStorage.setItem('nn.ev.' + k + '.' + EV_V, JSON.stringify(ev)); } catch (x) {} w.done(); } else w.fallback(); };
      worker.onerror = () => { worker = false; const ws = [...waits.values()]; waits.clear(); ws.forEach((w) => w.fallback()); };
    } catch (e) { worker = false; }
    return worker;
  }
  function computeYearAsync(city, y) {
    const k = city.id + '|' + y;
    if (yearCache.has(k) || eventsFor(city, y)) return Promise.resolve(yearCache.get(k));
    return new Promise((res) => {
      const fallback = () => setTimeout(() => res(computeYear(city, y)), 0), w = getWorker();
      if (!w) return fallback();
      const id = ++wid; waits.set(id, { done: () => res(yearCache.get(k)), fallback });
      w.postMessage({ id, k, cityId: city.id, y });
    });
  }
  const isViratham = (e) => e.cat === 'vratham';
  const clean = (s) => s.replace(' (monthly)', '');

  function holidayOn(city, y, m, d) {
    const yr = D.HOLIDAYS[y]; const list = yr && yr[city.country];
    const md = `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (list) { const h = list.list.find((x) => x.d === md); if (h) return { ta: h.ta, en: h.en }; }
    if (!yr && city.country === 'IN') {
      const fixed = { '01-01': ['ஆங்கிலப் புத்தாண்டு', 'New Year’s Day'], '01-26': ['குடியரசு தினம்', 'Republic Day'], '05-01': ['மே தினம்', 'May Day'], '08-15': ['சுதந்திர தினம்', 'Independence Day'], '10-02': ['காந்தி ஜெயந்தி', 'Gandhi Jayanti'], '12-25': ['கிறிஸ்துமஸ்', 'Christmas'] };
      if (fixed[md]) return { ta: fixed[md][0], en: fixed[md][1] };
    }
    return null;
  }

  function dayInfo(city, y, m, d) {
    const p = P.day(city, y, m, d), t = P.tamilDate(city, y, m, d), slots = slotsOf(p);
    const ev = eventsFor(city, y);
    return {
      y, m, d, wd: p.wd, weekday: N.weekdays[p.wd], tamilMonth: t.month, tamilDay: t.day, tamilYear: t.year,
      rise: p.rise, set: p.set,
      thithi: { name: thithiName(p.thithi.idx), idx: p.thithi.idx, start: p.thithi.start, end: p.thithi.end, next: thithiName(p.thithi.next), waxing: p.thithi.idx < 15 },
      star: { name: N.stars[p.star.idx], end: p.star.end }, yogam: N.yogam[p.yogam.idx],
      rahu: p.rahu, yama: p.yama, kuligai: p.kuligai, slots, nalla: slots.filter((s) => s.tone === 'good'),
      moonPhase: P.phase(p.rise + (p.set - p.rise) / 2),
      events: ev ? ev[keyOf(y, m, d)] || [] : null, holiday: holidayOn(city, y, m, d),
    };
  }
  const sameDay = (city, ms, y, m, d) => P.localDateKey(city.tz, ms) === keyOf(y, m, d);
  const till = (city, ms, y, m, d) => (sameDay(city, ms, y, m, d) ? '' : 'next day ') + fmt(city.tz, ms);

  function hijri(y, m, d) {
    try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(Date.UTC(y, m - 1, d, 12))); } catch (e) { return ''; }
  }

  function upcoming(city, y, m, d, days, max) {
    const out = [];
    for (let i = 1; i <= days && out.length < max; i++) {
      const t = addDays(y, m, d, i); const ev = eventsFor(city, t.y);
      const list = (ev && ev[keyOf(t.y, t.m, t.d)]) || [];
      const pick = list.find((e) => e.id !== 'christmas');
      if (pick) { const p = P.day(city, t.y, t.m, t.d); out.push({ ...t, wd: p.wd, e: pick, phase: P.phase(p.rise + (p.set - p.rise) / 2) }); }
    }
    return out;
  }

  window.NN = { P, N, CITIES, cityById, fmt, nowIn, addDays, keyOf, dayInfo, eventsFor, computeYear, computeYearAsync, isViratham, clean, sameDay, till, hijri, upcoming };
})();
