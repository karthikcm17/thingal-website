/* Thingal — the app: settings, routing and every screen.
   Data comes from NN (core.js) and the panchangam engine; colours only from css/theme.css tokens. */
(function () {
  'use strict';
  const P = NN.P, N = NN.N, D = window.TCData;
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MON_TA = ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'];
  const WD3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const WD3_TA = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];
  const WDL_TA = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
  const MON_TA3 = ['ஜன', 'பிப்', 'மார்', 'ஏப்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக', 'செப்', 'அக்', 'நவ', 'டிச'];

  /* ---------------- settings (saved on the phone) ---------------- */
  const DEF = {
    onboarded: false, name: '', lang: 'both', theme: 'system', wgTheme: 'auto', myRasi: null, size: 'normal', city: 'trichy', festRule: 'city', showIndia: true,
    hol: null, h24: false, tamilNum: false, birth: null, family: [], premium: false,
    rem: { ekadasi: true, pradosham: true, sashti: true, sankatahara: true, amavasai: true, pournami: true, karthigai: true, shivaratri_m: true, karadaiyan: false, varalakshmi: false, kedaragowri: false },
    remWhen: 'both', remFest: true, morning: true, mornAt: '06:00', kuralOn: true, kuralAt: '07:30', remDaily: false, remRahu: false, remChandra: true, seen: 0,
    rems: [], water: { on: false, goal: 8, every: 90, from: '07:00', to: '22:00' }, wlog: {}, rlog: {}, notes: {},
    dates: [], tick: {}, matches: [],   // important family dates; ticked pooja items per festival
  };
  let S = DEF;
  try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem('nn.s.v1') || '{}')); S.rem = Object.assign({}, DEF.rem, S.rem); } catch (e) {}
  if (S.festRule === 'lk') S.festRule = 'city';
  if (!S.firstAt) S.firstAt = Date.now();   // v1.17: install day, for the review prompt
  /* v1.17: ask for a Play review only at a happy moment (a lamp lit, a porutham shared, a week of use),
     never in the first 3 days, at most once in 60 days, never twice in a session. Google may still not show it. */
  /* v1.17: interstitial after a greeting was sent, shown when the person leaves that page (a natural break) */
  let interNext = null;
  function maybeInter() {
    if (!window.Platform || !Platform.isNative || !Platform.interstitial) return;
    const D = 864e5, now = Date.now(), tk = new Date().toDateString(); S.inter = S.inter && S.inter.d === tk ? S.inter : { d: tk, n: 0, at: 0 };
    if (now - (S.firstAt || now) < 2 * D || S.inter.n >= 3 || now - S.inter.at < 15 * 60000) return;
    S.inter.n++; S.inter.at = now; try { localStorage.setItem('nn.s.v1', JSON.stringify(S)); } catch (e) {}
    setTimeout(() => Platform.interstitial(), 400);
  }
  let reviewAsked = false;
  function askReview() {
    if (reviewAsked || !window.Platform || !Platform.isNative || !Platform.review) return;
    const D = 864e5, now = Date.now();
    if (now - (S.firstAt || now) < 3 * D || (S.revAt && now - S.revAt < 60 * D)) return;
    reviewAsked = true; S.revAt = now; try { localStorage.setItem('nn.s.v1', JSON.stringify(S)); } catch (e) {}
    setTimeout(() => Platform.review(), 1200);
  }
  if (S.holV !== 2) { S.hol = null; S.holV = 2; }
  // Premium is on when: bought on Google Play, OR a free pass from videos is still running,
  // OR the TEST_PREMIUM switch in js/config.js is on (testing only: the release check refuses to build with it on).
  // only inside the phone app, so the public website never shows Premium as open
  const TEST_PREM = !!(window.NN_CONFIG || {}).TEST_PREMIUM && !!(window.Platform && Platform.isNative);
  const isPrem = () => TEST_PREM || S.premium || (S.premUntil && Date.now() < S.premUntil) || (S.giftUntil && Date.now() < S.giftUntil);
  // free: you + 1 family member; a second member onwards needs Premium
  const canAddFam = () => isPrem() || (S.family || []).length < 1;
  const passLeft = () => { const ms = (S.premUntil || 0) - Date.now(); return ms <= 0 ? '' : ms < 48 * 36e5 ? `${Math.max(1, Math.round(ms / 36e5))} ${t('h left', 'மணி')}` : `${Math.ceil(ms / 864e5)} ${t('days left', 'நாள்')}`; };
  const save = () => { const j = JSON.stringify(S); try { localStorage.setItem('nn.s.v1', j); } catch (e) {} if (window.Platform) { Platform.backup('nn.s.v1', j); clearTimeout(save._n); save._n = setTimeout(planNotifications, 1500); } };

  // phones with 3 GB of memory or less (or a 4-core CPU) get lighter looping animations
  try { if ((navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)) document.documentElement.classList.add('lite'); } catch (e) {}
  /* ---------------- helpers ---------------- */
  const qs = new URLSearchParams(location.search);
  const AT = qs.get('at') ? Date.parse(qs.get('at')) : null;
  const now = () => (AT && !isNaN(AT) ? AT : Date.now());
  const city = () => NN.cityById(S.city);
  const abroad = () => city().country !== 'IN';
  // Festivals and virathams for every city in India come from Chennai, as the Tamil Nadu calendars print one date for the state
  const evCity = () => (S.festRule === 'tn' || !abroad() ? NN.cityById('chennai') : city());
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const t = (en, ta) => (S.lang === 'ta' ? ta : en);
  const bi = (en, ta) => (S.lang === 'both' ? `${en}<span class="tl">${ta}</span>` : t(en, ta));
  const nm = (pair) => (S.lang === 'ta' ? pair[0] : pair[1]);                 // engine names are [ta, en]
  const TN = '௦௧௨௩௪௫௬௭௮௯';
  const num = (n) => (S.tamilNum ? String(n).replace(/\d/g, (d) => TN[d]) : String(n));
  const hm = (ms, c) => P.fmtTime((c || city()).tz, ms, !S.h24);
  const nb = (s) => s.replace(/ /g, ' ');
  const rng = (a, b) => { const x = hm(a), y = hm(b); return !S.h24 && x.slice(-2) === y.slice(-2) ? `${nb(x.slice(0, -3))} – ${nb(y)}` : `${nb(x)} – ${nb(y)}`; };
  const keyOf = NN.keyOf, addDays = NN.addDays;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return { y, m, d }; };
  /* 'till 4:12 AM', or 'till 4:12 AM next day' (மறுநாள்) when the time falls after midnight — in the user's language */
  // v1.16.3: two or more days ahead (a Moon sign lasts ~2¼ days) shows the date itself, never "next day"
  const tillL = (c, ms, y, m, d) => { if (NN.sameDay(c, ms, y, m, d)) return NN.fmt(c.tz, ms); const n1 = NN.addDays(y, m, d, 1);
    if (NN.sameDay(c, ms, n1.y, n1.m, n1.d)) return t(`${NN.fmt(c.tz, ms)} next day`, `மறுநாள் ${NN.fmt(c.tz, ms)}`);
    const q = P.tzParts(c.tz, ms); return t(`${q.d} ${MON[q.m - 1].slice(0, 3)}, ${NN.fmt(c.tz, ms)}`, `${q.d} ${MON_TA3[q.m - 1]} ${NN.fmt(c.tz, ms)}`); };
  const tillW = (c, ms, y, m, d) => t(`till ${tillL(c, ms, y, m, d)}`, `${tillL(c, ms, y, m, d)} வரை`);
  const dayDiff = (a, b) => Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 864e5);
  const today = () => NN.nowIn(city().tz, now());
  const inDays = (n) => (n === 0 ? t('Today', 'இன்று') : n === 1 ? t('Tomorrow', 'நாளை') : t(`in ${n} days`, `${n} நாளில்`));
  // short weekday / month in the reader's language (Tamil only when the app is in Tamil; 'both' reads English first)
  // a festival name for list rows: 'Mattu Pongal · Thiruvalluvar Day' shows the second name on its own small line
  const nm2 = (e) => { const [a, ...b] = nm([e.ta, NN.clean(e.en)]).split(' · '); return esc(a) + (b.length ? `<small>${esc(b.join(' · '))}</small>` : ''); };
  const wdS = (i) => (S.lang === 'ta' ? WD3_TA[i] : WD3[i]);
  const monS = (m) => (S.lang === 'ta' ? MON_TA3[m - 1] : MON[m - 1].slice(0, 3));
  const wdOf = (o) => new Date(Date.UTC(o.y, o.m - 1, o.d)).getUTCDay();
  const fmtDate = (o, withYear) => (S.lang === 'ta' ? `${WDL_TA[wdOf(o)]}, ${o.d} ${MON_TA[o.m - 1]}` : `${WD3[wdOf(o)]}, ${o.d} ${MON[o.m - 1].slice(0, 3)}`) + (withYear ? ' ' + o.y : '');

  const Sv = (d, sw) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 1.7}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const WA = '<svg class="wa" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.3 4.8 4.9-1.3A9.8 9.8 0 1 0 12 2.2zm0 17.9a8.1 8.1 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8.1 8.1 0 1 1 12 20.1zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 12 12 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.3z"/></svg>';
  const I = {
    today: Sv('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'),
    cal: Sv('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>'),
    me: Sv('<path d="M12 3l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 8.3l5-.7z"/>'),
    explore: Sv('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'),
    bell: Sv('<path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 004 0"/>'),
    bellOff: Sv('<path d="M6 8a6 6 0 0110.3-4.2M18 9.5c.2 5.4 3 6.5 3 6.5H8"/><path d="M6 8c0 7-3 8-3 8h2"/><path d="M10 20a2 2 0 004 0"/><path d="M3 3l18 18"/>'),
    pin: Sv('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    down: Sv('<path d="M6 9l6 6 6-6"/>'), left: Sv('<path d="M15 6l-6 6 6 6"/>'), right: Sv('<path d="M9 6l6 6-6 6"/>'),
    share: Sv('<circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M8.3 10.8l6.4-3.6M8.3 13.2l6.4 3.6"/>'),
    spark: Sv('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>'),
    clock: Sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    gift: Sv('<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9zM12 9c2-4 6-4 6-1.5S14 9 12 9z"/>'),
    book: Sv('<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M8 7h7"/>'),
    flag: Sv('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
    gear: Sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/>'),
    pen: Sv('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    stop: Sv('<rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/>'),
    speak: Sv('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
    check: Sv('<path d="M4.5 12.5l4.5 4.5L19.5 6.5"/>'),
    lamp: Sv('<path d="M12 3c1.6 2 2.2 3.4 2.2 4.6A2.2 2.2 0 0 1 12 9.8a2.2 2.2 0 0 1-2.2-2.2C9.8 6.4 10.4 5 12 3z"/><path d="M3.5 12.5h17c-.8 3.6-4.2 6-8.5 6s-7.7-2.4-8.5-6z"/><path d="M9 21h6"/>'),
    users: Sv('<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c2.4.1 4.2 1.7 4.8 4.3"/>'),
    heart: Sv('<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>'),
    baby: Sv('<circle cx="12" cy="9" r="5"/><path d="M10 8.5h.01M14 8.5h.01M10.5 11c.9.6 2.1.6 3 0M7 20c1-3 3-4.5 5-4.5s4 1.5 5 4.5"/>'),
    lang: Sv('<path d="M4 5h9M8.5 3v2M6 5c0 4 3 7 6 8M11 5c-.5 3-3 7-6 8"/><path d="M13 21l4-9 4 9M14.5 18h5"/>'),
    moon: Sv('<path d="M20 14.5A8 8 0 119.5 4 6.5 6.5 0 0020 14.5z"/>'),
    text: Sv('<path d="M4 7V5h12v2M10 5v14M7 19h6M15 12v-1h6v1M18 11v8M16.5 19h3"/>'),
    globe: Sv('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>'),
    crown: Sv('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>'),
    info: Sv('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    star2: Sv('<circle cx="12" cy="12" r="2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'),
    trip: Sv('<path d="M3 20h18"/><path d="M12 20V9"/><path d="M12 9c-1-3-4-5-8-4 2 1 3 2 4 4M12 9c1-3 4-5 8-4-2 1-3 2-4 4M12 9c-2-2-5-2-7 0M12 9c2-2 5-2 7 0"/>'),
    play: Sv('<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>'),
    plus: Sv('<path d="M12 5v14M5 12h14"/>'), lock: Sv('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'),
    rate: Sv('<path d="M12 3l2.6 5.6 6 .6-4.5 4 1.3 6-5.4-3.1-5.4 3.1 1.3-6-4.5-4 6-.6z"/>'),
    shield: Sv('<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>'),
    loc: Sv('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/>'),
  };
  const moon = (ph, onLight) => window.UI.moon(ph, onLight);
  const TONE = { good: 'var(--seg-good)', avoid: 'var(--seg-bad)', mixed: 'var(--seg-mix)', neutral: 'var(--seg-neutral)' };
  const kolamSvg = (cls) => {
    // a small kambi kolam: a 3×3 dot grid with one continuous looping line around it
    let dots = ''; [30, 60, 90].forEach((x) => [30, 60, 90].forEach((y) => { dots += `<circle cx="${x}" cy="${y}" r="3"/>`; }));
    const p = 'M60 12 C80 12 108 40 108 60 C108 80 80 108 60 108 C40 108 12 80 12 60 C12 40 40 12 60 12 Z M60 45 C70 30 90 30 90 45 C90 60 75 60 60 75 C45 90 30 90 30 75 C30 60 45 60 60 45 Z M60 45 C45 30 30 30 30 45 C30 60 45 60 60 75 C75 90 90 90 90 75 C90 60 75 60 60 45 Z';
    return `<svg class="${cls || 'kolam'}" viewBox="0 0 120 120" aria-hidden="true"><path class="p" d="${p}"/>${dots}</svg>`;
  };

  /* App mark: a good day rising — gold sun over a teal horizon, with three kolam dots. Wordmark in English and Tamil. */
  const mark = (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="18" style="fill:var(--logo-bg)"/>
    <circle cx="22" cy="17" r="2.6" style="fill:var(--logo-dot)"/><circle cx="32" cy="12" r="2.6" style="fill:var(--logo-dot)"/><circle cx="42" cy="17" r="2.6" style="fill:var(--logo-dot)"/>
    <path d="M16 42a16 16 0 0 1 32 0z" style="fill:var(--logo-sun)"/><path d="M8 42h48" style="stroke:var(--logo-arc)" stroke-width="4" stroke-linecap="round"/>
    <path d="M16 50h32" style="stroke:var(--logo-arc)" stroke-width="3" stroke-linecap="round" opacity=".55"/></svg>`;
  const logo = () => `<a class="logo" href="#today" aria-label="Thingal"><img class="logo-img" src="icons/logo.webp" alt="" width="44" height="44"><span><b>Thingal</b><span class="ta">திங்கள்</span></span></a>`;

  /* ---------------- panchangam for the screens ---------------- */
  function holidayFor(y, m, d) {
    const md = `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, out = [];
    holCountries().forEach((cc) => {
      const yr = D.HOLIDAYS[y], list = yr && yr[cc];
      if (list && !list.observance) { const h = list.list.find((x) => x.d === md); if (h) out.push({ ta: h.ta, en: h.en, cc, note: h.note }); }
      else if (!list) { const h = fixedHolidays(cc).find((x) => x.d === md); if (h) out.push({ ta: h.ta, en: h.en, cc, fixed: true }); }
    });
    return out;
  }
  /* Years without a published list (2026, 2028…): show only holidays that fall on the same date every year. */
  const FIXED = /^(New Year’s Day|Jour de l’an|Neujahr|New Year|Republic Day|Independence Day|May Day|Labour Day|Workers’ Day|Fête du Travail|Tag der Arbeit|Gandhi Jayanti|Christmas|Christmas Day|Noël|1\. Weihnachtstag|2\. Weihnachtstag|Boxing Day|St Stephen’s Day|National Day|Canada Day|Malaysia Day|Australia Day|Anzac Day|Waitangi Day|Freedom Day|Youth Day|Heritage Day|Day of Reconciliation|National Women’s Day|Swiss National Day|Fête nationale|Armistice|Toussaint|Assomption|Victoire 1945|Tag der Deutschen Einheit|Remembrance Day|Veterans Day|Abolition of Slavery|All Saints Day|Arrival of Indentured Labourers|Eid Al Etihad|Fête de l’abolition de l’esclavage|Tamil Thai Pongal Day|Constitution Day · Whit Monday)$/;
  const fixedHolidays = (cc) => { const L = D.HOLIDAYS[2027] && D.HOLIDAYS[2027][cc]; return L && !L.observance ? L.list.filter((h) => FIXED.test(h.en) && !(cc === 'NO' && /Whit/.test(h.en))).map((h) => (cc === 'NO' && /Constitution/.test(h.en) ? { ...h, ta: 'அரசியலமைப்பு தினம்', en: 'Constitution Day' } : h)) : []; };
  // The calendar shows public holidays of the user's own location only. Other countries can be browsed in Holidays.
  const holCountries = () => [city().country];
  let holView = null;
  // Tamil names only where Tamil is an official / widely used language; elsewhere the official English name
  const TAMIL_CC = ['IN', 'LK', 'MY', 'SG'];
  const holName = (h, cc) => (TAMIL_CC.includes(cc) ? nm([h.ta, h.en]) : NN.clean(h.en));
  function evs(y, m, d) { const ev = NN.eventsFor(evCity(), y); return ev ? (ev[keyOf(y, m, d)] || []).filter((e) => e.id !== 'christmas' || holCountries().length) : null; }

  const memo = new Map();
  function day(y, m, d) {
    const k = S.city + '|' + S.festRule + '|' + keyOf(y, m, d);
    if (memo.has(k) && memo.get(k).events) return memo.get(k);
    const x = NN.dayInfo(city(), y, m, d), raw = P.day(city(), y, m, d);
    x.events = (evs(y, m, d) || null); x.hols = holidayFor(y, m, d); x.raw = raw; x.ymd = [y, m, d];
    const mi = N.tamilMonths.findIndex((t2) => t2[0] === x.tamilMonth[0]), vs = VASTU.find((v) => v[0] === mi && v[1] === x.tamilDay);
    if (x.events && vs) x.events = [...x.events, { id: 'vastu', ta: 'வாஸ்து நாள்', en: 'Vastu day', cat: 'vastu', time: vs[2] }];
    if (x.events) x.events = x.events.filter((v) => !x.events.some((o2) => o2 !== v && NN.clean(o2.en).length > NN.clean(v.en).length && NN.clean(o2.en).toLowerCase().includes(NN.clean(v.en).toLowerCase())));
    if (x.events) { const sameN = (a, b2) => { a = a.toLowerCase(); b2 = b2.toLowerCase(); return a.includes(b2) || b2.includes(a); };
      x.events = x.events.map((v) => { const hi = x.hols.findIndex((h) => sameN(h.en, NN.clean(v.en)) || (ART.emoji(h) === ART.emoji(v) && !['🎊', '🙏', '📅'].includes(ART.emoji(v)))); if (hi >= 0) { x.hols[hi].dup = true; return { ...v, hol: x.hols[hi] }; } return v; }); }
    memo.set(k, x); return x;
  }

  /* The calendar covers these years only. Add the next year here (and its holiday lists in data.js) each December. */
  const YEARS = [2026, 2027];
  const inYears = (y) => y >= YEARS[0] && y <= YEARS[YEARS.length - 1];

  /* Vastu days: fixed Tamil month and day, with the traditional 36-minute window (Tamil Nadu clock time) */
  const VASTU = [[9, 12, '10:41 – 11:17 AM'], [10, 22, '10:32 – 11:08 AM'], [0, 10, '8:54 – 9:30 AM'], [1, 21, '9:58 – 10:34 AM'], [3, 11, '7:44 – 8:20 AM'], [4, 6, '7:23 – 7:59 AM'], [6, 11, '7:44 – 8:20 AM'], [7, 8, '11:29 AM – 12:05 PM']];

  /* All Vastu days from today to the end of the calendar's last year, found by walking the Tamil month day by day. */
  let vastuCache = null;
  function vastuDays() {
    const key = S.city + '|' + YEARS.join(); if (vastuCache && vastuCache.key === key) return vastuCache.list;
    const td = today(), out = []; let o = { y: YEARS[0], m: 1, d: 1 }, prev = null, n = 0;
    while (o.y <= YEARS[YEARS.length - 1]) {
      const mi = P.monthIdxAt(city(), o.y, o.m, o.d); n = mi === prev ? n + 1 : (prev === null ? P.tamilDate(city(), o.y, o.m, o.d).day : 1); prev = mi;
      const v = VASTU.find((w) => w[0] === mi && w[1] === n);
      if (v) out.push({ ...o, mi, td: n, time: v[2], n: dayDiff(td, o) });
      o = addDays(o.y, o.m, o.d, 1);
    }
    vastuCache = { key, list: out }; return out;
  }

  /* Horai: day and night each split into 12 from local sunrise and sunset; first horai = weekday's lord (classical order). */
  const HORA = [['sun', 'சூரியன்', 'Sun', 'mixed'], ['ven', 'சுக்கிரன்', 'Venus', 'good'], ['merc', 'புதன்', 'Mercury', 'good'], ['moon', 'சந்திரன்', 'Moon', 'good'], ['sat', 'சனி', 'Saturn', 'avoid'], ['jup', 'குரு', 'Jupiter', 'good'], ['mars', 'செவ்வாய்', 'Mars', 'avoid']];
  const WD_LORD = [0, 3, 6, 2, 5, 1, 4];   // index into HORA for Sun..Sat
  const HORA_USE = { sun: ['Government work, meeting elders', 'அரசு வேலை, பெரியோர் சந்திப்பு'], ven: ['Marriage talks, buying clothes, jewels', 'திருமணப் பேச்சு, ஆடை, நகை வாங்க'], merc: ['Study, writing, business deals', 'கல்வி, எழுத்து, வியாபாரம்'], moon: ['Travel, new friendships', 'பயணம், புதிய நட்பு'], sat: ['Avoid new starts', 'புது வேலை தொடங்க வேண்டாம்'], jup: ['All good work, prayers, money matters', 'எல்லா நல்ல காரியமும், வழிபாடு'], mars: ['Avoid auspicious work', 'சுப காரியம் தவிர்க்கவும்'] };
  function horai(y, m, d) {
    const x = day(y, m, d), n = addDays(y, m, d, 1), nx = P.day(city(), n.y, n.m, n.d);
    const dl = (x.set - x.rise) / 12, nl = (nx.rise - x.set) / 12, out = [];
    for (let i = 0; i < 24; i++) {
      const h = HORA[(WD_LORD[x.wd] + i) % 7], s = i < 12 ? x.rise + i * dl : x.set + (i - 12) * nl;
      out.push({ key: h[0], ta: h[1], en: h[2], tone: h[3], start: s, end: s + (i < 12 ? dl : nl), night: i >= 12 });
    }
    return { list: out, rise: x.rise, set: x.set, next: nx.rise };
  }
  /* The panchangam "day" runs sunrise to sunrise: before sunrise we are still in yesterday's cycle. */
  function cycle(T) {
    const td = today(); let c = { y: td.y, m: td.m, d: td.d };
    if (T < day(c.y, c.m, c.d).rise) c = addDays(c.y, c.m, c.d, -1);
    return c;
  }

  /* Personal: birth star, rasi, tarabalam, chandrashtamam */
  const TARA = [['Janma', 'ஜன்ம', 'mixed', 'Your own star day. Go gently, avoid big starts.', 'உங்கள் ஜன்ம நட்சத்திரம். பெரிய தொடக்கம் தவிர்க்கவும்.'], ['Sampat', 'சம்பத்', 'good', 'Good for money matters and purchases.', 'பணம், பொருள் வாங்க நல்லது.'], ['Vipat', 'விபத்', 'avoid', 'Take care today. Postpone important starts.', 'கவனம் தேவை. முக்கிய தொடக்கம் தள்ளிப்போடவும்.'], ['Kshema', 'க்ஷேம', 'good', 'A safe, steady day for you.', 'பாதுகாப்பான, நிம்மதியான நாள்.'], ['Pratyak', 'பிரத்யக்', 'avoid', 'Obstacles likely. Keep to routine work.', 'தடைகள் வரலாம். வழக்கமான வேலை மட்டும்.'], ['Sadhana', 'சாதக', 'good', 'Effort pays off today. Good to begin.', 'முயற்சி பலன் தரும். தொடங்க நல்ல நாள்.'], ['Naidhana', 'நைதன', 'avoid', 'Not a day for new things. Rest and pray.', 'புதிய காரியம் வேண்டாம். ஓய்வு, வழிபாடு.'], ['Mitra', 'மித்ர', 'good', 'Friendly day. Good for meetings and help.', 'நட்பான நாள். சந்திப்புகளுக்கு நல்லது.'], ['Parama Mitra', 'பரம மித்ர', 'good', 'Very favourable day for you.', 'உங்களுக்கு மிக நல்ல நாள்.']];
  function birthOf(b) {
    if (!b || !b.date) return null;
    const c = NN.cityById(b.place || S.city), [y, m, d] = b.date.split('-').map(Number), [h, mi] = (b.time || '12:00').split(':').map(Number);
    const ms = P.localToUtc(c.tz, y, m, d, h, mi), sm = P.sidMoon(ms);
    return { star: Math.floor(sm / (360 / 27)), rasi: Math.floor(sm / 30), tmonth: P.monthIdxAt(c, y, m, d), noTime: !b.time };
  }
  function taraOf(bs, starIdx) { const c = ((starIdx - bs + 27) % 27) + 1, n = ((c - 1) % 9) + 1; return { n, count: c, i: n - 1, ...(() => { const r = TARA[(n - 1) % 9]; return { en: r[0], ta: r[1], tone: r[2], noteEn: r[3], noteTa: r[4] }; })() }; }
  /* Chandrashtamam as exact spells (v1.16.3). The Moon stays about 2¼ days in the 8th sign from the birth rasi, so one
     Chandrashtamam touches three dates (e.g. 14 Dec 10:36 PM → 17 Dec 9:13 AM). It is shown as ONE spell with its start and
     end, never as separate days. Moment math only, so every city gets its own clock times. */
  function chSpells(rasi, n, from) {
    const sg = (rasi + 7) % 12, end = (st) => P.nextCrossing(P.sidMoon, ((sg + 1) % 12) * 30, st, 3.5), out = []; let t = from == null ? now() : from;
    if (Math.floor(P.sidMoon(t) / 30) === sg) { const st = P.nextCrossing(P.sidMoon, sg * 30, t - 3.5 * 864e5, 3.6); const en = end(t); if (st && en) { out.push({ start: st, end: en }); t = en + 6e4; } }
    while (out.length < (n || 3)) { const st = P.nextCrossing(P.sidMoon, sg * 30, t, 30); if (!st) break; const en = end(st); if (!en) break; out.push({ start: st, end: en }); t = en + 6e4; }
    return out;
  }
  const chAt = (ms) => { const q = P.tzParts(city().tz, ms); return `${q.d} ${t(MON[q.m - 1].slice(0, 3), MON_TA3[q.m - 1])} ${hm(ms)}`; };
  const chRange = (sp) => t(`${chAt(sp.start)} to ${chAt(sp.end)}`, `${chAt(sp.start)} முதல் ${chAt(sp.end)} வரை`);
  const chDay = (sp) => P.tzParts(city().tz, sp.start);
  /* v1.17.6 — the first letter for a round avatar. Tamil: the whole letter = consonant + its vowel sign (கா, வே, வை, கௌ, பொ),
     and a joined start (ஸ்ரீ, க்ஷ) kept whole; other scripts: the first character, upper-cased. */
  function ini(name, fb) {
    const cp = [...String(name || '').trim()]; if (!cp.length) return fb || '';
    if (!/[\u0B80-\u0BFF]/.test(cp[0])) return cp[0].toUpperCase();
    const mark = /[\u0BBE-\u0BCD\u0BD7]/; let out = cp[0], i = 1;
    while (i < cp.length && mark.test(cp[i])) out += cp[i++];
    if (out.endsWith('\u0BCD') && i < cp.length && /[\u0B95-\u0BB9]/.test(cp[i])) { out += cp[i++]; while (i < cp.length && mark.test(cp[i])) out += cp[i++]; }
    return out;
  }
  // the initial as HTML: letters that draw wide (a vowel sign on the left: கெ கே கை கொ கோ கௌ; joined ஸ்ரீ / க்ஷ) get a smaller size so they stay inside the circle
  const iniH = (name, fb) => { const x = ini(name, fb); return `<span class="ini${/[\u0BC6-\u0BC8\u0BCA-\u0BCD]/.test(x) ? ' ini-w' : ''}">${esc(x)}</span>`; };
  /* v1.17.6 — one Chandrashtamam row (எனக்கு, member page): date tile | தொடக்கம் / முடிவு lines | days-to-go pill */
  function chRow(c) {
    const at = (ms, withDate) => { const q = P.tzParts(city().tz, ms), w = dowOf(q); return `${t(WDF[w], WDF_TA[w])}${withDate ? `, ${q.d} ${t(MON[q.m - 1].slice(0, 3), MON_TA3[q.m - 1])}` : ''} · <span class="nw">${hm(ms)}</span>`; };
    return `<a class="li chr" href="#day/${keyOf(c.y, c.m, c.d)}"><span class="d"><b>${num(c.d)}</b><span>${monS(c.m)}</span></span>
      <span class="chr-t"><span class="chr-k">${t('From', 'தொடக்கம்')}</span><span class="chr-v">${at(c.sp.start, false)}</span><span class="chr-k">${t('Till', 'முடிவு')}</span><span class="chr-v">${at(c.sp.end, true)}</span></span>
      <span class="chr-p">${c.sp.start <= now() ? t('Now', 'இப்போது') : inDays(c.n)}</span></a>`;
  }
  /* ---------- v1.17 rasi palan (js/rasipalan.js holds the classical rule and the wording) ---------- */
  const RP = window.RasiPalan;
  function rpDay(o) {   // the Moon's sign at sunrise and, if it changes before the next sunrise, the new sign and the time
    const raw = day(o.y, o.m, o.d).raw, n1 = addDays(o.y, o.m, o.d, 1), nr = day(n1.y, n1.m, n1.d).raw.rise;
    const ch = raw.moonRasiEnd && raw.moonRasiEnd < nr;
    return { moon: raw.moonRasi, next: ch ? (raw.moonRasi + 1) % 12 : null, at: ch ? raw.moonRasiEnd : null, star: raw.star.idx };
  }
  const myRp = () => { const b = birthOf(S.birth); return b ? { rasi: b.rasi, star: b.star } : S.myRasi != null ? { rasi: +S.myRasi, star: null } : null; };
  const rpOf = (rasi, d) => RP.of(rasi, d.moon, d.next, d.at);
  const rpTag = (tn) => `<span class="pill ${tn}">${t(RP.TAG[tn][0], RP.TAG[tn][1])}</span>`;
  const rpHouse = (h) => t(`Moon in your ${ordinal(h)} house`, `சந்திரன் ${num(h)}-ம் இடத்தில்`);
  const rpNext = (p, o) => p.next ? `<div class="rp-chg">${t(`From ${hm(p.next.at)} the Moon moves to your ${ordinal(p.next.house)} house: ${p.next.line[1]}`, `${hm(p.next.at)} முதல் சந்திரன் ${num(p.next.house)}-ம் இடத்துக்கு மாறுகிறார்: ${p.next.line[0]}`)}</div>` : '';
  // the stars (with padam) that make up a rasi: each rasi is 9 padams
  const rasiStars = (r) => { const out = []; for (let q = r * 9; q < r * 9 + 9; q++) { const st = Math.floor(q / 4), pd = (q % 4) + 1, l = out[out.length - 1]; if (l && l.star === st) l.pads.push(pd); else out.push({ star: st, pads: [pd] }); } return out; };
  const padTxt = (x) => (x.pads.length === 4 ? '' : ` ${num(x.pads[0])}${x.pads.length > 1 ? '–' + num(x.pads[x.pads.length - 1]) : ''}`);
  /* v1.17.1 redesign (Karthik, 15 Dec): one picture per rasi; your rasi first on a navy card; the other rasis as short rows
     that open on tap. All wording still comes only from js/rasipalan.js (classical Chandra gochara) and the tara table. */
  let rpOpen = null;
  const rIc = (r, cls) => `<img class="${cls}" src="art/fest/rasi-${String(r + 1).padStart(2, '0')}.webp" alt="" aria-hidden="true">`;
  const rpLi = (p) => p.lines.map((l) => `<li>${esc(t(l[1], l[0]))}</li>`).join('');
  const rpChEnd = (rasi, o) => { const sp = chSpells(rasi, 1, day(o.y, o.m, o.d).raw.rise)[0]; return sp ? sp.end : null; };
  const rpTill = (ms) => t(`Till ${chAt(ms)}`, `${chAt(ms)} வரை`);
  const rpMoon = (d) => t(`Moon in ${N.rasi[d.moon][1]} at sunrise`, `சூரிய உதயத்தில் சந்திரன் ${N.rasi[d.moon][0]} ராசியில்`)
    + (d.next != null ? t(`; in ${N.rasi[d.next][1]} from ${hm(d.at)}.`, `; ${hm(d.at)} முதல் ${N.rasi[d.next][0]} ராசியில்.`) : t(', all day.', ', நாள் முழுவதும்.'));
  function rpHero(r, o, d, b, who) {   // who: label above the rasi name (default "உங்கள் ராசி"; a family member's name on their page)
    const p = rpOf(r, d), tr = b ? taraOf(b.star, d.star) : null, ce = p.tone === 'avoid' ? rpChEnd(r, o) : null;
    return `<div class="rp-hero" id="rp-${r}"><div class="rph-top">${rIc(r, 'rph-ic')}<div><small>${who || t('Your rasi', 'உங்கள் ராசி')}</small><b>${RS(r)}</b>
      <div class="rph-tg"><span class="rph-pill ${p.tone}">${t(RP.TAG[p.tone][0], RP.TAG[p.tone][1])}</span><span>${ce ? rpTill(ce) : rpHouse(p.house)}</span></div></div></div>
      <div class="rph-zari"></div><ul class="rp-ul">${rpLi(p)}</ul>${rpNext(p, o)}
      ${tr ? `<div class="rph-tara"><img src="art/fest/rp-tara.webp" alt="" aria-hidden="true"><div><b>${SN(b.star)} · ${nm([tr.ta, tr.en])} ${t('tara', 'தாரை')}</b><small>${esc(t(tr.noteEn, tr.noteTa))}</small></div></div>` : ''}</div>`;
  }
  function rpRow(r, o, d, canPick) {
    const p = rpOf(r, d), open = rpOpen === r, ce = p.tone === 'avoid' ? rpChEnd(r, o) : null;
    const head = `<button class="rpr-h" data-act="rp-open" data-r="${r}" aria-expanded="${open}">${rIc(r, 'rpr-ic')}<span class="rpr-m"><span class="rpr-t"><b>${RS(r)}</b>${rpTag(p.tone)}</span>
      <small class="${ce ? 'bad' : ''}">${ce ? rpTill(ce) : open ? rpHouse(p.house) : esc(t(p.lines[0][1], p.lines[0][0]))}</small></span><i class="rpr-chev" aria-hidden="true">›</i></button>`;
    if (!open) return `<div class="rpr" id="rp-${r}">${head}</div>`;
    const stars = rasiStars(r).map((x) => { const tr = taraOf(x.star, d.star); return `<span>${SN(x.star)}${padTxt(x)}</span><span>${nm([tr.ta, tr.en])} ${t('tara', 'தாரை')}</span>`; }).join('');
    return `<div class="rpr open" id="rp-${r}">${head}<div class="rpr-b"><ul class="rp-ul">${rpLi(p)}</ul>${rpNext(p, o)}<div class="rpr-st">${stars}</div>
      ${canPick ? `<button class="rp-mine" data-act="rp-mine" data-r="${r}">${t('This is my rasi', 'இது என் ராசி')}</button>` : ''}</div></div>`;
  }
  function scrRasiPalan(k) {
    const td = today(), o = k ? parseKey(k) : td, d = rpDay(o), me = myRp(), x = day(o.y, o.m, o.d), tm = addDays(td.y, td.m, td.d, 1);
    const isT = keyOf(o.y, o.m, o.d) === keyOf(td.y, td.m, td.d), isN = keyOf(o.y, o.m, o.d) === keyOf(tm.y, tm.m, tm.d), bb = birthOf(S.birth);
    const head = topBack(bi('Rasi palan', 'ராசி பலன்'), `${fmtDate(o, true)} · ${nm(x.tamilMonth)} ${num(x.tamilDay)}`);
    const seg = `<div class="rp-seg"><a class="${isT ? 'on' : ''}" href="#rasipalan" data-replace="1">${t('Today', 'இன்று')}</a><a class="${isN ? 'on' : ''}" href="#rasipalan/${keyOf(tm.y, tm.m, tm.d)}" data-replace="1">${t('Tomorrow', 'நாளை')}</a></div>`;
    const hero = me ? rpHero(me.rasi, o, d, bb) : `<div class="cd rp-pick"><img src="art/fest/f-rasi.webp" alt="" aria-hidden="true"><div><b>${t('Which is your rasi?', 'உங்கள் ராசி எது?')}</b><small>${t('Open your rasi below and tap “This is my rasi”.', 'கீழே உங்கள் ராசியைத் திறந்து “இது என் ராசி” தொடவும்.')}</small></div></div>`;
    const moon = `<div class="rp-moon2"><img src="art/fest/rp-moon.webp" alt="" aria-hidden="true"><span>${rpMoon(d)}</span></div>`;
    const rest = Array.from({ length: 12 }, (_, r) => r).filter((r) => !me || r !== me.rasi);
    const list = `<div class="rp-oh"><b>${me ? t('Other rasis', 'மற்ற ராசிகள்') : t('12 rasis', '12 ராசிகள்')}</b><small>${t('Tap for the full palan', 'தொட்டால் முழு பலன்')}</small></div><div class="cd rp-list">${rest.map((r) => rpRow(r, o, d, !bb)).join('')}</div>`;
    return head + `<div class="sec">${seg}${hero}${moon}${list}</div>`
      + `<div class="sec"><p class="note-src">${t('Worked out from where the Moon is, counted from each rasi (the classical Chandra gochara rule: houses 1, 3, 6, 7, 10 and 11 are good; the 8th is Chandrashtamam), and each star’s tara for the day. Your own jathagam and dasa matter more: for big decisions, ask your astrologer.', 'ஒவ்வொரு ராசியிலிருந்தும் சந்திரன் எந்த இடத்தில் இருக்கிறார் என்ற பாரம்பரிய சந்திர கோசார முறைப்படி (1, 3, 6, 7, 10, 11 நல்லவை; 8 சந்திராஷ்டமம்) மற்றும் அன்றைய தாரைப்படி. உங்கள் ஜாதகமும் தசையும் இன்னும் முக்கியம்: பெரிய முடிவுகளுக்கு ஜோதிடரைக் கேளுங்கள்.')}</p></div>`;
  }
  /* v1.17 design: the ONE section header (painted icon + title + one link on the right) */
  const shIc = (ic) => `<img class="sh-ic" src="art/fest/${ic}.webp" alt="" aria-hidden="true">`;
  const secH = (ic, en, ta, right) => `<div class="sec-h"><span class="t">${shIc(ic)}${bi(en, ta)}</span>${right || ''}</div>`;
  const withH = (html, ic, en, ta, right) => (html ? html.replace(/<div class="sec">/, `<div class="sec">${secH(ic, en, ta, right)}`) : '');
  const withIc = (html, ic) => (html ? html.replace(/<span class="t( sec-ic)?">(<svg[^]*?<\/svg>)?/, `<span class="t">${shIc(ic)}`) : '');
  function personal(x, b) {
    if (!b) return null; const tr = taraOf(b.star, x.raw.star.idx), sg = (b.rasi + 7) % 12, r0 = x.raw.rise;
    // Chandrashtamam "today" = the Moon is in the 8th sign at any moment of this day (sunrise to next sunrise)
    const chandra = Math.floor(P.sidMoon(r0) / 30) === sg || Math.floor(P.sidMoon(r0 + 864e5 - 6e4) / 30) === sg;
    return { tara: tr, chandra, chSpan: chandra ? chSpells(b.rasi, 1, r0 - 6e4)[0] || null : null };
  }
  function nextStarBirthday(b, from) {
    for (let i = 0; i < 400; i++) { const o = addDays(from.y, from.m, from.d, i); if (P.monthIdxAt(city(), o.y, o.m, o.d) !== b.tmonth) { i += 0; continue; } if (P.day(city(), o.y, o.m, o.d).star.idx === b.star) return { ...o, n: i }; }
    return null;
  }

  /* Good dates: a plain, honest panchangam check (thithi, star, weekday, month, your tarabalam). */
  const OCC = {
    house: ['Housewarming', 'கிரகப்பிரவேசம்', [3, 4, 11, 12, 14, 16, 20, 21, 22, 25, 26], [3, 5, 8]],
    marriage: ['Marriage', 'திருமணம்', [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26], [3, 5, 8]],
    vehicle: ['New vehicle', 'புது வாகனம்', [0, 3, 4, 6, 7, 12, 13, 14, 21, 22, 26], []],
    business: ['Business opening', 'தொழில் தொடக்கம்', [0, 3, 7, 11, 12, 13, 16, 20, 21, 25, 26], []],
    naming: ['Naming ceremony', 'பெயர் சூட்டல்', [0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26], []],
    travel: ['Travel', 'பயணம்', [0, 4, 6, 7, 12, 16, 21, 22, 26], []],
    gold: ['Buy gold & jewels', 'நகை வாங்க', [3, 6, 7, 12, 13, 14, 16, 21, 26], []],
    ear: ['Ear piercing', 'காது குத்து', [0, 3, 4, 6, 7, 12, 13, 14, 21, 22, 26], [3, 5, 8]],
    valai: ['Valaikaappu', 'வளைகாப்பு', [3, 4, 7, 11, 12, 14, 16, 20, 25, 26], [3, 5, 8]],
  };
  const BAD_TH = [3, 7, 8, 13];
  function judge(x, occ, b) {
    const o = OCC[occ], ti = x.thithi.idx, st = x.raw.star.idx, why = [];
    if (ti === 29 || BAD_TH.includes(ti % 15)) return null;
    if (!o[2].includes(st)) return null;
    if (o[3].includes(x.raw.monthIdx)) return null;
    if (x.wd === 2 || (x.wd === 6 && occ !== 'vehicle')) return null;
    let score = 2; why.push(nm(N.stars[st]) + ' ' + t('star', 'நட்சத்திரம்'));
    if (x.thithi.waxing) { score++; why.push(t('Valarpirai', 'வளர்பிறை')); }
    if ([1, 3, 4, 5].includes(x.wd)) { score++; why.push(nm(x.weekday)); }
    if (b) { const p = personal(x, b); if (p.chandra || p.tara.tone === 'avoid') return null; if (p.tara.tone === 'good') { score++; why.push(t('Good for you', 'உங்களுக்கு நல்லது')); } }
    const win = x.slots.find((s) => s.tone === 'good');
    return { score, why, win };
  }

  /* ---------------- shared bits ---------------- */
  function toast(m) { let el = document.querySelector('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); } el.textContent = m; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2200); }
  // Every share carries one quiet line: what Thingal is, that it is free and works offline, and where to get it
  const shareTag = () => { const C = window.NN_CONFIG || {}; return `\n\n${t('Thingal · free Tamil calendar, works offline', 'திங்கள் · இலவச தமிழ் காலண்டர் · இணையம் இல்லாமலும் இயங்கும்')}\nAndroid: ${C.playStore || ''}`; };
  async function share(text) { text = String(text || '').replace(/\n*Thingal: Tamil Calendar.*$/s, '') + shareTag(); const r = window.Platform ? await window.Platform.share(text) : 'failed'; if (r === 'copied') toast(t('Copied to share', 'பகிர நகல் எடுக்கப்பட்டது')); }
  const go = (h) => { location.hash = h; };
  /* list icon: the festival's painted icon when the day has one, otherwise its emoji */
  /* days without a painted icon get one quiet glyph (flag for holidays, star for the rest) instead of mixed emoji */
  const glyph = (ev) => `<span class="gly ${ev && (ev.cc || ev.hol || !ev.id) ? 'hol' : ''}">${ev && (ev.cc || ev.hol || !ev.id) ? I.flag : I.star2}</span>`;
  // ONE place that picks the painted picture for anything shown on a day: a festival / viratham (by id) or a public holiday (by name)
  const picOf = (ev) => (ev ? (ev.id && (Sym.icon(ev.id) || Sym.forEvents([ev])[0])) || Sym.iconFor([ev]) || null : null);
  const emoOf = (ev) => { const k = picOf(ev); return k ? Sym.svg(k) : glyph(ev); };
  /* a holiday borrows the painted icon of the festival it marks (Pongal, Deepavali …) */
  // the picture for a public holiday: the festival it falls on, found from that day's festival list (cheap — no full panchangam)
  const holIcon = (u) => { const sameN = (a, b2) => { a = a.toLowerCase(); b2 = b2.toLowerCase(); return a.includes(b2) || b2.includes(a); };
    const e = (evs(u.y, u.m, u.d) || []).find((v) => sameN(u.h.en, NN.clean(v.en)) || (ART.emoji(u.h) === ART.emoji(v) && !['🎊', '🙏', '📅'].includes(ART.emoji(v)))); return emoOf(e || u.h); };
  /* big-card festival icon: the painted icon with a soft golden glow and a slow float (paused offscreen);
     the drawn medallion stays only for days without a painted icon (Christmas, Ramanavami …) */
  const fbadge = (f, px) => `<span class="fbadge" style="--bs:${px}px">${Sym.svg(f, 'fimg')}</span>`;
  function symBadge(id, px) { const f = Sym.icon(id) || Sym.forEvents([{ id }])[0]; return f ? fbadge(f, px) : ART.medallion(id, px); }
  /* a pooja guide's icon: from its first linked festival, else its own */
  const PJ_ICON = { amavasai: 'tharpanam', aadiamavasai: 'tharpanam', mahalaya: 'tharpanam' };
  const poojaIcon = (g, px) => { const f = PJ_ICON[g.id] || Sym.iconFor(g.ev.map((id) => ({ id }))) || Sym.icon(g.id) || g.sym; return f ? fbadge(f, px || 44) : g.icon; };
  function topBack(title, sub, right) {
    return `<div class="top"><button class="ib" data-act="back" aria-label="Back">${I.left}</button><div class="grow"><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${right || ''}</div>`;
  }
  function remindCount() {
    const td = today(); let n = 0;
    for (let i = 0; i <= 2; i++) { const o = addDays(td.y, td.m, td.d, i), e = evs(o.y, o.m, o.d) || []; n += e.filter((v) => NN.isViratham(v) && S.rem[v.id]).length; }
    return n;
  }
  const FLAG_EN = { IN: 'India · Tamil Nadu', LK: 'Sri Lanka', MY: 'Malaysia', SG: 'Singapore', MU: 'Mauritius', CA: 'Canada', GB: 'United Kingdom', US: 'United States', AU: 'Australia', NZ: 'New Zealand', AE: 'UAE', FR: 'France', RE: 'Réunion', DE: 'Germany', CH: 'Switzerland', NO: 'Norway', DK: 'Denmark', ZA: 'South Africa', QA: 'Qatar', SA: 'Saudi Arabia', OM: 'Oman', KW: 'Kuwait', FJ: 'Fiji', GY: 'Guyana', TT: 'Trinidad & Tobago', MM: 'Myanmar' };
  const FLAG_TA = { IN: 'இந்தியா · தமிழ்நாடு', LK: 'இலங்கை', MY: 'மலேசியா', SG: 'சிங்கப்பூர்', MU: 'மொரிஷியஸ்', CA: 'கனடா', GB: 'இங்கிலாந்து', US: 'அமெரிக்கா', AU: 'ஆஸ்திரேலியா', NZ: 'நியூசிலாந்து', AE: 'அமீரகம்', FR: 'பிரான்ஸ்', RE: 'ரீயூனியன்', DE: 'ஜெர்மனி', CH: 'சுவிட்சர்லாந்து', NO: 'நார்வே', DK: 'டென்மார்க்', ZA: 'தென் ஆப்பிரிக்கா', QA: 'கத்தார்', SA: 'சவுதி அரேபியா', OM: 'ஓமன்', KW: 'குவைத்', FJ: 'பிஜி', GY: 'கயானா', TT: 'டிரினிடாட்', MM: 'மியான்மர்' };
  const flag = (cc) => (S.lang === 'ta' && FLAG_TA[cc]) || FLAG_EN[cc] || cc;

  /* ================= SCREENS ================= */

  /* ---------- Today ---------- */
  /* Looping animations run only while on screen: the kolam draws when you can see it, and card animations
     pause when scrolled away. Keeps low-end phones smooth and saves battery. */
  let motionIO = null;
  function watchMotion() {
    const els = document.querySelectorAll('.kolam-day.draw, .lwt, .dc, .gift, .premium, .fbadge, .toran');
    if (!('IntersectionObserver' in window)) { document.querySelectorAll('.kolam-day.draw').forEach((k) => k.classList.add('run')); return; }
    if (motionIO) motionIO.disconnect();
    motionIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.target.classList.contains('kolam-day')) e.target.classList.toggle('run', e.isIntersecting); else e.target.classList.toggle('offscreen', !e.isIntersecting); }), { threshold: 0.2 });
    els.forEach((el) => motionIO.observe(el));
  }
  /* "What is it like right now?" in plain words, for the Today card and the Good-times page.
     By day it follows Gowri; after sunset, the planetary Horai. */
  const HEAD = { good: ['Good time now', 'இப்போது நல்ல நேரம்'], mixed: ['Average time now', 'இப்போது சுமாரான நேரம்'], avoid: ['Better to wait now', 'இப்போது தவிர்க்கவும்'] };
  const TWORD = { good: ['Good', 'நல்லது'], mixed: ['Average', 'சுமார்'], avoid: ['Avoid', 'தவிர்'] };
  function nowStatus(T, x, H) {
    const inDay = T >= x.rise && T < x.set;
    const list = inDay ? x.slots : H.list.filter((h) => h.night);
    const i = list.findIndex((z) => T >= z.start && T < z.end);
    if (i < 0) return null;
    const z = list[i], nx = list[i + 1] || null, rahu = inDay && z.key === 'rahu';
    const name = inDay ? (rahu ? t('Rahu Kalam', 'ராகு காலம்') : `${nm([z.ta, z.en])} ${t('Gowri', 'கௌரி')}`) : `${nm([z.ta, z.en])} ${t('Horai', 'ஹோரை')}`;
    const use = inDay ? z.use : HORA_USE[z.key];
    return { inDay, tone: z.tone, head: rahu ? ['Rahu Kalam now', 'இப்போது ராகு காலம்'] : HEAD[z.tone] || HEAD.mixed, name, use, start: z.start, end: z.end,
      mins: Math.max(1, Math.round((z.end - T) / 60000)), frac: Math.min(1, Math.max(0, (T - z.start) / (z.end - z.start))), next: nx && { start: nx.start, tone: nx.tone } };
  }
  const nowNext = (st) => st.next ? t(`Next: ${TWORD[st.next.tone][0]} · ${hm(st.next.start)}`, `அடுத்து: ${TWORD[st.next.tone][1]} · ${hm(st.next.start)}`) : '';
  const nowLeft = (st, short) => short ? t(`${st.mins} min left`, `இன்னும் ${st.mins} நிமி`) : t(`${st.mins} min left · till ${hm(st.end)}`, `இன்னும் ${st.mins} நிமி · ${hm(st.end)} வரை`);
  const SHORT = { good: ['Good time', 'நல்ல நேரம்'], mixed: ['Average time', 'சுமாரான நேரம்'], avoid: ['Better to wait', 'தவிர்க்கவும்'] };
  function scrToday() {
    const T = now(), td = today(), x = day(td.y, td.m, td.d), c = city(), b = birthOf(S.birth);
    const tm = addDays(td.y, td.m, td.d, 1), nx = day(tm.y, tm.m, tm.d);
    const isDay = T >= x.rise && T < x.set, f = (T - x.rise) / (x.set - x.rise);
    const hr = P.tzParts(c.tz, T).h;
    const part = hr < 5 ? 'night' : hr < 12 ? 'morning' : hr < 17 ? 'noon' : hr < 20 ? 'evening' : 'night';
    const G = { morning: ['Good morning', 'காலை வணக்கம்'], noon: ['Good afternoon', 'மதிய வணக்கம்'], evening: ['Good evening', 'மாலை வணக்கம்'], night: ['Good night', 'இனிய இரவு'] }[part];
    const india = abroad() && S.showIndia ? (() => { const p = P.tzParts('Asia/Kolkata', T); return `<span class="ichip">${t('India', 'இந்தியா')} ${hm(T, NN.cityById('chennai'))} · ${wdS(wdOf(p))} ${p.d}</span>`; })() : '';
    const badge = remindCount();
    const sky = part === 'night' || part === 'evening'
      ? `<svg class="gico" viewBox="0 0 48 48" aria-hidden="true"><circle cx="38" cy="10" r="1.6" style="fill:var(--gold)"/><circle cx="9" cy="14" r="1.2" style="fill:var(--gold)"/><circle cx="42" cy="30" r="1" style="fill:var(--gold)"/><path d="M30 34A13 13 0 1 1 22 11a10 10 0 0 0 8 23z" style="fill:var(--gold)"/></svg>`
      : `<svg class="gico" viewBox="0 0 48 48" aria-hidden="true"><g class="rays" style="stroke:var(--sun)" stroke-width="2.4" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="24" y1="5" x2="24" y2="10" transform="rotate(${a} 24 24)"/>`).join('')}</g><circle cx="24" cy="24" r="9" style="fill:var(--sun)"/></svg>`;
    const head = `<div class="top home-top"><a class="brand2" href="#today" aria-label="Thingal: Tamil Calendar"><span class="bt2"><img class="bt-l" src="art/fest/lotus-dark.webp" alt="" aria-hidden="true"><img class="bt-d" src="art/fest/lotus-light.webp" alt="" aria-hidden="true"></span><span class="bw"><b>Thingal</b><i>:</i> Tamil Calendar</span></a><div class="grow"></div>
      <a class="ib ${badge ? 'bellw' : ''}" href="#alerts" aria-label="Reminders">${I.bell}${badge ? `<span class="badge">${badge}</span>` : ''}</a>
      <a class="avatar" href="#settings" aria-label="Settings">${S.name ? iniH(S.name) : I.gear.replace('<svg', '<svg width="20" height="20"')}</a></div>
      <div class="greet-row">${sky}<div><div class="g1">${t(G[0], G[1])}${S.name ? `, <b>${esc(S.name)}</b>` : ''}</div><div class="g2">${part === 'night' ? t('Rest well. Tomorrow’s timings are ready.', 'நன்றாக ஓய்வெடுங்கள். நாளைய நேரங்கள் தயார்.') : S.lang === 'en' ? 'May today be a good day for you' : '<span class="ta">இந்த நாள் இனிய நாளாகட்டும்</span>'}</div>${india}${TEST_PREM ? `<span class="ichip prem">${t('TEST build · Premium open', 'சோதனை · பிரீமியம் திறந்துள்ளது')}</span>` : !S.premium && isPrem() ? `<span class="ichip prem">${I.crown.replace('<svg', '<svg width="12" height="12"')} ${t('Premium', 'பிரீமியம்')} · ${passLeft()}</span>` : ''}</div></div>`;

    // 1 · Today (hero) → day sheet
    const ev0 = (x.events || []).filter((e) => e.id !== 'christmas');
    const c1 = `<a class="dc hero" href="#day/${keyOf(td.y, td.m, td.d)}"><div class="k"><span>${t('Today', 'இன்று')}</span><span>${t('Full day', 'முழு விவரம்')} ›</span></div>
      ${(() => { const f = Sym.iconFor(ev0) || Sym.iconFor(x.hols); return f ? `<span class="dc-ic">${fbadge(f, 58)}</span>` : ''; })()}<div style="position:relative"><div class="tdate">${x.tamilMonth[0]} ${num(x.tamilDay)}</div><div class="v">${nm(x.weekday)}, ${td.d} ${S.lang === 'ta' ? MON_TA[td.m - 1] : MON[td.m - 1]}</div></div>
      <div class="s">${x.hols.length ? '<b style="color:var(--hero-ink);font-weight:500">' + esc(nm([x.hols[0].ta, x.hols[0].en])) + '</b> · ' : ev0.length && NN.clean(ev0[0].en) !== x.thithi.name[1] ? esc(nm([ev0[0].ta, NN.clean(ev0[0].en)])) + ' · ' : ''}${nm(x.thithi.name)}${ev0.some((e) => NN.clean(e.en) === x.thithi.name[1]) ? ' ' + t('viratham', 'விரதம்') : ''} · ${nm(x.star.name)}</div></a>`;

    // Now: one clear sentence, what it is good for, how long it lasts. Tap → the Good-times page
    const st = nowStatus(T, x, horai(...(() => { const cy = cycle(T); return [cy.y, cy.m, cy.d]; })()));
    const c2 = st ? `<a class="dc now" href="#now">${Sym.svg('f-horai', 'dcimg')}<div class="k"><span>${t('Right now', 'இப்போது')}</span><span>${t('All timings', 'முழு நேரம்')} ›</span></div>
      <div><div class="nw-st ${st.tone}"><i></i><b>${st.head[0] === 'Rahu Kalam now' ? t('Rahu Kalam', 'ராகு காலம்') : t(SHORT[st.tone][0], SHORT[st.tone][1])}</b></div><div class="s nw-use">${st.name} · ${esc(t(st.use[0], st.use[1]))}</div></div>
      <div><div class="nw-bar ${st.tone}"><i style="--f:${st.frac.toFixed(3)}"></i></div><div class="nw-foot"><span>${nowLeft(st, true)}</span><span>${nowNext(st)}</span></div></div></a>` : '';

    // 3 · For you (birth star) or invite
    let c3;
    const rme = myRp();
    if (rme) {   // v1.17.1: your rasi palan card — rasi picture, tag, first line; tara (or Chandrashtamam end) at the foot
      const d0 = rpDay(td), rp = rpOf(rme.rasi, d0), p = b && personal(x, b), tone = p && p.chandra ? 'avoid' : rp.tone;
      const ce = tone === 'avoid' ? (p && p.chSpan ? p.chSpan.end : rpChEnd(rme.rasi, td)) : null;
      const ln = tone === 'avoid' && rp.tone !== 'avoid' && rp.next && rp.next.tone === 'avoid' ? rp.next.line : rp.lines[0];
      c3 = `<a class="dc you rp2" href="#rasipalan"><div class="k"><span>${t('For you', 'உங்களுக்கு')}</span><span>${nm(x.tamilMonth)} ${num(x.tamilDay)} · ${nm(x.weekday)}</span></div>
        <div class="rp2-m">${rIc(rme.rasi, 'rp2-ic')}<div class="rp2-t"><div class="rp2-n"><b>${RS(rme.rasi)}</b>${rpTag(tone)}</div><div class="rp2-l">${esc(t(ln[1], ln[0]))}</div></div></div>
        <div class="rp2-f">${ce ? `<span class="bad">${rpTill(ce)}</span>` : p ? `<span><img src="art/fest/rp-tara.webp" alt="" aria-hidden="true">${nm([p.tara.ta, p.tara.en])} ${t('tara', 'தாரை')}</span>` : `<span><img src="art/fest/rp-moon.webp" alt="" aria-hidden="true">${t(`Moon in ${N.rasi[d0.moon][1]}`, `சந்திரன் ${N.rasi[d0.moon][0]} ராசியில்`)}</span>`}<b>${t('Full palan', 'முழு பலன்')} ›</b></div></a>`;
    } else if (b) {
      const p = personal(x, b), tr = p.tara;
      c3 = `<a class="dc you" href="#me"><div class="k"><span>${t('For you', 'உங்களுக்கு')}</span><span>${nm(N.stars[b.star])} ${t('star', 'நட்சத்திரம்')}</span></div>
        <div class="tara"><span class="ring ${p.chandra ? 'avoid' : tr.tone}">${num(tr.n)}</span><div><div class="v">${nm([tr.ta, tr.en])} ${t('day', 'நாள்')}</div><div class="s">${esc(t(tr.noteEn, tr.noteTa))}</div></div></div>
        <div class="s">${p.chandra ? `<span class="pill avoid"><i></i>${t('Chandrashtamam today', 'இன்று சந்திராஷ்டமம்')}</span>` : t('No Chandrashtamam today', 'இன்று சந்திராஷ்டமம் இல்லை')}</div></a>`;
    } else {
      c3 = `<a class="dc you rp2" href="#rasipalan"><div class="k"><span>${t('For you', 'உங்களுக்கு')}</span></div>
        <div class="rp2-m"><img class="rp2-ic plain" src="art/fest/f-rasi.webp" alt="" aria-hidden="true"><div class="rp2-t"><div class="rp2-q">${t('How is today for your rasi?', 'இன்று உங்கள் ராசிக்கு எப்படி?')}</div><div class="rp2-l">${t('Choose your rasi once and your palan shows here every day.', 'ராசியைத் தேர்ந்தெடுத்தால், தினமும் இங்கே பலன் வரும்.')}</div></div></div>
        <span class="btn rp2-btn">${t('Choose my rasi', 'என் ராசியைத் தேர்ந்தெடு')}</span></a>`;
    }

    // Next Subha Muhurtham: the date families look for most, with the two after it
    const muhs = []; for (let i = 0; i < 120 && muhs.length < 4; i++) { const o = addDays(td.y, td.m, td.d, i); if (window.Muhurtham && Muhurtham.is(o.y, o.m, o.d)) muhs.push({ ...o, n: i }); }
    const m0 = muhs[0];
    const mon = (o) => (S.lang === 'en' ? MON[o.m - 1].slice(0, 3).toUpperCase() : MON_TA[o.m - 1]);
    const muhH = m0 ? (() => { const mx = day(m0.y, m0.m, m0.d); return `<div class="sec"><a class="cd muh2" href="#month/${m0.y}-${String(m0.m).padStart(2, '0')}/good"><div class="mu-dt"><b>${num(m0.d)}</b><span>${mon(m0)}</span></div>
      <div class="mu-md"><div class="kicker mu-k"><span>${t('Next Subha Muhurtham', 'அடுத்த சுப முகூர்த்தம்')}</span><span>${m0.n === 0 ? t('Today', 'இன்று') : t(`in ${m0.n} days`, `${num(m0.n)} நாளில்`)}</span></div>
        <div class="mu-t">${mx.weekday[S.lang === 'en' ? 1 : 0]} · ${mx.tamilMonth[S.lang === 'en' ? 1 : 0]} ${num(mx.tamilDay)}</div><div class="small">${mx.thithi.waxing ? t('Valarpirai', 'வளர்பிறை') : t('Theipirai', 'தேய்பிறை')} · ${t('Weddings and good beginnings', 'திருமணம், சுப காரியம்')}</div>
        <div class="mu-nx">${muhs.slice(1, 4).map((o) => `<span><b>${num(o.d)}</b>${o.m === m0.m ? (S.lang === 'en' ? WD3[day(o.y, o.m, o.d).wd].slice(0, 3) : WD3_TA[day(o.y, o.m, o.d).wd]) : mon(o)}</span>`).join('')}</div></div></a></div>`; })() : '';

    // 4 · Our family (v1.16; the next festival has its own card below): one tap, the next family day and a countdown
    const fd = upcomingDates(366)[0], fdo = fd && fd.o;   // v1.17.6: a year ahead (60 days showed "add your family" to families with days further off)
    const addH = canAddFam() ? '#family' : '#premium';
    // the whole card opens the family page; with nobody added yet, the pill adds a member *through* the family page,
    // so Back from the form lands on the family page, not on Today
    const c5 = `<div class="dc famc"><a class="fc-all" href="#fam" aria-label="${t('Our family', 'எங்கள் குடும்பம்')}"></a><img class="fc-pic" src="art/fest/f-family.webp" alt="" aria-hidden="true">
      <div class="k"><span>${t('Our family', 'எங்கள் குடும்பம்')}</span></div>
      <div class="fc-m">${fd
        ? `<b class="fc-n">${esc(fd.e.name || t(DK[fd.e.kind][0], DK[fd.e.kind][1]))}</b><div class="fc-o">${fd.e.name ? t(DK[fd.e.kind][0], DK[fd.e.kind][1]) + ' · ' : ''}${num(fdo.d)} ${monS(fdo.m)}</div>`
        : S.family.length ? `<b class="fc-n">${t(`Family · ${S.family.length + 1}`, `குடும்பத்தினர் · ${num(S.family.length + 1)} பேர்`)}</b><div class="fc-o">${t('Add their special days', 'சிறப்பு நாட்களைச் சேர்க்கலாம்')}</div>`
        : `<b class="fc-n">${t('Add your family', 'குடும்பத்தினர்')}</b><div class="fc-o">${t('Stars and birthdays for all', 'அனைவரின் நட்சத்திரம், பிறந்தநாள்')}</div>`}</div>
      <div>${fd ? `<span class="fc-p">${fdo.n === 0 ? t('Today', 'இன்று') : inDays(fdo.n)}</span>` : S.family.length ? `<span class="fc-p">${t('Open family', 'குடும்பம் பார்')} ›</span>` : `<a class="fc-p fc-add" href="${addH}" data-via="#fam">${I.plus}${t('Add', 'சேர்க்கவும்')}</a>`}</div></div>`;
    // v1.17: during Margazhi, the day's verse is a card in the deck (no notification)
    const MG = window.MARGAZHI, mgN = x.tamilMonth[1] === 'Margazhi' ? x.tamilDay : 0, mgD = MG && MG.ready && mgN ? MG.forDay(mgN) : null;
    const cMg = mgD ? `<a class="dc mgc" href="#margazhi/${mgN}"><div class="k"><span>${t(`Margazhi ${mgN}`, `மார்கழி ${num(mgN)}`)}</span><span>${t('Verse of the day', 'இன்றைய பாசுரம்')}</span></div>
      <div><div class="v">${t('Thiruppavai', 'திருப்பாவை')} ${num(mgN)}</div><div class="mg-l">${esc(mgD.tp.l[0])}<br>${esc(mgD.tp.l[1])} …</div></div>
      <div class="s">${mgD.sv.k === 'tv' ? t('Thiruvempavai', 'திருவெம்பாவை') : t('Thiruppalliyezhuchi', 'திருப்பள்ளியெழுச்சி')} ${num(mgD.sv.n)} ›</div></a>` : '';
    const cards = [c1, c3, cMg, c2, c5].filter(Boolean);
    const deck = `<div class="deck" id="deck">${cards.join('')}</div><div class="dots" id="dots">${cards.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div></div>`;

    const quick = `<div class="sec"><div class="quick">
      <a href="#month"><img class="qi" src="art/fest/q-month.webp" alt="" aria-hidden="true">${t('Month', 'மாதம்')}</a><a href="#plan"><img class="qi" src="art/fest/q-nalla.webp" alt="" aria-hidden="true">${t('Good dates', 'நல்ல நாள்')}</a>
      <a href="#lw"><img class="qi" src="art/fest/q-leave.webp" alt="" aria-hidden="true">${t('Leave plan', 'லீவு பிளான்')}</a><a href="#greet"><img class="qi" src="art/fest/q-greet.webp" alt="" aria-hidden="true">${t('Greetings', 'வாழ்த்து')}</a></div></div>`;

    // Viratham today / next — with reminder switch
    const vToday = (x.events || []).filter(NN.isViratham);
    let nextV = null; for (let i = 1; i <= 40 && !nextV; i++) { const o = addDays(td.y, td.m, td.d, i), e = (evs(o.y, o.m, o.d) || []).find(NN.isViratham); if (e) nextV = { ...o, e, n: i }; }
    let vir = '';
    if (vToday.length || nextV) {
      const isT = vToday.length > 0, e = isT ? vToday[0] : nextV.e, o = isT ? td : nextV, dx = day(o.y, o.m, o.d);
      const ek = e.id === 'ekadasi';
      const line = isT ? (ek ? t(`Fast till ${tillL(c, x.thithi.end, x.y, x.m, x.d)}. Break it tomorrow after sunrise, ${hm(nx.rise)}.`, `${tillL(c, x.thithi.end, x.y, x.m, x.d)} வரை விரதம். நாளை உதயம் ${hm(nx.rise)} பின் முடிக்கவும்.`) : e.id === 'pradosham' ? t(`Pradosha kalam ${rng(x.set - 90 * 60000, x.set + 60 * 60000)}`, `பிரதோஷ காலம் ${rng(x.set - 90 * 60000, x.set + 60 * 60000)}`) : `${nm(x.thithi.name)} ${tillW(c, x.thithi.end, x.y, x.m, x.d)}`)
        : `${nm(dx.weekday)}, ${o.d} ${t(MON[o.m - 1], MON_TA[o.m - 1])} · ${t(S.remWhen === 'morn' ? 'Reminder that morning' : 'Reminder the evening before', S.remWhen === 'morn' ? 'அன்று காலை நினைவூட்டல்' : 'முதல் நாள் மாலை நினைவூட்டல்')}`;
      const after = isT && nextV ? `${t('Next', 'அடுத்து')}: ${esc(nm([nextV.e.ta, NN.clean(nextV.e.en)]))}, ${nextV.d} ${monS(nextV.m)}` : t('Remind me', 'நினைவூட்டு');
      vir = `<div class="sec"><div class="sec-h"><span class="t">${bi('Viratham', 'விரதம்')}</span><a href="#vir">${t('All', 'அனைத்தும்')} ›</a></div>
        <div class="cd"><a class="vir" href="#vir/${e.id}"><span class="mm">${symBadge(e.id, 60)}</span><div><div class="kicker">${isT ? t('Today', 'இன்று') : inDays(nextV.n)}</div><div class="t">${esc(nm([e.ta, NN.clean(e.en)]))}</div><div class="small" style="color:var(--ink-2)">${line}</div></div></a>
        <div class="foot"><span>${after}</span><button class="sw ${S.rem[e.id] ? '' : 'off'}" data-act="rem" data-id="${e.id}" role="switch" aria-checked="${!!S.rem[e.id]}" aria-label="Remind me"></button></div></div></div>`;
    }

    // Your dates: when a saved birthday, anniversary or thithi is within 30 days it takes This week's place
    const rem = upcomingDates(30).slice(0, 2);
    const remC = rem.length ? `<div class="sec"><div class="cd remc ${rem[0].o.n === 0 && rem[0].e.kind !== 'thithi' ? 'today' : ''}"><div class="kicker rem-k"><span>${bi('Family days', 'குடும்ப நாட்கள்')}</span><a href="#fam">${t('All', 'எல்லாம்')} ›</a></div>${rem.map(({ e, o }) => `<div class="rem-r ${e.kind === 'thithi' ? 'calm' : ''}">${fdIcon(e.kind).replace('fd-ic', 'rem-ic')}<div class="rem-m"><b>${o.n === 0 ? t('Today · ', 'இன்று · ') : ''}${esc(e.name)} · ${t(DK[e.kind][0], DK[e.kind][1]).replace(/ \((Thivasam|திவசம்)\)/, '')}</b><small>${fmtDate(o)}${dateDetail(e, o) ? ' · ' + dateDetail(e, o) : ''}</small>${e.kind === 'birthday' || e.kind === 'anniv' ? `<a class="btn sm" href="#greet/${e.kind}">${t('Send wishes', 'வாழ்த்து அனுப்பு')}</a>` : ''}</div><div class="rem-n">${o.n === 0 ? `<b>${t('Today', 'இன்று')}</b>` : `<b>${num(o.n)}</b><span>${t('days', 'நாளில்')}</span>`}</div></div>`).join('')}</div></div>` : '';

    // This week (Sun–Sat)
    const week = `<div class="sec"><div class="sec-h"><span class="t">${bi('This week', 'இந்த வாரம்')}</span><a href="#month">${t('Month', 'மாதம்')} ›</a></div><div class="cd" style="padding:10px 8px"><div class="week">${Array.from({ length: 7 }, (_, i) => {
      const o = addDays(td.y, td.m, td.d, i - x.wd), w = day(o.y, o.m, o.d), e = w.events || [];
      const mk = w.hols.length ? 'var(--holiday)' : e.some((v) => v.cat === 'major' || v.cat === 'festival') ? 'var(--accent-2)' : e.some(NN.isViratham) ? 'var(--saffron)' : 'transparent';
      return `<a class="wd ${i === x.wd ? 'today' : ''} ${i === 0 ? 'sun' : ''}" href="#day/${keyOf(o.y, o.m, o.d)}"><span>${S.lang === 'ta' ? WD3_TA[i] : WD3[i]}</span><b>${num(o.d)}</b><span class="gm">${moon(w.moonPhase, i !== x.wd)}</span><i style="background:${mk}"></i></a>`;
    }).join('')}</div></div></div>`;

    // Next big festival
    let fest = null; for (let i = 1; i <= 140 && !fest; i++) { const o = addDays(td.y, td.m, td.d, i), e = (evs(o.y, o.m, o.d) || []).find((v) => v.cat === 'major'); if (e) fest = { ...o, e, n: i }; }
    const festH = fest ? `<div class="sec"><div class="cd festc"><div class="kicker fk"><span>${t('Next big festival', 'அடுத்த பெரிய பண்டிகை')}</span><a href="#year/${festYear()}">${t('All festivals', 'பட்டியல்')} ›</a></div>
      <a class="fest" href="#day/${keyOf(fest.y, fest.m, fest.d)}"><span class="mm">${symBadge(fest.e.id, 64)}</span><div style="flex:1"><div class="h3" style="font-size:19px;margin-top:2px">${esc(nm([fest.e.ta, NN.clean(fest.e.en)]))}</div>
      ${S.lang === 'both' ? `<div class="small ta">${esc(fest.e.ta)}</div>` : ''}<div class="small" style="color:var(--ink-2);margin-top:2px">${fmtDate(fest, true)}${indiaChip(fest)}</div></div>
      <div class="days">${fest.n < 2 ? `<b class="cd-w">${inDays(fest.n)}</b>` : `<b data-count="${fest.n}">${num(fest.n)}</b><span>${t('days to go', 'நாட்கள்')}</span>`}</div></a>
      <div class="btns">${(() => { const g = fest && poojaFor([fest.e]); return g ? `<a class="btn ghost" href="#pooja/${g.id}/${keyOf(fest.y, fest.m, fest.d)}">${t('Pooja steps', 'பூஜை முறை')}</a>` : ''; })()}<a class="btn" href="#greet/${fest.e.id}">${I.gift}${t('Send greetings', 'வாழ்த்து அனுப்பு')}</a><a class="btn ghost" href="#pooja">${t('Other pooja guides', 'மற்ற பூஜை முறைகள்')}</a></div></div></div>` : '';

    // Coming up
    const up = []; for (let i = 1; i <= 45 && up.length < 5; i++) { const o = addDays(td.y, td.m, td.d, i), dd = (evs(o.y, o.m, o.d) || []).length || holidayFor(o.y, o.m, o.d).length ? day(o.y, o.m, o.d) : { events: [], hols: [] }, e = (dd.events || []).find((v) => v.cat === 'major' || v.cat === 'festival' || v.hol) || (dd.events || [])[0], h = dd.hols[0]; if (e) up.push({ ...o, e, h, n: i }); }
    const upH = `<div class="sec"><div class="sec-h"><span class="t">${bi('Coming up', 'வரும் நாட்கள்')}</span><a href="#month">${t('All', 'அனைத்தும்')} ›</a></div><div class="cd flush">${up.length ? up.map((u) => {
      const it = u.e ? [u.e.ta, NN.clean(u.e.en)] : [u.h.ta, u.h.en];
      return `<a class="li" href="#day/${keyOf(u.y, u.m, u.d)}"><span class="d"><b>${num(u.d)}</b><span>${wdS(wdOf(u))}</span></span><span class="emo">${emoOf(u.e || u.h)}</span><span class="n">${esc(nm(it))}${S.lang === 'both' ? `<small>${esc(it[0])}</small>` : ''}</span>
        <span class="r">${(u.h && !u.e) || (u.e && u.e.hol) ? `<span style="color:var(--holiday)">${t('Holiday', 'விடுமுறை')}</span><br>` : ''}${inDays(u.n)}${u.e ? indiaChip(u, true) : ''}</span></a>`;
    }).join('') : `<div class="li"><span class="n muted">${t('Working out festival dates…', 'பண்டிகை தேதி கணக்கிடுகிறோம்…')}</span></div>`}</div></div>`;

    // Public holidays (selected countries)
    const hl = []; for (let i = 0; i <= 120 && hl.length < 3; i++) { const o = addDays(td.y, td.m, td.d, i); holidayFor(o.y, o.m, o.d).forEach((h) => hl.push({ ...o, h, n: i })); }

    const k = KURAL.ofDay(td.y, td.m, td.d);
    const kural = `<div class="sec"><a class="cd kural" href="#kural" style="display:block"><div class="between"><span class="kicker">${t('Kural of the day', 'இன்றைய குறள்')} · ${num(k.n)}</span><span class="wa-mini" data-act="share-kural" role="button" aria-label="WhatsApp">${WA}${t('Share', 'பகிர்')}</span></div>
      ${olai(k)}<div class="vil ta">${esc(k.ta)}</div>${S.lang !== 'ta' ? `<div class="en">${esc(k.en)}</div>` : ''}</a></div>`;

    // Find a good date: one featured answer (housewarming), four big occasions, and the rest behind one link
    const gdKey = 'nn.gd.' + S.city + '.' + keyOf(td.y, td.m, td.d) + '.' + (b ? b.star + '.' + b.rasi : '-');
    let gd = null; try { gd = JSON.parse(localStorage.getItem(gdKey) || 'null'); } catch (e) {}
    if (gd === null) { for (let i = 1; i <= 75 && !gd; i++) { const o = addDays(td.y, td.m, td.d, i), j = judge(day(o.y, o.m, o.d), 'house', b); if (j) gd = { ...o, n: i }; }
      try { Object.keys(localStorage).filter((k) => k.startsWith('nn.gd.') && k !== gdKey).forEach((k) => localStorage.removeItem(k)); localStorage.setItem(gdKey, JSON.stringify(gd || 0)); } catch (e) {} }
    if (gd === 0) gd = null;
    const OCC4 = [['marriage', 'occ-marriage'], ['vehicle', 'occ-vehicle'], ['business', 'occ-business'], ['gold', 'occ-gold']];
    const plan = `<div class="sec"><div class="cd planc"><div class="kicker plan-k"><span class="kic">${Sym.svg('q-nalla', 'kimg')}${bi('Find a good date', 'நல்ல நாள் பார்')}</span><a href="#plan/vastu">${t('Vastu days', 'வாஸ்து நாட்கள்')} ›</a></div>
      ${gd ? `<a class="plan-f" href="#plan/house"><img class="od" src="art/fest/occ-house.webp" alt="" aria-hidden="true"><div><div class="small">${t('Next good date for housewarming', 'கிரகப்பிரவேசத்திற்கு அடுத்த நல்ல நாள்')}</div><b>${S.lang === 'en' ? `${WD3[day(gd.y, gd.m, gd.d).wd]}, ${gd.d} ${MON[gd.m - 1]}` : `${day(gd.y, gd.m, gd.d).weekday[0]}, ${gd.d} ${MON_TA[gd.m - 1]}`}</b></div><span class="plan-n">${inDays(gd.n)}</span></a>` : ''}
      <div class="plan-g">${OCC4.map(([k, ic]) => `<a href="#plan/${k}"><img class="od" src="art/fest/${ic}.webp" alt="" aria-hidden="true">${t(OCC[k][0], OCC[k][1])}</a>`).join('')}</div>
      <a class="plan-more" href="#plan">${t(`${Object.keys(OCC).length - 4} more occasions`, `மேலும் ${Object.keys(OCC).length - 4} நிகழ்வுகள்`)} ›</a></div></div>`;

    const kdoy = ART.dayOfYear(td.y, td.m, td.d), isMarg = x.tamilMonth[1] === 'Margazhi';
    const kol = `<div class="sec"><div class="cd kolc"><div class="between"><div><div class="kicker">${isMarg ? t('Margazhi kolam', 'மார்கழிக் கோலம்') : t('Kolam of the day', 'இன்றைய கோலம்')}</div><div class="h3">${t('A new design every morning', 'தினமும் புதிய கோலம்')}</div></div>
      <button class="wa-mini" data-act="share-kolam" aria-label="WhatsApp">${WA}${t('Share', 'பகிர்')}</button></div><div class="kolwrap">${ART.kolam(kdoy, 260)}</div><p class="small" style="text-align:center;margin:8px 0 0">${t(`Design ${kdoy} of 366 · sikku kolam`, `வடிவம் ${kdoy} / 366 · சிக்கு கோலம்`)}</p></div></div>`;
    const fam = `<div class="sec"><a class="cd fam" href="#fam"><div class="av"><span>${S.name ? iniH(S.name) : 'A'}</span><span>${S.family[0] ? iniH(S.family[0].name) : 'K'}</span><span>+</span></div>
      <div><div class="h3" style="font-size:16px">${t("Your family's stars", 'குடும்ப நட்சத்திரம்')}</div><div class="small">${t('Star birthdays and Chandrashtamam alerts for everyone, wherever they live', 'எங்கிருந்தாலும் அனைவருக்கும் நட்சத்திர பிறந்தநாள், சந்திராஷ்டமம் அறிவிப்பு')}</div></div></a></div>`;

    /* v1.17: one section header everywhere (painted icon + title + one link), the daily things first, plans next, reading last */
    const kd = keyOf(td.y, td.m, td.d);
    return '<div class="band">' + ART.thoranam() + head + deck + quick
      + withH(remHome(), 'f-remind', 'Reminders', 'நினைவூட்டல்கள்', `<a href="#rem">${t('See', 'பார்')} ›</a>`)
      + withIc(remC || week, remC ? 'f-remind' : 'q-month') + withIc(vir, 'lamp')
      + withH(festH, 'f-fest', 'Big festival', 'பெரிய பண்டிகை', `<a href="#year/${festYear()}">${t('List', 'பட்டியல்')} ›</a>`)
      + withIc(upH, 'panchangam')
      + withH(muhH, 'muhurtham', 'Subha muhurtham', 'சுப முகூர்த்தம்', `<a href="#month//good">${t('All', 'அனைத்தும்')} ›</a>`)
      + withH(plan, 'q-nalla', 'Find a good date', 'நல்ல நாள் பார்', `<a href="#plan/vastu">${t('Vastu', 'வாஸ்து')} ›</a>`)
      + withH(lwTeaser(), 'q-leave', 'Leave plan', 'லீவு பிளான்', `<a href="#lw">${t('See', 'பார்')} ›</a>`)
      + withH(kural, 'f-kural', 'Today’s kural', 'இன்றைய குறள்', `<button class="wa-mini" data-act="share-kural" aria-label="WhatsApp">${WA}${t('Share', 'பகிர்')}</button>`)
      + withH(kol, 'thoranam', 'Today’s kolam', 'இன்றைய கோலம்', `<button class="wa-mini" data-act="share-kolam" aria-label="WhatsApp">${WA}${t('Share', 'பகிர்')}</button>`)
      + withH(jathHome(), 'f-jathagam', 'Your jathagam', 'உங்கள் ஜாதகம்', `<a href="#jathagam/me">${t('Open', 'பார்')} ›</a>`)
      + freeDay() + withH(fam, 'f-family', 'Our family', 'எங்கள் குடும்பம்', `<a href="#fam">${t('See', 'பார்')} ›</a>`) + (kd ? '' : '');
  }

  /* Diaspora: show the India date when it differs from the user's city */
  function indiaChip(o, br) {
    if (!abroad() || !S.showIndia || S.festRule === 'tn' || !o.e) return '';
    const ch = NN.cityById('chennai'), ev = NN.eventsFor(ch, o.y); if (!ev) return '';
    for (const dd of [-1, 1]) { const q = addDays(o.y, o.m, o.d, dd); if ((ev[keyOf(q.y, q.m, q.d)] || []).some((e) => e.id === o.e.id) && !(ev[keyOf(o.y, o.m, o.d)] || []).some((e) => e.id === o.e.id)) return `${br ? '<span class="ind">' : ' · <span style="color:var(--saffron)">'}${t('India', 'இந்தியா')}: ${q.d} ${monS(q.m)}</span>`; }
    return '';
  }

  const mergeSlots = (L) => L.reduce((a, s) => { const l = a[a.length - 1]; if (l && Math.abs(l.end - s.start) < 60000) l.end = s.end; else a.push({ start: s.start, end: s.end }); return a; }, []);

  /* ================= REMINDERS: pills, water, tasks (all on the phone, all free) =================
     S.rems: [{ id, kind: 'pill'|'task', ... }]   S.water: { on, goal, every, from, to }
     S.rlog: { 'YYYY-MM-DD': { '<id>@<HH:MM>': 1 } }   S.wlog: { 'YYYY-MM-DD': glasses }
     A pill or task shows on the days its rule says (remOn); each time slot is ticked on its own. */
  const PILL_COL = ['white', 'red', 'yellow', 'blue', 'green', 'pink', 'orange'];
  const PILL_SHAPE = [['round', 'Round', 'வட்டம்'], ['capsule', 'Capsule', 'கேப்சூல்'], ['oval', 'Oval', 'நீள்வட்டம்'], ['drop', 'Syrup', 'சிரப்']];
  const SLOT = [['08:00', 'Morning', 'காலை'], ['13:30', 'Afternoon', 'மதியம்'], ['20:30', 'Night', 'இரவு']];
  const FOOD = [['before', 'Before food', 'உணவுக்கு முன்'], ['after', 'After food', 'உணவுக்குப் பின்'], ['', 'Any time', 'எப்போதும்']];
  const COURSE = [[0, 'Every day', 'தினமும்'], [5, '5 days', '5 நாள்'], [7, '7 days', '7 நாள்'], [10, '10 days', '10 நாள்'], [30, '1 month', '1 மாதம்'], [90, '3 months', '3 மாதம்']];
  const REP = [['once', 'Once', 'ஒருமுறை'], ['daily', 'Daily', 'தினமும்'], ['weekly', 'Weekly', 'வாரம்'], ['monthly', 'Monthly', 'மாதம்'], ['tamil', 'Tamil day', 'தமிழ் நாள்']];
  const TEV = [['pradosham', 'Pradosham', 'பிரதோஷம்'], ['amavasai', 'Amavasai', 'அமாவாசை'], ['pournami', 'Pournami', 'பௌர்ணமி'], ['ekadasi', 'Ekadasi', 'ஏகாதசி'], ['sashti', 'Sashti', 'சஷ்டி'], ['karthigai', 'Kiruthigai', 'கிருத்திகை'], ['sankatahara', 'Sankatahara', 'சங்கடஹர சதுர்த்தி'], ['tm1', 'Tamil month 1st', 'தமிழ் மாதப் பிறப்பு']];
  const TEV_ALIAS = { amavasai: ['aadiamavasai', 'thaiamavasai', 'mahalaya'], pournami: ['chithrapournami'], karthigai: ['deepam'] };
  const PRESET = [['gas', 'Gas booking', 'கேஸ் புக்கிங்', 'monthly', '10:00'], ['eb', 'EB bill', 'EB பில் கட்ட', 'monthly', '18:00'], ['rent', 'Pay rent', 'வாடகை கொடுக்க', 'monthly', '09:00'], ['emi', 'LIC / EMI', 'LIC / EMI கட்ட', 'monthly', '10:00'], ['fees', 'School fees', 'பள்ளிக் கட்டணம்', 'monthly', '10:00'], ['temple', 'Temple visit', 'கோவிலுக்குச் செல்ல', 'tamil', '17:00']];
  const WD_T = [['Sun', 'ஞா'], ['Mon', 'தி'], ['Tue', 'செ'], ['Wed', 'பு'], ['Thu', 'வி'], ['Fri', 'வெ'], ['Sat', 'ச']];
  const hhmm = (s) => { const [h, m] = (s || '0:0').split(':').map(Number); return h * 60 + m; };
  const t12 = (s) => { if (S.h24) return s; let [h, m] = s.split(':').map(Number); const ap = h < 12 ? 'AM' : 'PM'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; };
  const whenTxt = (s) => { if (S.lang === 'en') return t12(s); const [h, m] = s.split(':').map(Number); return `${slotName(s)} ${h % 12 || 12}:${String(m).padStart(2, '0')}`; };
  const slotName = (s) => { const m = hhmm(s); return m < 12 * 60 ? t('Morning', 'காலை') : m < 16 * 60 ? t('Afternoon', 'மதியம்') : m < 19 * 60 ? t('Evening', 'மாலை') : t('Night', 'இரவு'); };
  const dowOf = (o) => new Date(Date.UTC(o.y, o.m - 1, o.d)).getUTCDay();
  const rid = () => 'r' + Date.now().toString(36) + Math.floor(Math.random() * 99);

  function remOn(r, o) {
    const k = keyOf(o.y, o.m, o.d);
    if (r.kind === 'pill') { if (k < r.start) return false; if (!r.days) return true; const [y, m, d] = r.start.split('-').map(Number), e = addDays(y, m, d, r.days); return k < keyOf(e.y, e.m, e.d); }
    if (r.rep === 'once') return k === r.date;
    if (k < (r.start || '0')) return false;
    if (r.rep === 'daily') return true;
    if (r.rep === 'weekly') return dowOf(o) === +r.wd;
    if (r.rep === 'monthly') { const dim = new Date(Date.UTC(o.y, o.m, 0)).getUTCDate(); return o.d === (+r.md >= 32 ? dim : Math.min(+r.md || 1, dim)); }   // 29–31 in a short month, or 'last day': that month's last day
    if (r.rep === 'tamil') { const x = day(o.y, o.m, o.d); if (r.tev === 'tm1') return x.tamilDay === 1; const ids = [r.tev, ...(TEV_ALIAS[r.tev] || [])]; return (x.events || []).some((e) => ids.includes(e.id)); }
    return false;
  }
  const remTimes = (r) => (r.kind === 'pill' ? r.times || [] : [r.time || '09:00']);
  /** today's (or any day's) checklist: one row per reminder per time, in time order */
  function remList(o) {
    const k = keyOf(o.y, o.m, o.d), lg = (S.rlog || {})[k] || {}, out = [];
    (S.rems || []).forEach((r) => { if (remOn(r, o)) remTimes(r).forEach((tm) => out.push({ r, tm, key: r.id + '@' + tm, done: !!lg[r.id + '@' + tm] })); });
    return out.sort((a, b) => hhmm(a.tm) - hhmm(b.tm));
  }
  function remMark(dateKey, key, on) {
    S.rlog = S.rlog || {}; const lg = (S.rlog[dateKey] = S.rlog[dateKey] || {}), was = !!lg[key];
    if (on === undefined) on = !was; if (on === was) return;
    if (on) lg[key] = 1; else delete lg[key];
    const r = (S.rems || []).find((x) => key.startsWith(x.id + '@'));
    if (r && r.kind === 'pill' && typeof r.stock === 'number') r.stock = Math.max(0, r.stock + (on ? -1 : 1));
    const ks = Object.keys(S.rlog).sort(); while (ks.length > 62) delete S.rlog[ks.shift()];   // keep two months
    save();
  }
  const glasses = (k) => ((S.wlog || {})[k] || 0);
  function addGlass(k, n) {
    S.wlog = S.wlog || {}; const was = glasses(k); S.wlog[k] = Math.max(0, was + n);
    const ks = Object.keys(S.wlog).sort(); while (ks.length > 62) delete S.wlog[ks.shift()];
    save(); return was < S.water.goal && S.wlog[k] >= S.water.goal;   // true = goal just reached
  }

  /* a pill drawn in CSS: shape + colour, so elders can match it to the strip */
  const pillArt = (r, big) => `<span class="pill-art ${r.shape || 'round'} ${big ? 'big' : ''}" style="--pc:var(--pc-${r.color || 'white'})"></span>`;
  /* the copper sombu: water level rises with each glass, a gentle wave on top */
  function sombu(n, goal, size) {
    const lvl = Math.min(1, n / Math.max(1, goal)), top = 96 - lvl * 62;
    return `<svg class="sombu ${lvl >= 1 ? 'full' : ''}" viewBox="0 0 100 110" width="${size}" height="${size * 1.1}" aria-hidden="true">
      <defs><clipPath id="sbc${size}"><path d="M30 34 C8 44 6 74 20 92 C30 104 70 104 80 92 C94 74 92 44 70 34 Z"/></clipPath></defs>
      <path d="M30 34 C8 44 6 74 20 92 C30 104 70 104 80 92 C94 74 92 44 70 34 Z" style="fill:var(--sb-in)"/>
      <g clip-path="url(#sbc${size})"><g class="sb-w" style="transform:translateY(${top}px)"><path class="sb-wave" d="M-60 6 q15 -7 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V80 H-60 Z" style="fill:var(--sb-water)"/></g></g>
      <path d="M30 34 C8 44 6 74 20 92 C30 104 70 104 80 92 C94 74 92 44 70 34 Z" style="fill:none;stroke:var(--sb-cu);stroke-width:4"/>
      <path d="M26 30 h48 l-4 6 h-40 z" style="fill:var(--sb-cu)"/><path d="M32 20 h36 l-2 10 h-32 z" style="fill:var(--sb-cu2)"/><ellipse cx="50" cy="20" rx="20" ry="4" style="fill:var(--sb-cu)"/>
      <path d="M22 62 q28 8 56 0" style="fill:none;stroke:var(--sb-band);stroke-width:2.5;opacity:.8"/></svg>`;
  }
  const rowTitle = (r) => (r.kind === 'pill' ? `${r.who && r.who !== 'me' ? esc(r.who) + ' · ' : ''}${esc(r.name)}` : esc(r.title));
  const rowSub = (r, tm) => (r.kind === 'pill' ? `${whenTxt(tm)}${r.food ? ' · ' + t(...FOOD.find((f) => f[0] === r.food).slice(1)) : ''}${typeof r.stock === 'number' && r.stock <= 5 ? ` · <b class="low">${t(`${r.stock} left`, `${r.stock} மீதம்`)}</b>` : ''}` : `${t12(tm)} · ${repLabel(r)}`);
  function repLabel(r) {
    if (r.rep === 'once') { const [y, m, d] = r.date.split('-').map(Number); return fmtDate({ y, m, d }); }
    if (r.rep === 'weekly') return t(`Every ${WD_T[+r.wd][0]}`, `ஒவ்வொரு ${WD_T[+r.wd][1]}`);
    if (r.rep === 'monthly') return +r.md >= 32 ? t('Last day of every month', 'ஒவ்வொரு மாதக் கடைசி நாள்') : t(`Every month, ${r.md}`, `மாதம் ${r.md}-ஆம் தேதி`);
    if (r.rep === 'tamil') { const e = TEV.find((v) => v[0] === r.tev); return t(`Every ${e[1]}`, `ஒவ்வொரு ${e[2]}`); }
    return t('Daily', 'தினமும்');
  }
  const remIc = (r) => (r.kind === 'pill' ? `<span class="rm-ic pill">${pillArt(r)}</span>` : `<span class="rm-ic task">${r.rep === 'tamil' ? I.moon : I.check}</span>`);
  function remRow(it, k) {
    return `<div class="rm-r ${it.done ? 'done' : ''}">${remIc(it.r)}<a class="rm-m" href="#rem/edit/${it.r.id}"><b>${rowTitle(it.r)}</b><small>${rowSub(it.r, it.tm)}</small></a>
      <button class="rm-ok ${it.done ? 'on' : ''}" data-act="rm-done" data-k="${k}" data-key="${it.key}" aria-pressed="${it.done}" aria-label="${it.done ? t('Done', 'முடிந்தது') : ''}">${it.done ? I.check : it.r.kind === 'pill' ? t('Take', 'எடு') : t('Done?', 'முடிந்ததா?')}</button></div>`;
  }
  function waterRow(k, big) {
    const n = glasses(k), g = S.water.goal;
    const tg = big ? 'div' : 'a', hr = big ? '' : ' href="#rem/water"';
    return `<div class="rm-r wtr">${sombu(n, g, big ? 64 : 40)}<${tg} class="rm-m"${hr}><b>${t('Water', 'தண்ணீர்')} · ${num(n)} / ${num(g)} ${t('glasses', 'டம்ளர்')}</b><small>${n >= g ? t('Goal reached today 🎉', 'இன்றைய இலக்கு முடிந்தது 🎉') : t(`${g - n} more to go`, `இன்னும் ${g - n} டம்ளர்`)}</small><span class="wdots">${Array.from({ length: g }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span></${tg}>
      <button class="rm-ok wplus" data-act="w-add" data-k="${k}" aria-label="${t('Add a glass', 'ஒரு டம்ளர் சேர்')}">+1</button></div>`;
  }
  /* website only: reminders ring only in the phone app, so the home page shows how they look, with a note */
  const remWebNote = () => `<div class="sec"><div class="cd rm-web"><span class="rm-web-e">📲</span><div><b>${t('These work in the mobile app', 'இவை மொபைல் செயலியில் வேலை செய்யும்')}</b><small>${t('Water, pill and task reminders ring on your phone in the Thingal app. Here you can see how they look.', 'தண்ணீர், மாத்திரை, வேலை நினைவூட்டல்கள் திங்கள் செயலியில் உங்கள் போனில் ஒலிக்கும். இங்கே எப்படி இருக்கும் என்று பாருங்கள்.')}</small><a href="${(window.NN_CONFIG || {}).playStore}" target="_blank" rel="noopener">${t('Get the app', 'செயலியைப் பெறுங்கள்')}&nbsp;›</a></div></div></div>`;
  function remWebPreview() {
    return `<div class="sec"><div class="cd rmc"><div class="kicker rm-k"><span>${t('Reminders', 'நினைவூட்டல்கள்')}</span><a href="#rem">${t('See', 'பார்')} ›</a></div>
      <a class="rm-r" href="#rem">${sombu(3, 8, 40)}<span class="rm-m"><b>${t('Water', 'தண்ணீர்')} · ${num(3)} / ${num(8)} ${t('glasses', 'டம்ளர்')}</b><small>${t('A glass every 1½ hours while you are awake', 'விழித்திருக்கும் நேரத்தில் 1½ மணிக்கு ஒரு டம்ளர்')}</small></span></a>
      <a class="rm-r" href="#rem"><span class="rm-ic pill">${pillArt({ shape: 'oval', color: 'red' })}</span><span class="rm-m"><b>${t('Morning tablet', 'காலை மாத்திரை')}</b><small>${t12('08:00')} · ${t('After food', 'சாப்பிட்ட பின்')}</small></span></a>
      <p class="rm-web-s">📲 ${t('Rings on your phone in the Thingal app', 'திங்கள் செயலியில் உங்கள் போனில் ஒலிக்கும்')}</p></div></div>`;
  }
  /* home card: only when there is something for today */
  function remHome() {
    const td = today(), k = keyOf(td.y, td.m, td.d), L = remList(td);
    if (!L.length && !S.water.on) return onWeb() ? remWebPreview() : '';
    const left = L.filter((x) => !x.done), show = [...left, ...L.filter((x) => x.done)].slice(0, 4);
    return `<div class="sec"><div class="cd rmc"><div class="kicker rm-k"><span>${t('Today’s reminders', 'இன்றைய நினைவூட்டல்கள்')}</span><a href="#rem">${L.length ? `${num(L.length - left.length)}/${num(L.length)} · ` : ''}${t('All', 'எல்லாம்')} ›</a></div>
      ${S.water.on ? waterRow(k) : ''}${show.map((it) => remRow(it, k)).join('')}${L.length > 4 ? `<a class="rm-more" href="#rem">${t(`${L.length - 4} more`, `மேலும் ${L.length - 4}`)} ›</a>` : ''}</div></div>`;
  }

  /* ---------- Reminders page, add and edit ---------- */
  function scrRem(a, b) {
    if (a === 'new' || a === 'edit') return remForm(a, b);
    const td = today(), k = keyOf(td.y, td.m, td.d), L = remList(td), w = S.water, n = glasses(k);
    const pills = (S.rems || []).filter((r) => r.kind === 'pill'), tasks = (S.rems || []).filter((r) => r.kind === 'task');
    const wHero = `<div class="sec" id="wcard"><div class="cd wcard ${n >= w.goal ? 'goal' : ''}">${w.on ? `<div class="w-sw"><span>${t('Reminders', 'நினைவூட்டல்')}</span><button class="sw" data-act="w-on" role="switch" aria-checked="true" aria-label="${t('Water reminders', 'தண்ணீர் நினைவூட்டல்')}"></button></div><div class="w-top">${sombu(n, w.goal, 104)}<div class="w-m"><div class="kicker">${t('Water today', 'இன்று தண்ணீர்')}</div><div class="w-n"><b>${num(n)}</b><span>/ ${num(w.goal)} ${t('glasses', 'டம்ளர்')}</span></div>
        <div class="w-btns"><button class="btn" data-act="w-add" data-k="${k}">+1 ${t('glass', 'டம்ளர்')}</button><button class="btn ghost sm" data-act="w-sub" data-k="${k}" aria-label="${t('Remove a glass', 'ஒன்று குறை')}">−1</button></div></div></div>
        ${n >= w.goal ? `<div class="w-burst" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>` : ''}
        <div class="w-set"><span>${t('Goal', 'இலக்கு')}</span>${[6, 8, 10, 12].map((g) => `<button class="chip ${w.goal === g ? 'on' : ''}" data-act="w-set" data-f="goal" data-v="${g}">${num(g)}</button>`).join('')}</div>
        <div class="w-set"><span>${t('Remind every', 'ஒவ்வொரு')}</span>${[[60, '1 h', '1 மணி'], [90, '1½ h', '1½ மணி'], [120, '2 h', '2 மணி']].map(([v, en, ta]) => `<button class="chip ${w.every === v ? 'on' : ''}" data-act="w-set" data-f="every" data-v="${v}">${t(en, ta)}</button>`).join('')}</div>
        <div class="w-set"><span>${t('Between', 'நேரம்')}</span><input id="w-from" type="time" value="${w.from}"><em>–</em><input id="w-to" type="time" value="${w.to}"></div>
`
      : `<div class="w-off">${sombu(2, 8, 72)}<div><b>${t('Drink enough water', 'போதுமான தண்ணீர் குடியுங்கள்')}</b><small>${t('A gentle reminder every 1½ hours, only while you are awake.', 'விழித்திருக்கும் நேரத்தில் மட்டும், ஒவ்வொரு 1½ மணிக்கும் மெதுவாக நினைவூட்டுவோம்.')}</small><button class="btn sm" data-act="w-on">${I.bell}${t('Start reminders', 'நினைவூட்டல் தொடங்கு')}</button></div></div>`}</div></div>`;
    const today_ = L.length ? `<div class="sec"><div class="sec-h"><span class="t">${bi('Today', 'இன்று')}</span><span class="small">${num(L.filter((x) => x.done).length)}/${num(L.length)}</span></div><div class="cd rmc">${L.map((it) => remRow(it, k)).join('')}</div></div>` : '';
    const listOf = (arr, empty, kind) => `<div class="cd flush">${arr.length ? arr.map((r) => `<a class="li rm-li" href="#rem/edit/${r.id}">${remIc(r)}<span class="n">${rowTitle(r)}<small>${r.kind === 'pill' ? `${(r.times || []).map(t12).join(' · ')}${r.days ? ' · ' + t(`${r.days} days`, `${r.days} நாள்`) : ''}${typeof r.stock === 'number' ? ' · ' + t(`${r.stock} left`, `${r.stock} மீதம்`) : ''}` : `${t12(r.time)} · ${repLabel(r)}`}</small></span><span class="r">›</span></a>`).join('') : `<a class="fd-empty" href="#rem/new/${kind}" style="padding:14px 16px">${empty}<span>›</span></a>`}</div>`;
    const exact = window.Platform && Platform.isNative && remExactOk === false ? `<div class="sec"><button class="cd rm-exact" data-act="rm-exact">${I.bell}<span><b>${t('Get reminders on the dot', 'சரியான நிமிடத்தில் நினைவூட்ட')}</b><small>${t('Allow “Alarms & reminders” for Thingal once.', 'Thingal-க்கு “Alarms & reminders” அனுமதி ஒருமுறை தாருங்கள்.')}</small></span></button></div>` : '';
    /* v1.17.4 — each kind has its own page with a proper name; the hub (#alerts = #rem) links to them */
    const addBtn = (kind, en2, ta2) => `<div class="sec"><a class="btn block" href="#rem/new/${kind}">${I.plus}${t(en2, ta2)}</a></div>`;
    const todayOf = (kind) => { const L2 = L.filter((x) => x.r.kind === kind); return L2.length ? `<div class="sec"><div class="sec-h"><span class="t">${bi('Today', 'இன்று')}</span><span class="small">${num(L2.filter((x) => x.done).length)}/${num(L2.length)}</span></div><div class="cd rmc">${L2.map((it) => remRow(it, k)).join('')}</div></div>` : ''; };
    const web = onWeb() ? remWebNote() : '';
    if (a === 'water') return topBack(bi('Water reminder', 'தண்ணீர் நினைவூட்டல்'), t('Glasses today, and when to remind', 'இன்று எத்தனை டம்ளர், எப்போது நினைவூட்டுவது')) + web + exact + wHero
      + `<p class="note-src">${t('Reminders come only between the times you set.', 'நீங்கள் வைத்த நேரத்துக்குள் மட்டும் நினைவூட்டும்.')}</p>`;
    if (a === 'pill') return topBack(bi('Pill reminders', 'மாத்திரை நினைவூட்டல்'), t('The right pill at the right time', 'நேரத்துக்கு சரியான மாத்திரை')) + web + exact + todayOf('pill')
      + `<div class="sec"><div class="sec-h"><span class="t">${bi('My pills', 'என் மாத்திரைகள்')}</span></div>${listOf(pills, t('Add a pill reminder — pick its colour and shape so it’s easy to find.', 'மாத்திரை நினைவூட்டல் சேர்க்கவும் — நிறம், வடிவம் தேர்ந்தெடுத்தால் எளிதாக அடையாளம் காணலாம்.'), 'pill')}</div>`
      + addBtn('pill', 'Add a pill', 'மாத்திரை சேர்') + `<p class="note-src">${t('Take medicines only as your doctor advised.', 'மருந்துகளை மருத்துவர் சொன்னபடியே எடுத்துக்கொள்ளுங்கள்.')}</p>`;
    if (a === 'task') return topBack(bi('To-do', 'செய்ய வேண்டியவை'), t('Bills, bookings, temple visits — on time', 'பில், புக்கிங், கோவில் — நேரத்துக்கு')) + web + exact + todayOf('task')
      + `<div class="sec"><div class="sec-h"><span class="t">${bi('My list', 'என் பட்டியல்')}</span></div>${listOf(tasks, t('Gas booking, EB bill, rent — or every Pradosham, temple visit.', 'கேஸ் புக்கிங், EB பில், வாடகை — அல்லது ஒவ்வொரு பிரதோஷமும் கோவில்.'), 'task')}</div>`
      + addBtn('task', 'Add a to-do', 'புதிதாகச் சேர்');
    return scrAlerts();
  }
  let remExactOk = null;
  function remForm(a, b) {
    if (scrRem.route !== location.hash) {
      scrRem.route = location.hash; scrRem.del = false;
      const ed = a === 'edit' ? (S.rems || []).find((r) => r.id === b) : null, td = today(), tk = keyOf(td.y, td.m, td.d);
      scrRem.f = ed ? JSON.parse(JSON.stringify(ed)) : b === 'task' ? { kind: 'task', title: '', time: '18:00', rep: 'monthly', md: td.d, wd: dowOf(td), date: tk, tev: 'pradosham', start: tk }
        : { kind: 'pill', name: '', who: 'me', times: ['08:00', '20:30'], food: 'after', days: 0, start: tk, shape: 'round', color: 'white', stock: null };
    }
    const f = scrRem.f, isEd = a === 'edit', ch = (fld, v, lab, on) => `<button class="chip ${on ? 'on' : ''}" data-act="rf" data-f="${fld}" data-v="${v}">${lab}</button>`;
    let body = '';
    if (f.kind === 'pill') {
      const whos = [['me', t('Me', 'நான்')], ...S.family.map((m) => [m.name, esc(m.name)]), ...(f.who && f.who !== 'me' && !S.family.some((m) => m.name === f.who) ? [[f.who, esc(f.who)]] : [])];
      body = `<div class="rf-prev">${pillArt(f, true)}<div><b>${esc(f.name) || t('Pill name', 'மாத்திரை பெயர்')}</b><small>${(f.times || []).map(t12).join(' · ') || '—'}</small></div></div>
        <label class="lbl">${t('Name', 'பெயர்')}</label><input id="rf-name" value="${esc(f.name)}" placeholder="${t('e.g. BP tablet', 'எ.கா. BP மாத்திரை')}" autocomplete="off">
        <label class="lbl">${t('For', 'யாருக்கு')}</label><div class="chips">${whos.map(([v, l]) => ch('who', esc(v), l, f.who === v)).join('')}</div>
        <label class="lbl">${t('When', 'எப்போது')}</label><div class="rf-slots">${SLOT.map(([def, en, ta], i) => { const on = (f.times || []).some((x) => slotIdx(x) === i); const cur = (f.times || []).find((x) => slotIdx(x) === i) || def;
          return `<div class="rf-slot ${on ? 'on' : ''}"><button class="chip ${on ? 'on' : ''}" data-act="rf-slot" data-i="${i}">${t(en, ta)}</button>${on ? `<input type="time" id="rf-t${i}" value="${cur}">` : ''}</div>`; }).join('')}</div>
        <label class="lbl">${t('Food', 'உணவு')}</label><div class="chips">${FOOD.map(([v, en, ta]) => ch('food', v, t(en, ta), f.food === v)).join('')}</div>
        <label class="lbl">${t('How long', 'எத்தனை நாள்')}</label><div class="chips">${COURSE.map(([v, en, ta]) => ch('days', v, t(en, ta), +f.days === v)).join('')}</div>
        <label class="lbl">${t('Looks like', 'தோற்றம்')}</label><div class="chips">${PILL_SHAPE.map(([v, en, ta]) => `<button class="chip shp ${f.shape === v ? 'on' : ''}" data-act="rf" data-f="shape" data-v="${v}">${pillArt({ shape: v, color: f.color })}${t(en, ta)}</button>`).join('')}</div>
        <div class="rf-cols">${PILL_COL.map((c) => `<button class="sw-c ${f.color === c ? 'on' : ''}" style="--pc:var(--pc-${c})" data-act="rf" data-f="color" data-v="${c}" aria-label="${c}"></button>`).join('')}</div>
        <label class="lbl">${t('Tablets left in the strip (optional)', 'கையில் உள்ள மாத்திரைகள் (விருப்பம்)')}</label><input id="rf-stock" type="number" min="0" inputmode="numeric" value="${typeof f.stock === 'number' ? f.stock : ''}" placeholder="${t('We warn you when 5 are left', '5 மீதம் இருக்கும்போது சொல்வோம்')}">`;
    } else {
      body = `<label class="lbl">${t('Quick pick', 'விரைவுத் தேர்வு')}</label><div class="hscroll rf-pre">${PRESET.map(([id, en, ta]) => `<button class="chip" data-act="rf-pre" data-v="${id}">${t(en, ta)}</button>`).join('')}</div>
        <label class="lbl">${t('Task', 'வேலை')}</label><input id="rf-title" value="${esc(f.title)}" placeholder="${t('e.g. Pay EB bill', 'எ.கா. EB பில் கட்ட')}" autocomplete="off">
        <label class="lbl">${t('Time', 'நேரம்')}</label><input id="rf-time" type="time" value="${f.time}">
        <label class="lbl">${t('Repeat', 'எப்போது')}</label><div class="chips">${REP.map(([v, en, ta]) => ch('rep', v, t(en, ta), f.rep === v)).join('')}</div>
        ${f.rep === 'once' ? `<label class="lbl">${t('Date', 'தேதி')}</label><input id="rf-date" type="date" value="${f.date}">`
        : f.rep === 'weekly' ? `<div class="chips">${WD_T.map(([en, ta], i) => ch('wd', i, t(en, ta), +f.wd === i)).join('')}</div>`
        : f.rep === 'monthly' ? `<label class="lbl">${t('Day of the month', 'மாதத்தின் தேதி')}</label><div class="mdgrid">${Array.from({ length: 31 }, (_, i) => `<button class="${+f.md === i + 1 ? 'on' : ''}" data-act="rf" data-f="md" data-v="${i + 1}">${i + 1}</button>`).join('')}<button class="last ${+f.md >= 32 ? 'on' : ''}" data-act="rf" data-f="md" data-v="32">${t('Last day', 'கடைசி நாள்')}</button></div>
          <p class="note-src md-note">${+f.md >= 29 && +f.md <= 31 ? t(`Months without a ${f.md}th (like February) remind you on their last day.`, `${f.md}-ஆம் தேதி இல்லாத மாதங்களில் (பிப்ரவரி போல) அந்த மாதக் கடைசி நாளில் நினைவூட்டுவோம்.`) : +f.md >= 32 ? t('28, 29, 30 or 31 — whichever is the month’s last day.', 'மாதத்துக்கு ஏற்ப 28, 29, 30 அல்லது 31 — கடைசி நாளில் நினைவூட்டுவோம்.') : ''}</p>`
        : f.rep === 'tamil' ? `<div class="chips">${TEV.map(([v, en, ta]) => ch('tev', v, t(en, ta), f.tev === v)).join('')}</div><p class="note-src" style="margin:8px 0 0">${(() => { const nx = remNext(f); return nx ? t(`Next: ${fmtDate(nx, true)}`, `அடுத்து: ${fmtDate(nx, true)}`) : ''; })()}</p>` : ''}`;
    }
    return topBack(isEd ? bi('Edit reminder', 'நினைவூட்டல்') : f.kind === 'pill' ? bi('Pill reminder', 'மாத்திரை நினைவூட்டல்') : bi('Task reminder', 'வேலை நினைவூட்டல்'), t('Saved only on your phone', 'உங்கள் போனில் மட்டும்'))
      + `<div class="sec rform">${body}<div style="margin-top:18px"><button class="btn block" data-act="rf-save">${t('Save', 'சேமி')}</button></div>${isEd ? `<button class="skip ${scrRem.del ? 'danger' : ''}" data-act="rf-del">${scrRem.del ? t('Tap again to remove', 'நீக்க மீண்டும் தொடவும்') : t('Remove this reminder', 'இந்த நினைவூட்டலை நீக்கு')}</button>` : ''}</div>`;
  }
  const slotIdx = (s) => { const m = hhmm(s); return m < 11 * 60 ? 0 : m < 17 * 60 ? 1 : 2; };
  function remNext(r) { const td = today(); for (let i = 0; i < 120; i++) { const o = addDays(td.y, td.m, td.d, i); if (remOn(r, o)) return o; } return null; }
  function readRemForm() {
    const f = scrRem.f; if (!f) return;
    const g = (id) => { const e = document.getElementById(id); return e ? e.value.trim() : null; };
    if (f.kind === 'pill') { if (g('rf-name') !== null) f.name = g('rf-name'); f.times = (f.times || []).map((x) => { const v = g('rf-t' + slotIdx(x)); return v || x; }); const st = g('rf-stock'); if (st !== null) f.stock = st === '' ? null : Math.max(0, parseInt(st, 10) || 0); }
    else { if (g('rf-title') !== null) f.title = g('rf-title'); if (g('rf-time')) f.time = g('rf-time'); if (g('rf-date')) f.date = g('rf-date');  }
  }
  /* notifications for the next days: pills 14 days, tasks 30 days, water 3 days, Rahu kalam 7 days */
  function remNotifs(items, at, tn, cards) {
    const td = today(); let id = 6000;
    for (let i = 0; i < 30; i++) {
      const o = addDays(td.y, td.m, td.d, i), dk = keyOf(o.y, o.m, o.d);
      (S.rems || []).forEach((r) => { if ((r.kind === 'pill' && i >= 14) || !remOn(r, o)) return;
        remTimes(r).forEach((tm) => { const [hh, mi] = tm.split(':').map(Number);
          if (r.kind === 'pill') items.push({ id: id++, largeIcon: 'notif_pill', color: '#E0524A', summary: tn('Pill reminder', 'மாத்திரை நினைவூட்டல்'), title: `${r.name}${r.who && r.who !== 'me' ? ' · ' + r.who : ''}`, body: `${whenTxt(tm)}${r.food ? ' · ' + tn(...FOOD.find((f) => f[0] === r.food).slice(1)) : ''}${typeof r.stock === 'number' && r.stock <= 5 ? ' · ' + tn(`only ${r.stock} left`, `${r.stock} மட்டுமே மீதம்`) : ''}`, at: at(o, hh, mi), channel: 'remind', route: '#rem', action: 'PILL', extra: { rk: r.id + '@' + tm, d: dk } });
          else items.push({ id: id++, largeIcon: 'notif_task', color: '#C9962E', summary: tn('Task reminder', 'வேலை நினைவூட்டல்'), title: r.title, body: repLabel(r), at: at(o, hh, mi), channel: 'remind', route: '#rem', action: 'TASK', extra: { rk: r.id + '@' + tm, d: dk } }); }); });
      if (id > 6900) break;
    }
    if (S.water.on && cards) {   // Android: one dark card per slot, repeating daily; it reads the real count when it rings
      const td0 = today(); let wid = 7000; const now = Date.now();
      for (let m = hhmm(S.water.from) + S.water.every; m <= hhmm(S.water.to); m += S.water.every) {
        let o = td0, when = +at(o, Math.floor(m / 60), m % 60); if (when <= now) { o = addDays(td0.y, td0.m, td0.d, 1); when = +at(o, Math.floor(m / 60), m % 60); }
        const tip = WTIPS[(wid - 7000) % WTIPS.length];
        cards.push({ kind: 'water', id: wid++, at: when, rep: 864e5, channel: 'remind', route: '#rem/water', goal: S.water.goal, tip: tn(tip[0], tip[1]),
          L: { title: tn('Have a glass of water', 'ஒரு டம்ளர் தண்ணீர் குடியுங்கள்'), today: tn('Today', 'இன்று'), next: tn('next %s', 'அடுத்தது %s'), last: tn('last one today', 'இன்றைய கடைசி நினைவூட்டல்'), drink: tn('+1 Drank', '+1 குடித்தேன்') } });
      }
    } else if (S.water.on) { let wid = 7000; for (let i = 0; i < 3; i++) { const o = addDays(td.y, td.m, td.d, i), dk = keyOf(o.y, o.m, o.d);
      for (let m = hhmm(S.water.from) + S.water.every; m <= hhmm(S.water.to); m += S.water.every) { const tip = WTIPS[(m + i) % WTIPS.length];
        items.push({ id: wid++, largeIcon: 'notif_water', color: '#3D97D3', summary: tn('Water', 'தண்ணீர்'), title: tn('Have a glass of water', 'ஒரு டம்ளர் தண்ணீர் குடியுங்கள்'), body: tn(tip[0], tip[1]), at: at(o, Math.floor(m / 60), m % 60), channel: 'remind', route: '#rem/water', action: 'WATER', extra: { d: dk } }); } } }
    if (S.remRahu) for (let i = 0; i < 7; i++) { const o = addDays(td.y, td.m, td.d, i), x = day(o.y, o.m, o.d);
      const ri = { id: 8000 + i, title: tn('⏳ Rahu Kalam in 10 minutes', '⏳ 10 நிமிடத்தில் ராகு காலம்'), body: rng(x.rahu[0], x.rahu[1]), at: new Date(x.rahu[0] - 10 * 60000), channel: NN_NOTIFY().channelFestival, route: '#now' };
      if (cards) cards.push({ kind: 'card', id: ri.id, at: +ri.at, channel: ri.channel, route: ri.route, icon: 'f-horai', title: tn('Rahu Kalam in 10 minutes', '10 நிமிடத்தில் ராகு காலம்'), line: ri.body, tag: tn('Wait', 'காத்திருங்கள்'), tagTone: 'bad' }); else items.push(ri); }
  }
  const WTIPS = [['A glass of water keeps you fresh.', 'ஒரு டம்ளர் தண்ணீர் — உடலுக்குப் புத்துணர்ச்சி.'], ['Small sips, all day long.', 'சிறிது சிறிதாக, நாள் முழுதும் குடியுங்கள்.'], ['Water first, tea later.', 'டீக்கு முன் ஒரு டம்ளர் தண்ணீர்.'], ['Your body is asking for water.', 'உடல் தண்ணீர் கேட்கிறது.'], ['Keep the sombu close.', 'சொம்பு அருகில் இருக்கட்டும்.']];
  const NN_NOTIFY = () => (window.NN_CONFIG || {}).NOTIFY || {};
  /* a button pressed on a reminder notification */
  window.addEventListener('nn-remind-act', (e) => {
    const { act, ex, n } = e.detail || {};
    if (act === 'taken' || act === 'done') { if (ex.rk && ex.d) remMark(ex.d, ex.rk, true); toast(act === 'taken' ? t('Marked as taken', 'எடுத்ததாகக் குறிக்கப்பட்டது') : t('Marked as done', 'முடிந்ததாகக் குறிக்கப்பட்டது')); }
    else if (act === 'drink') { if (ex.d) addGlass(ex.d, 1); toast(t('One more glass 💧', 'இன்னொரு டம்ளர் 💧')); }
    if (location.hash.startsWith('#rem') || location.hash === '#today' || location.hash === '') render();
  });

  /* ---------- Listen to the day: a short panchangam read aloud (Tamil voice, or English) ---------- */
  /* v1.17.1: one reading at a time; it stops when you leave that day's page, tap again, or the app goes to the background */
  let spkKey = null, spkId = '';
  let vcPlay = null;   // the Settings sample now playing (voice name, '' = phone's usual voice)
  function spkClear() { spkKey = null; spkId = ''; vcPlay = null;
    document.querySelectorAll('.spk.on').forEach((e) => { e.classList.remove('on'); e.innerHTML = I.speak; });
    document.querySelectorAll('.vc-play.on').forEach((e) => { e.classList.remove('on'); e.innerHTML = `${I.speak}${t('Listen', 'கேள்')}`; }); }
  const spkOpt = (en) => ({ voice: en ? '' : S.voice || '', rate: S.vRate === 'slow' ? 0.82 : 0.92 });   // v1.17.1: voice + speed from Settings
  let vcList = null, vcBusy = false;
  /* v1.17.6 — Google lists each Tamil voice twice (…-local and …-network) plus "ta-IN-language" (the phone's usual voice again):
     5 rows for 2 real voices. Keep one row per real voice (the offline copy when there is one) and leave out the "-language" repeat. */
  function vcUniq(L) {
    const seen = new Map();
    L.forEach((v) => { const n = String(v.name || ''); if (/-language$/i.test(n) && L.length > 1) return; const k = n.replace(/-(local|network)$/i, '');
      const had = seen.get(k); if (!had || (had.net && !v.net)) seen.set(k, v); });
    const out = [...seen.values()]; return out.length ? out : L;
  }
  function vcLoad() { if (vcBusy || !window.Platform || !Platform.voices) return; vcBusy = true; Platform.voices('ta').then((L) => { vcList = vcUniq(L || []); vcBusy = false; if ((location.hash || '').indexOf('#settings') === 0) render(); }); }
  const spkEnded = (id) => { if (id == null || id === spkId) spkClear(); };   // a finished OLD reading never switches off the new one
  function spkStop() { if (spkKey == null && vcPlay == null) return; spkClear(); if (window.Platform) Platform.stopSpeak(); }
  /* v1.17.1 (Karthik, 15 Dec): read the day the way an elder at home says it. Numbers are written as Tamil words so the voice
     says them naturally ("இருபத்தொன்பதாம் தேதி", "ஏழு மணி ஐம்பத்தொரு நிமிடம்"). Times are exact; nothing is rounded. */
  const TA1 = ['', 'ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது'];
  const TA10 = ['பத்து', 'பதினொன்று', 'பன்னிரண்டு', 'பதிமூன்று', 'பதினான்கு', 'பதினைந்து', 'பதினாறு', 'பதினேழு', 'பதினெட்டு', 'பத்தொன்பது'];
  const TAT = { 2: ['இருபது', 'இருபத்'], 3: ['முப்பது', 'முப்பத்'], 4: ['நாற்பது', 'நாற்பத்'], 5: ['ஐம்பது', 'ஐம்பத்'] };
  const TAJ = ['', 'தொன்று', 'திரண்டு', 'து மூன்று', 'து நான்கு', 'தைந்து', 'தாறு', 'தேழு', 'தெட்டு', 'தொன்பது'];
  function taNum(n) {   // 1 – 59 in words
    if (n < 10) return TA1[n]; if (n < 20) return TA10[n - 10];
    const tn = Math.floor(n / 10), u = n % 10; return u ? TAT[tn][1] + TAJ[u] : TAT[tn][0];
  }
  const taAdj = (n) => taNum(n).replace(/^ஒன்று$/, 'ஒரு').replace(/ொன்று$/, 'ொரு');   // before a noun: "ஒரு மணி", "பதினொரு மணி", "ஐம்பத்தொரு நிமிடம்"
  const taOrd = (n) => taNum(n).replace(/ு$/, 'ாம்');                                   // "பதினைந்தாம்", "இருபத்தொன்பதாம்"
  function speakText(o) {
    const x = day(o.y, o.m, o.d), td = today(), isT = o.y === td.y && o.m === td.m && o.d === td.d, en = S.lang === 'en', tz = city().tz;
    const n1 = addDays(o.y, o.m, o.d, 1), nRise = day(n1.y, n1.m, n1.d).raw.rise;
    const hmOf = (ms) => P.fmtTime(tz, ms, false).split(':').map(Number);
    const part = (h) => (h < 4 ? 'இரவு' : h < 6 ? 'அதிகாலை' : h < 12 ? 'காலை' : h < 16 ? 'மதியம்' : h < 19 ? 'மாலை' : 'இரவு');
    const taT = (ms, withPart) => { const [h, mi] = hmOf(ms), h12 = h % 12 || 12; return `${withPart ? part(h) + ' ' : ''}${taAdj(h12)} மணி${mi ? ' ' + taAdj(mi) + ' நிமிடம்' : ''}`; };
    const taR = (a, b) => { const pa = part(hmOf(a)[0]), pb = part(hmOf(b)[0]); return `${taT(a, true)} முதல் ${taT(b, pa !== pb)} வரை`; };
    const enT = (ms) => { const [h, mi] = hmOf(ms), h12 = h % 12 || 12; return `${h12}${mi ? ':' + String(mi).padStart(2, '0') : ''} ${h < 12 ? 'a m' : 'p m'}`; };
    const enR = (a, b) => `from ${enT(a)} to ${enT(b)}`;
    const ev = (x.events || []).filter((e) => e.cat === 'major' || e.cat === 'festival' || NN.isViratham(e)).slice(0, 2).map((e) => (en ? NN.clean(e.en) : e.ta));
    const good = mergeSlots(x.nalla).slice(0, 3);
    if (en) return `${isT ? 'Today is ' : ''}${x.weekday[1]}, ${o.d} ${MON[o.m - 1]}. In the Tamil calendar, ${x.tamilMonth[1] || x.tamilMonth[0]} ${x.tamilDay}. ${ev.length ? `${isT ? 'Today is' : 'It is'} ${ev.join(' and ')}. ` : ''}Thithi, ${x.thithi.name[1] || x.thithi.name[0]}${x.thithi.end && x.thithi.end < nRise ? ` till ${enT(x.thithi.end)}, then ${x.thithi.next[1] || x.thithi.next[0]}` : ''}. Star, ${x.star.name[1] || x.star.name[0]}${x.star.end && x.star.end < nRise ? ` till ${enT(x.star.end)}` : ''}. Good time ${good.map((z) => enR(z.start, z.end)).join(', and again ')}. Rahu kalam ${enR(x.rahu[0], x.rahu[1])}. Yamagandam ${enR(x.yama[0], x.yama[1])}. Have a good day.`;
    const L = [];
    L.push(`${isT ? 'இன்று ' : ''}${x.tamilMonth[0]} மாதம் ${taOrd(x.tamilDay)} தேதி, ${WD_FULL[dowOf(o)]}. ஆங்கிலத் தேதி ${MON_TA[o.m - 1]} ${taNum(o.d)}.`);
    if (ev.length) L.push(`${isT ? 'இன்று ' : 'அன்று '}${ev.join(', ')}.`);
    L.push(`திதி ${x.thithi.name[0]}${x.thithi.end && x.thithi.end < nRise ? `, ${taT(x.thithi.end, true)} வரை; பிறகு ${x.thithi.next[0]}` : ''}.`);
    L.push(`நட்சத்திரம் ${x.star.name[0]}${x.star.end && x.star.end < nRise ? `, ${taT(x.star.end, true)} வரை` : ''}.`);
    if (good.length) L.push(`நல்ல நேரம், ${good.map((z) => taR(z.start, z.end)).join('; மீண்டும் ')}.`);
    L.push(`ராகு காலம், ${taR(x.rahu[0], x.rahu[1])}.`);
    L.push(`எமகண்டம், ${taR(x.yama[0], x.yama[1])}.`);
    L.push('இந்த நாள் இனிய நாளாக அமையட்டும்.');
    return L.join(' ');
  }


  /* ---------- Day notes: a line or two on any date (like writing on the wall calendar) ---------- */
  function noteCard(o) {
    const k = keyOf(o.y, o.m, o.d), v = (S.notes || {})[k] || '', open = noteCard.open === k || v;
    if (!open) return `<div class="sec"><button class="cd nt-add" data-act="nt-open" data-k="${k}">${I.pen}<span>${t('Write a note for this day', 'இந்த நாளுக்குக் குறிப்பு எழுது')}</span><i>+</i></button></div>`;
    return `<div class="sec"><div class="cd nt"><div class="nt-h">${I.pen}<span>${t('My note', 'நாள் குறிப்பு')}</span><small id="nt-st"></small></div><textarea id="nt-in" data-k="${k}" rows="${Math.min(6, Math.max(2, v.split('\n').length + 1))}" maxlength="600" placeholder="${t('Gas booked, Amma visiting, paid rent…', 'கேஸ் புக் செய்தது, அம்மா வருகை, வாடகை கொடுத்தது…')}">${esc(v)}</textarea></div></div>`;
  }

  /* ---------- Today in history (offline list, Tamil and Indian first) ---------- */
  function histCard(o, isT) {
    const L = window.HIST ? HIST.get(o.m, o.d) : []; if (!L.length) return '';
    const open = histCard.open === keyOf(o.y, o.m, o.d), show = open ? L : L.slice(0, 3);
    const ic = (k) => (k === 'd' ? `<span class="hs-ic d"><img src="art/fest/lamp.webp" alt="" aria-hidden="true"></span>` : `<span class="hs-ic ${k}">${k === 'b' ? I.star2 : I.book}</span>`);
    const ago = (y) => { const n = o.y - y; return n > 0 ? t(`${n} years ago`, `${n} ஆண்டுகளுக்கு முன்`) : ''; };
    return `<div class="sec"><div class="sec-h"><span class="t">${isT ? bi('Today in history', 'இன்று வரலாற்றில்') : bi('On this day', 'இந்த நாள் வரலாற்றில்')}</span></div><div class="cd hist">${show.map(([k, y, ta, en, tad, end]) => `<div class="hs-r">${ic(k)}<div class="hs-m"><b>${esc(t(en, ta))}</b><small>${esc(t(end, tad))}</small><span class="hs-y">${y} · ${ago(y)}</span></div></div>`).join('')}
      ${L.length > 3 ? `<button class="hs-more" data-act="hist-more" data-k="${open ? '' : keyOf(o.y, o.m, o.d)}">${open ? t('Show less', 'குறைவாகக் காட்டு') : t(`${L.length - 3} more`, `மேலும் ${L.length - 3}`)}</button>` : ''}</div></div>`;
  }

  /* ---------- Day sheet ---------- */
  function scrDay(k) {
    const o = k ? parseKey(k) : today(), x = day(o.y, o.m, o.d), raw = x.raw, c = city(), b = birthOf(S.birth), td = today();
    const prev = addDays(o.y, o.m, o.d, -1), next = addDays(o.y, o.m, o.d, 1), isT = keyOf(o.y, o.m, o.d) === keyOf(td.y, td.m, td.d);
    const evAll = (x.events || []);
    const main = evAll.find((e) => e.cat === 'major' || e.cat === 'festival') || evAll[0], hol0 = x.hols[0];
    const others = [...x.hols.filter((h) => !h.dup && h !== (main ? null : hol0)).map((h) => `<span class="chip hol">${esc(holName(h, h.cc))}</span>`), ...evAll.filter((e) => e !== main).map((e) => `<span class="chip">${Sym.icon(e.id) ? Sym.svg(Sym.icon(e.id), 'sym chipi') : ''}${esc(nm([e.ta, NN.clean(e.en)]))}</span>`)].join('');
    // one festival card: icon, name, what the day means, and its pooja guide with today's timing
    const kind0 = main && Sym.forEvents([main])[0], note0 = kind0 && SYM_NOTE[kind0] ? t(SYM_NOTE[kind0][0], SYM_NOTE[kind0][1]) : '';
    const pg = poojaFor(evAll), pgt = pg && poojaTime(pg, o);
    const pjLink = pg ? `<a class="fb-pj" href="#pooja/${pg.id}/${keyOf(o.y, o.m, o.d)}"><b><span>${t('Pooja guide', 'பூஜை முறை')}</span>${pgt && pgt.time ? `<em>${esc(pgt.label)} · ${pgt.time}</em>` : ''}</b><i>›</i></a>` : '';
    const banner = main || hol0 ? `<div class="fbanner${pjLink ? ' has-pj' : ''}">${main && (Sym.has(main.id) || Sym.forEvents([main]).length || ART.hasSymbol(main.id)) ? symBadge(main.id, 54) : picOf(main || hol0) ? fbadge(picOf(main || hol0), 54) : `<span class="fb-e">${glyph(main || hol0)}</span>`}<div><b>${esc(main ? nm([main.ta, NN.clean(main.en)]) : holName(hol0, hol0.cc))}</b>${main && main.time ? `<small>${t('Vastu time', 'வாஸ்து நேரம்')} ${main.time}${abroad() ? ' (IST)' : ''}</small>` : note0 ? `<small>${esc(note0)}</small>` : S.lang === 'both' ? `<small class="ta">${esc(main ? main.ta : hol0.ta)}</small>` : ''}</div>${(main && main.hol) || (!main && hol0) ? `<span class="hb">${t('Holiday', 'விடுமுறை')}</span>` : ''}${pjLink}</div>` : '';
    const hd = `<div class="sheet-hd"><div class="bar"><button class="ib" data-act="back" aria-label="Back">${I.left}</button>
      <span class="wdb">${isT ? `<em>${t('Today', 'இன்று')}</em> · ` : ''}${nm(x.weekday)}</span><span class="ibs"><button class="ib spk${spkKey === keyOf(o.y, o.m, o.d) ? ' on' : ''}" data-act="speak" data-k="${keyOf(o.y, o.m, o.d)}" aria-label="${t('Listen', 'கேளுங்கள்')}">${spkKey === keyOf(o.y, o.m, o.d) ? I.stop : I.speak}</button><button class="ib wa-ib" data-act="share-day" aria-label="WhatsApp">${WA}</button></span></div>
      <div class="dates"><div class="dt"><span class="mo">${S.lang === 'ta' ? MON_TA[o.m - 1] : MON[o.m - 1].toUpperCase()}</span><b>${num(o.d)}</b><span class="yr">${o.y}</span></div><span class="dsep"></span>
      <div class="dt ta"><span class="mo">${x.tamilMonth[0]}</span><b>${num(x.tamilDay)}</b><span class="yr">${x.tamilYear[0]}</span></div></div>
      ${indiaChip({ ...o, e: evAll[0] }) ? `<div class="wdn small">${indiaChip({ ...o, e: evAll[0] }).replace(/^ · /, '')}</div>` : ''}${banner}${others ? `<div class="chips">${others}</div>` : ''}${daySpecial(x, evAll, kind0)}</div>`;

    const row = (en, ta, v, cls, sub) => `<div class="r ${cls || ''}"><span class="l">${S.lang === 'ta' ? ta : en}${S.lang === 'both' ? `<span class="tl">${ta}</span>` : ''}</span><span class="v">${v}${sub ? `<small>${sub}</small>` : ''}</span></div>`;
    const nalla = mergeSlots(x.nalla).map((s) => rng(s.start, s.end)).join('<br>');
    // Personal
    let you = '';
    const dRp = rpDay(o), dMe = myRp(), dk = keyOf(o.y, o.m, o.d);
    if (dMe) {   // v1.17.1: your rasi palan for this day (the 12-rasi grid moved to the rasi palan page)
      const p = rpOf(dMe.rasi, dRp), pp = b && personal(x, b), tone = pp && pp.chandra ? 'avoid' : p.tone;
      const ce = tone === 'avoid' ? (pp && pp.chSpan ? pp.chSpan.end : rpChEnd(dMe.rasi, o)) : null, tr = pp && pp.tara;
      you = `<div class="sec">${secH('f-rasi', 'For you', 'உங்களுக்கு', `<a href="#rasipalan/${dk}">${t('Rasi palan', 'ராசி பலன்')} ›</a>`)}<div class="cd rp-dc">
        <div class="rpd-top">${rIc(dMe.rasi, 'rpd-ic')}<div class="rpd-mm"><div class="rpd-nt"><b>${RS(dMe.rasi)}</b>${rpTag(tone)}</div><small class="${ce ? 'bad' : ''}">${b ? SN(b.star) + ' · ' : ''}${ce ? rpTill(ce) : rpHouse(p.house)}</small></div></div>
        <ul class="rp-ul">${rpLi(p)}</ul>${rpNext(p, o)}
        ${tr ? `<div class="rp-tara"><img src="art/fest/rp-tara.webp" alt="" aria-hidden="true"><div><div class="rpt-h"><b>${nm([tr.ta, tr.en])} ${t('tara', 'தாரை')}</b><span class="pill ${tr.tone}">${num(tr.n)}</span></div><small>${esc(t(tr.noteEn, tr.noteTa))}</small></div></div>` : `<a class="rp-add" href="#profile">${t('Add your birth star to see your tara ›', 'நட்சத்திரம் சேர்த்தால் தாரையும் வரும் ›')}</a>`}
        <div class="rp-moonl"><img src="art/fest/rp-moon.webp" alt="" aria-hidden="true"><span>${rpMoon(dRp)}</span></div></div></div>`;
    } else you = `<div class="sec">${secH('f-rasi', 'For you', 'உங்களுக்கு')}<div class="cd rp-inv"><div class="rpi-top"><img src="art/fest/rp-moon.webp" alt="" aria-hidden="true"><div><b>${t('How is this day for you?', 'இந்த நாள் உங்களுக்கு எப்படி?')}</b><small>${t('Choose your rasi to see its palan here. Add your birth star too and your tara shows as well.', 'ராசியைச் சொன்னால் உங்கள் ராசி பலன் இங்கே வரும். நட்சத்திரமும் சேர்த்தால் தாரையும் வரும்.')}</small></div></div>
      <div class="rpi-btns"><a class="btn" href="#rasipalan/${dk}">${t('Choose rasi', 'ராசி தேர்வு')}</a><a class="btn ghost" href="#profile">${t('Birth details', 'பிறப்பு விவரம்')}</a></div><div class="rp-moonl c">${rpMoon(dRp)}</div></div></div>`;

    const chandraStars = raw.chandrashtamam.stars.map((i) => nm(N.stars[i])).join(', ');
    /* v1.16.3: what follows the sunrise thithi / star until the next sunrise, as printed calendars write it
       ("சஷ்டி 9:19 PM வரை, பின் சப்தமி"); a skipped (kshaya) one gets its own end time too. */
    const nRise = (() => { const n1 = addDays(o.y, o.m, o.d, 1); return day(n1.y, n1.m, n1.d).raw.rise; })();
    const thN = (i) => nm(i === 14 ? ['பௌர்ணமி', 'Pournami'] : i === 29 ? ['அமாவாசை', 'Amavasai'] : N.thithi[i % 15]);
    const after = (fn, cnt, i0, end0, name) => { const size = 360 / cnt, out = []; let idx = i0, end = end0;
      for (let k = 0; k < 3 && end && end < nRise; k++) { idx = (idx + 1) % cnt; const e2 = P.nextCrossing(fn, ((idx + 1) * size) % 360, end - 6e4, 1.6);
        out.push(`${t('then', 'பின்')} ${name(idx)}${e2 && e2 < nRise ? ' ' + tillW(c, e2, o.y, o.m, o.d) : ''}`); end = e2; }
      return out.length ? '<br>' + out.join(', ') : ''; };
    const thAfter = after(P.phase, 30, raw.thithi.idx, raw.thithi.end, thN), stAfter = after(P.sidMoon, 27, raw.star.idx, x.star.end, (i) => nm(N.stars[i]));
    // this day's pooja guide, with its timing worked out for this date
    const pj = pg && !banner ? `<div class="sec"><a class="cd pjc" href="#pooja/${pg.id}/${keyOf(o.y, o.m, o.d)}"><span class="pe">${poojaIcon(pg, 46)}</span><div class="pjc-m"><div class="kicker">${t('Pooja guide', 'பூஜை முறை')}</div><b>${t(pg.en, pg.ta)}</b>${pgt && pgt.time ? `<span class="pjc-t">${esc(pgt.label)} · <em>${pgt.time}</em></span>` : ''}</div><span class="pjc-go">›</span></a></div>` : '';
    const body = pj + `
      <div class="sec"><div class="sec-h"><span class="t">${shIc('f-horai')}${(isT ? bi('Today’s timings', 'இன்றைய நேரம்') : bi('Timings', 'நேரம்'))}</span><a href="#now${isT ? '' : '/gowri/' + keyOf(o.y, o.m, o.d)}">${t('All timings', 'முழு நேரம்')} ›</a></div><div class="cd"><div class="tbl">
        ${row('Nalla Neram', 'நல்ல நேரம்', nalla, 'good')}
        ${row('Rahu Kalam', 'ராகு காலம்', rng(x.rahu[0], x.rahu[1]), 'avoid')}
        ${row('Yamagandam', 'எமகண்டம்', rng(x.yama[0], x.yama[1]), 'mixed')}
        ${row('Kuligai', 'குளிகை', rng(x.kuligai[0], x.kuligai[1]), 'mixed')}
        ${row('Soolam', 'சூலம்', `${nm([raw.soolam[0], raw.soolam[1]])}`, '', `${t('Remedy', 'பரிகாரம்')}: ${nm([raw.soolam[2], raw.soolam[3]])}`)}
      </div></div></div>
      ${you}
      <div class="sec"><div class="sec-h"><span class="t">${shIc('panchangam')}${bi('Panchangam', 'பஞ்சாங்கம்')}</span></div><div class="cd"><div class="tbl">
        ${row('Thithi', 'திதி', nm(x.thithi.name), '', `${spanText(o, spanOf(o, 'thithi'))} · ${x.thithi.waxing ? t('Valarpirai', 'வளர்பிறை') : t('Theipirai', 'தேய்பிறை')}${thAfter}`)}
        ${row('Nakshatram', 'நட்சத்திரம்', nm(x.star.name), '', `${tillW(c, x.star.end, o.y, o.m, o.d)}${stAfter}`)}
        ${row('Yogam', 'யோகம்', nm(x.yogam), '', raw.yogam.end ? `${tillW(c, raw.yogam.end, o.y, o.m, o.d)}` : '')}
        ${row('Karanam', 'கரணம்', nm(raw.karanam))}
        ${row('Moon sign', 'சந்திர ராசி', nm(N.rasi[raw.moonRasi]), '', raw.moonRasiEnd ? `${tillW(c, raw.moonRasiEnd, o.y, o.m, o.d)}` : '')}
        ${row('Chandrashtamam', 'சந்திராஷ்டமம்', nm(N.rasi[raw.chandrashtamam.rasi]), '', raw.moonRasiEnd ? `${tillW(c, raw.moonRasiEnd, o.y, o.m, o.d)}, ${t('then', 'பிறகு')} ${nm(N.rasi[(raw.chandrashtamam.rasi + 1) % 12])}<br>${chandraStars}` : chandraStars)}
      </div></div></div>
      ${withH(noteCard(o), 'f-notes', 'Day note', 'நாள் குறிப்பு')}
      ${withIc(histCard(o, isT), 'f-holiday')}
      <div class="sec"><div class="sec-h"><span class="t">${shIc('pour')}${bi('Sun & moon', 'சூரியன் · சந்திரன்')}</span></div><div class="cd"><div class="tbl">
        ${row('Sunrise', 'சூரிய உதயம்', hm(x.rise))}${row('Sunset', 'சூரிய அஸ்தமனம்', hm(x.set))}${raw.moonRise ? row('Moonrise', 'சந்திர உதயம்', hm(raw.moonRise)) : ''}
      </div></div></div>
      <div class="sec"><div class="sec-h"><span class="t">${shIc('q-month')}${bi('Other calendars', 'மற்ற நாள்காட்டி')}</span></div><div class="cd"><div class="tbl">
        ${row('Tamil year', 'தமிழ் ஆண்டு', nm(x.tamilYear))}${row('Thiruvalluvar year', 'திருவள்ளுவர் ஆண்டு', String(P.tamilDate(c, o.y, o.m, o.d).tvYear))}
        ${row('Hijri', 'ஹிஜ்ரி', NN.hijri(o.y, o.m, o.d), '', t('Expected · confirm with your mosque', 'எதிர்பார்க்கப்படும் தேதி · பள்ளிவாசலில் உறுதிசெய்யவும்'))}
      </div></div><p class="note-src">${t(`Times for ${c.en}. Thirukanitha method, Lahiri ayanamsa.`, `${c.ta} நேரம். திருக்கணித முறை, லாஹிரி அயனாம்சம்.`)}</p></div>`;
    const foot = `<div class="stick"><a class="btn ghost" href="#day/${keyOf(prev.y, prev.m, prev.d)}" data-replace="1">${I.left}${prev.d} ${monS(prev.m)}</a>${isT ? `<button class="btn wa-btn" data-act="share-day">${WA}${t('Share', 'பகிர்')}</button>` : `<a class="btn" href="#day/${keyOf(td.y, td.m, td.d)}" data-replace="1">${t('Today', 'இன்று')}</a>`}<a class="btn ghost" href="#day/${keyOf(next.y, next.m, next.d)}" data-replace="1">${next.d} ${monS(next.m)}${I.right}</a></div>`;
    return { html: hd + body + foot, swipe: [keyOf(prev.y, prev.m, prev.d), keyOf(next.y, next.m, next.d)], share: () => o };
  }

  /* ---------- Timings (animated 24-hour dial) ---------- */
  function scrNow(tab, k) {
    const T = now(), cy = k ? parseKey(k) : cycle(T), x = day(cy.y, cy.m, cy.d), H = horai(cy.y, cy.m, cy.d);
    const live = !k || keyOf(cy.y, cy.m, cy.d) === keyOf(cycle(T).y, cycle(T).m, cycle(T).d), st = live ? nowStatus(T, x, H) : null;
    // 1 · the answer, in one sentence
    const hero = st ? `<div class="sec"><div class="nwh ${st.tone}">${Sym.svg('f-horai', 'nwimg')}<div class="nw-st ${st.tone}"><i></i><b>${t(st.head[0], st.head[1])}</b></div>
      <div class="nwh-n">${st.name}</div><div class="nwh-u">${esc(t(st.use[0], st.use[1]))}</div>
      <div class="nw-bar ${st.tone}"><i style="--f:${st.frac.toFixed(3)}"></i></div><div class="nw-foot"><span>${nowLeft(st)}</span><span>${nowNext(st)}</span></div></div></div>` : '';
    // 2 · today's good times and times to avoid, as big chips
    const good = mergeSlots(x.nalla).map((z) => `<span class="tchip good ${live && T >= z.start && T < z.end ? 'cur' : ''}">${rng(z.start, z.end)}</span>`).join('');
    const avoid = [['Rahu Kalam', 'ராகு காலம்', x.rahu], ['Yamagandam', 'எமகண்டம்', x.yama], ['Kuligai', 'குளிகை', x.kuligai]]
      .map(([en, ta, r]) => `<div class="arow ${live && T >= r[0] && T < r[1] ? 'cur' : ''}"><span>${t(en, ta)}</span><b>${rng(r[0], r[1])}</b></div>`).join('');
    const sum = `<div class="sec"><div class="sec-h"><span class="t">${bi('Good times', 'நல்ல நேரம்')}</span></div><div class="cd"><div class="tchips">${good || `<span class="small">${t('No good slot today', 'இன்று நல்ல நேரம் இல்லை')}</span>`}</div>
      <div class="small" style="margin-top:8px">${t('Start new work, travel or buy things in these times.', 'புது வேலை, பயணம், பொருள் வாங்க இந்த நேரங்கள் நல்லது.')}</div></div></div>
      <div class="sec"><div class="sec-h"><span class="t">${bi('Times to avoid', 'தவிர்க்க வேண்டிய நேரம்')}</span></div><div class="cd avoidc">${avoid}</div>
      <button class="cd rh-alert" data-act="tg" data-k="remRahu">${I.bell}<span><b>${t('Alert me before Rahu Kalam', 'ராகு காலத்துக்கு முன் சொல்லு')}</b><small>${t('A quiet notification 10 minutes before, every day', 'தினமும் 10 நிமிடம் முன்பு ஒரு அமைதியான அறிவிப்பு')}</small></span><span class="sw ${S.remRahu ? '' : 'off'}" aria-hidden="true"></span></button></div>`;
    // 3 · the day as one bar, sunrise to sunset, with "you are here"
    const len = x.set - x.rise, pos = live && T >= x.rise && T < x.set ? (T - x.rise) / len : null;
    const bar = `<div class="sec"><div class="cd"><div class="kicker">${t('Today from sunrise to sunset', 'இன்று உதயம் முதல் அஸ்தமனம் வரை')}</div><div class="dbar">${x.slots.map((z, i) => `<i class="${z.tone}" style="flex:${(z.end - z.start) / len};animation-delay:${i * 60}ms"></i>`).join('')}${pos != null ? `<span class="you" style="left:${(pos * 100).toFixed(1)}%"></span>` : ''}</div>
      <div class="dbar-ends"><span>${t('Sunrise', 'உதயம்')} ${hm(x.rise)}</span><span>${t('Sunset', 'அஸ்தமனம்')} ${hm(x.set)}</span></div>
      <div class="legend" style="margin-top:10px"><span><i style="background:var(--seg-good)"></i>${t('Good', 'நல்லது')}</span><span><i style="background:var(--seg-mix)"></i>${t('Average', 'சுமார்')}</span><span><i style="background:var(--seg-bad)"></i>${t('Avoid', 'தவிர்')}</span></div></div></div>`;
    // 4 · the full list: Gowri by day, Horai hour by hour
    tab = tab === 'horai' ? 'horai' : 'gowri';
    const tabs = `<div class="tabs2">${[['gowri', 'Gowri (day)', 'கௌரி (பகல்)'], ['horai', 'Horai (hourly)', 'ஹோரை (மணிக்கு)']].map(([id, en, ta]) => `<button class="${tab === id ? 'on' : ''}" data-act="tab" data-tab="${id}">${t(en, ta)}</button>`).join('')}</div>
      <p class="small" style="margin:8px 20px 0">${tab === 'gowri' ? t('The daytime is split into 8 parts. Each part is good, average or to be avoided.', 'பகல் 8 பகுதிகளாகப் பிரிக்கப்படுகிறது. ஒவ்வொன்றும் நல்லது, சுமார் அல்லது தவிர்க்க வேண்டியது.') : t('Each hour is ruled by a planet. See what each hour suits.', 'ஒவ்வொரு மணி நேரமும் ஒரு கிரகத்தின் ஆட்சி. எதற்கு ஏற்றது என்று பாருங்கள்.')}</p>`;
    const sl = (tone, n, sub, time, s0, e0) => `<div class="slot ${live && T >= s0 && T < e0 ? 'cur' : live && T >= e0 ? 'past' : ''}"><span class="bar" style="background:${TONE[tone]}"></span><span class="n">${n}${sub ? `<small>${sub}</small>` : ''}</span><span class="t">${time}<small class="tw ${tone}">${t(TWORD[tone][0], TWORD[tone][1])}</small></span></div>`;
    const list = tab === 'gowri'
      ? x.slots.map((z) => sl(z.tone, z.key === 'rahu' ? t('Rahu Kalam', 'ராகு காலம்') : `${nm([z.ta, z.en])} ${t('Gowri', 'கௌரி')}`, esc(t(z.use[0], z.use[1])), rng(z.start, z.end), z.start, z.end)).join('')
      : H.list.map((h, i) => (i === 12 ? `<div class="small" style="padding:12px 0 4px">${t('After sunset', 'அஸ்தமனத்திற்குப் பின்')}</div>` : '') + sl(h.tone, `${nm([h.ta, h.en])} ${t('Horai', 'ஹோரை')}`, esc(t(HORA_USE[h.key][0], HORA_USE[h.key][1])), rng(h.start, h.end), h.start, h.end)).join('');
    return topBack(bi('Good times', 'நல்ல நேரம்'), `${fmtDate(cy, true)} · ${esc(S.lang === 'ta' ? city().ta : city().en)}`) + hero + sum + bar + tabs + `<div class="sec"><div class="cd">${list}</div></div>`;
  }

  /* What today's symbols mean, in a line each, under the day's banner (the month sheet shows only symbols) */
  const SYM_NOTE = {
    vinayagar: ['Day to worship Vinayagar', 'விநாயகரை வழிபடும் நாள்'], murugan: ['Day to worship Murugan', 'முருகனை வழிபடும் நாள்'],
    nandi: ['Pradosham — worship Sivan and Nandi in the evening', 'பிரதோஷம் — மாலையில் சிவன், நந்தி வழிபாடு'], sivan: ['Day to worship Sivan', 'சிவனை வழிபடும் நாள்'],
    perumal: ['Day to worship Perumal', 'பெருமாளை வழிபடும் நாள்'],
    karthigai: ['Karthigai star — Murugan worship, light lamps', 'கிருத்திகை நட்சத்திரம் — முருகன் வழிபாடு, தீபம் ஏற்றுதல்'],
    pour: ['Pournami — Girivalam at Thiruvannamalai', 'பௌர்ணமி — திருவண்ணாமலை கிரிவலம்'], ama: ['Amavasai — remember the ancestors (tharpanam)', 'அமாவாசை — முன்னோர் வழிபாடு (தர்ப்பணம்)'],
    muhurtham: ['Subha Muhurtham — weddings and good beginnings', 'சுப முகூர்த்தம் — திருமணம், சுப காரியங்கள்'] };
  function daySpecial(x, evAll, skip) {
    const [y, m, d] = x.ymd || [], mu = window.Muhurtham && y && (Muhurtham.has(y, m) ? Muhurtham.is(y, m, d) : false);
    const ks = Sym.forEvents(evAll, mu).filter((k) => k !== skip); if (!ks.length) return '';
    return `<div class="dspec">${ks.map((k) => `<div class="ds">${Sym.svg(k, 'sym big')}<span>${t(SYM_NOTE[k][0], SYM_NOTE[k][1])}</span></div>`).join('')}</div>`;
  }

  /* ---------- Month ---------- */
  let mFilter = 'all', jumpTo = null;   // jumpTo: scroll to this element after the page draws (e.g. a filtered list)
  function scrMonth(k) {
    const td = today(); let [y, m] = k ? k.split('-').map(Number) : [td.y, td.m];
    if (!inYears(y) || !(m >= 1 && m <= 12)) { [y, m] = y < YEARS[0] ? [YEARS[0], 1] : [YEARS[YEARS.length - 1], 12]; }   // only the years we publish
    const hasPrev = !(y === YEARS[0] && m === 1), hasNext = !(y === YEARS[YEARS.length - 1] && m === 12);
    const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const pm = m === 1 ? [y - 1, 12] : [y, m - 1], nmn = m === 12 ? [y + 1, 1] : [y, m + 1];
    const t1 = day(y, m, 1), t2 = day(y, m, dim);
    const head = `<div class="top"><div class="grow"><h1>${bi('Calendar', 'நாள்காட்டி')}</h1></div><a class="ib ib-pic" href="#holidays" aria-label="${t('Public holidays', 'அரசு விடுமுறை')}"><img src="art/fest/q-holiday.webp" alt=""></a><a class="ib ib-pic" href="#year/${y}" aria-label="${t('Festival days', 'பண்டிகை நாட்கள்')}"><img src="art/fest/q-festdays.webp" alt=""></a></div>`;
    const band = `<div class="mband">${hasPrev ? `<a class="ib" href="#month/${pm[0]}-${String(pm[1]).padStart(2, '0')}" data-replace="1" aria-label="Previous month">${I.left}</a>` : '<span class="ib off" aria-hidden="true"></span>'}<div class="t"><b>${S.lang === 'ta' ? MON_TA[m - 1] : MON[m - 1]} ${y}</b><span>${t1.tamilMonth[0]}${t1.tamilMonth[0] !== t2.tamilMonth[0] ? ' – ' + t2.tamilMonth[0] : ''} · ${t2.tamilYear[0]}</span></div>${hasNext ? `<a class="ib" href="#month/${nmn[0]}-${String(nmn[1]).padStart(2, '0')}" data-replace="1" aria-label="Next month">${I.right}</a>` : '<span class="ib off" aria-hidden="true"></span>'}</div>`;
    const F = [['all', 'All', 'அனைத்தும்'], ['fest', 'Festivals', 'பண்டிகை'], ['vir', 'Viratham', 'விரதம்'], ['hol', 'Holidays', 'விடுமுறை'], ['vastu', 'Vastu days', 'வாஸ்து நாள்'], ['good', 'Subha Muhurtham', 'சுப முகூர்த்தம்']];
    const chips = `<div class="sec" id="mlist" style="margin-top:14px;scroll-margin-top:12px"><div class="hscroll">${F.map(([id, en, ta]) => `<button class="chip ${mFilter === id ? 'on' : ''}" data-act="mf" data-f="${id}">${t(en, ta)}</button>`).join('')}</div>${mFilter === 'vir' ? `<a class="vx-mlink" href="#vir">${t('Open the Viratham page', 'விரதம் பக்கம்')} ›</a>` : ''}</div>`;
    const b = birthOf(S.birth);
    const isMuh = (yy, mm, dd) => (window.Muhurtham && Muhurtham.has(yy, mm) ? Muhurtham.is(yy, mm, dd) : !!judge(day(yy, mm, dd), 'marriage', null));
    const isMuhD = (x) => isMuh(...x.ymd);
    const match = (x) => { const e = x.events || []; return mFilter === 'all' ? true : mFilter === 'fest' ? e.some((v) => v.cat === 'major' || v.cat === 'festival') : mFilter === 'vir' ? e.some(NN.isViratham) : mFilter === 'hol' ? x.hols.length > 0 : mFilter === 'vastu' ? e.some((v) => v.id === 'vastu') : mFilter === 'good' ? isMuhD(x) : true; };
    // The month sheet: printed-calendar style. Big date, Tamil date in the corner, deity symbols for virathams,
    // red leaf tags for holidays. A sixth row folds into the empty first-row boxes, like wall calendars do.
    const slots = new Array(35).fill(null);
    for (let d = 1; d <= dim; d++) { let i = first + d - 1; if (i >= 35) i -= 35; slots[i] = d; }
    let cells = (S.lang === 'en' ? WD3 : WD3_TA).map((w, i) => `<span class="h ${i === 0 ? 'sun' : ''}">${w}</span>`).join('');
    const list = [];
    slots.forEach((d) => {
      if (!d) { cells += '<span class="mc blank"></span>'; return; }
      const x = day(y, m, d), e = x.events || [], isT = y === td.y && m === td.m && d === td.d, ok = match(x), mu = isMuh(y, m, d);
      const hol = x.hols.find((h) => !h.note), red = x.wd === 0 || !!hol, tf = x.tamilDay === 1;
      cells += `<a class="mc ${isT ? 'today' : ''} ${red ? 'red' : ''} ${hol ? 'hol' : ''} ${mu ? 'muh' : ''} ${ok || isT ? '' : 'dim'}" href="#day/${keyOf(y, m, d)}" aria-label="${fmtDate({ y, m, d })}${hol ? ' · ' + esc(holName(hol, hol.cc)) : ''}${mu ? ' · ' + t('Subha Muhurtham', 'சுப முகூர்த்தம்') : ''}${e.length ? ' · ' + esc(e.map((v) => nm([v.ta, NN.clean(v.en)])).join(', ')) : ''}">
        <b class="dn">${num(d)}</b>${(S.notes || {})[keyOf(y, m, d)] ? '<i class="nt-dot" aria-hidden="true"></i>' : ''}<span class="tn ${tf ? 'first' : ''}">${tf ? x.tamilMonth[0] + ' ' + num(1) : num(x.tamilDay)}</span></a>`;
      if (mFilter !== 'good') { x.hols.filter((h) => !h.dup).forEach((h) => ok && list.push({ d, x, ev: h, it: TAMIL_CC.includes(h.cc) ? [h.ta, h.en] : [NN.clean(h.en), NN.clean(h.en)], col: 'var(--holiday)', tag: t('Holiday', 'விடுமுறை') })); e.forEach((v) => { if (mFilter === 'all' || (mFilter === 'fest' && (v.cat === 'major' || v.cat === 'festival')) || (mFilter === 'vir' && NN.isViratham(v)) || (mFilter === 'vastu' && v.id === 'vastu') || (mFilter === 'hol' && v.hol)) list.push({ d, x, ev: v, tag: v.hol ? t('Holiday', 'விடுமுறை') : v.time ? v.time : '', it: [v.ta, NN.clean(v.en)], col: NN.isViratham(v) ? 'var(--saffron)' : 'var(--accent-2)' }); }); if (mFilter === 'all' && mu) { const ex = list.filter((r) => r.d === d && r.ev); if (ex.length) ex[ex.length - 1].mu = true; else list.push({ d, x, sym: 'muhurtham', it: ['சுப முகூர்த்தம்', 'Subha Muhurtham'], tag: x.thithi.waxing ? t('Valarpirai', 'வளர்பிறை') : '' }); } }
      else if (ok) list.push({ d, x, sym: 'muhurtham', it: ['சுப முகூர்த்தம்', 'Subha Muhurtham'], tag: x.thithi.waxing ? t('Valarpirai', 'வளர்பிறை') : t('Theipirai', 'தேய்பிறை') });
    });
    list.sort((a, b) => a.d - b.d);
    const legend = `<span><i class="lg hol"></i>${t('Holiday', 'விடுமுறை')}</span><span><i class="lg muh"></i>${t('Muhurtham', 'முகூர்த்தம்')}</span><span><i class="lg td"></i>${t('Today', 'இன்று')}</span>`;
    const loading = !NN.eventsFor(evCity(), y);
    mShareList = list;
    const ev = `<div class="sec"><div class="sec-h"><span class="t">${t('This month', 'இந்த மாதம்')}</span><span class="mh-r"><span class="small">${list.length}</span>${list.length && !loading ? `<button class="wa-mini" data-act="month-share" data-y="${y}" data-m="${m}" aria-label="WhatsApp">${WA}${t('Share', 'பகிர்')}</button>` : ''}</span></div><div class="cd flush">${loading ? `<div class="li"><span class="n muted">${t('Working out festival dates…', 'கணக்கிடுகிறோம்…')}</span></div>` : list.map((l) => `<a class="li" href="#day/${keyOf(y, m, l.d)}"><span class="d"><b>${num(l.d)}</b><span>${wdS(l.x.wd)}</span></span><span class="emo">${l.sym ? Sym.svg(l.sym, 'sym big') : picOf(l.ev) ? Sym.svg(picOf(l.ev), 'sym big') : glyph(l.ev)}</span><span class="n">${esc(nm(l.it))}${S.lang === 'both' && l.it[0] !== l.it[1] ? `<small>${esc(l.it[0])}</small>` : ''}${l.tag ? `<small class="tg ${l.ev && (l.ev.hol || l.ev.cc) ? 'hol' : ''}">${l.tag}</small>` : ''}${l.mu ? `<small class="tg mu">${t('Subha Muhurtham', 'சுப முகூர்த்தம்')}</small>` : ''}</span></a>`).join('') || `<div class="li"><span class="n muted">${t('Nothing for this filter', 'எதுவும் இல்லை')}</span></div>`}</div>
      ${mFilter === 'good' ? `<p class="note-src">${t('Subha Muhurtham days as published in Tamil panchangam calendars. For a specific occasion, use Good dates.', 'தமிழ் பஞ்சாங்க நாள்காட்டிகளில் வெளியான சுப முகூர்த்த நாட்கள். குறிப்பிட்ட நிகழ்விற்கு நல்ல நாள் பார் பயன்படுத்தவும்.')}</p>` : ''}</div>`;
    return { html: head + `<div class="sec"><div class="msheet">${band}<div class="mgrid">${cells}</div><div class="mlegend">${legend}</div></div></div>` + chips + ev, swipe: [hasPrev ? `${pm[0]}-${String(pm[1]).padStart(2, '0')}` : null, hasNext ? `${nmn[0]}-${String(nmn[1]).padStart(2, '0')}` : null] };
  }

  /* ---------- Good dates ---------- */
  function scrPlan(occ) {
    if (occ === 'vastu') return scrVastu();
    occ = OCC[occ] ? occ : 'house';
    const td = today(), b = birthOf(S.birth), res = [];
    for (let i = 1; i <= 75 && res.length < 10; i++) { const o = addDays(td.y, td.m, td.d, i), x = day(o.y, o.m, o.d), j = judge(x, occ, b); if (j) res.push({ ...o, x, j, n: i }); }
    const chips = `<div class="sec" style="margin-top:8px"><div class="hscroll">${planChips(occ)}</div></div>`;
    const list = res.map((r) => `<a class="cd" href="#day/${keyOf(r.y, r.m, r.d)}" style="display:block"><div class="between"><div><div class="h3">${fmtDate(r, true)}</div><div class="small ta">${r.x.tamilMonth[0]} ${num(r.x.tamilDay)} · ${r.x.weekday[0]}</div></div>
      <span class="pill ${r.j.score >= 4 ? 'good' : 'neutral'}">${r.j.score >= 4 ? t('Very good', 'மிக நன்று') : t('Good', 'நன்று')}</span></div>
      <div class="chips" style="margin-top:10px">${r.j.why.map((w) => `<span class="chip">${esc(w)}</span>`).join('')}</div>
      ${r.j.win ? `<div class="foot" style="margin-top:12px"><span>${t('Best time', 'நல்ல நேரம்')}</span><b style="font-weight:500;color:var(--good)">${rng(r.j.win.start, r.j.win.end)}</b></div>` : ''}</a>`).join('');
    return topBack(bi('Good dates', 'நல்ல நாட்கள்'), `${t('Next 75 days', 'அடுத்த 75 நாட்கள்')} · ${esc(S.lang === 'ta' ? city().ta : city().en)}`) + chips +
      (b ? '' : `<div class="sec"><a class="cd between" href="#profile"><div><div class="h3" style="font-size:15.5px">${t('Add your star for a personal list', 'தனிப்பட்ட பட்டியலுக்கு நட்சத்திரம் சேர்க்கவும்')}</div><div class="small">${t('We leave out your Chandrashtamam and thavirkka tara days', 'சந்திராஷ்டமம், தவிர்க்க வேண்டிய தாரை நாட்கள் நீக்கப்படும்')}</div></div><span style="width:20px;color:var(--accent)">${I.right}</span></a></div>`) +
      `<div class="sec">${list || `<div class="cd muted">${t('No suitable dates in the next 75 days.', 'பொருத்தமான நாள் இல்லை.')}</div>`}
      <p class="note-src">${t('Checked: thithi, star, weekday, Tamil month' + (b ? ', your tarabalam and Chandrashtamam' : '') + '. The full muhurtham finder with lagnam is coming. For marriage, confirm with your family priest or astrologer.', 'திதி, நட்சத்திரம், கிழமை, மாதம் பார்க்கப்பட்டது. லக்னத்துடன் முழு முகூர்த்தம் விரைவில். திருமணத்திற்கு குருக்கள்/ஜோதிடரிடம் உறுதி செய்யவும்.')}</p></div>`;
  }

  const planChips = (occ) => Object.keys(OCC).map((o) => `<a class="chip ochip ${o === occ ? 'on' : ''}" href="#plan/${o}" data-replace="1">${Sym.svg('occ-' + o, 'chipo')}${t(OCC[o][0], OCC[o][1])}</a>`).join('') +
    `<a class="chip ${occ === 'vastu' ? 'on' : ''}" href="#plan/vastu" data-replace="1">${t('Vastu days', 'வாஸ்து நாள்')}</a>`;
  /* Vastu days: every date to the end of the calendar, in one card, with the 36-minute Vastu time */
  function scrVastu() {
    const L = vastuDays(); let lastY = 0;
    const rows = L.map((v) => { const yh = v.y !== lastY ? `<div class="vy">${v.y}</div>` : ''; lastY = v.y;
      return `${yh}<a class="li ${v.n < 0 ? 'past' : ''}" href="#day/${keyOf(v.y, v.m, v.d)}"><span class="d"><b>${num(v.d)}</b><span>${monS(v.m)}</span></span><span class="n">${N.tamilMonths[v.mi][0]} ${num(v.td)} · ${day(v.y, v.m, v.d).weekday[0]}<small>${t('Vastu time', 'வாஸ்து நேரம்')} ${v.time}${abroad() ? ' (IST)' : ''}</small></span><span class="r">${v.n < 0 ? t('Over', 'முடிந்தது') : inDays(v.n)}</span></a>`; }).join('');
    return topBack(bi('Good dates', 'நல்ல நாட்கள்'), `${t('Vastu days', 'வாஸ்து நாட்கள்')} · ${YEARS[0]}–${YEARS[YEARS.length - 1]}`) +
      `<div class="sec" style="margin-top:8px"><div class="hscroll">${planChips('vastu')}</div></div>
      <div class="sec"><div class="cd flush vastu-list">${rows || `<div class="li muted">${t('No more Vastu days this year.', 'இந்த ஆண்டில் இனி வாஸ்து நாள் இல்லை.')}</div>`}</div>
      <p class="note-src">${t('Vastu Purusha wakes on these 8 days a year. Bhoomi pooja, laying the foundation and starting house work are done in the Vastu time. Times are Tamil Nadu clock time.', 'ஆண்டுக்கு 8 நாட்கள் வாஸ்து புருஷன் விழித்திருக்கும் நாட்கள். பூமி பூஜை, வீடு கட்ட அடிக்கல் நாட்டுதல் வாஸ்து நேரத்தில் செய்வர். நேரம் தமிழ்நாட்டு நேரப்படி.')}</p></div>`;
  }

  /* ---------- For me ---------- */
  /* ---------- My notes: every day note in one place (diary) ---------- */
  const noteKeys = () => Object.keys(S.notes || {}).filter((k) => (S.notes[k] || '').trim()).sort();
  const noteWhen = (k) => { const [y, m, d] = k.split('-').map(Number); return { y, m, d }; };
  function notesLinkC() {
    const ks = noteKeys(), tk = (() => { const td = today(); return keyOf(td.y, td.m, td.d); })();
    if (!ks.length) return `<div class="sec"><a class="cd nb-link" href="#notes"><div class="nb-top">${I.pen}<div><b>${t('My notes', 'என் குறிப்புகள்')}</b><small>${t('Notes you write on any date gather here', 'எந்த நாளில் எழுதும் குறிப்பும் இங்கே சேரும்')}</small></div><span class="r">›</span></div></a></div>`;
    const up = ks.filter((k) => k >= tk), past = ks.filter((k) => k < tk).reverse(), pick = [...up.slice(0, 2), ...past].slice(0, 2);
    const pv = pick.map((k) => { const o = noteWhen(k); return `<div class="nb-pv"><em>${k === tk ? t('Today', 'இன்று') : num(o.d) + ' ' + monS(o.m)}</em><span>${esc(S.notes[k].trim().split('\n')[0])}</span></div>`; }).join('');
    return `<div class="sec"><a class="cd nb-link" href="#notes"><div class="nb-top">${I.pen}<div><b>${t('My notes', 'என் குறிப்புகள்')}</b><small>${t(`${ks.length} note${ks.length > 1 ? 's' : ''}${up.length ? ` · ${up.length} coming up` : ''}`, `${num(ks.length)} குறிப்புகள்${up.length ? ` · ${num(up.length)} வரவிருக்கும்` : ''}`)}</small></div><span class="r">›</span></div>${pv}</a></div>`;
  }
  let notesQ = '';
  function scrNotes() {
    const ks = noteKeys(), td = today(), tk = keyOf(td.y, td.m, td.d);
    const head = topBack(bi('My notes', 'என் குறிப்புகள்'), ks.length ? t(`${ks.length} notes`, `${num(ks.length)} குறிப்புகள்`) : t('Your diary on the calendar', 'நாள்காட்டியில் உங்கள் டைரி'));
    if (!ks.length) return head + `<div class="sec"><div class="cd nb-page nb-empty">${I.pen}<p>${t('Open any date and tap “Write a note for this day”. Gas booking, a visit, rent paid — every note gathers here.', 'எந்த நாளைத் திறந்தும் “இந்த நாளுக்குக் குறிப்பு எழுது” தொடுங்கள். கேஸ் புக்கிங், வருகை, வாடகை — எல்லாக் குறிப்பும் இங்கே சேரும்.')}</p><button class="btn" data-act="nt-today">${t('Write today’s note', 'இன்றைய குறிப்பு எழுது')}</button></div></div>`;
    const row = (k) => { const o = noteWhen(k), x = day(o.y, o.m, o.d), tag = k === tk ? `<i>${t('Today', 'இன்று')}</i> · ` : '';
      return `<a class="nb-r" href="#day/${k}" data-q="${esc((S.notes[k] || '').toLowerCase())}"><span class="nb-d"><b>${num(o.d)}</b><small>${monS(o.m)}</small><small>${wdS(x.wd)}</small></span><span class="nb-m"><span class="nb-s">${tag}${x.tamilMonth[S.lang === 'en' ? 1 : 0] || x.tamilMonth[0]} ${num(x.tamilDay)}${o.y !== td.y ? ' · ' + o.y : ''}</span><p>${esc(S.notes[k].trim())}</p></span></a>`; };
    const up = ks.filter((k) => k >= tk), past = ks.filter((k) => k < tk).reverse();
    const groups = []; past.forEach((k) => { const o = noteWhen(k), g = `${o.y}-${o.m}`; let G = groups[groups.length - 1]; if (!G || G.g !== g) groups.push(G = { g, o, ks: [] }); G.ks.push(k); });
    const search = ks.length > 5 ? `<div class="sec"><input id="nb-q" class="nb-search" type="search" value="${esc(notesQ)}" placeholder="${t('Search your notes', 'குறிப்புகளில் தேடு')}" autocomplete="off"></div>` : '';
    return head + search + `<div class="sec" id="nb-list">
      ${up.length ? `<div class="nb-h"><span>${t('Coming up', 'வரும் நாட்கள்')}</span><small>${num(up.length)}</small></div><div class="cd nb-page">${up.map(row).join('')}</div>` : ''}
      ${groups.map((G) => `<div class="nb-h"><span>${t(MON[G.o.m - 1], MON_TA[G.o.m - 1])} ${G.o.y}</span><small>${num(G.ks.length)}</small></div><div class="cd nb-page">${G.ks.map(row).join('')}</div>`).join('')}
      <div class="nb-none" hidden>${t('No note has these words.', 'இந்த வார்த்தையுடன் குறிப்பு இல்லை.')}</div></div>`;
  }
  function remLinkC() { const td = today(), remN = (S.rems || []).length; return `<div class="sec"><a class="cd rm-link" href="#rem">${sombu(glasses(keyOf(td.y, td.m, td.d)), S.water.goal, 46)}<div><b>${t('Reminders', 'நினைவூட்டல்கள்')}</b><small>${remN || S.water.on ? t(`${remN} reminders${S.water.on ? ' · water on' : ''}`, `${remN} நினைவூட்டல்கள்${S.water.on ? ' · தண்ணீர்' : ''}`) : t('Pills, water and daily tasks — on time', 'மாத்திரை, தண்ணீர், தினசரி வேலை — சரியான நேரத்தில்')}</small></div><span class="r">›</span></a></div>`; }
  function scrMe() {
    const b = birthOf(S.birth), td = today(), x = day(td.y, td.m, td.d);
    const head = `<div class="top"><div class="grow"><h1>${bi('For me', 'எனக்கு')}</h1></div><a class="ib" href="#settings" aria-label="Settings">${I.gear}</a></div>`;
    if (!b) return head + `<div class="sec"><div class="cd" style="text-align:center;padding:26px 18px">${kolamSvg('kolam')}<div class="h3" style="margin-top:12px">${t('Your stars, your good days', 'உங்கள் நட்சத்திரம், உங்கள் நல்ல நாட்கள்')}</div>
      <p class="muted">${t('Add your birth date, time and place. We work out your rasi and star on the phone. Nothing leaves your phone.', 'பிறந்த தேதி, நேரம், இடம் சேர்க்கவும். ராசி, நட்சத்திரம் உங்கள் போனிலேயே கணக்கிடப்படும்.')}</p><a class="btn block" href="#profile">${t('Add birth details', 'பிறப்பு விவரம் சேர்க்க')}</a></div></div>` + `<div class="sec"><a class="cd fam" href="#fam"><div class="av"><span>+</span></div><div><div class="h3" style="font-size:16px">${bi('Our family', 'எங்கள் குடும்பம்')}</div><div class="small">${t('Add parents, children and others', 'பெற்றோர், பிள்ளைகள், மற்றவர்களைச் சேர்க்க')}</div></div></a></div>` + notesLinkC() + remLinkC();
    const p = personal(x, b), sb = nextStarBirthday(b, td);
    const ch = chSpells(b.rasi, 1).map((sp) => { const d0 = chDay(sp); return { ...d0, sp, n: dayDiff(td, d0) }; });
    const prof = `<div class="sec"><div class="cd"><div class="fam"><span class="avatar" style="width:52px;height:52px;font-size:20px">${iniH(S.name, 'Y')}</span><div style="flex:1"><div class="h3">${esc(S.name || t('You', 'நீங்கள்'))}</div>
      <div class="small">${nm(N.rasi[b.rasi])} ${t('rasi', 'ராசி')} · ${nm(N.stars[b.star])} ${t('star', 'நட்சத்திரம்')}${b.noTime ? ' · ' + t('time not given', 'நேரம் இல்லை') : ''}</div></div><a class="small" href="#profile" style="color:var(--accent)">${t('Edit', 'திருத்து')}</a></div></div></div>`;
    /* v1.17.5 (Karthik): எனக்கு shows MY rasi palan (same navy card as the rasi palan page: tag, 3 lines, tara, Chandrashtamam end) */
    const todayC = `<div class="sec"><div class="sec-h"><span class="t">${bi('My rasi palan today', 'இன்றைய ராசி பலன்')}</span><a href="#rasipalan">${t('Full palan', 'முழு பலன்')} ›</a></div>${rpHero(b.rasi, td, rpDay(td), b)}</div>`;
    const chC = `<div class="sec"><div class="sec-h"><span class="t">${bi('Chandrashtamam', 'சந்திராஷ்டமம்')}</span><button data-act="rem-ch">${S.remChandra ? t('Alerts on', 'அறிவிப்பு உண்டு') : t('Alerts off', 'அறிவிப்பு இல்லை')}</button></div><div class="cd flush">${ch.map((c) => chRow(c)).join('')}</div></div>`;
    const sbC = sb ? `<div class="sec"><div class="cd fest"><div><div class="kicker">${t('Star birthday', 'நட்சத்திரப் பிறந்தநாள்')}</div><div class="h3" style="margin-top:2px">${fmtDate(sb, true)}</div><div class="small">${N.tamilMonths[b.tmonth][0]} · ${nm(N.stars[b.star])}</div></div><div class="days">${sb.n < 2 ? `<b class="cd-w">${inDays(sb.n)}</b>` : `<b>${num(sb.n)}</b><span>${t('days', 'நாட்கள்')}</span>`}</div></div></div>` : '';
    const famC = `<div class="sec"><div class="sec-h"><span class="t">${bi('Family', 'குடும்பம்')}</span>${canAddFam() ? '' : `<span class="lock">${I.lock.replace('<svg', '<svg width="12" height="12"')}Premium</span>`}</div><div class="cd flush">${S.family.map((f, i) => { const fb = birthOf(f), fp = fb && personal(x, fb); return `<div class="li"><span class="avatar" style="width:38px;height:38px;font-size:14px;background:var(--accent-soft);color:var(--accent)">${iniH(f.name, '?')}</span><span class="n">${esc(f.name)}<small style="font-family:inherit">${esc(f.rel || '')}${fb ? ' · ' + nm(N.stars[fb.star]) : ''}${f.place ? ' · ' + esc(NN.cityById(f.place).en) : ''}</small></span>${fp ? `<span class="pill ${fp.chandra ? 'avoid' : fp.tara.tone}">${fp.chandra ? t('Chandrashtamam', 'சந்திராஷ்டமம்') : nm([fp.tara.ta, fp.tara.en])}</span>` : ''}<button class="small" data-act="fam-del" data-i="${i}" aria-label="Remove">✕</button></div>`; }).join('')}
      <a class="li" href="${canAddFam() ? '#family' : '#premium'}"><span class="ico">${I.plus}</span><span class="n">${t('Add a family member', 'குடும்ப உறுப்பினர் சேர்க்க')}<small style="font-family:inherit">${t('Parents in India, kids abroad: everyone in one place', 'இந்தியாவில் பெற்றோர், வெளிநாட்டில் பிள்ளைகள்: அனைவரும் ஒரே இடத்தில்')}</small></span></a></div></div>`;
    const famLink = `<div class="sec"><a class="cd fam" href="#fam"><div class="av">${[S.name || 'Y', ...S.family.map((f) => f.name)].slice(0, 3).map((n) => `<span>${iniH(n, '?')}</span>`).join('')}<span>+</span></div>
      <div><div class="h3" style="font-size:16px">${bi('Our family', 'எங்கள் குடும்பம்')}</div><div class="small">${S.family.length ? t(`${S.family.length} member${S.family.length > 1 ? 's' : ''} · stars and alerts today`, `${num(S.family.length)} பேர் · இன்றைய நட்சத்திரம், அறிவிப்புகள்`) : t('Add parents, children and others', 'பெற்றோர், பிள்ளைகள், மற்றவர்களைச் சேர்க்க')}</div></div></a></div>`;
    const remLink = remLinkC();
    const jch = chartOf(S.birth), jathLink = `<div class="sec"><a class="cd rm-link" href="${jch ? '#jathagam/me' : '#profile'}"><span class="jh-ic pic"><img src="art/fest/f-jathagam.webp" alt="" aria-hidden="true"></span><div><b>${t('My jathagam', 'என் ஜாதகம்')}</b><small>${jch ? `${t('Lagnam', 'லக்னம்')} ${RS(jch.lagna.sign)} · ${t('Rasi', 'ராசி')} ${RS(jch.moon.sign)} · ${SN(jch.moon.star)}` : t('Add birth time to see your chart', 'ஜாதகம் பார்க்க பிறந்த நேரம் சேர்க்கவும்')}</small></div><span class="r">›</span></a></div>`;
    return head + prof + todayC + jathLink + chC + sbC + famLink + notesLinkC() + remLink;
  }
  /* ---------- Our family: family days (celebrations and ancestors' thithi, shown apart) and each member's star today ---------- */
  function scrFam() {
    const td = today(), x = day(td.y, td.m, td.d);
    // one card per person (you first): today's tara, Chandrashtamam warning, star birthday, and a way into their jathagam
    const ppl = [...(S.birth ? [{ k: 'me', name: S.name || t('Me', 'நான்'), rel: t('You', 'நீங்கள்'), b: S.birth }] : []), ...S.family.map((f, i) => ({ k: 'f' + i, name: f.name, rel: f.rel || '', b: f }))];
    const cards = ppl.map((f, i) => { const fb = birthOf(f.b), fp = fb && personal(x, fb), sb = fb && nextStarBirthday(fb, td), lock = f.k !== 'me' && !isPrem();
      return `<div class="cd fmc2 ${fp && fp.chandra ? 'warn' : ''}"><a class="fm-top" href="${f.k === 'me' ? '#me' : '#member/' + f.k.slice(1)}"><span class="fm-av av${i % 5}">${iniH(f.name, '?')}</span><div class="fm-m"><b>${esc(f.name)}</b><small>${esc(f.rel)}${fb ? ' · ' + nm(N.rasi[fb.rasi]) + ' · ' + nm(N.stars[fb.star]) : ''}</small></div>${fp ? `<span class="pill ${fp.chandra ? 'avoid' : fp.tara.tone}">${fp.chandra ? t('Chandrashtamam', 'சந்திராஷ்டமம்') : nm([fp.tara.ta, fp.tara.en]) + ' ' + t('tara', 'தாரை')}</span>` : ''}<span class="fm-go">›</span></a>
        ${fp && fp.chandra ? `<div class="fm-warn">${t(`Chandrashtamam for ${esc(f.name)} today — keep the day calm.`, `இன்று ${esc(f.name)}க்கு சந்திராஷ்டமம் — அமைதியாக இருக்கச் சொல்லுங்கள்.`)}</div>` : ''}
        <div class="fm-acts"><a href="#jathagam/${f.k}">${I.star2}${t('Jathagam', 'ஜாதகம்')}${lock ? I.lock.replace('<svg', '<svg class="lk"') : ''}</a>${sb ? `<a href="#day/${keyOf(sb.y, sb.m, sb.d)}">${I.cal}${t('Star birthday', 'நட்சத்திரப் பிறந்தநாள்')} · ${inDays(sb.n)}</a>` : ''}</div></div>`; }).join('');
    const add = `<a class="cd fam-add" href="${canAddFam() ? '#family' : '#premium'}"><span class="ico">${I.plus}</span><div><b>${t('Add a family member', 'குடும்ப உறுப்பினர் சேர்க்க')}</b><small>${t('See everyone’s star for the day', 'ஒவ்வொருவரின் இன்றைய நட்சத்திர நிலை')}</small></div>${isPrem() ? '' : `<span class="lock">${I.lock.replace('<svg', '<svg width="12" height="12"')}Premium</span>`}</a>`;
    return topBack(bi('Our family', 'எங்கள் குடும்பம்'), t('Celebrations, thithis and stars', 'கொண்டாட்டம் · திதி · நட்சத்திரம்')) + famDays()
      + `<div class="sec"><div class="sec-h"><span class="t">${bi('Family members', 'குடும்பத்தினர்')}</span></div><div class="fam-list">${cards}${add}</div></div>` + backupNudge();
  }
  /* old route: the dates list now lives on the family page */
  function scrDatesList() { return scrFam(); }

  /* ---------- Profile (birth details) & family ---------- */
  function cityOptions(sel) { const g = {}; NN.CITIES.forEach((c) => { (g[c.region] = g[c.region] || []).push(c); }); return Object.keys(g).map((r) => `<optgroup label="${S.lang === 'ta' ? D.REGIONS[r][0] : D.REGIONS[r][1]}">${g[r].map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(S.lang === 'ta' ? c.ta || c.en : c.en)}</option>`).join('')}</optgroup>`).join(''); }
  function birthForm(v, isFam) {
    return `${isFam ? `<label class="field"><span>${t('Name', 'பெயர்')}</span><input id="f-name" value="${esc(v.name || '')}" autocomplete="off"></label><label class="field"><span>${t('Relation', 'உறவு')}</span><input id="f-rel" value="${esc(v.rel || '')}" placeholder="${t('Amma, Son, Wife…', 'அம்மா, மகன்…')}"></label>` : `<label class="field"><span>${t('Your name', 'உங்கள் பெயர்')}</span><input id="f-name" value="${esc(S.name)}" autocomplete="given-name"></label>`}
      <div class="two"><label class="field"><span>${t('Birth date', 'பிறந்த தேதி')}</span><input id="f-date" type="date" value="${esc(v.date || '')}"></label><label class="field"><span>${t('Time (if known)', 'நேரம்')}</span><input id="f-time" type="time" value="${esc(v.time || '')}"></label></div>
      <label class="field"><span>${t('Birth place', 'பிறந்த இடம்')}</span><select id="f-place">${cityOptions(v.place || 'trichy')}</select></label><div id="f-res"></div>`;
  }
  function previewBirth() {
    const el = document.getElementById('f-res'); if (!el) return;
    const v = { date: val('f-date'), time: val('f-time'), place: val('f-place') }, b = birthOf(v);
    el.innerHTML = b ? `<div class="result">${t('Rasi', 'ராசி')}: <b>${nm(N.rasi[b.rasi])}</b> · ${t('Star', 'நட்சத்திரம்')}: <b>${nm(N.stars[b.star])}</b>${b.noTime ? `<br><span class="small">${t('Without a birth time, the star can be off if it changed that day.', 'நேரம் இல்லையெனில் நட்சத்திரம் மாறியிருக்கலாம்.')}</span>` : ''}</div>` : '';
  }
  const val = (id) => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
  function scrProfile() { return topBack(bi('Birth details', 'பிறப்பு விவரம்'), t('Used only on your phone', 'உங்கள் போனில் மட்டும்')) + `<div class="wrap">${birthForm(S.birth || {}, false)}<div style="margin-top:18px"><button class="btn block" data-act="save-profile">${t('Save', 'சேமி')}</button></div>${S.birth ? `<button class="skip" data-act="clear-profile">${t('Remove my birth details', 'பிறப்பு விவரம் நீக்கு')}</button>` : ''}</div>`; }
  /* ---------- One family member: their page (details, today for them, Chandrashtamam, star birthday, chart, their family days) ---------- */
  function scrMember(i) {
    const f = S.family[+i]; if (!f) return scrFam();
    const b = birthOf(f), td = today(), x = day(td.y, td.m, td.d), p = b && personal(x, b), sb = b && nextStarBirthday(b, td), ch = b && chartOf(f), av = (+i + 1) % 5;
    const [by, bm, bd] = (f.date || '').split('-').map(Number), pl = NN.cityById(f.place || S.city);
    const age = by ? td.y - by - (td.m < bm || (td.m === bm && td.d < bd) ? 1 : 0) : null;
    const hero = `<div class="sec"><div class="cd mb-hero av${av}"><span class="mb-av">${iniH(f.name, '?')}</span><div class="mb-n"><b>${esc(f.name)}</b><small>${esc(f.rel || '')}${age !== null ? ` · ${t(`${age} years`, `${age} வயது`)}` : ''}</small>
      ${by ? `<small class="mb-b">${fmtDate({ y: by, m: bm, d: bd }, true)}${f.time ? ' · ' + t12(f.time) : ''}${pl ? ' · ' + nm([pl.ta, pl.en]) : ''}</small>` : ''}${(() => { const bp = by && birthPanch(f); return bp ? `<small class="mb-b mb-t">${bpLine(bp)}${bp.early ? ` · ${nm(bp.wd)} ${t('(panchangam)', '(பஞ்சாங்கப்படி)')}` : ''}</small>` : ''; })()}<a class="mb-ed" href="#family/${i}">${t('Edit', 'திருத்து')}</a></div></div></div>`;
    const facts = b ? `<div class="sec"><div class="cd mb-facts">${ch ? `<div><small>${t('Lagnam', 'லக்னம்')}</small><b>${RS(ch.lagna.sign)}</b></div>` : ''}<div><small>${t('Rasi', 'ராசி')}</small><b>${RS(b.rasi)}</b></div><div><small>${t('Star', 'நட்சத்திரம்')}</small><b>${SN(b.star)}${ch ? ' ' + ch.moon.pada : ''}</b></div></div></div>` : '';
    /* v1.17.5: the member's own rasi palan (navy card, their name above the rasi) + WhatsApp as before */
    const todayC = p ? `<div class="sec"><div class="sec-h"><span class="t">${t(`${esc(f.name)}'s rasi palan today`, `${esc(f.name)} — இன்றைய ராசி பலன்`)}</span><button class="wa-mini" data-act="mem-share" data-i="${i}" aria-label="WhatsApp">${WA}${t('Send', 'அனுப்பு')}</button></div>${rpHero(b.rasi, td, rpDay(td), b, t(`${esc(f.name)}'s rasi`, `${esc(f.name)} ராசி`))}</div>` : '';
    const chl = b ? chSpells(b.rasi, 1).map((sp) => { const d0 = chDay(sp); return { ...d0, sp, n: dayDiff(td, d0) }; }) : [];
    const chC = chl.length ? `<div class="sec"><div class="sec-h"><span class="t">${bi('Chandrashtamam', 'சந்திராஷ்டமம்')}</span></div><div class="cd flush">${chl.map((c) => chRow(c)).join('')}</div></div>` : '';
    const sbC = sb ? `<div class="sec"><a class="cd mb-sb" href="#day/${keyOf(sb.y, sb.m, sb.d)}"><div><div class="kicker">${t('Star birthday', 'நட்சத்திரப் பிறந்தநாள்')}</div><b>${fmtDate(sb, true)}</b><small>${nm(N.tamilMonths[b.tmonth])} · ${SN(b.star)}</small></div><span class="mb-cd">${sb.n < 2 ? `<b class="cd-w">${inDays(sb.n)}</b>` : `<b>${num(sb.n)}</b><small>${t('days', 'நாளில்')}</small>`}</span></a></div>` : '';
    const mine = upcomingDates().filter((r) => r.e.name && f.name && r.e.name.toLowerCase().includes(f.name.toLowerCase()));
    const daysC = mine.length ? `<div class="sec"><div class="sec-h"><span class="t">${bi('Their family days', 'அவர்களின் நாட்கள்')}</span></div><div class="cd fd-hap">${mine.map(({ e, i: di, o }) => `<a class="fd-r" href="#dates/edit/${di}">${fdIcon(e.kind)}<span class="fd-m"><b>${t(DK[e.kind][0], DK[e.kind][1])}</b><small>${fmtDate(o)}</small></span><span class="fd-n">${inDays(o.n)}</span></a>`).join('')}</div></div>` : '';
    const acts = `<div class="sec mb-acts"><a class="btn" href="#jathagam/f${i}">${I.star2}${t('Jathagam', 'ஜாதகம்')}${isPrem() ? '' : I.lock.replace('<svg', '<svg class="lk"')}</a><a class="btn ghost" href="#match">${I.heart}${t('Porutham', 'பொருத்தம்')}</a><a class="btn ghost" href="#dates/new/birthday">${I.plus}${t('Add a day', 'நாள் சேர்')}</a></div>`;
    return topBack(bi('Family member', 'குடும்ப உறுப்பினர்'), '') + hero + facts + acts + todayC + sbC + chC + daysC
      + `<div class="sec"><button class="skip ${scrMember.del === i ? 'danger' : ''}" data-act="mem-del" data-i="${i}">${scrMember.del === i ? t('Tap again to remove', 'நீக்க மீண்டும் தொடவும்') : t(`Remove ${esc(f.name)}`, `${esc(f.name)}-ஐ நீக்கு`)}</button></div>`;
  }
  /* v1.17.1: the family member's WhatsApp picture (same sheet as the day / porutham pictures; Tamil unless the app is in English) */
  function memberSpec(i) {
    const f = S.family[+i], b = f && birthOf(f); if (!b) return null;
    const td = today(), x = day(td.y, td.m, td.d), p = personal(x, b), sb = nextStarBirthday(b, td), tr = p.tara;
    /* v1.17.6 (Karthik): the picture carries the member's RASI PALAN for the day (same as their page), so families share it daily;
       the old "today" (tara/பலன்) and "next Chandrashtamam" groups are gone. Star birthday stays. */
    const d = rpDay(td), rp = rpOf(b.rasi, d), ce = rp.tone === 'avoid' ? rpChEnd(b.rasi, td) : null, tone = rp.tone === 'avoid' ? 'bad' : rp.tone === 'good' ? 'good' : '';
    const palan = [
      { l: PL('Rasi', 'ராசி'), v: `${PL(N.rasi[b.rasi][1], N.rasi[b.rasi][0])} · ${PL(RP.TAG[rp.tone][0], RP.TAG[rp.tone][1])}`, tone },
      ...rp.lines.map((l) => ({ v: '✦  ' + PL(l[1], l[0]) })),
      { l: PL('Tara', 'தாரை'), v: `${PL(tr.en + ' tara', tr.ta + ' தாரை')} — ${PL(tr.noteEn, tr.noteTa)}`, tone: tr.tone === 'avoid' ? 'bad' : tr.tone === 'good' ? 'good' : '' }];
    if (ce) palan.push({ l: PL('Chandrashtamam', 'சந்திராஷ்டமம்'), v: PL(`Today, till ${chAt(ce)}`, `இன்று, ${chAt(ce)} வரை`), tone: 'bad' });
    const groups = [{ head: `${PL('Rasi palan today', 'இன்றைய ராசி பலன்')} · ${fmtDate(td, true)}`, rows: palan }];
    if (sb) groups.push({ head: PL('Star birthday', 'நட்சத்திரப் பிறந்தநாள்'), rows: [{ l: PL('Date', 'நாள்'), v: fmtDate(sb, true), tone: 'gold' },
      { l: PL('In', 'இன்னும்'), v: sb.n === 0 ? PL('Today!', 'இன்று!') : sb.n === 1 ? PL('Tomorrow', 'நாளை') : PL(`${sb.n} days`, `${sb.n} நாள்`) }] });
    return { icon: `rasi-${String(b.rasi + 1).padStart(2, '0')}`, title: f.name, sub: `${PL(N.stars[b.star][1] + ' star', N.stars[b.star][0] + ' நட்சத்திரம்')} · ${PL(N.rasi[b.rasi][1] + ' rasi', N.rasi[b.rasi][0] + ' ராசி')}`, groups };
  }
  function scrFamily(ei) {   // v1.17.4: #family/<i> edits that member (same form, filled in)
    const f = ei !== undefined && ei !== '' && (S.family || [])[+ei];
    if (f) return topBack(bi('Edit details', 'விவரம் திருத்து'), esc(f.name)) + `<div class="wrap">${birthForm(f, true)}<div style="margin-top:18px"><button class="btn block" data-act="save-family" data-i="${+ei}">${t('Save', 'சேமி')}</button></div></div>`;
    return topBack(bi('Add family member', 'குடும்பத்தினர்'), '') + `<div class="wrap">${birthForm({}, true)}<div style="margin-top:18px"><button class="btn block" data-act="save-family">${t('Add', 'சேர்')}</button></div></div>`;
  }

  /* ---------- Explore ---------- */
  function scrExplore() {
    const td = today(), sub = (en, ta) => (S.lang === 'en' ? en : ta);
    const pic = (f) => `<img src="art/fest/${f}.webp" alt="" loading="lazy" decoding="async">`;
    // 1 · greetings: the one feature people share most, so it leads, in the greeting card's own maroon and gold
    const hero = `<div class="sec"><a class="ex-hero" href="#greet"><span class="ex-ht"><span class="kicker">${t('Greeting cards', 'வாழ்த்து அட்டைகள்')}</span>
      <b>${t('Wishes with your family’s names', 'உங்கள் குடும்பப் பெயருடன் வாழ்த்து')}</b><small>${sub('Birthdays, anniversaries, festivals · send on WhatsApp', 'பிறந்தநாள், திருமண நாள், பண்டிகை · WhatsApp-ல் அனுப்பலாம்')}</small>
      <span class="ex-go">${I.gift}${t('Make a card', 'அட்டை செய்')}</span></span><span class="ex-hp">${pic('bday')}</span></a></div>`;
    // 3 · the big festivals of the coming months, as a row to swipe (the Today page already lists the next few days)
    const big = []; for (let i = 1; i <= 240 && big.length < 6; i++) { const o = addDays(td.y, td.m, td.d, i), e = (evs(o.y, o.m, o.d) || []).find((v) => v.cat === 'major'); if (e && !big.some((b2) => b2.e.id === e.id) && !['bhogi', 'mattu', 'kaanum'].includes(e.id)) big.push({ ...o, e, n: i }); }
    const bigH = big.length ? `<div class="sec"><div class="sec-h"><span class="t">${bi('Big festivals ahead', 'வரும் பெரிய பண்டிகைகள்')}</span><a href="#year/${festYear()}">${t('Year', 'ஆண்டு')} ›</a></div>
      <div class="ex-fs">${big.map((u) => `<a class="ex-f" href="#day/${keyOf(u.y, u.m, u.d)}"><span class="ex-fi">${emoOf(u.e)}</span><b>${nm2(u.e)}</b><small>${num(u.d)} ${monS(u.m)} · ${inDays(u.n)}</small></a>`).join('')}</div></div>` : '';
    // 4 · everything else as picture tiles: the painted picture and the name, nothing more (v1.16)
    const tile = ([h, f, en, ta]) => h ? `<a class="xt" href="${h}"><span class="xt-z"></span>${pic(f)}<b>${t(en, ta)}</b></a>`
      : `<div class="xt soon"><span class="xt-z"></span><span class="xt-soon">${t('Soon', 'விரைவில்')}</span>${pic(f)}<b>${t(en, ta)}</b></div>`;
    const grp = (en, ta, cols, tiles) => `<div class="sec"><div class="sec-h"><span class="t">${bi(en, ta)}</span></div><div class="xg c${cols}">${tiles.map(tile).join('')}</div></div>`;
    const time = grp('Days and hours', 'நாளும் நேரமும்', 3, [['#plan', 'q-nalla', 'Good dates', 'நல்ல நாட்கள்'], ['#pooja', 'f-pooja', 'Pooja guides', 'பூஜை முறைகள்'], ['#now/horai', 'f-horai', 'Horai', 'ஹோரை'],
      ['#lw', 'q-leave', 'Leave plan', 'லீவு பிளான்'], ['#year/' + festYear(), 'f-fest', 'Festivals by year', 'ஆண்டு பண்டிகை'], ['#holidays', 'f-holiday', 'Public holidays', 'அரசு விடுமுறை']]);
    const home = grp('Family and daily', 'குடும்பமும் தினசரியும்', 3, [['#fam', 'f-family', 'Our family', 'எங்கள் குடும்பம்'], ['#rem', 'f-remind', 'Reminders', 'நினைவூட்டல்'], ['#kural', 'f-kural', 'Thirukkural', 'திருக்குறள்'],
      ...(window.MARGAZHI && MARGAZHI.ready ? [['#margazhi', 'vaikunta', 'Margazhi verses', 'மார்கழிப் பாசுரம்']] : []), ['#recipes', 'pongal', 'Padaiyal recipes', 'படையல் சமையல்'], ['#notes', 'f-notes', 'My notes', 'என் குறிப்புகள்']]);
    const astro = grp('Astrology', 'ஜோதிடம்', 3, [['#match', 'f-porutham', 'Marriage matching', 'திருமணப் பொருத்தம்'], ['#starmatch', 'f-starmatch', 'Star match', 'நட்சத்திரப் பொருத்தம்'], ['#jathagam/me', 'f-jathagam', 'Jathagam', 'ஜாதகம்'],
      ['#parigaram', 'pg-kalyanam', 'Parigaram', 'பரிகாரம்'], ['#rasipalan', 'f-rasi', 'Rasi palan', 'ராசி பலன்'], [null, 'f-baby', 'Baby names', 'குழந்தை பெயர்']]);
    return `<div class="top"><div class="grow"><h1>${bi('Explore', 'மேலும்')}</h1></div><a class="ib" href="#settings" aria-label="Settings">${I.gear}</a></div>
      ${hero}${bigH}${time}${home}${astro}
      ${isPrem() ? '' : `<div class="sec"><a class="premium" href="#premium" style="display:block"><div class="h3">${t('Thingal Premium', 'திங்கள் பிரீமியம்')}</div><div class="s">${t('No ads · family stars · all greeting designs · good dates for family', 'விளம்பரம் இல்லை · குடும்பம் · எல்லா வாழ்த்துகளும் · குடும்ப நல்ல நாட்கள்')}</div><span class="btn">${I.crown}${t('See Premium', 'பிரீமியம் பார்')}</span></a></div>`}`;
  }


  /* ---------- Important dates: birthdays, anniversaries, thithi (திவசம்) ----------
     Birthdays and anniversaries repeat on the English date, or (birthday) on the birth star in the birth Tamil month.
     A thithi (sraaddham) repeats in the same Tamil month, on the day that thithi is running in the afternoon (aparahna),
     the time traditionally used for it. If that thithi never touches an afternoon that month, we take the day it runs. */
  const DK = { birthday: ['Birthday', 'பிறந்தநாள்', '🎂'], anniv: ['Wedding anniversary', 'திருமண நாள்', '💍'], thithi: ['Thithi (Thivasam)', 'திதி (திவசம்)', '🪔'], other: ['Important day', 'முக்கிய நாள்', '⭐'] };
  const THITHI = (i) => (i === 14 ? t('Pournami', 'பௌர்ணமி') : i === 29 ? t('Amavasai', 'அமாவாசை') : `${i < 15 ? t('Valarpirai', 'வளர்பிறை') : t('Theipirai', 'தேய்பிறை')} ${nm(N.thithi[i % 15])}`);
  const aparahna = (x) => x.rise + (x.set - x.rise) * 0.7;
  function thithiOf(e) {
    const [y, m, d] = e.date.split('-').map(Number), x = day(y, m, d);
    let ms = aparahna(x); if (e.time) { const [h, mi] = e.time.split(':').map(Number); ms = P.localToUtc(city().tz, y, m, d, h, mi); }
    return { th: Math.floor(P.phase(ms) / 12), mi: P.monthIdxAt(city(), y, m, d) };
  }
  const occMemo = new Map();
  function nextOf(e, from) {
    const key = JSON.stringify(e) + S.city + keyOf(from.y, from.m, from.d); if (occMemo.has(key)) return occMemo.get(key);
    const [y, m, d] = e.date.split('-').map(Number); let r = null;
    if (e.kind === 'thithi') {
      const k = thithiOf(e); let inMonth = false, cand = null;
      for (let i = 0; i < 400 && !r; i++) {
        const o = addDays(from.y, from.m, from.d, i);
        if (P.monthIdxAt(city(), o.y, o.m, o.d) !== k.mi) { if (inMonth && cand) r = cand; inMonth = false; cand = null; continue; }
        inMonth = true; const x = day(o.y, o.m, o.d);
        if (Math.floor(P.phase(aparahna(x)) / 12) === k.th) r = { ...o, n: i };
        else if (!cand && [x.rise, x.set].some((ms) => Math.floor(P.phase(ms) / 12) === k.th)) cand = { ...o, n: i };
      }
      if (r) r.th = k.th, r.mi = k.mi;
    } else if (e.kind === 'birthday' && e.by === 'star') {
      const b = birthOf({ date: e.date, time: e.time, place: e.place || S.city }); r = b && nextStarBirthday(b, from); if (r) r.star = b.star, r.tmonth = b.tmonth;
    } else {
      for (const yy of [from.y, from.y + 1]) { const dd = m === 2 && d === 29 && !(yy % 4 === 0 && (yy % 100 || yy % 400 === 0)) ? 28 : d; const n = dayDiff(from, { y: yy, m, d: dd }); if (n >= 0) { r = { y: yy, m, d: dd, n }; break; } }
    }
    if (r) r.years = r.y - y;
    occMemo.set(key, r); return r;
  }
  const ordinal = (n) => t(`${n}${[, 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || [, 'st', 'nd', 'rd'][n % 100] || 'th'}`, `${n}-ஆம்`);
  function dateDetail(e, o) {
    if (e.kind === 'thithi') return `${N.tamilMonths[o.mi][0]} · ${THITHI(o.th)}${o.years > 0 ? ' · ' + ordinal(o.years) + t(' year', ' ஆண்டு') : ''}`;
    if (e.kind === 'birthday' && e.by === 'star') return `${N.tamilMonths[o.tmonth][0]} · ${nm(N.stars[o.star])} ${t('star', 'நட்சத்திரம்')}`;
    return o.years > 0 ? (e.kind === 'birthday' ? t(`Turns ${o.years}`, `${o.years} வயது`) : `${ordinal(o.years)} ${t('year', 'ஆண்டு')}`) : '';
  }
  function upcomingDates(maxN) {
    const td = today();
    return (S.dates || []).map((e, i) => ({ e, i, o: nextOf(e, td) })).filter((r) => r.o && (maxN == null || r.o.n <= maxN)).sort((a, b) => a.o.n - b.o.n);
  }
  /* Family days, in two cards with two moods: celebrations (warm, countdown, send wishes) and ancestors' thithi (calm, lamp, Tamil month first) */
  const fdIcon = (k) => (k === 'thithi' ? `<span class="fd-ic thithi"><img src="art/fest/lamp.webp" alt="" aria-hidden="true"></span>` : `<span class="fd-ic ${k}">${DK[k][2]}</span>`);
  function famDays() {
    const L = upcomingDates(), hap = L.filter((r) => r.e.kind !== 'thithi'), thi = L.filter((r) => r.e.kind === 'thithi');
    const wish = (e) => (e.kind === 'birthday' || e.kind === 'anniv' ? `<a class="btn sm fd-wish" href="#greet/${e.kind}">${I.gift.replace('<svg', '<svg width="15" height="15"')}${t('Send wishes', 'வாழ்த்து அனுப்பு')}</a>` : '');
    const lead = hap[0] ? (({ e, i, o }) => `<div class="fd-lead ${o.n === 0 ? 'today' : ''}"><a class="fd-lm" href="#dates/edit/${i}">${fdIcon(e.kind)}<span class="fd-m"><b>${o.n === 0 ? t('Today · ', 'இன்று · ') : ''}${esc(e.name)}</b><small>${t(DK[e.kind][0], DK[e.kind][1])} · ${fmtDate(o)}</small>${dateDetail(e, o) ? `<small class="fd-d">${dateDetail(e, o)}${e.kind === 'birthday' && e.by !== 'star' && o.years > 0 ? t('', ' ஆகிறது') : ''}</small>` : ''}</span>${o.n === 0 ? '' : `<span class="fd-cd"><b>${num(o.n)}</b><small>${t('days', 'நாளில்')}</small></span>`}</a>${wish(e)}</div>`)(hap[0]) : '';
    const hrow = ({ e, i, o }) => `<a class="fd-r" href="#dates/edit/${i}">${fdIcon(e.kind)}<span class="fd-m"><b>${esc(e.name)}</b><small>${t(DK[e.kind][0], DK[e.kind][1])} · ${fmtDate(o)}${dateDetail(e, o) ? ' · ' + dateDetail(e, o) : ''}</small></span><span class="fd-n">${inDays(o.n)}</span></a>`;
    const trow = ({ e, i, o }) => `<a class="fd-r" href="#dates/edit/${i}">${fdIcon('thithi')}<span class="fd-m"><b>${esc(e.name)}</b><small>${N.tamilMonths[o.mi][0]} · ${THITHI(o.th)}</small><small>${fmtDate(o)} · ${inDays(o.n)}</small></span>${o.years > 0 ? `<span class="fd-y">${ordinal(o.years)}<br>${t('year', 'ஆண்டு')}</span>` : ''}</a>`;
    const happy = `<div class="sec"><div class="cd fd-hap"><div class="fd-h"><span>${t('Celebrations', 'கொண்டாட்டங்கள்')}</span><small>${t('Birthdays · weddings · special days', 'பிறந்தநாள் · திருமண நாள் · விசேஷம்')}</small></div>
      ${hap.length ? lead + hap.slice(1).map(hrow).join('') : `<a class="fd-empty" href="#dates/new/birthday">${t('Add birthdays and wedding days. We remind you the evening before, with a wish card ready.', 'பிறந்தநாள், திருமண நாள் சேர்க்கவும். முந்தைய மாலையே வாழ்த்து அட்டையுடன் நினைவூட்டுவோம்.')}<span>›</span></a>`}</div></div>`;
    const thithi = `<div class="sec"><div class="cd fd-thi"><div class="fd-h fd-hi">${Sym.svg('tharpanam', 'hdimg')}<span>${t('Ancestors’ thithi', 'முன்னோர் திதி')}</span><small>${t('Worked out by Tamil month and thithi', 'தமிழ் மாதம், திதி கணக்கில்')}</small></div>
      ${thi.length ? thi.map(trow).join('') + `<p class="fd-note">${t('We remind you the evening before. Please confirm the day with your family priest.', 'முந்தைய நாள் மாலை நினைவூட்டுவோம். குடும்ப ஐயரிடம் ஒருமுறை உறுதி செய்யவும்.')}</p>` : `<a class="fd-empty" href="#dates/new/thithi">${t('Add the date your elders passed away. Every year we find the thithi day in the same Tamil month.', 'பெரியவர்கள் மறைந்த தேதியைச் சேர்க்கவும். ஒவ்வொரு ஆண்டும் அதே தமிழ் மாதத்தில் திதி நாளைக் கணக்கிடுவோம்.')}<span>›</span></a>`}</div></div>`;
    const addB = `<div class="sec"><a class="cd fd-add" href="#dates"><span class="ico">${I.plus}</span><div><b>${t('Add a family day', 'குடும்ப நாள் சேர்க்க')}</b><small>${t('Birthday · wedding day · thithi · other', 'பிறந்தநாள் · திருமண நாள் · திதி · மற்றவை')}</small></div></a></div>`;
    return happy + thithi + addB;
  }
  function scrDates(a, b) {
    // #dates (new) · #dates/new/<kind> · #dates/edit/<index>
    if (scrDates.route !== location.hash) { scrDates.route = location.hash; scrDates.del = false;
      const ed = a === 'edit' ? S.dates[+b] : null; scrDates.edit = ed ? +b : null; scrDates.vals = ed || {};
      scrDates.kind = ed ? ed.kind : a === 'new' && DK[b] ? b : 'birthday'; scrDates.by = ed && ed.by ? ed.by : 'english'; }
    const k = scrDates.kind || 'birthday', by = scrDates.by || 'english', ev = scrDates.vals || {}, isEd = scrDates.edit != null;
    const kinds = Object.keys(DK).map((v) => `<button class="${k === v ? 'on' : ''}" data-act="date-kind" data-v="${v}">${DK[v][2]} ${t(DK[v][0].replace(' (Thivasam)', ''), DK[v][1].replace(' (திவசம்)', ''))}</button>`).join('');
    const dl = k === 'thithi' ? t('Date of passing', 'மறைந்த தேதி') : k === 'birthday' ? t('Date of birth', 'பிறந்த தேதி') : k === 'anniv' ? t('Wedding date', 'திருமண தேதி') : t('Date', 'தேதி');
    const tl = k === 'thithi' ? t('Time of passing (if known)', 'மறைந்த நேரம் (தெரிந்தால்)') : t('Birth time (if known)', 'பிறந்த நேரம் (தெரிந்தால்)');
    return topBack(isEd ? bi('Family day', 'குடும்ப நாள்') : bi('Add a family day', 'குடும்ப நாள் சேர்க்க'), t('Saved only on your phone', 'உங்கள் போனில் மட்டும்')) + `<div class="wrap">
      <div class="kindgrid">${kinds}</div>
      <label class="field"><span>${k === 'thithi' ? t('Name of the person', 'பெயர்') : t('Name', 'பெயர்')}</span><input id="d-name" autocomplete="off" value="${esc(ev.name || '')}" placeholder="${k === 'thithi' ? t('Appa, Paati…', 'அப்பா, பாட்டி…') : t('Amma, Kavya…', 'அம்மா, காவ்யா…')}"></label>
      ${k === 'birthday' ? `<div class="field"><span>${t('Celebrate on', 'கொண்டாடுவது')}</span><div class="seg3"><button class="${by === 'english' ? 'on' : ''}" data-act="date-by" data-v="english">${t('English date', 'ஆங்கிலத் தேதி')}</button><button class="${by === 'star' ? 'on' : ''}" data-act="date-by" data-v="star">${t('Birth star', 'நட்சத்திரம்')}</button></div></div>` : ''}
      <div class="two"><label class="field"><span>${dl}</span><input id="d-date" type="date" min="1900-01-01" value="${esc(ev.date || '')}"></label>${k === 'thithi' || (k === 'birthday' && by === 'star') ? `<label class="field"><span>${tl}</span><input id="d-time" type="time" value="${esc(ev.time || '')}"></label>` : ''}</div>
      <div id="d-res"></div>
      ${k === 'thithi' ? `<p class="small muted">${t('The yearly thithi falls in the same Tamil month, on the day this thithi runs in the afternoon. Please confirm with your family priest.', 'ஆண்டு திதி அதே தமிழ் மாதத்தில், அந்தத் திதி மதியம் இருக்கும் நாளில் வரும். குடும்ப ஐயரிடம் ஒருமுறை உறுதி செய்யவும்.')}</p>` : ''}
      <div style="margin-top:18px"><button class="btn block" data-act="save-date">${t('Save', 'சேமி')}</button></div>${isEd ? `<button class="skip ${scrDates.del ? 'danger' : ''}" data-act="date-del">${scrDates.del ? t('Tap again to remove', 'நீக்க மீண்டும் தொடவும்') : t('Remove this day', 'இந்த நாளை நீக்கு')}</button>` : ''}</div>`;
  }
  function previewDate() {
    const el = document.getElementById('d-res'); if (!el) return;
    const e = { kind: scrDates.kind || 'birthday', by: scrDates.by || 'english', date: val('d-date'), time: val('d-time') };
    if (!/^\d{4}-\d\d-\d\d$/.test(e.date)) { el.innerHTML = ''; return; }
    const o = nextOf(e, today()); el.innerHTML = o ? `<div class="result">${e.kind === 'thithi' ? `${t('Thithi', 'திதி')}: <b>${THITHI(o.th)}</b> · ${N.tamilMonths[o.mi][0]}<br>` : ''}${t('Next', 'அடுத்து')}: <b>${fmtDate(o, true)}</b> · ${inDays(o.n)}</div>` : '';
  }

  /* ---------- Jathagam & Porutham (engine in js/astro.js) ----------
     Free: one porutham check a day with the full 10-porutham result, and your own rasi chart.
     Premium: unlimited checks with meanings, saved matches, sharing; navamsa, dasa and family charts. */
  const AS = window.Astro;
  const RS = (i) => nm(N.rasi[i]), SN = (i) => nm(N.stars[i]);
  const ROW = [11, 0, 1, 2, 10, -1, -1, 3, 9, -1, -1, 4, 8, 7, 6, 5];       // South Indian chart: fixed rasi boxes, read row by row
  const plAb = (i) => (S.lang === 'en' ? AS.PL[i][3] : AS.PL[i][2]);
  function birthMs(b) { const c = NN.cityById(b.place || S.city), [y, m, d] = b.date.split('-').map(Number), [h, mi] = (b.time || '12:00').split(':').map(Number); return { ms: P.localToUtc(c.tz, y, m, d, h, mi), c }; }
  /* v1.16.3: the birth as a panchangam writes it. The panchangam day runs sunrise to sunrise, so a birth before sunrise
     takes the previous day's Tamil date and weekday. Thithi, star, yogam and karanam are taken at the birth moment. */
  function birthPanch(b) {
    if (!b || !b.date) return null;
    const { ms, c } = birthMs(b), [y, m, d] = b.date.split('-').map(Number);
    let D = [y, m, d], pd = P.day(c, y, m, d); const early = !!b.time && ms < pd.rise;
    if (early) { D = P.addDays(y, m, d, -1); pd = P.day(c, D[0], D[1], D[2]); }
    const td = P.tamilDate(c, D[0], D[1], D[2]), ph = P.phase(ms), th = Math.floor(ph / 12), sm = P.sidMoon(ms), SZ = 360 / 27;
    const yo = Math.floor((((P.sidSun(ms) + sm) % 360) + 360) % 360 / SZ), ki = Math.floor(ph / 6);
    const kar = ki === 0 ? N.karanam.fixedStart : ki >= 57 ? N.karanam.fixedEnd[ki - 57] : N.karanam.movable[(ki - 1) % 7];
    return { early, noTime: !b.time, year: td.year, month: td.month, day: td.day, wd: N.weekdays[pd.wd], civWd: N.weekdays[P.day(c, y, m, d).wd],
      th,
      star: Math.floor(sm / SZ), pada: Math.floor((sm % SZ) / (SZ / 4)) + 1, yogam: N.yogam[yo], karanam: kar };
  }
  const bpLine = (bp) => `${nm(bp.year)} ${t('year', 'வருடம்')}, ${nm(bp.month)} ${num(bp.day)}`;
  function chartOf(b) { if (!b || !b.date || !b.time) return null; const { ms, c } = birthMs(b); const ch = AS.chart(ms, c.lat, c.lon); ch.ms = ms; ch.c = c; return ch; }
  /* home card: your jathagam at a glance (replaces the plain holiday list, which lives in Month and More) */
  function jathHome() {
    const ch = chartOf(S.birth);
    if (!ch) return `<div class="sec"><a class="cd jhome empty" href="#profile"><span class="jh-ic pic"><img src="art/fest/f-jathagam.webp" alt="" aria-hidden="true"></span><div><b>${t('Your jathagam, free', 'உங்கள் ஜாதகம் — இலவசம்')}</b><small>${t('Add your birth date, time and place to see your rasi chart.', 'பிறந்த தேதி, நேரம், இடம் சேர்த்தால் ராசி கட்டம் தயார்.')}</small></div><span class="r">›</span></a></div>`;
    const m = ch.moon;
    let dasa = ''; { const ds = AS.dasa(m.lon, ch.ms), now = Date.now(), cur = ds.list.find((x) => x.start <= now && now < x.end), sub = cur && cur.sub.find((x) => x.start <= now && now < x.end); if (cur) dasa = `<div class="jh-d"><small>${t('Running', 'நடப்பு')}</small>${nm([AS.PL[cur.pl][0], AS.PL[cur.pl][1]])} ${t('dasa', 'தசை')} · ${nm([AS.PL[sub.pl][0], AS.PL[sub.pl][1]])} ${t('bhukti', 'புக்தி')}</div>`; }
    return `<div class="sec"><div class="cd jhome"><div class="kicker jh-k"><span>${t('Your jathagam', 'உங்கள் ஜாதகம்')}</span><a href="#jathagam/me">${t('Open', 'பார்')} ›</a></div>
      <a class="jh-b" href="#jathagam/me"><div class="jh-mini">${kattam(ch, 'sign', t('Rasi', 'ராசி'))}</div><div class="jh-f"><div><small>${t('Lagnam', 'லக்னம்')}</small><b>${RS(ch.lagna.sign)}</b></div><div><small>${t('Rasi', 'ராசி')}</small><b>${RS(m.sign)}</b></div><div><small>${t('Star', 'நட்சத்திரம்')}</small><b>${SN(m.star)} ${m.pada}</b></div>${dasa}</div></a>
      <div class="jh-acts"><a class="btn ghost sm" href="#fam">${I.users}${t('Family', 'குடும்பம்')}</a><a class="btn ghost sm" href="#match">${I.heart}${t('Porutham', 'பொருத்தம்')}</a></div></div></div>`;
  }
  function kattam(ch, key, title) {
    const box = {}; ch.planets.forEach((p) => { const s = p[key]; (box[s] = box[s] || []).push(`${plAb(p.i)}${p.retro && p.i < 7 ? '<sup>℞</sup>' : ''}`); });
    const lg = ch.lagna[key];
    return `<div class="kattam">${ROW.map((r, k) => r < 0 ? (k === 5 ? `<div class="kc-mid"><b>${title}</b><small>${RS(lg)} ${t('lagnam', 'லக்னம்')}</small></div>` : '') :
      `<div class="kc ${r === lg ? 'lg' : ''}"><span class="kn">${S.lang === 'ta' ? N.rasi[r][0] : N.rasi[r][1].slice(0, 4)}</span>${r === lg ? `<i class="lgm">${t('Asc', 'ல')}</i>` : ''}<span class="kp">${(box[r] || []).join(' ')}</span></div>`).join('')}</div>`;
  }
  // dasa periods run for years, so they show day, month and year (no weekday)
  const fmtMs = (ms) => { const p = P.tzParts(city().tz, ms); return `${p.d} ${monS(p.m)} ${p.y}`; };
  function personList() { const L = []; if (S.birth) L.push({ k: 'me', n: S.name || t('Me', 'நான்'), b: S.birth }); (S.family || []).forEach((f, i) => L.push({ k: 'f' + i, n: f.name, b: f })); return L; }

  function scrJathagam(who) {
    const L = personList(), p = L.find((x) => x.k === (who || 'me')) || L[0];
    const head = topBack(bi('Jathagam', 'ஜாதகம்'), t('Rasi chart, navamsa and dasa', 'ராசி கட்டம், நவாம்சம், தசை'));
    if (!p) return head + `<div class="sec"><div class="cd"><p>${t('Add your birth date, time and place first.', 'முதலில் பிறந்த தேதி, நேரம், இடம் சேர்க்கவும்.')}</p><a class="btn block" href="#profile">${t('Add birth details', 'பிறப்பு விவரம் சேர்க்க')}</a></div></div>`;
    const chips = L.length > 1 ? `<div class="sec"><div class="hscroll">${L.map((x) => `<a class="chip ${x === p ? 'on' : ''}" href="#jathagam/${x.k}" data-replace="1">${x.k !== 'me' && !isPrem() ? I.lock.replace('<svg', '<svg width="12" height="12" style="margin-right:4px;vertical-align:-1px"') : ''}${esc(x.n)}</a>`).join('')}</div></div>` : '';
    if (p.k !== 'me' && !isPrem()) return head + chips + `<div class="sec"><a class="premium" href="#premium" style="display:block"><div class="h3">${t('Family charts are in Premium', 'குடும்ப ஜாதகம் பிரீமியத்தில்')}</div><div class="s">${t('Your own chart is free. Premium opens charts, navamsa and dasa for everyone in your family.', 'உங்கள் ஜாதகம் இலவசம். பிரீமியத்தில் குடும்பம் முழுவதும்.')}</div><span class="btn">${I.crown}${t('See Premium', 'பிரீமியம் பார்')}</span></a></div>`;
    const ch = chartOf(p.b);
    if (!ch) return head + chips + `<div class="sec"><div class="cd"><p>${t('A jathagam needs the birth time. Add it to see the chart.', 'ஜாதகத்திற்குப் பிறந்த நேரம் தேவை. நேரத்தைச் சேர்க்கவும்.')}</p><a class="btn block" href="${p.k === 'me' ? '#profile' : '#family'}">${t('Add birth time', 'பிறந்த நேரம் சேர்க்க')}</a></div></div>`;
    const m = ch.moon, cv = AS.chevvai(ch), prem = isPrem() || p.k === 'me';   // your own chart is free in full
    const facts = `<div class="sec"><div class="cd jfacts"><div><small>${t('Lagnam', 'லக்னம்')}</small><b>${RS(ch.lagna.sign)}</b></div><div><small>${t('Rasi', 'ராசி')}</small><b>${RS(m.sign)}</b></div><div><small>${t('Star', 'நட்சத்திரம்')}</small><b>${SN(m.star)} ${m.pada}</b></div></div></div>`;
    const bp = birthPanch(p.b), [jy, jm, jd] = p.b.date.split('-').map(Number);
    const bpC = bp ? `<div class="sec"><div class="sec-h"><span class="t">${bi('Birth details', 'பிறப்பு விவரம்')} <span class="tl">${t('as per panchangam', 'பஞ்சாங்கப்படி')}</span></span></div><div class="cd flush bd">
      <div class="bd-top"><small>${t('Tamil date of birth', 'பிறந்த தமிழ்த் தேதி')}</small><b>${bpLine(bp)}</b><span>${nm(bp.wd)} · ${jd} ${S.lang === 'ta' ? MON_TA[jm - 1] : MON[jm - 1]} ${jy}, ${t12(p.b.time)}</span></div>
      ${bp.early ? `<div class="bd-note">${t(`Born before sunrise, so by the panchangam this is the previous day: <b>${bp.wd[1]}, ${bp.month[1]} ${bp.day}</b>. (By the English date it is ${bp.civWd[1]}.)`, `சூரிய உதயத்துக்கு முன் பிறந்ததால், பஞ்சாங்கப்படி இது முந்தைய நாள்: <b>${bp.wd[0]}, ${bp.month[0]} ${num(bp.day)}</b>. (ஆங்கிலத் தேதிப்படி ${bp.civWd[0]}.)`)}</div>` : ''}
      <div class="bd-row"><span>${t('Thithi', 'திதி')}</span><b>${THITHI(bp.th)}</b></div>
      <div class="bd-row"><span>${t('Star', 'நட்சத்திரம்')}</span><b>${SN(bp.star)}, ${t(`pada ${bp.pada}`, `${num(bp.pada)}-ம் பாதம்`)}</b></div>
      <div class="bd-row"><span>${t('Yogam', 'யோகம்')}</span><b>${nm(bp.yogam)}</b></div><div class="bd-row"><span>${t('Karanam', 'கரணம்')}</span><b>${nm(bp.karanam)}</b></div></div></div>` : '';
    const rasiC = `<div class="sec"><div class="sec-h"><span class="t">${bi('Rasi chart', 'ராசி கட்டம்')}</span></div>${kattam(ch, 'sign', t('Rasi', 'ராசி'))}</div>`;
    const tbl = `<div class="sec"><div class="sec-h"><span class="t">${bi('Planets', 'கிரகங்கள்')}</span></div><div class="cd flush"><table class="ptbl"><tr><th>${t('Planet', 'கிரகம்')}</th><th>${t('Rasi', 'ராசி')}</th><th>${t('Star · padam', 'நட்சத்திரம் · பாதம்')}</th></tr>
      <tr><td>${t('Lagnam', 'லக்னம்')}</td><td>${RS(ch.lagna.sign)} ${ch.lagna.deg.toFixed(0)}°</td><td>${SN(ch.lagna.star)} · ${ch.lagna.pada}</td></tr>
      ${ch.planets.map((q) => `<tr><td>${nm([AS.PL[q.i][0], AS.PL[q.i][1]])}${q.retro && q.i < 7 ? ' ℞' : ''}</td><td>${RS(q.sign)} ${q.deg.toFixed(0)}°</td><td>${SN(q.star)} · ${q.pada}</td></tr>`).join('')}</table></div>
      <p class="note-src">${t('Thirukanitha (Lahiri ayanamsa), mean Rahu–Ketu.', 'திருக்கணிதம் (லாஹிரி அயனாம்சம்), சராசரி ராகு–கேது.')} ${t('Chevvai', 'செவ்வாய்')}: ${cv.dosham ? t(`in the ${cv.house}th from lagnam — Chevvai dosham`, `லக்னத்திலிருந்து ${cv.house}-ல் — செவ்வாய் தோஷம்`) : cv.cancelled ? t('dosham cancelled (own or exalted sign)', 'தோஷம் நிவர்த்தி (சொந்த / உச்ச வீடு)') : t('no dosham', 'தோஷம் இல்லை')}</p></div>`;
    let more;
    if (prem) {
      const ds = AS.dasa(m.lon, ch.ms), now = Date.now(), cur = ds.list.find((x) => x.start <= now && now < x.end), sub = cur && cur.sub.find((x) => x.start <= now && now < x.end);
      const pn = (i) => nm([AS.PL[i][0], AS.PL[i][1]]);
      more = `<div class="sec"><div class="sec-h"><span class="t">${bi('Navamsa', 'நவாம்சம்')}</span></div>${kattam(ch, 'nav', t('Navamsa', 'நவாம்சம்'))}</div>
        <div class="sec"><div class="sec-h"><span class="t">${bi('Dasa · Bhukti', 'தசை · புக்தி')}</span></div>
        ${cur ? `<div class="cd dnow"><small>${t('Running now', 'இப்போது நடப்பது')}</small><b>${pn(cur.pl)} ${t('dasa', 'தசை')} · ${pn(sub.pl)} ${t('bhukti', 'புக்தி')}</b><small>${t('till', '')} ${fmtMs(sub.end)}${S.lang === 'ta' ? ' வரை' : ''}</small></div>` : ''}
        <div class="cd flush">${ds.list.map((x) => `<details class="dli ${x === cur ? 'on' : ''}" ${x === cur ? 'open' : ''}><summary><span>${pn(x.pl)} ${t('dasa', 'தசை')}</span><small>${fmtMs(Math.max(x.start, ch.ms))} – ${fmtMs(x.end)}</small></summary>${x.sub.filter((s) => s.end > ch.ms).map((s) => `<div class="bli ${s === sub ? 'on' : ''}"><span>${pn(s.pl)}</span><small>${fmtMs(Math.max(s.start, ch.ms))} – ${fmtMs(s.end)}</small></div>`).join('')}</details>`).join('')}</div>
        <p class="note-src">${t('Vimshottari dasa. Dasa balance at birth', 'விம்சோத்தரி தசை. பிறப்பில் இருப்பு')}: ${ds.balance.toFixed(1)} ${t('years', 'ஆண்டு')}</p></div>
`;
    } else more = `<div class="sec"><a class="premium" href="#premium" style="display:block"><div class="h3">${t('Navamsa & dasa in Premium', 'நவாம்சம், தசை பிரீமியத்தில்')}</div><div class="s">${t('See your navamsa chart, the dasa and bhukti running now, and charts for your family.', 'நவாம்ச கட்டம், இப்போது நடக்கும் தசை–புக்தி, குடும்ப ஜாதகம்.')}</div><span class="btn">${I.crown}${t('See Premium', 'பிரீமியம் பார்')}</span></a></div>`;
    const shareRow = `<div class="sec jshare"><button class="btn wa-btn" data-act="share-jath" data-k="${p.k}">${WA}${t('Picture', 'படம்')}</button><button class="btn wa-btn" data-act="share-jath" data-pdf="1" data-k="${p.k}">${WA}PDF</button></div>`;
    return head + chips + facts + bpC + rasiC + shareRow + tbl + more + `<p class="note-src">${t('For guidance only. For big decisions, consult your family astrologer.', 'வழிகாட்டலுக்கு மட்டும். முக்கிய முடிவுகளுக்கு குடும்ப ஜோதிடரை அணுகவும்.')}</p>`;
  }
  /* ---------- Sharing a jathagam: a picture for WhatsApp, or a one-page A4 PDF to print or send to the family astrologer ---------- */
  async function jathCanvas(p) {
    const ch = chartOf(p.b), prem = isPrem() || p.k === 'me', W = 1080, cell = 240, ch4 = 165, chartH = ch4 * 4, navOn = prem;
    const H = 380 + 70 + chartH + (navOn ? 90 + chartH + 90 : 0) + 170;
    try { await document.fonts.load('500 40px NotoTamil'); await document.fonts.load('400 30px NotoTamil'); } catch (e) {}
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const F = (w, px) => `${w} ${px}px Jakarta, NotoTamil, sans-serif`, navy = '#14286B', gold = '#C9962E', ink = '#2A1E14', soft = '#7A6A58';
    c.fillStyle = '#FFFCF4'; c.fillRect(0, 0, W, H);
    // header band with a zari line
    const g = c.createLinearGradient(0, 0, W, 300); g.addColorStop(0, '#1E3A8A'); g.addColorStop(1, '#0E1C4F'); c.fillStyle = g; c.fillRect(0, 0, W, 300);
    for (let x = 0; x < W; x += 14) { c.fillStyle = '#F2C46D'; c.fillRect(x, 300, 9, 8); c.fillStyle = '#8C2E2E'; c.fillRect(x + 9, 300, 5, 8); }
    c.textAlign = 'center'; c.fillStyle = '#F2C46D'; c.font = F(500, 34); c.fillText(t('JATHAGAM', 'ஜாதகம்'), W / 2, 72);
    c.fillStyle = '#fff'; c.font = F(500, 60); c.fillText(p.n, W / 2, 150);
    const [by, bm, bd] = p.b.date.split('-').map(Number), pl = NN.cityById(p.b.place || S.city);
    c.fillStyle = '#C9D3F2'; c.font = F(400, 30); c.fillText(`${fmtDate({ y: by, m: bm, d: bd }, true)} · ${t12(p.b.time || '12:00')} · ${pl ? nm([pl.ta, pl.en]) : ''}`, W / 2, 210);
    const bp = birthPanch(p.b);   // v1.16.3: the Tamil date of birth, as astrologers write it
    if (bp) { c.font = F(500, 29); c.fillStyle = '#F2C46D'; c.fillText(`${bpLine(bp)} · ${nm(bp.wd)}`, W / 2, 252); }
    c.font = F(400, bp ? 21 : 26); c.fillStyle = '#9FB0E0'; c.fillText(t('Thirukanitha · Lahiri ayanamsa', 'திருக்கணிதம் · லாஹிரி அயனாம்சம்'), W / 2, bp ? 286 : 262);
    // facts
    const facts = [[t('Lagnam', 'லக்னம்'), RS(ch.lagna.sign)], [t('Rasi', 'ராசி'), RS(ch.moon.sign)], [t('Star', 'நட்சத்திரம்'), `${SN(ch.moon.star)} ${ch.moon.pada}`]];
    facts.forEach(([l, v], i) => { const x = 60 + i * 320 + 160; c.fillStyle = soft; c.font = F(400, 26); c.fillText(l, x, 362); c.fillStyle = navy; c.font = F(500, 38); c.fillText(v, x, 410); });
    // a South Indian chart (fixed rasi boxes)
    const chart = (key, title, y0) => {
      const x0 = (W - cell * 4) / 2, box = {}; ch.planets.forEach((q) => { (box[q[key]] = box[q[key]] || []).push(plAb(q.i) + (q.retro && q.i < 7 ? '(வ)' : '')); });
      const lg = ch.lagna[key];
      c.fillStyle = ink; c.font = F(500, 32); c.textAlign = 'left'; c.fillText(title, x0, y0 - 18);
      c.fillStyle = '#fff'; c.fillRect(x0, y0, cell * 4, ch4 * 4);
      ROW.forEach((r, k) => { if (r < 0) return; const cx = x0 + (k % 4) * cell, cy = y0 + Math.floor(k / 4) * ch4;
        if (r === lg) { c.fillStyle = '#EEF1FB'; c.fillRect(cx, cy, cell, ch4); }
        c.strokeStyle = '#C8CEE3'; c.lineWidth = 2; c.strokeRect(cx, cy, cell, ch4);
        c.fillStyle = soft; c.font = F(400, 21); c.textAlign = 'left'; c.fillText(N.rasi[r][S.lang === 'en' ? 1 : 0], cx + 12, cy + 30);
        if (r === lg) { c.fillStyle = '#B3261E'; c.font = F(500, 24); c.textAlign = 'right'; c.fillText(t('Asc', 'லக்'), cx + cell - 12, cy + 30); }
        c.fillStyle = navy; c.font = F(500, 30); c.textAlign = 'left'; const L = box[r] || []; for (let j = 0; j < L.length; j += 3) c.fillText(L.slice(j, j + 3).join('  '), cx + 12, cy + 72 + (j / 3) * 40); });
      c.strokeStyle = navy; c.lineWidth = 4; c.strokeRect(x0, y0, cell * 4, ch4 * 4);
      c.fillStyle = '#FFFCF4'; c.fillRect(x0 + cell + 2, y0 + ch4 + 2, cell * 2 - 4, ch4 * 2 - 4);
      c.textAlign = 'center'; c.fillStyle = navy; c.font = F(500, 40); c.fillText(title, W / 2, y0 + ch4 * 2 - 6); c.fillStyle = soft; c.font = F(400, 26); c.fillText(`${RS(lg)} ${t('lagnam', 'லக்னம்')}`, W / 2, y0 + ch4 * 2 + 36);
    };
    let y = 450 + 40; chart('sign', t('Rasi', 'ராசி'), y); y += chartH;
    if (navOn) { y += 90; chart('nav', t('Navamsa', 'நவாம்சம்'), y); y += chartH;
      const ds = AS.dasa(ch.moon.lon, ch.ms), now = Date.now(), cur = ds.list.find((x) => x.start <= now && now < x.end), sub = cur && cur.sub.find((x) => x.start <= now && now < x.end);
      if (cur) { c.textAlign = 'center'; c.fillStyle = gold; c.font = F(500, 30); c.fillText(`${t('Running', 'நடப்பு')}: ${nm([AS.PL[cur.pl][0], AS.PL[cur.pl][1]])} ${t('dasa', 'தசை')} · ${nm([AS.PL[sub.pl][0], AS.PL[sub.pl][1]])} ${t('bhukti', 'புக்தி')} (${t('till', '')} ${(() => { const q = P.tzParts(city().tz, sub.end); return fmtDate({ y: q.y, m: q.m, d: q.d }) + ' ' + q.y; })()}${S.lang === 'en' ? '' : ' வரை'})`, W / 2, y + 60); } }
    c.textAlign = 'center'; c.fillStyle = soft; c.font = F(400, 24); c.fillText(t('For guidance only. Consult your family astrologer for big decisions.', 'வழிகாட்டலுக்கு மட்டும். முக்கிய முடிவுகளுக்கு குடும்ப ஜோதிடரை அணுகவும்.'), W / 2, H - 92);
    c.fillStyle = navy; c.font = F(500, 26); c.fillText('Thingal: Tamil Calendar', W / 2, H - 48);
    return cv;
  }
  /* a one-page A4 PDF holding the jathagam picture (tiny hand-written PDF: no library needed) */
  function pdfFromJpeg(b64, iw, ih) {
    const bin = atob(b64), img = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) img[i] = bin.charCodeAt(i);
    const PW = 595.28, PH = 841.89, m = 28, sc = Math.min((PW - 2 * m) / iw, (PH - 2 * m) / ih), w = iw * sc, h = ih * sc, x = (PW - w) / 2, yy = PH - m - h;
    const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
    const push = (u) => { parts.push(u); len += u.length; }, str = (sx) => push(enc.encode(sx));
    const content = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${yy.toFixed(2)} cm /Im0 Do Q`;
    str('%PDF-1.4\n%âãÏÓ\n');
    const obj = (n, body) => { offs[n] = len; str(`${n} 0 obj\n${body}\nendobj\n`); };
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
    offs[4] = len; str(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${iw} /Height ${ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`); push(img); str('\nendstream\nendobj\n');
    obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    const xref = len; str(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map((n) => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  async function shareJath(k, asPdf) {
    const p = personList().find((x) => x.k === k), ch = p && chartOf(p.b); if (!ch) return;
    toast(t('Preparing…', 'தயாராகிறது…'));
    const cv = await jathCanvas(p), nm2 = `jathagam-${(p.n || 'me').replace(/[^\w஀-௿]+/g, '-')}`;
    if (asPdf) { const b64 = cv.toDataURL('image/jpeg', 0.92).split(',')[1]; const r = await Platform.shareFile(pdfFromJpeg(b64, cv.width, cv.height), nm2 + '.pdf', `${p.n} · ${t('Jathagam', 'ஜாதகம்')}`, 'application/pdf', true); if (r === 'saved') toast(t('PDF saved', 'PDF சேமிக்கப்பட்டது')); return; }
    cv.toBlob(async (b) => { const r = await ART.shareImage(b, nm2 + '.png', `${p.n} · ${t('Jathagam', 'ஜாதகம்')}` + shareTag()); if (r === 'saved') toast(t('Picture saved', 'படம் சேமிக்கப்பட்டது')); }, 'image/png');
  }


  /* Porutham */
  const PNAME = { dina: ['Dinam', 'தினம்', 'Health and long life', 'உடல் நலம், நீண்ட ஆயுள்'], gana: ['Ganam', 'கணம்', 'Temperament', 'குணம் ஒற்றுமை'], mahendra: ['Mahendram', 'மகேந்திரம்', 'Children and prosperity', 'குழந்தை, செல்வம்'],
    stree: ['Stree Deergham', 'ஸ்திரீ தீர்க்கம்', 'The bride’s welfare', 'பெண்ணின் நலம், செல்வம்'], yoni: ['Yoni', 'யோனி', 'Physical harmony', 'உடல் ஒற்றுமை'], rasi: ['Rasi', 'ராசி', 'Family growth', 'வம்ச விருத்தி'],
    athipathi: ['Rasi Athipathi', 'ராசி அதிபதி', 'Harmony of the rasi lords', 'ராசி அதிபதிகள் நட்பு'], vasya: ['Vasyam', 'வசியம்', 'Mutual attraction', 'ஒருவருக்கொருவர் ஈர்ப்பு'],
    rajju: ['Rajju', 'ரஜ்ஜு', 'Most important: long married life', 'மிக முக்கியம்: மாங்கல்ய பலம்'], vedha: ['Vedhai', 'வேதை', 'No obstruction between the stars', 'நட்சத்திரத் தடை இல்லை'] };
  let mRes = null, mEdit = false; const mSide = { g: { mode: 'birth' }, b: { mode: 'birth' } };
  function sideForm(sd) {
    const v = mSide[sd], L = personList(), lab = sd === 'g' ? t('Bride', 'மணமகள்') : t('Groom', 'மணமகன்');
    const starOpts = N.stars.map((s, i) => `<option value="${i}" ${+v.star === i ? 'selected' : ''}>${nm(s)}</option>`).join('');
    const rs = v.star != null && v.star !== '' ? AS.rasisOfStar(+v.star) : [];
    return `<div class="cd mside"><div class="ms-h"><b>${lab}</b>${v.name || v.date || v.time || (v.star != null && v.star !== '') ? `<button class="m-clr" data-act="m-clear" data-sd="${sd}">✕ ${t('Clear', 'அழி')}</button>` : ''}</div><div class="rp-seg ms-seg"><button class="${v.mode === 'birth' ? 'on' : ''}" data-act="m-mode" data-sd="${sd}" data-v="birth">${t('Birth details', 'பிறப்பு விவரம்')}</button><button class="${v.mode === 'star' ? 'on' : ''}" data-act="m-mode" data-sd="${sd}" data-v="star">${t('I know the star', 'நட்சத்திரம் தெரியும்')}</button></div>
      ${L.length ? `<div class="hscroll" style="margin-top:8px">${L.map((x) => `<button class="chip" data-act="m-fill" data-sd="${sd}" data-k="${x.k}">${esc(x.n)}</button>`).join('')}</div>` : ''}
      <label class="field"><span>${t('Name', 'பெயர்')}</span><input id="m-${sd}-name" value="${esc(v.name || '')}" autocomplete="off"></label>
      ${v.mode === 'star' ? `<div class="two"><label class="field"><span>${t('Star', 'நட்சத்திரம்')}</span><select id="m-${sd}-star" data-act-change="m-star" data-sd="${sd}"><option value="">—</option>${starOpts}</select></label>
        <label class="field"><span>${t('Rasi', 'ராசி')}</span><select id="m-${sd}-rasi">${rs.map((r) => `<option value="${r}" ${+v.rasi === r ? 'selected' : ''}>${RS(r)}</option>`).join('') || '<option value="">—</option>'}</select></label></div>`
      : `<div class="two"><label class="field"><span>${t('Birth date', 'பிறந்த தேதி')}</span><input id="m-${sd}-date" type="date" value="${esc(v.date || '')}"></label><label class="field"><span>${t('Time', 'நேரம்')}</span><input id="m-${sd}-time" type="time" value="${esc(v.time || '')}"></label></div>
        <label class="field"><span>${t('Birth place', 'பிறந்த இடம்')}</span><select id="m-${sd}-place">${cityOptions(v.place || S.city)}</select></label>`}
      </div>`;
  }
  function readSide(sd) {
    const v = mSide[sd]; v.name = val(`m-${sd}-name`);
    if (v.mode === 'star') { v.star = val(`m-${sd}-star`); v.rasi = val(`m-${sd}-rasi`); if (v.star === '' || v.rasi === '') return null; return { name: v.name, star: +v.star, rasi: +v.rasi }; }
    v.date = val(`m-${sd}-date`); v.time = val(`m-${sd}-time`); v.place = val(`m-${sd}-place`); if (!/^\d{4}-\d\d-\d\d$/.test(v.date)) return null;
    const { ms } = birthMs(v), sm = P.sidMoon(ms), ch = v.time ? chartOf(v) : null;
    return { name: v.name, star: Math.floor(sm / (360 / 27)), rasi: Math.floor(sm / 30), ch, noTime: !v.time };
  }
  function scrMatch() {
    const head = topBack(bi('Thirumana Porutham', 'திருமணப் பொருத்தம்'), t('10 poruthams from the birth stars', 'நட்சத்திரப்படி 10 பொருத்தம்'));
    const prem = isPrem(), left = !prem && S.matchDay === todayKey();
    const form = `<div class="sec">${sideForm('g')}<div class="ms-and"><span>${t('and', 'மற்றும்')}</span></div>${sideForm('b')}<button class="btn block ms-go" data-act="m-check">${t('Check porutham', 'பொருத்தம் பார்')}</button>
      <p class="small muted" style="text-align:center;margin-top:8px">${prem ? t('Unlimited checks with Premium', 'பிரீமியத்தில் அளவில்லாமல்') : left ? t('Today’s free check is used. Premium gives unlimited checks.', 'இன்றைய இலவச பொருத்தம் முடிந்தது.') : t('1 free check every day', 'தினமும் 1 இலவச பொருத்தம்')}</p></div>`;
    const lk = (href, en, ta, sen, sta) => `<a class="mr-lk" href="${href}"><span><b>${t(en, ta)}</b><small>${t(sen, sta)}</small></span><i aria-hidden="true">›</i></a>`;
    const links = `<div class="sec"><div class="cd mr-links">${lk('#starmatch', 'Star match table', 'நட்சத்திரப் பொருத்தம் அட்டவணை', 'Which stars match one star, best first', 'ஒரு நட்சத்திரத்துக்குப் பொருந்தும் நட்சத்திரங்கள்')}${lk('#parigaram', 'Parigaram and temples', 'பரிகாரங்களும் கோயில்களும்', 'Simple ways when a porutham does not match', 'பொருத்தம் குறைந்தால் எளிய வழிகள்')}</div></div>`;
    /* v1.17.5: once there is a result, the two long forms fold into one summary card above it (மாற்று opens them again) */
    const summary = mRes ? `<div class="sec mr-sumb"><button class="btn ghost sm" data-act="m-edit">${t('Change details', 'விவரம் மாற்று')}</button><button class="btn ghost sm" data-act="m-new">${I.plus}${t('New check', 'புதிய பொருத்தம்')}</button></div>` : '';
    return head + (mRes && !mEdit ? summary : form) + (mRes ? `<div id="m-res">${matchResult(mRes)}</div>` : '') + savedMatches() + links;
  }
  /* ---------- v1.16.3: Star match table (#starmatch) — one star against every star, the same 10-porutham engine as the
     Porutham check, so the two pages never disagree. Bride and groom are counted differently, so the side is chosen first.
     Stars across two rasis get one row per rasi (the rasi changes Rasi, Athipathi and Vasyam). Free for everyone. ---------- */
  const sm = { side: 'g', star: null, rasi: null, open: null };
  function scrStarMatch() {
    const head = topBack(bi('Star match', 'நட்சத்திரப் பொருத்தம்'), t('Matching stars for one birth star', 'ஒரு நட்சத்திரத்துக்குப் பொருந்தும் நட்சத்திரங்கள்'));
    if (sm.star == null) { const b = birthOf(S.birth); sm.star = b ? b.star : 21; sm.rasi = b ? b.rasi : AS.rasisOfStar(sm.star)[0]; }
    const me = { star: sm.star, rasi: sm.rasi }, bride = sm.side === 'g', rasis = AS.rasisOfStar(sm.star);
    const rows = []; for (let s2 = 0; s2 < 27; s2++) for (const r of AS.rasisOfStar(s2)) { const o = { star: s2, rasi: r }; rows.push({ ...o, two: AS.rasisOfStar(s2).length > 1, p: bride ? AS.porutham(me, o) : AS.porutham(o, me) }); }
    const by = (f) => rows.filter(f).sort((a, b) => b.p.total - a.p.total || a.star - b.star);
    const G = [[t('Very good match', 'மிக நல்ல பொருத்தம்'), t('7 and above', '7 மற்றும் மேல்'), by((x) => !x.p.blocked && x.p.total >= 7)],
      [t('Good match', 'நல்ல பொருத்தம்'), '5½ – 6½', by((x) => !x.p.blocked && x.p.total >= 5.5 && x.p.total < 7)],
      [t('Weak match', 'பொருத்தம் குறைவு'), t('below 5½', '5½-க்குக் கீழ்'), by((x) => !x.p.blocked && x.p.total < 5.5)],
      [t('Avoid', 'தவிர்க்கவும்'), t('Rajju or Vedhai does not match', 'ரஜ்ஜு / வேதை பொருந்தவில்லை'), by((x) => x.p.blocked)]];
    const sc = (v) => (v % 1 ? `${Math.floor(v)}½` : v), lbl = (v) => (v === 1 ? t('Uthamam', 'உத்தமம்') : v ? t('Mathimam', 'மத்திமம்') : t('No', 'இல்லை'));
    const row = (x) => { const k = `${x.star}.${x.rasi}`, open = sm.open === k, miss = x.p.list.filter((l) => l.s === 0).map((l) => t(PNAME[l.id][0], PNAME[l.id][1]));
      const tone = x.p.blocked ? 'avoid' : x.p.total >= 7 ? 'good' : x.p.total >= 5.5 ? 'fair' : 'weak';
      return `<div class="sm-r${open ? ' open' : ''}" id="sm-${x.star}-${x.rasi}"><button class="sm-h" data-act="sm-open" data-k="${k}" aria-expanded="${open}"><span class="sm-sc ${tone}"><b>${sc(x.p.total)}</b><small>/10</small></span>
        <span class="sm-n">${SN(x.star)}${x.two ? `<em> · ${RS(x.rasi)}</em>` : ''}<small>${miss.length ? `${t('Missing', 'இல்லாதவை')}: ${miss.join(', ')}` : t('All ten match', 'பத்தும் பொருந்துகிறது')}</small></span><span class="chev">${open ? '⌃' : '›'}</span></button>
        ${open ? `<div class="sm-d">${x.p.list.map((l) => `<div class="sm-pl"><span>${t(PNAME[l.id][0], PNAME[l.id][1])}${l.must ? ` <span class="must">${t('must', 'அவசியம்')}</span>` : ''}</span><span class="pill ${l.s === 1 ? 'good' : l.s ? 'mixed' : 'avoid'}">${lbl(l.s)}</span></div>`).join('')}
          <button class="btn ghost block" data-act="sm-check" data-k="${k}">${t('Full porutham check', 'முழுப் பொருத்தம் பார்')} ›</button></div>` : ''}</div>`; };
    const pick = `<div class="sec"><div class="cd sm-pick"><div class="seg3">${[['g', 'Bride’s star', 'பெண் நட்சத்திரம்'], ['b', 'Groom’s star', 'ஆண் நட்சத்திரம்']].map(([v, en, ta]) => `<button class="${sm.side === v ? 'on' : ''}" data-act="sm-side" data-v="${v}">${t(en, ta)}</button>`).join('')}</div>
      <div class="two"><label class="field"><span>${t('Star', 'நட்சத்திரம்')}</span><select id="sm-star">${N.stars.map((s2, i) => `<option value="${i}" ${sm.star === i ? 'selected' : ''}>${nm(s2)}</option>`).join('')}</select></label>
      <label class="field"><span>${t('Rasi', 'ராசி')}</span><select id="sm-rasi" ${rasis.length < 2 ? 'disabled' : ''}>${rasis.map((r) => `<option value="${r}" ${sm.rasi === r ? 'selected' : ''}>${RS(r)}</option>`).join('')}</select></label></div></div>
      <p class="sm-sum">${t(`${bride ? 'Bride' : 'Groom'} <b>${SN(sm.star)} (${RS(sm.rasi)})</b>: of the ${rows.length} star–rasi pairs, <b>${G[0][2].length} very good</b>, <b>${G[1][2].length + G[2][2].length} good or fair</b>, <b>${G[3][2].length} to avoid</b>.`,
        `${bride ? 'பெண்' : 'ஆண்'} <b>${SN(sm.star)} (${RS(sm.rasi)})</b>: ${bride ? 'ஆணின்' : 'பெண்ணின்'} ${rows.length} நட்சத்திர–ராசிகளில் <b>${G[0][2].length} மிக நல்லவை</b>, <b>${G[1][2].length + G[2][2].length} நல்லவை / சுமார்</b>, <b>${G[3][2].length} தவிர்க்கவும்</b>.`)}</p></div>`;
    return head + pick + G.filter((g) => g[2].length).map(([h, sub, L]) => `<div class="sec sm-g"><div class="sm-gh"><b>${h}</b><span class="pill neutral">${num(L.length)}</span><small>${sub}</small></div><div class="cd flush">${L.map(row).join('')}</div></div>`).join('')
      + `<div class="sec"><p class="note-src">${t('Tamil 10-porutham rules, from the star and rasi only. Chevvai dosham needs both birth charts: please confirm with your astrologer.', 'தமிழ் 10 பொருத்த முறை, நட்சத்திரம் மற்றும் ராசி மட்டும். செவ்வாய் தோஷம் போன்றவைக்கு இருவரின் ஜாதகமும் தேவை: ஜோதிடரிடம் உறுதி செய்யவும்.')}</p></div>`;
  }
  /* v1.17.2: after a check, bring the result (now below the inputs) into view */
  const mResJump = () => setTimeout(() => { const el = document.getElementById('m-res'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  function matchResult(r) {
    /* v1.17.1 redesign (Karthik, 15 Dec): no pictures on porutham. Navy result card (names, score, a 10-part bar), Rajju and
       Vedhai first as two tiles, then the other eight. Rajju exception stays a note only (score unchanged, 13 Dec). */
    const rjEx = (() => { const rj = r.p.list.find((x) => x.id === 'rajju'), at = r.p.list.find((x) => x.id === 'athipathi'); return !!(rj && at && rj.s === 0 && at.s === 1); })();
    const prem = isPrem(), P2 = r.p, lbl = (s) => (s === 1 ? t('Uthamam', 'உத்தமம்') : s === 0.5 ? t('Mathimam', 'மத்திமம்') : t('No', 'இல்லை'));
    const tn = (s) => (s === 1 ? 'good' : s ? 'mixed' : 'avoid');
    const V = { great: t('Very good match', 'மிக நல்ல பொருத்தம்'), good: t('Good match', 'நல்ல பொருத்தம்'), weak: t('Weak match', 'பொருத்தம் குறைவு'), no: t('Not recommended: Rajju or Vedhai does not match', 'பரிந்துரைக்கப்படவில்லை: ரஜ்ஜு / வேதை பொருந்தவில்லை') }[P2.verdict];
    const must = P2.list.filter((x) => x.must), rest = P2.list.filter((x) => !x.must), all = must.concat(rest);
    const cnt = [1, 0.5, 0].map((v) => all.filter((x) => x.s === v).length);
    const ok = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
    const no = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
    const tile = (x) => `<div class="cd mr-must ${tn(x.s)}"><div class="mr-mh"><b>${t(PNAME[x.id][0], PNAME[x.id][1])}</b><span class="mr-ck">${x.s ? ok : no}</span></div><small>${t(PNAME[x.id][2].replace('Most important: ', ''), PNAME[x.id][3].replace('மிக முக்கியம்: ', ''))}</small><em>${lbl(x.s)}</em>
      ${x.id === 'rajju' && rjEx ? `<small class="m-ex">${t('The two rasi lords are the same or friends. Many astrologers treat this as an exception to Rajju: please confirm with your astrologer.', 'இருவரின் ராசி அதிபதிகள் ஒன்றே அல்லது நட்பு. பல ஜோதிடர்கள் இதை ரஜ்ஜு விலக்காகக் கருதுவர்: ஜோதிடரிடம் உறுதி செய்யவும்.')}</small>` : ''}</div>`;
    const row = (x) => `<div class="mr-r"><span class="mr-n"><b>${t(PNAME[x.id][0], PNAME[x.id][1])}</b>${prem ? `<small>${t(PNAME[x.id][2], PNAME[x.id][3])}</small>` : ''}</span><span class="pill ${tn(x.s)}">${lbl(x.s)}</span></div>`;
    const cvRow = r.g.ch && r.b.ch ? (() => { const a = AS.chevvai(r.g.ch), b = AS.chevvai(r.b.ch), same = a.dosham === b.dosham;
      return `<div class="mr-r mr-cv"><span class="mr-n"><b>${t('Chevvai dosham', 'செவ்வாய் தோஷம்')}</b><small>${esc(r.g.name || t('Bride', 'மணமகள்'))}: ${a.dosham ? t('yes', 'உண்டு') : t('no', 'இல்லை')} · ${esc(r.b.name || t('Groom', 'மணமகன்'))}: ${b.dosham ? t('yes', 'உண்டு') : t('no', 'இல்லை')}</small></span><span class="pill ${same ? 'good' : 'mixed'}">${same ? t('Balanced', 'சமம்') : t('Check', 'கவனிக்கவும்')}</span></div>`; })()
      : `<div class="mr-r mr-cv"><span class="mr-n"><b>${t('Chevvai dosham', 'செவ்வாய் தோஷம்')}</b><small>${t('Needs both birth times', 'இருவரின் பிறந்த நேரமும் தேவை')}</small></span><span class="pill neutral">${t('Not checked', 'பார்க்கவில்லை')}</span></div>`;
    const who = (x, en, ta) => `<div><small>${t(en, ta)}</small><b>${esc(x.name || t(en, ta))}</b><span>${SN(x.star)} · ${RS(x.rasi)}</span></div>`;
    return `<div class="sec"><div class="mr-hero"><div class="mr-who">${who(r.g, 'Bride', 'மணமகள்')}<i></i>${who(r.b, 'Groom', 'மணமகன்')}</div><div class="rph-zari"></div>
      <div class="mr-sc"><div class="mr-num"><b>${P2.total % 1 ? P2.total.toFixed(1) : P2.total}</b><span>/ 10</span></div><div class="mr-v ${P2.verdict}">${V}</div></div>
      <div class="mr-bar" aria-hidden="true">${all.map((x) => `<i class="${tn(x.s)}"></i>`).join('')}</div>
      <div class="mr-cnt"><span class="good">${lbl(1)} ${num(cnt[0])}</span><span class="mixed">${lbl(0.5)} ${num(cnt[1])}</span><span class="avoid">${lbl(0)} ${num(cnt[2])}</span></div></div>
      <div class="mr-h">${t('The two that matter most', 'முக்கியமான இரண்டு')}</div><div class="mr-musts">${must.map(tile).join('')}</div>
      <div class="mr-h">${t('Other poruthams', 'மற்ற பொருத்தங்கள்')}</div><div class="cd mr-list">${rest.map(row).join('')}${cvRow}</div>
      <div class="mr-btns"><button class="btn block wa-btn" data-act="m-share">${WA}${t('Share result', 'முடிவைப் பகிர்')}</button></div>${prem ? '' : `<a class="small" href="#premium" style="display:block;margin-top:10px">🔒 ${t('See what each porutham means, save and share matches — Premium', 'ஒவ்வொரு பொருத்தத்தின் பொருள், சேமிப்பு, பகிர்வு — பிரீமியம்')}</a>`}
      ${r.g.noTime || r.b.noTime ? `<p class="note-src">${t('Without a birth time we use 12 noon. If the moon changed star that day, the star may differ: choose “I know the star” instead.', 'நேரம் இல்லையெனில் மதியம் 12 மணி எடுக்கிறோம். அன்று நட்சத்திரம் மாறியிருந்தால் “நட்சத்திரம் தெரியும்” தேர்ந்தெடுக்கவும்.')}</p>` : ''}</div>${pgCard(pgFailed(r))}
      <div class="sec"><p class="note-src">${t('Tamil 10-porutham rules. Families and astrologers weigh some poruthams differently: please confirm with your astrologer.', 'தமிழ் 10 பொருத்த முறை. சில பொருத்தங்களை ஜோதிடர்கள் வேறுபடுத்திப் பார்ப்பர்: ஜோதிடரிடம் உறுதி செய்யவும்.')}</p></div>`;
  }

  function savedMatches() {
    const L = S.matches || []; if (!L.length) return '';
    return `<div class="sec"><div class="sec-h"><span class="t">${bi('Saved matches', 'சேமித்தவை')}</span></div><div class="cd flush">${L.map((m, i) => `<div class="li"><button class="n" style="background:none;border:0;text-align:left;font:inherit;color:inherit;padding:0" data-act="m-open" data-i="${i}">${esc(m.g.name || t('Bride', 'பெண்'))} ♥ ${esc(m.b.name || t('Groom', 'ஆண்'))}<small>${SN(m.g.star)} · ${SN(m.b.star)}</small></button><span class="r">${m.total}/10</span><button class="small" data-act="m-del" data-i="${i}" aria-label="Remove">✕</button></div>`).join('')}</div></div>`;
  }
  function runMatch() {
    const g = readSide('g'), b = readSide('b');
    if (!g || !b) { toast(t('Fill in both: birth date, or star and rasi', 'இருவருக்கும் பிறந்த தேதி அல்லது நட்சத்திரம், ராசி சேர்க்கவும்')); return; }
    const key = `${g.star}.${g.rasi}|${b.star}.${b.rasi}`;
    if (!isPrem() && S.matchDay === todayKey() && S.matchKey !== key) { toast(t('Today’s free check is used', 'இன்றைய இலவச பொருத்தம் முடிந்தது')); go('#premium'); return; }
    if (!isPrem()) { S.matchDay = todayKey(); S.matchKey = key; }
    mRes = { g, b, p: AS.porutham(g, b) }; mEdit = false;
    if (isPrem()) { const s = { g: { name: g.name, star: g.star, rasi: g.rasi }, b: { name: b.name, star: b.star, rasi: b.rasi }, total: mRes.p.total }; S.matches = [s, ...(S.matches || []).filter((m) => `${m.g.star}.${m.g.rasi}|${m.b.star}.${m.b.rasi}` !== key)].slice(0, 12); }
    save(); render(); mResJump();
  }

  /* ---------- Parigaram (v1.16.3): remedies and temples when a porutham does not match ----------
     Content in js/parigaram.js (research: project doc "Thingal porutham parigaram research"). Calm words only; the score never changes.
     Card under the porutham result (top 3 for the poruthams that did not match) + full page #parigaram/<failed ids joined by .>/<open item>. */
  const PG = window.PARIGARAM, PG_REM = ['karadaiyan', 'varalakshmi', 'kedaragowri'];
  let pgOpen = null;
  const PG_TAG = (id) => (id === 'chevvai' ? t('Chevvai dosham', 'செவ்வாய் தோஷம்') : PNAME[id] ? t(PNAME[id][0], PNAME[id][1]) : id);
  function pgFailed(r) {
    const f = r.p.list.filter((x) => x.s === 0).map((x) => x.id);
    if (r.g.ch && r.b.ch) { const a = AS.chevvai(r.g.ch), b = AS.chevvai(r.b.ch); if (a.dosham !== b.dosham) f.push('chevvai'); }
    return f;
  }
  function pgNext(it) {
    if (!it.when) return null; const td = today();
    if (it.when.wd != null) { for (let i = 0; i < 7; i++) { const o = addDays(td.y, td.m, td.d, i); if (dowOf(o) === it.when.wd) return { ...o, n: i }; } return null; }
    for (let i = 0; i <= 400; i++) { const o = addDays(td.y, td.m, td.d, i), L = evs(o.y, o.m, o.d); if (L === null) return null; const e = L.find((v) => v.id === it.when.ev && !v.alt); if (e) return { ...o, n: i, e }; }
    return null;
  }
  function pgWhen(it) {   // v1.17.5: every row the same — the next date (big) and its weekday (small); no bell icons in the list
    const nx = pgNext(it), sh = (o) => `${o.d} ${t(MON[o.m - 1].slice(0, 3), MON_TA3[o.m - 1])}`, wd = (o) => t(WDF[dowOf(o)], WDF_TA[dowOf(o)]);
    const blk = (a2, b3) => `<span class="pg-when"><span class="pg-dt">${a2}</span>${b3 ? `<small>${b3}</small>` : ''}</span>`;
    if (it.when && it.when.wd != null) return blk(t('Every ' + WDF[it.when.wd].slice(0, 3), 'ஒவ்வொரு ' + WDF_TA[it.when.wd]), nx ? (nx.n === 0 ? t('Today', 'இன்று') : `${t('Next', 'அடுத்து')} ${sh(nx)}`) : '');
    if (!it.when) return blk(t('Any day', 'எந்த நாளும்'), '');
    if (!nx) return blk('—', '');
    return blk(nx.n === 0 ? t('Today', 'இன்று') : nx.n === 1 ? t('Tomorrow', 'நாளை') : sh(nx), nx.n > 1 ? wd(nx) : '');
  }
  function pgRemLine(it) {   // what will actually ring for this way, said plainly
    const nx = pgNext(it), rid = it.when && it.when.ev, when = { eve: t('the evening before, 7:00 PM', 'முதல் நாள் மாலை 7 மணிக்கு'), morn: t('that morning, 5:30 AM', 'அன்று அதிகாலை 5:30 மணிக்கு'), both: t('the evening before and that morning', 'முதல் நாள் மாலையிலும் அன்று காலையிலும்') }[S.remWhen || 'eve'];
    const add = `<a class="pg-rl-a" href="#rem/new/task">${t('Add to my to-do', 'செய்ய வேண்டியவையில் சேர்')} ›</a>`;
    if (it.rem && rid) { const on = !!S.rem[rid];
      return `<div class="pg-rl"><span class="pg-rl-i">${I.bell}</span><span class="pg-rl-t"><b>${t('Reminder', 'நினைவூட்டல்')}</b><small>${on ? t(`On · we remind you ${when}`, `உண்டு · ${when} நினைவூட்டும்`) : t('Off · switch on to be reminded before the day', 'இல்லை · நாளுக்கு முன் நினைவூட்ட இயக்கவும்')}</small></span><button class="sw ${on ? '' : 'off'}" data-act="rem" data-id="${rid}" role="switch" aria-checked="${on}" aria-label="${t('Reminder', 'நினைவூட்டல்')}"></button></div>`; }
    if (it.when && it.when.wd != null) return `<div class="pg-rl"><span class="pg-rl-i">${I.bell}</span><span class="pg-rl-t"><b>${t('Reminder', 'நினைவூட்டல்')}</b><small>${t(`For a reminder every ${WDF[it.when.wd]}, add it to your to-do with “every week”.`, `ஒவ்வொரு ${WDF_TA[it.when.wd]}யும் நினைவூட்ட, செய்ய வேண்டியவையில் “வாரந்தோறும்” என்று சேர்க்கவும்.`)}</small>${add}</span></div>`;
    if (nx) return `<div class="pg-rl"><span class="pg-rl-i">${I.bell}</span><span class="pg-rl-t"><b>${t('Reminder', 'நினைவூட்டல்')}</b><small>${t('This day has no reminder of its own. Add it to your to-do to be reminded.', 'இந்த நாளுக்குத் தனி நினைவூட்டல் இல்லை. நினைவூட்ட, செய்ய வேண்டியவையில் சேர்க்கவும்.')}</small>${add}</span></div>`;
    return '';
  }
  /* v1.17.1 redesign (Karthik, 15 Dec): no before / after-marriage tabs — both messages together; the Friday lamp on an olai
     strip (pg-velli: two hands lighting the lamp together); 4 ways and 2 temples first, the rest behind "more"; each opens on tap. */
  let pgAll = false, pgTAll = false, pgTOpen = null;
  const pgMsgs = () => `<div class="pg-msgs"><div><b>${t('Before marriage', 'திருமணத்துக்கு முன்')}</b><p>${t('First check the exceptions with your astrologer. Even when a porutham is low, these ways the elders recommend bring peace of mind.', 'முதலில் ஜோதிடரிடம் விலக்குகளைப் பார்க்கவும். பொருத்தம் குறைந்தாலும், பெரியோர் சொல்லும் இந்த வழிகள் மனதுக்கு நிம்மதி தரும்.')}</p></div>
    <div><b>${t('Already married', 'திருமணம் ஆனவர்கள்')}</b><p>${t('Porutham guides the choice before marriage. After marriage, your love and respect for each other is the greatest porutham.', 'பொருத்தம் திருமணத்துக்கு முன் வழிகாட்டும். திருமணம் ஆன பிறகு, உங்கள் அன்பும் மரியாதையுமே பெரிய பொருத்தம்.')}</p></div></div>`;
  const pgLamp = () => `<div class="pg-lamp"><img src="art/fest/pg-velli.webp" alt="" aria-hidden="true"><span>${t('Light the lamp together every Friday. It is the simplest, greatest parigaram.', 'ஒவ்வொரு வெள்ளியும் இருவரும் சேர்ந்து விளக்கேற்றுங்கள். இதுவே எளிய, பெரிய பரிகாரம்.')}</span></div>`;
  const pgNote = () => t('These are family traditions. Please also ask your family astrologer.', 'இவை பெரியோர் வழக்கம். உங்கள் குடும்ப ஜோதிடரிடமும் கேளுங்கள்.');
  const pgTags = (it, failed) => (it.for.length > 6 ? t('Every porutham', 'எல்லா பொருத்தமும்') : it.for.filter((f) => !failed.length || failed.includes(f)).slice(0, 3).map(PG_TAG).join(', '));
  function pgCard(failed) {   // under the porutham result: no pictures (porutham page)
    if (!failed.length || !PG) return '';
    const L = PG.pick(failed, 3), key = failed.join('.');
    return `<div class="sec"><div class="cd pgc"><small class="pgc-k">${t(`Did not match: ${failed.map(PG_TAG).join(', ')}`, `பொருந்தாதவை: ${failed.map(PG_TAG).join(', ')}`)}</small><div class="pgc-t">${t('Parigaram · what can be done?', 'பரிகாரம் · என்ன செய்யலாம்?')}</div>
      <p class="pgc-m">${t('First check the exceptions with your astrologer. These ways the elders recommend bring peace of mind.', 'முதலில் ஜோதிடரிடம் விலக்குகளைப் பார்க்கவும். பெரியோர் சொல்லும் இந்த வழிகள் மனதுக்கு நிம்மதி தரும்.')}</p>
      <div class="pgc-l">${L.map((it) => `<div class="pgc-r"><a class="pg-n" href="#parigaram/${key}/${it.id}"><b>${esc(t(it.en, it.ta))}</b><small>${esc(t(it.what[0], it.what[1]))}</small></a>${pgWhen(it)}</div>`).join('')}</div>
      <a class="btn ghost block pg-all" href="#parigaram/${key}">${t('All parigarams and temples', 'எல்லா பரிகாரங்களும் கோயில்களும்')} ›</a></div></div>`;
  }
  function scrParigaram(sel) {
    const failed = String(sel || '').split('.').filter((x) => PG.PRIORITY.includes(x)), hit = (x) => (failed.length && x.for.some((f) => failed.includes(f)) ? 1 : 0);
    const items = PG.ITEMS.map((it, i) => [it, i]).sort((a, b) => hit(b[0]) - hit(a[0]) || (a[0].id === 'velli') - (b[0].id === 'velli') || a[1] - b[1]).map((a) => a[0]);
    const temples = PG.TEMPLES.map((x, i) => [x, i]).sort((a, b) => hit(b[0]) - hit(a[0]) || a[1] - b[1]).map((a) => a[0]);
    const nI = failed.length ? Math.min(4, Math.max(3, items.filter(hit).length)) : 4;
    const showI = pgAll || items.slice(nI).some((x) => x.id === pgOpen) ? items : items.slice(0, nI);
    const showT = pgTAll || temples.slice(2).some((x) => x.id === pgTOpen) ? temples : temples.slice(0, 2);
    const head = topBack(bi('Parigaram', 'பரிகாரம்'), t('Simple remedies and temples, as the elders keep them', 'பெரியோர் சொல்லும் எளிய பரிகாரங்கள், கோயில்கள்'));
    const intro = `<div class="sec"><div class="cd pg-intro">${failed.length ? `<div class="pg-for"><span>${t('Did not match', 'பொருந்தாதவை')}</span>${failed.map((f) => `<span class="pill avoid">${esc(PG_TAG(f))}</span>`).join('')}</div>` : ''}${pgMsgs()}${pgLamp()}</div></div>`;
    const item = (it) => { const open = pgOpen === it.id;
      const hd = `<button class="pg-hd" data-act="pg-open" data-id="${it.id}" aria-expanded="${open}"><img class="pg-pic" src="art/fest/${it.pic}.webp" alt="" aria-hidden="true"><span class="pg-n"><b>${esc(t(it.en, it.ta))}</b><small>${esc(pgTags(it, failed))}</small></span></button>`;
      if (!open) return `<div class="pg-item" id="pg-${it.id}"><div class="pg-row">${hd}${pgWhen(it)}</div></div>`;
      const nx = it.id === 'karadaiyan' ? pgNext(it) : null;
      return `<div class="pg-item open" id="pg-${it.id}"><div class="pg-row">${hd}${pgWhen(it)}</div><div class="pg-body"><p class="pg-what">${esc(t(it.what[0], it.what[1]))}</p>
        ${nx && nx.e && nx.e.at ? `<p class="pg-time">${t(`This year: Maasi ends and Panguni begins on ${nx.d} ${MON[nx.m - 1].slice(0, 3)} at ${hm(nx.e.at)} (your time).`, `இந்த ஆண்டு: மாசி முடிந்து பங்குனி பிறக்கும் நேரம் ${nx.d} ${MON_TA3[nx.m - 1]}, ${hm(nx.e.at)} (உங்கள் நேரப்படி).`)}</p>` : ''}
        ${pgRemLine(it)}<div class="pg-sh">${t('How to keep it', 'செய்யும் முறை')}</div><ol class="pg-steps">${it.steps.map((s0) => `<li>${esc(t(s0[0], s0[1]))}</li>`).join('')}</ol>
        <div class="pg-story"><div class="pg-sth"><img src="art/fest/pg-story.webp" alt="" aria-hidden="true">${t('The story', 'கதை')}</div><p>${esc(t(it.story[0], it.story[1]))}</p></div>
        ${it.temples.length ? `<div class="pg-chips"><span>${t('Temples', 'கோயில்கள்')}</span>${it.temples.map((id) => { const T = PG.temple(id); return T ? `<a class="chip" href="#temples/${failed.join('.') || 'all'}/${id}">${esc(t(T.en, T.ta).split(' – ')[0].split(' (')[0].split(' ')[0])}</a>` : ''; }).join('')}</div>` : ''}
        <div class="pg-acts">${it.guide ? `<a class="btn ghost" href="#pooja/${it.guide}">${t('Pooja guide', 'பூஜை முறை')} ›</a>` : ''}<button class="btn ghost pg-close" data-act="pg-open" data-id="${it.id}">${t('Close', 'சுருக்கு')}</button></div></div></div>`; };
    const more = (act, n, en, ta) => (n > 0 ? `<button class="pg-more" data-act="${act}">${t(`${n} more ${en}`, `மேலும் ${num(n)} ${ta}`)} ›</button>` : '');
    return head + intro
      + `<div class="sec">${secH('lamp', 'Vratams and worship', 'விரதமும் வழிபாடும்')}<div class="cd pg-list">${showI.map(item).join('')}${showI.length < items.length ? more('pg-all', items.length - showI.length, 'ways', 'வழிகள்') : ''}</div></div>`
      + `<div class="sec"><a class="cd pg-tlink" href="#temples/${failed.join('.') || 'all'}"><img src="art/fest/pg-temple.webp" alt="" aria-hidden="true"><span><b>${t('Temples to visit', 'செல்ல வேண்டிய கோயில்கள்')}</b><small>${t(`${temples.length} temples${failed.length ? ', the ones for your porutham first' : ''}`, `${num(temples.length)} கோயில்கள்${failed.length ? ' · உங்களுக்கு உரியவை முதலில்' : ''}`)}</small></span><i aria-hidden="true">›</i></a></div>`
      + `<div class="sec"><p class="note-src">${pgNote()}</p></div>`;
  }

  /* v1.17.5 — செல்ல வேண்டிய கோயில்கள் on its own page (#temples/<failed ids or all>/<open temple>): name, place, porutham chips;
     opened, two clearly headed parts (தலச் சிறப்பு, வழக்கம்). Same content as before (js/parigaram.js). */
  function scrTemples(sel) {
    const failed = String(sel || '').split('.').filter((x) => PG.PRIORITY.includes(x)), hit = (x) => (failed.length && x.for.some((f) => failed.includes(f)) ? 1 : 0);
    const L = PG.TEMPLES.map((x, i) => [x, i]).sort((a, b) => hit(b[0]) - hit(a[0]) || a[1] - b[1]).map((a) => a[0]);
    const card = (T) => { const open = pgTOpen === T.id;
      return `<div class="cd tp-c ${open ? 'open' : ''}" id="pgt-${T.id}"><button class="tp-h" data-act="pg-topen" data-id="${T.id}" aria-expanded="${open}"><span class="tp-n"><b>${esc(t(T.en, T.ta))}</b><small>${I.pin || ''}${esc(t(T.place[0], T.place[1]))}</small></span><i class="tp-chev" aria-hidden="true">›</i></button>
        <div class="tp-for">${T.for.map((f) => `<span class="pill ${failed.includes(f) ? 'avoid' : 'neutral'}">${esc(PG_TAG(f))}</span>`).join('')}</div>
        ${open ? `<div class="tp-b"><div class="tp-k">${t('Why this temple', 'தலச் சிறப்பு')}</div><p>${esc(t(T.why[0], T.why[1]))}</p><div class="tp-k">${t('What people do', 'வழக்கம்')}</div><p>${esc(t(T.practice[0], T.practice[1]))}</p></div>` : ''}</div>`; };
    return topBack(bi('Temples to visit', 'செல்ல வேண்டிய கோயில்கள்'), t('For poruthams that do not match', 'பொருந்தாத பொருத்தங்களுக்கு'))
      + (failed.length ? `<div class="sec"><div class="pg-for tp-top"><span>${t('Did not match', 'பொருந்தாதவை')}</span>${failed.map((f) => `<span class="pill avoid">${esc(PG_TAG(f))}</span>`).join('')}</div></div>` : '')
      + `<div class="sec tp-list">${L.map(card).join('')}</div>`
      + `<div class="sec"><p class="note-src">${t('Visiting is a choice, not a must. Timings and fees change: please check with the temple.', 'கோயில் செல்வது விருப்பம், கட்டாயம் இல்லை. நேரம், கட்டணம் மாறலாம்: கோயிலில் கேட்டுக்கொள்ளவும்.')} ${pgNote()}</p></div>`;
  }

  /* ---------- Backup ----------
     1. Automatic: settings are mirrored to the phone's app storage, which Android backs up to the user's Google account
        and puts back when the app is installed on a new phone (same Google account).
     2. Manual: one small "Thingal-backup.thingal" file to keep in WhatsApp, Drive or email; Restore reads it back. */
  const BK_KEYS = ['vRate', 'name', 'birth', 'family', 'dates', 'matches', 'tick', 'lang', 'theme', 'wgTheme', 'myRasi', 'size', 'city', 'festRule', 'rem', 'remWhen', 'remFest', 'morning', 'mornAt', 'remDaily', 'remRahu', 'remChandra', 'gFrom', 'rems', 'water', 'wlog', 'rlog', 'notes'];
  async function backupFile() {
    const data = {}; BK_KEYS.forEach((k) => { if (S[k] !== undefined) data[k] = S[k]; });
    const json = JSON.stringify({ app: 'thingal', v: 1, at: new Date().toISOString(), data });
    const r = await Platform.shareFile(new Blob([json], { type: 'application/json' }), 'Thingal-backup.thingal', t('Thingal backup — keep this file safe. Open Thingal › Settings › Restore to bring everything back.', 'திங்கள் நகல் — இந்தக் கோப்பைப் பத்திரமாக வைத்திருங்கள். திங்கள் › அமைப்புகள் › மீட்டெடு மூலம் திரும்பப் பெறலாம்.'), 'application/json');
    if (r !== 'cancelled') { S.backupAt = Date.now(); save(); toast(t('Backup ready', 'நகல் தயார்')); render(); }
  }
  function restoreFile() {
    const inp = document.createElement('input'); inp.type = 'file';   // v1.17.2: any file — Android does not know “.thingal”, so a type filter greyed the backup out; the content check below decides
    inp.onchange = async () => { try { const f = inp.files[0]; if (!f) return; const j = JSON.parse(await f.text());
      if (!j || j.app !== 'thingal' || !j.data) throw new Error('not a backup');
      BK_KEYS.forEach((k) => { if (j.data[k] !== undefined) S[k] = j.data[k]; }); S.backupAt = Date.now(); memo.clear(); save(); planNotifications();
      toast(t('Restored. Welcome back!', 'மீட்டெடுக்கப்பட்டது. மீண்டும் வருக!')); render();
    } catch (e) { toast(t('That file is not a Thingal backup', 'இது திங்கள் நகல் கோப்பு அல்ல')); } };
    inp.click();
  }
  const backupDue = () => ((S.dates || []).length + (S.family || []).length + (S.birth ? 1 : 0)) >= 3 && (!S.backupAt || Date.now() - S.backupAt > 45 * 864e5);
  const backupNudge = () => (backupDue() ? `<div class="sec"><div class="cd bknudge"><div><b>${t('Keep your family dates safe', 'குடும்ப நாட்களைப் பத்திரப்படுத்துங்கள்')}</b><small>${t('Phone lost or changed? One backup file brings everything back.', 'போன் மாறினாலும் ஒரு நகல் கோப்பு எல்லாவற்றையும் திரும்பத் தரும்.')}</small></div><button class="btn" data-act="bk-save">${t('Back up', 'நகல் எடு')}</button></div></div>` : '');

  /* ---------- Pooja guides ---------- */
  function nextFest(ev) {
    const ids = [].concat(ev || []); if (!ids.length) return null; const td = today();
    for (const y of YEARS) { const E = NN.eventsFor(evCity(), y); if (!E) continue; const k = Object.keys(E).sort().find((kk) => E[kk].some((v) => ids.includes(v.id)) && kk >= keyOf(td.y, td.m, td.d)); if (k) { const [yy, mm, dd] = k.split('-').map(Number); return { y: yy, m: mm, d: dd, n: dayDiff(td, { y: yy, m: mm, d: dd }) }; } }
    return null;
  }
  /* The pooja timing for one date, by the guide's rule (see js/pooja.js), from that day's sunrise, sunset and moonrise
     in the user's own city. Returns { label, time, note }. */
  function poojaTime(g, o) {
    const x = day(o.y, o.m, o.d), M = 60000, lab = g.timeLabel ? t(g.timeLabel[1], g.timeLabel[0]) : t('Good time', 'நல்ல நேரம்');
    const nx = addDays(o.y, o.m, o.d, 1), x2 = day(nx.y, nx.m, nx.d);
    let time = '', note = '';
    if (g.time === 'predawn') time = rng(x.rise - 96 * M, x.rise);
    else if (g.time === 'pradosham') time = rng(x.set - 90 * M, x.set);
    else if (g.time === 'sunset') time = rng(x.set, x.set + 90 * M);
    else if (g.time === 'night') time = rng(x.set, x2.rise);
    else if (g.time === 'moonrise') time = x.raw.moonRise ? hm(x.raw.moonRise) : '';
    else if (g.time === 'morning') { time = rng(x.rise, x.rise + 5 * 60 * M); note = t(`Leave out Rahu Kalam ${rng(x.rahu[0], x.rahu[1])}`, `ராகு காலம் ${rng(x.rahu[0], x.rahu[1])} தவிர்க்கவும்`); }
    else { const n1 = mergeSlots(x.nalla)[0]; time = n1 ? rng(n1.start, n1.end) : ''; }
    if (g.id === 'ekadasi' || g.id === 'vaikunta') note = t(`Break the fast next morning after ${hm(x2.rise)}`, `மறுநாள் காலை ${hm(x2.rise)}க்குப் பின் விரதம் முடிக்கலாம் (பாரணை)`);
    return { label: lab, time, note };
  }
  /* The pooja that belongs to a day's events (for the day page and Today) */
  const poojaFor = (evs) => { for (const e of evs || []) { const g = POOJA.forEvent(e.id); if (g) return g; } return null; };

  /* ---------- v1.17 padaiyal recipes (js/recipes.js) ---------- */
  const RC = window.RECIPES;
  const rcChips = (gid) => { const L2 = RC ? RC.forGuide(gid) : []; return L2.length ? `<div class="rc-chips">${L2.map((id) => { const r = RC.get(id); return `<a href="#recipe/${id}"><img src="art/fest/${r.icon}.webp" alt="" aria-hidden="true">${t(r.en, r.ta)} ›</a>`; }).join('')}</div>` : ''; };
  /* ---------- v1.17 Margazhi verses ---------- */
  function scrMargazhi(nArg, side) {
    const MG = window.MARGAZHI; if (!MG || !MG.ready) return scrExplore();
    const td = today(), x = day(td.y, td.m, td.d), cur = x.tamilMonth[1] === 'Margazhi' ? x.tamilDay : 1, n = Math.min(30, Math.max(1, +nArg || cur)), d = MG.forDay(n);
    const sv = side === 'sv', v = sv ? d.sv.v : d.tp, nm2v = sv ? (d.sv.k === 'tv' ? t('Thiruvempavai', 'திருவெம்பாவை') : t('Thiruppalliyezhuchi', 'திருப்பள்ளியெழுச்சி')) : t('Thiruppavai', 'திருப்பாவை'), vn = sv ? d.sv.n : n;
    const who = sv ? t('Manikkavasagar', 'மாணிக்கவாசகர்') : t('Andal', 'ஆண்டாள்');
    const half = (l) => { const w = l.split(' '), h = Math.ceil(w.length / 2); return `<span class="ln">${esc(w.slice(0, h).join(' '))}</span><span class="ln half">${esc(w.slice(h).join(' '))}</span>`; };
    return topBack(bi('Margazhi', 'மார்கழி'), t(`Day ${n} of 30`, `நாள் ${num(n)} / 30`)) + `<div class="sec"><div class="seg3"><a class="${sv ? '' : 'on'}" href="#margazhi/${n}" data-replace="1">${t('Thiruppavai', 'திருப்பாவை')}</a><a class="${sv ? 'on' : ''}" href="#margazhi/${n}/sv" data-replace="1">${n <= 20 ? t('Thiruvempavai', 'திருவெம்பாவை') : t('Thiruppalliyezhuchi', 'திருப்பள்ளியெழுச்சி')}</a></div>
      <div class="hscroll mg-days">${Array.from({ length: 30 }, (_, i) => `<a class="${i + 1 === n ? 'on' : ''}" href="#margazhi/${i + 1}${sv ? '/sv' : ''}" data-replace="1">${num(i + 1)}</a>`).join('')}</div>
      <div class="mg-card mg-full"><div class="mg-verse">${v.l.map((l, i) => (i === v.l.length - 1 ? half(l).replace(/class="ln/g, 'class="end ln') : half(l))).join('')}</div><div class="mg-by">${who} · ${nm2v} ${num(vn)}</div></div></div>
      <div class="sec"><div class="cd mg-mean"><small>${t('Simple meaning', 'எளிய பொருள்')}</small><p>${esc(t(v.m[1], v.m[0]))}</p></div></div>
      <div class="sec"><div class="btns"><button class="btn ghost" data-act="mg-say" data-n="${n}" data-sv="${sv ? 1 : ''}">${I.sound || ''}${t('Listen', 'கேட்க')}</button><button class="btn wa-btn" data-act="mg-share" data-n="${n}" data-sv="${sv ? 1 : ''}">${WA}${t('Send verse', 'பாசுரம் அனுப்பு')}</button></div></div>`;
  }
  function scrRecipes() {
    const head = topBack(bi('Padaiyal recipes', 'படையல் சமையல்'), t('Simple home recipes for pooja days', 'பூஜை நாட்களுக்கான எளிய வீட்டுச் சமையல்'));
    return head + `<div class="sec"><div class="cd flush">${RC.list().map((id) => { const r = RC.get(id); return `<a class="li" href="#recipe/${id}"><span class="ico pic"><img src="art/fest/${r.icon}.webp" alt="" aria-hidden="true"></span><span class="n">${t(r.en, r.ta)}<small>${num(r.min)} ${t('min', 'நிமிடம்')} · ${t(r.makes[1], r.makes[0])}</small></span><span class="chev">›</span></a>`; }).join('')}</div>
      <p class="note-src">${t('Standard home quantities. Every family has its own way: adjust to taste.', 'வழக்கமான வீட்டு அளவுகள். ஒவ்வொரு வீட்டுக்கும் ஒரு முறை உண்டு: சுவைக்கேற்ப மாற்றிக்கொள்ளுங்கள்.')}</p></div>`;
  }
  function scrRecipe(id) {
    const r = RC && RC.get(id); if (!r) return scrRecipes();
    const own = ((S.rcx || {})[id]) || [];   // v1.17.2: no tick boxes — the list plus your own added items
    return topBack(bi(r.en, r.ta), '') + `<div class="sec"><div class="cd rc-hero"><img src="art/fest/${r.icon}.webp" alt=""><div><b>${t(r.en, r.ta)}</b><div class="rc-facts"><span class="pill neutral">${num(r.min)} ${t('min', 'நிமிடம்')}</span><span class="pill neutral">${t(r.makes[1], r.makes[0])}</span></div></div></div></div>
      <div class="sec"><div class="sec-h"><span class="t">${bi('You need', 'தேவையானவை')}</span></div><div class="cd flush">${r.ing.map((g) => `<div class="rc-ing"><span class="pl-m" aria-hidden="true">✦</span><span>${t(g[1], g[0])}</span><em>${t(g[3], g[2])}</em></div>`).join('')}${own.map((x, j) => `<div class="rc-ing own"><span class="pl-m" aria-hidden="true">✦</span><span>${esc(x)}</span><button class="ow-x" data-act="rcx-del" data-id="${id}" data-j="${j}" aria-label="${t('Remove', 'நீக்கு')}">×</button></div>`).join('')}
        <div class="li pjx-add"><input id="rcx-in" data-id="${id}" maxlength="60" placeholder="${t('Add your own item', 'உங்கள் பொருள் சேர்க்க')}" autocomplete="off"><button class="btn sm" data-act="rcx-add" data-id="${id}">+ ${t('Add', 'சேர்')}</button></div></div>
      <button class="btn block wa-btn" style="margin-top:10px" data-act="rc-send" data-id="${id}">${WA}${t('Send this recipe', 'சமையல் குறிப்பை அனுப்பு')}</button></div>
      <div class="sec"><div class="sec-h"><span class="t">${bi('Method', 'செய்முறை')}</span></div><div class="cd flush">${r.steps.map((st, i) => `<div class="rc-st"><b>${num(i + 1)}</b><span>${t(st[1], st[0])}</span></div>`).join('')}</div>
      ${r.tip ? `<div class="cd rc-tip" style="margin-top:10px">${t(r.tip[1], r.tip[0])}</div>` : ''}</div>`;
  }
  function scrPooja(id, k) {
    const g = id && POOJA.get(id);
    if (!g) {
      const L = POOJA.list.map((x) => ({ x, o: nextFest(x.ev) }));
      const card = ({ x, o }) => `<a class="pg" href="#pooja/${x.id}"><span class="pe">${poojaIcon(x, 34)}</span><b>${t(x.en, x.ta)}</b><small>${o ? `${o.d} ${S.lang === 'en' ? MON[o.m - 1].slice(0, 3) : MON_TA[o.m - 1]} · ${inDays(o.n)}` : esc(t(x.when[1], x.when[0]).split(' — ')[0])}</small></a>`;
      const fest = L.filter((v) => v.x.kind === 'fest').sort((a, b) => (a.o ? a.o.n : 999) - (b.o ? b.o.n : 999));
      const mon = L.filter((v) => v.x.kind === 'month').sort((a, b) => (a.o ? a.o.n : 999) - (b.o ? b.o.n : 999));
      return topBack(bi('Pooja guides', 'பூஜை முறைகள்'), t('Simple steps for home', 'வீட்டில் செய்ய எளிய முறை'))
        + `<div class="sec"><div class="sec-h"><span class="t">${bi('Festivals', 'பண்டிகைகள்')}</span></div><div class="pgrid">${fest.map(card).join('')}</div></div>`
        + `<div class="sec" id="pj-month" style="scroll-margin-top:12px"><div class="sec-h"><span class="t">${bi('Every month', 'மாதந்தோறும்')}</span></div><div class="pgrid">${mon.map(card).join('')}</div></div>`
        + `<p class="note-src">${t('Customs differ from family to family. Follow your elders where they differ.', 'குடும்பத்துக்குக் குடும்பம் வழக்கம் மாறும். வேறுபட்டால் உங்கள் பெரியவர்கள் சொல்வதைப் பின்பற்றுங்கள்.')}</p>`;
    }
    const o = k && /^\d{4}-\d\d-\d\d$/.test(k) ? (() => { const q = parseKey(k); return { ...q, n: dayDiff(today(), q) }; })() : nextFest(g.ev);
    const pt = o ? poojaTime(g, o) : null, tick = (S.tick[g.id] || []), own = ((S.pjx || {})[g.id] || []);
    const L = (a) => esc(t(a[1], a[0]));
    const icon = poojaIcon(g, 56);
    const hero = `<div class="sec"><div class="cd phero2"><div class="ph-top"><span class="pe big">${icon}</span><div><div class="kicker">${o ? `${fmtDate(o, true)} · ${inDays(o.n)}` : t('When', 'எப்போது')}</div><div class="ph-when">${L(g.when)}</div></div></div>
      ${pt && pt.time ? `<div class="ph-time"><span>${esc(pt.label)}</span><b>${pt.time}</b>${pt.note ? `<small>${esc(pt.note)}</small>` : ''}</div>` : ''}
      ${g.about ? `<p class="ph-about">${L(g.about)}</p>` : ''}</div></div>`;
    return topBack(bi(g.en, g.ta), esc(t(g.when[1], g.when[0]).split(' — ')[0])) + hero + `
      <div class="sec"><div class="sec-h"><span class="t">${bi('Way of worship', 'வழிபாட்டு முறை')}</span></div><ol class="psteps">${g.steps.map((st) => `<li>${L(st)}</li>`).join('')}</ol></div>
      <div class="sec"><div class="cd poff"><div class="kicker">${t('Naivedyam', 'படையல்')}</div><p>${L(g.offer)}</p>${rcChips(g.id)}${g.say ? `<div class="kicker" style="margin-top:12px">${t('To recite', 'சொல்ல')}</div><p class="psay">${L(g.say)}</p>` : ''}<div class="kicker" style="margin-top:12px">${t('Remember', 'நினைவில்')}</div><p>${L(g.tip)}</p></div></div>
      <div class="sec"><div class="sec-h"><span class="t">${bi('What you need', 'தேவையானவை')}</span></div><div class="cd flush">${g.items.map((it) => `<div class="li pli"><span class="pl-m" aria-hidden="true">✦</span><span class="n">${L(it)}</span></div>`).join('')}${own.map((x, j) => `<div class="li pli own"><span class="pl-m" aria-hidden="true">✦</span><span class="n">${esc(x)}</span><button class="ow-x" data-act="pjx-del" data-g="${g.id}" data-j="${j}" aria-label="${t('Remove', 'நீக்கு')}">×</button></div>`).join('')}
        <div class="li pjx-add"><input id="pjx-in" data-g="${g.id}" maxlength="60" placeholder="${t('Add your own (e.g. jasmine)', 'உங்கள் பொருள் சேர்க்க (எ.கா. மல்லிகைப் பூ)')}" autocomplete="off"><button class="btn sm" data-act="pjx-add" data-g="${g.id}">+ ${t('Add', 'சேர்')}</button></div></div></div><div class="sec pk-acts"><button class="btn block wa-btn" data-act="pshare" data-g="${g.id}">${WA}${t('Send the list', 'பட்டியலை அனுப்பு')}</button></div>
      <p class="note-src">${t('Customs differ from family to family. Follow your elders where they differ.', 'குடும்பத்துக்குக் குடும்பம் வழக்கம் மாறும். வேறுபட்டால் உங்கள் பெரியவர்கள் சொல்வதைப் பின்பற்றுங்கள்.')}</p>`;
  }

  /* ---------- Home-screen widget: the next 14 days are worked out here and handed to the Android widget,
     which picks today's row by itself — so it stays right at midnight even if the app is not opened. ---------- */
  /* Data for the three home-screen widgets: 14 days (each with its time slots, so the widget can tell "now" by itself),
     the next big festival, today's reminders and labels in the app's language. */
  const WD_FULL = ['ஞாயிற்றுக்கிழமை', 'திங்கட்கிழமை', 'செவ்வாய்க்கிழமை', 'புதன்கிழமை', 'வியாழக்கிழமை', 'வெள்ளிக்கிழமை', 'சனிக்கிழமை'];
  function widgetData() { const keep = S.lang; if (S.lang === 'both') S.lang = 'ta'; try { return widgetData0(); } finally { S.lang = keep; } }
  function widgetData0() {
    const td = today(), c = city(), rows = [], en = S.lang === 'en', hmS = (ms) => hm(ms).replace(/ ?[AP]M$/, '');
    for (let i = 0; i < 14; i++) {
      const o = addDays(td.y, td.m, td.d, i), x = day(o.y, o.m, o.d), ev = x.events || [];
      const E = ev.find((v) => v.cat === 'major') || ev.find((v) => v.cat === 'festival') || ev.find((v) => NN.isViratham(v)) || x.hols[0];
      const nal = mergeSlots(x.nalla)[0], wdI = dowOf(o);
      const kr = KURAL.ofDay(o.y, o.m, o.d);
      rows.push({ kural: { n: kr.n, l1: kr.l1, l2: kr.l2, ch: en ? kr.chEn : kr.chTa, mean: en ? kr.en : kr.ta }, key: keyOf(o.y, o.m, o.d), tMon: x.tamilMonth[0], tDay: String(x.tamilDay), eDay: String(o.d), eMonTa: en ? MON[o.m - 1] : MON_TA[o.m - 1], eMonEn: MON[o.m - 1].slice(0, 3).toUpperCase(),
        yr: `${x.tamilYear[0]} · ${o.y}`, sheetTop: `${en ? MON[o.m - 1] : MON_TA[o.m - 1]} ${o.y} · ${en ? x.tamilYear[1] || x.tamilYear[0] : x.tamilYear[0]}`, wd: en ? x.weekday[1] : x.weekday[0], wdFull: en ? x.weekday[1] : WD_FULL[wdI], eShort: `${o.d} ${en ? MON[o.m - 1].slice(0, 3) : MON_TA3[o.m - 1]}`,
        ev: E ? (en ? NN.clean(E.en) : E.ta) : '', evIcon: E && E.id ? Sym.icon(E.id) || '' : '', evMajor: ev.find((v) => v.cat === 'major') ? (en ? NN.clean(ev.find((v) => v.cat === 'major').en) : ev.find((v) => v.cat === 'major').ta) : '',
        thithi: `${x.thithi.waxing ? t('Waxing', 'வளர்பிறை') : t('Waning', 'தேய்பிறை')} ${nm(x.thithi.name)}`, star: nm(x.star.name), thithiTill: x.thithi.end ? tillW(c, x.thithi.end, o.y, o.m, o.d) : '', starTill: x.star.end ? tillW(c, x.star.end, o.y, o.m, o.d) : '',
        nalla: nal ? rng(nal.start, nal.end) : '—', nallaShort: nal ? `${hmS(nal.start)} – ${hmS(nal.end)}` : '—',
        rahu: rng(x.rahu[0], x.rahu[1]), rahuShort: `${hmS(x.rahu[0])} – ${hmS(x.rahu[1])}`, rahuS: Math.round(x.rahu[0]), rahuE: Math.round(x.rahu[1]), yama: rng(x.yama[0], x.yama[1]), yamaS: Math.round(x.yama[0]), yamaE: Math.round(x.yama[1]),
        rise: Math.round(x.rise), set: Math.round(x.set), riseTxt: hm(x.rise), setTxt: hm(x.set),
        // daily sheet widget: English date on top, Tamil date below, short timings when it is stretched taller
        enTop: `${MON[o.m - 1].toUpperCase()} ${o.y}`, enWd: x.weekday[1], taDate: `${en ? x.tamilMonth[1] || x.tamilMonth[0] : x.tamilMonth[0]} ${x.tamilDay}`,
        taSub: en ? (x.tamilYear[1] || x.tamilYear[0]) : `${x.weekday[0]} · ${x.tamilYear[0]}`, yamaShort: `${hmS(x.yama[0])} – ${hmS(x.yama[1])}`, kuliShort: `${hmS(x.kuligai[0])} – ${hmS(x.kuligai[1])}`, riseShort: hmS(x.rise), setShort: hmS(x.set),
        // v1.17.1 daily sheet: the day's picture + short name (same choice as the day page banner), else thithi + star at sunrise
        ...(() => { const m0 = ev.find((v) => v.cat === 'major' || v.cat === 'festival') || ev[0] || x.hols[0], k = picOf(m0), f = k ? Sym.file(k) || '' : '';
          return { pic: /^[a-z0-9-]+$/.test(f) ? f : '', picN: f && m0 ? (en ? NN.clean(m0.en || '') : m0.ta || m0.en || '') : '', thiN: nm(x.thithi.name), starN: nm(x.star.name) }; })(),
        seg: x.slots.map((z) => [Math.round(z.start), Math.round(z.end), z.tone, z.key === 'rahu' ? t('Rahu Kalam', 'ராகு காலம்') : `${nm([z.ta, z.en])} ${t('Gowri', 'கௌரி')}`, hm(z.start), hm(z.end)]) });
    }
    const nf = (() => { for (let i = 1; i < 200; i++) { const o = addDays(td.y, td.m, td.d, i), e = (day(o.y, o.m, o.d).events || []).find((v) => v.cat === 'major'); if (e) return { name: en ? NN.clean(e.en) : e.ta, key: keyOf(o.y, o.m, o.d) }; } return null; })();
    // today's and the next two days' reminders, ready to show
    const days = {}; for (let i = 0; i < 3; i++) { const o = addDays(td.y, td.m, td.d, i), k = keyOf(o.y, o.m, o.d);
      days[k] = remList(o).map((it) => ({ k: it.key, t: it.r.kind === 'pill' ? `${it.r.who && it.r.who !== 'me' ? it.r.who + ' · ' : ''}${it.r.name}` : it.r.title, w: whenTxt(it.tm),
        s: it.r.kind === 'pill' ? [it.r.food ? t(...FOOD.find((f) => f[0] === it.r.food).slice(1)) : '', typeof it.r.stock === 'number' && it.r.stock <= 5 ? t(`${it.r.stock} left`, `${it.r.stock} மீதம்`) : ''].filter(Boolean).join(' · ') : repLabel(it.r),
        m: hhmm(it.tm), kind: it.r.kind, shape: it.r.shape || '', color: it.r.color || '', done: it.done })); }
    const tk = keyOf(td.y, td.m, td.d);
    const L = { good: t('Good time now', 'இப்போது நல்ல நேரம்'), mixed: t('Average time', 'சுமாரான நேரம்'), avoid: t('Better to wait', 'தவிர்க்கவும்'), rahu: t('Rahu Kalam', 'ராகு காலம்'), yama: t('Yamagandam', 'எமகண்டம்'),
      night: t('Night', 'இரவு நேரம்'), dawn: t('Before sunrise', 'விடியல்'), until: t('till', 'வரை'), nextGood: t('Next good time', 'அடுத்த நல்ல நேரம்'), tomorrow: t('Tomorrow', 'நாளை'), today: t('Today', 'இன்று'),
      inDays: t('in %d days', '%d நாளில்'), next: t('Next', 'அடுத்து'), taken: t('Taken ✓', 'எடுத்தேன் ✓'), done: t('Done ✓', 'முடிந்தது ✓'), remTitle: t('Today’s reminders', 'இன்றைய நினைவூட்டல்கள்'),
      water: t('Water', 'தண்ணீர்'), glasses: t('glasses', 'டம்ளர்'), allDone: t('All done ✓', 'எல்லாம் முடிந்தது ✓'), goodShort: t('Good time', 'நல்ல நேரம்'), thithi: t('Thithi', 'திதி'), star: t('Star', 'நட்சத்திரம்'), mixedShort: t('Average', 'சுமார்'), goodNow: t('Good time', 'நல்ல நேரம்'), now: t('now', 'இப்போது'),
      day: t('Day', 'பகல்'), hm: t('%h h %m m', '%h மணி %m நிமி'), kural: t('Thirukkural', 'திருக்குறள்'), meaning: t('Read the meaning ›', 'பொருள் பார்க்க ›'), addRem: t('Add a reminder', 'நினைவூட்டல் சேர்க்க'), addRemSub: t('Pills · water · tasks', 'மாத்திரை · தண்ணீர் · வேலை'), rahuS: t('Rahu', 'ராகு'), kuli: t('Kuligai', 'குளிகை') };
    return { v: 2, wgTheme: S.wgTheme || 'auto', city: c.ta, rows, next: nf, L, rem: { days, water: { on: !!S.water.on, goal: S.water.goal, n: glasses(tk), dk: tk } }, updated: Date.now() };
  }
  /* taps on the reminders widget (Taken, +1) are recorded here when the app opens */
  async function takeWidgetActs() {
    if (!window.Platform || !Platform.widgetActs) return;
    const acts = await Platform.widgetActs(); if (!acts.length) return;
    acts.forEach((a) => { if (a.t === 'done' && a.k && a.d) remMark(a.d, a.k, true); else if (a.t === 'water' && a.d) addGlass(a.d, 1); else if (a.t === 'waterLess' && a.d) addGlass(a.d, -1); });
    save(); planNotifications(); render();
  }
  window.NNWidget = widgetData;   // also lets the tests check the widget rows

  /* ---------- Kural ----------
     Today's kural only: no browsing, no chapter list. Every user sees the same kural each day,
     and only kurals 1–1080 (Aram, Porul) are in the app. */
  function scrKural() {
    const td = today(), k = KURAL.ofDay(td.y, td.m, td.d);
    return topBack(bi('Thirukkural', 'திருக்குறள்'), fmtDate(td, true)) +
      `<div class="sec"><div class="cd kpage">
        <div class="kp-head"><span class="kp-no">${t('Kural', 'குறள்')} ${num(k.n)} · ${t('Chapter', 'அதிகாரம்')} ${num(k.chNo)}</span>
          <h2 class="kp-ch">${esc(k.chTa)}</h2>${S.lang !== 'ta' ? `<div class="kp-chen">${esc(k.chEn)}</div>` : ''}</div>
        ${olai(k, true)}
        ${S.lang !== 'ta' ? `<div class="kp-tr">${esc(k.tr)}</div>` : ''}
        <div class="kp-m ta"><b class="kicker">பொருள்</b><p>${esc(k.ta)}</p></div>
        <div class="kp-m"><b class="kicker">${t('Meaning', 'ஆங்கிலப் பொருள்')}</b><p>${esc(k.en)}</p></div>
        <button class="btn block wa-btn" data-act="share-kural">${WA}${t('Share this kural', 'இந்தக் குறளைப் பகிர்')}</button>
      </div>
      <p class="kp-next">✦ ${t('A new kural every morning', 'தினமும் காலையில் ஒரு புதிய குறள்')} ✦</p>
      <p class="note-src">${t('Kural text and the English meaning (19th-century prose) are public domain. The simple Tamil meaning is written by the Thingal team.', 'குறள் மூலமும் ஆங்கிலப் பொருளும் பொதுவுடைமை. எளிய தமிழ் விளக்கம் திங்கள் குழுவால் எழுதப்பட்டது.')}</p></div>`;
  }
  /* every shared picture goes the same way: draw, then straight to WhatsApp with the app link */
  async function sendPic(make, name, text) {
    toast(t('Making the picture…', 'படம் தயாராகிறது…'));
    try { const cv = await make(); cv.toBlob(async (b) => { const r = await ART.shareImage(b, name, (text ? text : '') + shareTag()); if (r === 'saved') toast(t('Picture saved', 'படம் சேமிக்கப்பட்டது')); }, 'image/png'); }
    catch (e) { toast(t('Could not make the picture', 'படம் உருவாக்க முடியவில்லை')); }
  }
  const PL = (en, ta) => (S.lang === 'en' ? en : ta);   // pictures: Tamil unless the app is in English
  function daySpec(o) {
    const c = city(), x = day(o.y, o.m, o.d), raw = P.day(c, o.y, o.m, o.d), E = (x.events || []).find((v) => v.cat === 'major') || (x.events || []).find((v) => v.cat === 'festival') || (x.events || []).find(NN.isViratham);
    const en = S.lang === 'en', nal = mergeSlots(x.nalla), wdI = dowOf(o);
    const rows1 = []; if (E) rows1.push({ l: PL('Today', 'இன்று'), v: en ? NN.clean(E.en) : E.ta, tone: 'gold' });
    rows1.push({ l: PL('Thithi', 'திதி'), v: `${en ? x.thithi.name[1] : x.thithi.name[0]}${x.thithi.end ? ' · ' + spanText(o, spanOf(o, 'thithi')) : ''}` });
    rows1.push({ l: PL('Star', 'நட்சத்திரம்'), v: `${en ? x.star.name[1] : x.star.name[0]}${raw.star && raw.star.end ? ' · ' + tillW(c, raw.star.end, o.y, o.m, o.d) : ''}` });
    rows1.push({ l: PL('Yogam', 'யோகம்'), v: en ? x.yogam[1] : x.yogam[0] });
    const rows2 = [{ l: PL('Nalla Neram', 'நல்ல நேரம்'), v: nal.length ? nal.map((z) => rng(z.start, z.end)).join(', ') : '—', tone: 'good' },
      { l: PL('Rahu Kalam', 'ராகு காலம்'), v: rng(x.rahu[0], x.rahu[1]), tone: 'bad' }, { l: PL('Yamagandam', 'எமகண்டம்'), v: rng(x.yama[0], x.yama[1]) },
      { l: PL('Kuligai', 'குளிகை'), v: rng(x.kuligai[0], x.kuligai[1]) }, { l: PL('Sun', 'சூரியன்'), v: `↑ ${hm(x.rise)}  ·  ↓ ${hm(x.set)}` }];
    return { icon: picOf(E) || Sym.iconFor(x.hols) || 'panchangam', title: `${en ? x.weekday[1] : WD_FULL[wdI]} · ${x.tamilMonth[en ? 1 : 0] || x.tamilMonth[0]} ${x.tamilDay}`,
      sub: `${o.d} ${en ? MON[o.m - 1] : MON_TA[o.m - 1]} ${o.y} · ${en ? c.en : c.ta}`, groups: [{ head: PL('Panchangam', 'பஞ்சாங்கம்'), rows: rows1 }, { head: PL('Times', 'நேரங்கள்'), rows: rows2 }] };
  }
  let mShareList = null;
  function monthSpec(y, m) {
    const en = S.lang === 'en', F = { all: ['This month', 'இந்த மாதம்'], fest: ['Festivals', 'பண்டிகைகள்'], vir: ['Virathams', 'விரதங்கள்'], hol: ['Holidays', 'விடுமுறைகள்'], vastu: ['Vastu days', 'வாஸ்து நாட்கள்'], good: ['Subha Muhurtham', 'சுப முகூர்த்தம்'] }[mFilter] || ['This month', 'இந்த மாதம்'];
    const rows = (mShareList || []).slice(0, 40).map((it) => ({ chip: true, l: `${num(it.d)} ${en ? MON[m - 1].slice(0, 3) : MON_TA3[m - 1]} · ${en ? WD3[dowOf({ y, m, d: it.d })] : WD3_TA[dowOf({ y, m, d: it.d })]}`, v: en ? it.it[1] : it.it[0] }));
    const x1 = day(y, m, 1), xl = day(y, m, new Date(y, m, 0).getDate());
    return { icon: mFilter === 'vir' ? 'lamp' : mFilter === 'good' ? 'muhurtham' : 'panchangam', title: `${en ? MON[m - 1] : MON_TA[m - 1]} ${y}`,
      sub: `${x1.tamilMonth[en ? 1 : 0]} – ${xl.tamilMonth[en ? 1 : 0]} · ${PL(F[0], F[1])}`, groups: [{ rows: rows.length ? rows : [{ v: PL('Nothing this month', 'இந்த மாதம் எதுவும் இல்லை') }] }] };
  }
  async function shareKural(n) {
    const td = today(), k = n ? KURAL.get(+n) : KURAL.ofDay(td.y, td.m, td.d);
    const cv = await ART.greetCard({ tpl: 'kolam', olai: [k.l1, k.l2], l1: '', l2: `திருக்குறள் · ${k.n}`, l3: k.chTa + ' · ' + k.chEn, l4: '', mean: k.ta, from: '' });
    cv.toBlob(async (b) => { const r = await ART.shareImage(b, `kural-${k.n}.png`, shareTag().trim()); if (r === 'saved') toast(t('Picture saved', 'படம் சேமிக்கப்பட்டது')); }, 'image/png');
  }

  /* Thirukkural on a palm leaf (olai chuvadi): always exactly two lines — 4 words, then 3 —
     each kept on one line; fitOlai() shrinks the letters if a line is too long for the screen. */
  const olai = (k, big) => `<div class="olai ${big ? 'big' : ''}"><i class="hole l"></i><i class="hole r"></i><span class="ln">${esc(k.l1)}</span><span class="ln">${esc(k.l2)}</span></div>`;
  function fitOlai() {
    document.querySelectorAll('.olai').forEach((o) => {
      const ls = o.querySelectorAll('.ln'); let fs = parseFloat(getComputedStyle(o).fontSize);
      const fits = () => [...ls].every((l) => l.scrollWidth <= l.clientWidth + 1);
      // first narrow the letters (the leaf font has a width axis), then, only if still needed, make them smaller
      for (const w of [100, 90, 80, 70, 62.5]) { if (fits()) break; o.style.fontStretch = w + '%'; }
      while (!fits() && fs > 10.5) { fs -= 0.25; o.style.fontSize = fs + 'px'; }
    });
  }

  /* ---------- Greetings ---------- */
  let gTpl = null, gSeq = 0, gFor = '';
  // card designs: [id, English, Tamil, colour-token prefix (bg1, bg2, acc)]
  const GTPL = [['royal', 'Royal', 'அரச', ['--gr-bg1', '--gr-bg2', '--gr-acc']], ['gopuram', 'Gopuram', 'கோபுரம்', ['--gg-bg1', '--gg-bg2', '--gg-acc']], ['kolam', 'Kolam', 'கோலம்', ['--gk-bg1', '--gk-bg2', '--gk-acc']], ['temple', 'Temple', 'கோயில்', ['--gt-bg1', '--gt-bg2', '--gt-acc']],
    ['lotus', 'Lotus', 'தாமரை', ['--gl-bg1', '--gl-bg2', '--gl-acc']], ['marigold', 'Marigold', 'சாமந்தி', ['--gm-bg1', '--gm-bg2', '--gm-acc']], ['peacock', 'Peacock', 'மயில்', ['--gp-bg1', '--gp-bg2', '--gp-acc']], ['thoranam', 'Thoranam', 'தோரணம்', ['--gc-bg', '--gc-bg2', '--gc-acc']],
    ['emerald', 'Crescent', 'பிறை', ['--ge-bg1', '--ge-bg2', '--ge-acc']], ['starry', 'Starry', 'நட்சத்திரம்', ['--gs-bg1', '--gs-bg2', '--gs-acc']],
    ['silk', 'Kanchi silk', 'பட்டு', ['--gsk-bg1', '--gsk-bg2', '--gsk-zari']], ['jasmine', 'Jasmine', 'மல்லிகை', ['--gj-bg1', '--gj-bg2', '--gj-acc']], ['vilakku', 'Lamp', 'குத்துவிளக்கு', ['--gv-bg1', '--gv-bg2', '--gv-acc']], ['mango', 'Mango leaf', 'மாவிலை', ['--gmg-bg1', '--gmg-bg2', '--gmg-acc']]];
  const tplVars = (k) => { const g = GTPL.find((x) => x[0] === k) || GTPL[2]; return `--b1:var(${g[3][0]});--b2:var(${g[3][1]});--ac:var(${g[3][2]})`; };
  let gRel = 'all';
  const REL = [['all', 'All', 'அனைவரும்'], ['hindu', 'Hindu', 'இந்து'], ['muslim', 'Islam', 'இஸ்லாம்'], ['christian', 'Christian', 'கிறிஸ்தவம்']];
  // Tamil homes pray to a deity for each weekday; the morning card follows it.
  const WDEITY = [['sun', 'சூரிய பகவான்', 'Surya'], ['shiva', 'சிவபெருமான்', 'Lord Shiva'], ['murugan', 'முருகப் பெருமான்', 'Lord Murugan'], ['krishna', 'கிருஷ்ண பகவான்', 'Lord Krishna'], ['diya', 'குரு பகவான்', 'Guru Bhagavan'], ['amman', 'அம்மன்', 'Amman'], ['perumal', 'பெருமாள்', 'Lord Perumal']];
  const MWISH = [['இனிய காலை வணக்கம்', 'A blessed good morning'], ['இந்த நாள் இனிய நாளாகட்டும்', 'May today be a lovely day'], ['மனம் நிறைந்த மகிழ்ச்சி பொங்கட்டும்', 'Wishing you a joyful day'], ['நல்லதே நடக்கட்டும்', 'Only good things today'], ['அன்பும் அமைதியும் நிலைக்கட்டும்', 'Love and peace to your home'], ['வெற்றிகள் உங்களைத் தேடி வரட்டும்', 'May success find you today'], ['ஆரோக்கியமும் ஆனந்தமும் பெருகட்டும்', 'Health and happiness to you']];
  /* Deity paintings: drop public-domain pictures into www/art/ with these names (see art/README.txt).
     If a file is missing, the card falls back to the gold symbol. */
  const MTPL = ['kolam', 'lotus', 'marigold', 'peacock', 'thoranam', 'temple', 'lotus'];
  const relOf = (e) => (['christmas', 'easter', 'goodfriday', 'velankanni'].includes(e.id) || /Christmas|Good Friday|Easter/.test(e.en) ? 'christian' : /Ramzan|Eid|Bakrid|Hari Raya|Milad|Prophet|Muharram|Hijri|Arafah/.test(e.en) ? 'muslim' : /Republic|Independence|National Day|^New Year/.test(e.en) ? 'national' : 'hindu');
  function greetList() {
    const td = today(), list = [{ ...td, e: { id: 'morning', ta: 'காலை வணக்கம்', en: 'Good morning' }, rel: 'morning' }, { ...td, e: { id: 'birthday', ta: 'பிறந்தநாள்', en: 'Birthday' }, rel: 'life' }, { ...td, e: { id: 'anniv', ta: 'திருமண நாள்', en: 'Wedding anniversary' }, rel: 'life' }];
    const seen = new Set(['morning', 'birthday', 'anniv']);
    for (let i = 0; i <= 365 && list.length < 40; i++) { const o = addDays(td.y, td.m, td.d, i), dd = day(o.y, o.m, o.d);
      (dd.events || []).filter((v) => v.cat === 'major' || ['christmas', 'easter', 'goodfriday'].includes(v.id)).forEach((v) => { if (!seen.has(v.id)) { seen.add(v.id); list.push({ ...o, e: v, rel: relOf(v) }); } });
      dd.hols.filter((h) => /Ramzan|Eid|Bakrid|Hari Raya|Milad|Prophet|Republic|Independence|^New Year/.test(h.en) && !h.dup).forEach((h) => { const id = 'h-' + h.en.split(' ')[0].toLowerCase(); if (!seen.has(id)) { seen.add(id); list.push({ ...o, e: { id, ta: h.ta, en: h.en, cc: h.cc }, rel: relOf(h) }); } }); }
    return list;
  }
  const autoTpl = (cur) => { const doy = ART.dayOfYear(cur.y, cur.m, cur.d); if (cur.rel === 'morning') return MTPL[doy % 7]; if (cur.rel === 'life') return cur.e.id === 'birthday' ? 'marigold' : 'lotus';
    return cur.rel === 'christian' ? 'starry' : cur.rel === 'muslim' ? 'emerald' : cur.e.id === 'pongal' || cur.e.id === 'mattu' || cur.e.id === 'kaanum' ? 'thoranam' : cur.e.id === 'deepavali' || cur.e.id === 'deepam' ? 'marigold' : ['sashti', 'skanda', 'thaipusam', 'panguniuthiram', 'vaikasivisakam'].includes(cur.e.id) ? 'peacock' : ['navaratri', 'aadipooram', 'vijaya'].includes(cur.e.id) ? 'lotus' : 'temple'; };
  const GICON = { shiva: 'sivan', murugan: 'murugan', perumal: 'namam', krishna: 'krishna', amman: 'lakshmi', vinayagar: 'vinayagar', diya: 'deepam' };
  const gIcon = (f) => (f ? `art/fest/${f}.webp` : null);
  function greetSpec(cur, msgI) {
    const td = today(), x = day(td.y, td.m, td.d), fn = NN.clean(cur.e.en), doy = ART.dayOfYear(td.y, td.m, td.d), who = (S.gFrom != null ? S.gFrom : S.name) || '';
    const tpl = gTpl || autoTpl(cur), i = msgI == null ? gSeq : msgI;
    if (cur.rel === 'morning') { const dz = WDEITY[x.wd], w = MWISH[(doy + i) % MWISH.length], n1 = mergeSlots(x.nalla)[0];
      return { tpl, sym: dz[0], icon: gIcon(GICON[dz[0]]), l1: 'காலை வணக்கம்', l2: i % 3 === 2 ? `${dz[1]} அருள் நிறையட்டும்` : w[0], l3: '', l4: `${x.tamilMonth[0]} ${x.tamilDay} · ${x.weekday[0]}${n1 ? ' · நல்ல நேரம் ' + rng(n1.start, n1.end) : ''}`, from: who ? `அன்புடன், ${who}` : '' }; }
    if (cur.rel === 'life') { const bd = cur.e.id === 'birthday', to = bd ? (S.gTo || '').trim() : [S.gA1, S.gA2].map((x) => (x || '').trim()).filter(Boolean).join(' & ');
      const B = bd ? ['நீடூழி வாழ்க, நலமுடன் வாழ்க', 'இந்த ஆண்டு மகிழ்ச்சி நிறைந்ததாகட்டும்', 'எல்லா நலமும் வளமும் பெற்று வாழ்க'] : ['இணைபிரியா அன்பு என்றும் நிலைக்கட்டும்', 'இருவரும் இனிதே வாழ்க', 'அன்பும் அருளும் என்றும் நிறையட்டும்'];
      const head = bd ? 'இனிய பிறந்தநாள் வாழ்த்துகள்' : 'இனிய திருமண நாள் வாழ்த்துகள்';
      return { tpl, sym: bd ? 'diya' : 'lotus', img: `art/fest/${bd ? 'bday' : 'anniv'}.webp`, l1: head, l2: to || B[i % 3], l3: to ? B[i % 3] : '', l4: '', big2: !!to, from: who ? `அன்புடன், ${who}` : '' }; }
    const sym = cur.rel === 'christian' ? 'cross' : cur.rel === 'muslim' ? 'crescent' : cur.rel === 'national' ? 'diya' : cur.e.id;
    const M = cur.rel === 'muslim' ? [[`${cur.e.ta} நல்வாழ்த்துகள்`, `${fn} Mubarak`], ['அமைதியும் அருளும் நிறையட்டும்', 'Peace and blessings to you'], ['இனிய பெருநாள் வாழ்த்துகள்', 'Eid Mubarak to you and family']]
      : cur.rel === 'christian' ? [[`${cur.e.ta} நல்வாழ்த்துகள்`, `${/Good Friday/.test(fn) ? 'A peaceful Good Friday' : 'Merry ' + fn}`], ['அன்பும் அமைதியும் நிறையட்டும்', 'Love, joy and peace to you'], ['இனிய நல்வாழ்த்துகள்', 'Season’s greetings']]
      : [[`${cur.e.ta} நல்வாழ்த்துகள்`, `Happy ${fn}`], ['இறையருள் நிறைந்த நன்னாள் வாழ்த்துகள்', `Wishing you a blessed ${fn}`], ['உங்கள் இல்லத்தில் மகிழ்ச்சி பொங்கட்டும்', `May joy fill your home this ${fn}`]];
    const m = M[i % 3];
    return { tpl, sym, icon: gIcon(Sym.icon(cur.e.id) || Sym.iconFor([cur.e])), l1: cur.e.ta, l2: m[0], l3: '', l4: `${cur.d} ${MON_TA[cur.m - 1]} ${cur.y} · ${WDL_TA[dowOf(cur)]}`, from: who ? `அன்புடன், ${who}` : '' };
  }
  function scrGreet(id) {
    const all = greetList(), cur0 = all.find((l) => l.e.id === id);
    const inRel = (l) => gRel === 'all' || l.rel === 'life' || l.rel === 'morning' || (gRel === 'hindu' ? !['muslim', 'christian', 'national'].includes(l.rel) : l.rel === gRel);
    const list = all.filter(inRel).sort((a, b) => (gRel !== 'all' && gRel !== 'hindu' ? (a.rel === gRel ? 0 : 1) - (b.rel === gRel ? 0 : 1) : 0)), cur = cur0 && inRel(cur0) ? cur0 : list[0];
    if (gFor !== cur.e.id) { gFor = cur.e.id; gTpl = null; gSeq = 0; }
    const auto = autoTpl(cur), sel = gTpl || auto, locked = (tp) => tp !== auto && !isPrem();
    const rel = `<div class="sec" style="margin-top:6px"><div class="gseg">${REL.map(([k, en, ta]) => `<button class="${gRel === k ? 'on' : ''}" data-act="grel" data-k="${k}">${t(en, ta)}</button>`).join('')}</div></div>`;
    // occasions as small cards in their own colours, not icons
    const occ = `<div class="sec"><div class="hscroll gocc">${list.map((l) => { const sym = l.rel === 'christian' ? 'cross' : l.rel === 'muslim' ? 'crescent' : l.e.id === 'birthday' ? 'diya' : l.e.id === 'anniv' ? 'lotus' : l.e.id === 'morning' ? 'sun' : l.e.id;
      return `<a class="goc ${l === cur ? 'on' : ''}" style="${tplVars(autoTpl(l))}" href="#greet/${l.e.id}" data-replace="1"><span class="gm">${(() => { const pf = Sym.icon(l.e.id) || Sym.iconFor([l.e]) || (l.e.id === 'birthday' ? 'bday' : l.e.id === 'anniv' ? 'anniv' : null); return pf ? fbadge(pf, 34) : ART.medallion(sym, 34); })()}</span><b>${esc(nm([l.e.ta, NN.clean(l.e.en)]).split(' · ')[0])}</b><small>${l.rel === 'life' || l.rel === 'morning' ? t('Any day', 'எந்த நாளும்') : fmtDate(l)}</small></a>`; }).join('')}</div></div>`;
    const prev = `<div class="sec"><div class="gprev${gLast ? ' ready' : ''}"><img id="g-img"${gLast ? ` src="${gLast}"` : ''} alt="${t('Greeting card preview', 'வாழ்த்து அட்டை')}"><span class="gload">${t('Preparing…', 'தயாராகிறது…')}</span></div></div>`;   // v1.17.4: the last card stays on screen while the new one is drawn (no blank "reload")
    const tpls = `<div class="sec"><div class="hscroll gdes">${GTPL.map(([k, en, ta]) => `<button class="gth ${sel === k ? 'on' : ''}" style="${tplVars(k)}" data-act="gtpl" data-k="${k}" aria-label="${t(en, ta)}"><i></i>${locked(k) ? `<span class="lk">${I.lock.replace('<svg', '<svg width="12" height="12"')}</span>` : ''}<small>${t(en, ta)}</small></button>`).join('')}</div></div>`;
    const life = cur.rel === 'life', bdy = cur.e.id === 'birthday', fam = (S.family || []).map((f) => f.name).filter(Boolean), to = (bdy ? S.gTo : S.gA1) || '', to2 = S.gA2 || '';
    const fld = (id, v, lab, ph) => `<label class="field" style="margin-top:8px"><span>${lab}</span><input id="${id}" value="${esc(v)}" placeholder="${ph}" autocomplete="off"></label>`;
    const toBox = life ? `<div class="sec"><div class="cd gpanel"><div class="gto-h">${bdy ? t('Who is it for?', 'யாருக்கு?') : t('For which couple?', 'எந்தத் தம்பதிக்கு?')}</div>${fam.length ? `<div class="chips gto-c">${fam.map((n) => `<button class="chip ${to === n || to2 === n ? 'on' : ''}" data-act="g-to" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
      ${bdy ? fld('g-to', to, fam.length ? t('Or type any name', 'அல்லது பெயரை எழுதுங்கள்') : t('Name', 'பெயர்'), t('e.g. Ragunathan', 'எ.கா. ரகுநாதன்'))
        : `<div class="gto-2">${fld('g-to', to, t('First name', 'முதல் பெயர்'), t('e.g. Ragunathan', 'எ.கா. ரகுநாதன்'))}${fld('g-to2', to2, t('Second name', 'இரண்டாம் பெயர்'), t('e.g. Meena', 'எ.கா. மீனா'))}</div>`}</div></div>` : '';
    const panel = `<div class="sec"><div class="cd gpanel"><label class="field" style="margin-top:0"><span>${t('Your name on the card', 'அட்டையில் உங்கள் பெயர்')}</span><input id="g-from" value="${esc(S.gFrom != null ? S.gFrom : S.name)}" placeholder="${t('Karthik & family', 'கார்த்திக் குடும்பத்தினர்')}"></label>
      <div class="gl">${t('Wish', 'வாழ்த்துச் செய்தி')}</div><div class="gwish">${[0, 1, 2].map((i) => `<button class="${i === gSeq ? 'on' : ''}" data-act="gmsg" data-i="${i}">${esc((() => { const g = greetSpec(cur, i); return g.big2 ? g.l3 : g.l2; })())}</button>`).join('')}</div></div></div>`;
    const cta = `<div class="sec"><button class="btn block gshare${locked(sel) ? '' : ' wa-btn'}" data-act="share-greet">${locked(sel) ? I.share + t('Unlock with Premium', 'பிரீமியத்தில் திறக்க') : WA + t('Share', 'பகிர்')}</button></div>`;
    setTimeout(drawGreet, 30);
    return topBack(bi('Greetings', 'வாழ்த்துகள்'), t('Beautiful cards for the people you love', 'அன்பானவர்களுக்கு அழகிய வாழ்த்து அட்டை')) + rel + occ + prev + toBox + tpls + panel + cta;
  }
  let gTimer = null, gLast = '', gDraw = 0;
  async function drawGreet() {
    const img = document.getElementById('g-img'); if (!img) return;
    const list = greetList(), cur = list.find((l) => l.e.id === gFor) || list[0];
    const my = ++gDraw, cv = await ART.greetCard(greetSpec(cur)); if (my !== gDraw) return;   // only the latest tap paints
    const im2 = document.getElementById('g-img'); if (!im2) return; gLast = cv.toDataURL('image/jpeg', 0.86); im2.src = gLast; im2.parentElement.classList.add('ready');
  }
  async function shareGreet() {
    const list = greetList(), cur = list.find((l) => l.e.id === gFor) || list[0];
    if (gTpl && gTpl !== autoTpl(cur) && !isPrem()) { go('#premium'); return; }
    const cv = await ART.greetCard(greetSpec(cur));
    cv.toBlob(async (b) => { const r = await ART.shareImage(b, `thingal-${cur.e.id}.png`, shareTag().trim() || t('Made with Thingal: Tamil Calendar', 'திங்கள் செயலியில் உருவாக்கப்பட்டது')); if (r === 'saved') toast(t('Picture saved', 'படம் சேமிக்கப்பட்டது')); }, 'image/png');
  }

  /* ---------- Year list (2025–2027) ---------- */
  // the festival list opens on the coming year in December (people plan the new year's festivals), else this year
  const festYear = () => { const d = today(); const y = d.m === 12 ? d.y + 1 : d.y; return inYears(y) ? y : d.y; };
  function scrYear(y) {
    y = +y || festYear(); if (!inYears(y)) y = YEARS[0]; const ev = NN.eventsFor(evCity(), y);
    const yrs = YEARS.map((v) => `<a class="chip ${v === y ? 'on' : ''}" href="#year/${v}" data-replace="1">${v}</a>`).join('');
    if (!ev) { NN.computeYearAsync(evCity(), y).then(() => { if (location.hash.startsWith('#year')) render(); }); return topBack(bi('Festivals', 'பண்டிகைகள்'), '') + `<div class="sec"><div class="chips">${yrs}</div></div><div class="sec"><div class="cd muted">${t('Working out ' + y + '…', y + ' கணக்கிடுகிறோம்…')}</div></div>`; }
    let out = '';
    for (let m = 1; m <= 12; m++) {
      const rows = []; Object.keys(ev).filter((k) => k.startsWith(`${y}-${String(m).padStart(2, '0')}`)).sort().forEach((k) => ev[k].filter((e) => e.cat === 'major' || e.cat === 'festival').forEach((e) => rows.push({ ...parseKey(k), e })));
      if (rows.length) out += `<div class="sec"><div class="sec-h"><span class="t">${S.lang === 'ta' ? MON_TA[m - 1] : MON[m - 1]}</span></div><div class="cd flush">${rows.map((r) => `<a class="li" href="#day/${keyOf(r.y, r.m, r.d)}"><span class="d"><b>${num(r.d)}</b><span>${wdS(wdOf(r))}</span></span><span class="emo">${emoOf(r.e)}</span><span class="n">${esc(nm([r.e.ta, NN.clean(r.e.en)]))}${S.lang === 'both' ? `<small>${esc(r.e.ta)}</small>` : ''}</span>${r.e.cat === 'major' ? '<span class="dotc" style="background:var(--accent-2)"></span>' : ''}</a>`).join('')}</div></div>`;
    }
    return topBack(bi('Festivals', 'பண்டிகைகள்'), `${esc(S.lang === 'ta' ? evCity().ta : evCity().en)} ${t('dates', 'தேதிகள்')}`) + `<div class="sec" style="margin-top:6px"><div class="chips" style="margin-top:0">${yrs}</div></div>` + out;
  }

  /* ---------- Holidays ---------- */
  function scrHolidays(y) {
    y = +y || 2027; const have = Object.keys(D.HOLIDAYS[y] || {}).filter((c) => !D.HOLIDAYS[y][c].observance), sel = [holView && have.includes(holView) ? holView : holCountries()[0]];
    const cc = `<div class="sec" style="margin-top:6px"><div class="hscroll">${have.map((c) => `<button class="chip ${sel.includes(c) ? 'on' : ''}" data-act="hol" data-c="${c}">${flag(c)}</button>`).join('')}</div></div>`;
    const blocks = sel.filter((c) => D.HOLIDAYS[y] && D.HOLIDAYS[y][c]).map((c) => { const L = D.HOLIDAYS[y][c]; return `<div class="sec"><div class="sec-h"><span class="t">${esc(nm(L.label))}</span></div><div class="cd flush">${L.list.map((h) => { const [m, d] = h.d.split('-').map(Number); return `<a class="li" href="#day/${keyOf(y, m, d)}"><span class="d"><b>${d}</b><span>${monS(m)}</span></span><span class="n">${esc(holName(h, c))}${h.note ? `<small style="font-family:inherit">${esc(h.note)}</small>` : ''}</span><span class="r">${wdS(wdOf({ y, m, d }))}</span></a>`; }).join('')}</div><p class="note-src">${t('Source', 'ஆதாரம்')}: ${esc(L.src)}</p></div>`; }).join('');
    return topBack(bi('Public holidays', 'அரசு விடுமுறை'), `${y} · ${t('Your calendar shows holidays where you live', 'உங்கள் இருப்பிட விடுமுறைகள் மட்டும் நாள்காட்டியில்')}`) + cc + (blocks || `<div class="sec"><div class="cd muted">${t('No list for this country yet.', 'பட்டியல் இல்லை.')}</div></div>`);
  }

  /* ---------- விரதம் (centre tab) ----------
     One silk card for the next viratham you keep, how to keep it in three short lines, the coming ones,
     which ones you keep (these drive the reminders), and a lamp for every viratham you kept this month. */
  const VIRS = {
    chathurthi: { f: 'vinayagar', c: 'ganesha', g: 'chathurthi', bl: ['May Vinayagar clear every obstacle', 'விநாயகர் அருளால் தடைகள் விலகட்டும்'],
      fast: ['Milk and fruit only, from morning to evening.', 'காலை முதல் மாலை வரை பால், பழம் மட்டும்.'],
      pray: ['Arugampul garland and kozhukattai; "Om Gam Ganapataye Namaha".', 'அருகம்புல் மாலை, கொழுக்கட்டை; "ஓம் கம் கணபதயே நமஹ".'],
      end: () => ['After the evening pooja. Tradition says do not look at the moon tonight.', 'மாலை பூஜைக்குப் பின் நிறைவு. அன்று இரவு சந்திரனைப் பார்ப்பதில்லை என்பது ஐதீகம்.'] },
    sankatahara: { f: 'sankatahara', c: 'ganesha', g: 'sankatahara', bl: ['May troubles melt and joy grow', 'சங்கடங்கள் தீர்ந்து சந்தோஷம் பெருகட்டும்'],
      fast: ['No food from morning till moonrise (or just milk and fruit).', 'காலை முதல் சந்திரன் உதிக்கும் வரை உணவு இல்லை (முடியாதோர் பால், பழம்).'],
      pray: ['Arugampul for Vinayagar in the evening; Sankatanasana Stotram.', 'மாலை விநாயகருக்கு அருகம்புல்; சங்கடநாசன கணேச ஸ்தோத்திரம்.'],
      end: (o, x, tm) => [`See the moon${tm ? ` (${tm})` : ''}, pour water to it, pray — then eat.`, `சந்திரனைக் கண்டு${tm ? ` (${tm})` : ''} நீர் வார்த்து வணங்கி, உணவு.`],
      extra: (x) => (x.wd === 2 ? ['Tuesday — Angaraka Chathurthi, extra special.', 'இன்று செவ்வாய் — அங்காரக சதுர்த்தி, மிகச் சிறப்பு.'] : null) },
    ekadasi: { f: 'namam', c: 'vishnu', g: 'ekadasi', bl: ["May Narayana's grace bring a clear mind", 'நாராயணன் அருளால் மனம் தெளிவாகட்டும்'],
      fast: ['No rice today — milk and fruit, or a full fast.', 'அன்று அரிசி உணவு இல்லை — பால், பழம், அல்லது முழு உபவாசம்.'],
      pray: ['A tulasi garland for Perumal; "Om Namo Narayanaya".', 'பெருமாளுக்குத் துளசி மாலை; "ஓம் நமோ நாராயணாய".'],
      end: (o) => { const n = addDays(o.y, o.m, o.d, 1), r = hm(day(n.y, n.m, n.d).rise); return [`Next morning (Dwadasi), after sunrise ${r} — with agathi greens and amla.`, `மறுநாள் துவாதசி காலை, உதயம் ${r}க்குப் பின் — அகத்திக்கீரை, நெல்லிக்காய் சேர்த்த உணவுடன்.`]; } },
    pradosham: { f: 'nandi', c: 'shiva', g: 'pradosham', bl: ["May Siva's grace reach you through Nandi", 'நந்தியின் வழியே சிவன் அருள் சேரட்டும்'],
      fast: ['A light meal by day; eat after the pradosham pooja.', 'பகலில் லேசான உணவு; பிரதோஷ பூஜை முடிந்ததும் உணவு.'],
      pray: (o, x) => [`In pradosha kalam ${rng(x.set - 90 * 60000, x.set + 60 * 60000)}, see Siva between Nandi's horns; offer vilvam.`, `பிரதோஷ காலம் ${rng(x.set - 90 * 60000, x.set + 60 * 60000)} — நந்தியின் இரு கொம்புகளுக்கு இடையே சிவ தரிசனம்; வில்வ அர்ச்சனை.`],
      end: () => ['Say "Om Namasivaya" and end the fast after the pooja.', '"ஓம் நமசிவாய" சொல்லி, பூஜை முடிந்ததும் நிறைவு.'],
      extra: (x) => (x.wd === 6 ? ['Saturday — Sani Pradosham, extra special.', 'இன்று சனி பிரதோஷம் — மிகச் சிறப்பு.'] : null) },
    sashti: { f: 'vel', c: 'murugan', g: 'sashti', bl: ["May Velavan's help always be with you", 'வேலவன் துணை எப்போதும் உங்களுடன்'],
      fast: ['One meal, or only milk and fruit.', 'ஒரு வேளை உணவு, அல்லது பால், பழம் மட்டும்.'],
      pray: ['Red oleander for Murugan; Kanda Sashti Kavasam.', 'முருகனுக்கு செவ்வரளி; கந்த சஷ்டி கவசம்.'],
      end: () => ['Pray in the evening; end with panchamirtham.', 'மாலை முருகனை வணங்கி, பஞ்சாமிர்தம் உண்டு நிறைவு.'] },
    karthigai: { f: 'kiruthigai', c: 'murugan', g: 'karthigai', bl: ['May Kandan, raised by the Karthigai maidens, protect you', 'கார்த்திகைப் பெண்கள் வளர்த்த கந்தன் காக்கட்டும்'],
      fast: ['One meal; no meat.', 'ஒரு வேளை உணவு; அசைவம் இல்லை.'],
      pray: ['Two agal lamps at the door in the evening; "Om Saravana Bhava".', 'மாலை வாசலில் இரண்டு அகல் விளக்கு; "ஓம் சரவண பவ".'],
      end: () => ['End the fast after lighting the lamps.', 'விளக்கேற்றிய பின் நிறைவு.'] },
    amavasai: { f: 'ama', c: 'ama', g: 'amavasai', bl: ["May the elders' blessings fill your home", 'முன்னோர் ஆசி வீட்டில் நிறையட்டும்'],
      fast: ['One meal, without onion or garlic.', 'ஒரு வேளை உணவு; வெங்காயம், பூண்டு இல்லாமல்.'],
      pray: ["A lamp before the elders' picture; sesame rice for the crows.", 'முன்னோர் படத்திற்கு விளக்கு; காகத்திற்கு எள் சாதம்.'],
      end: () => ['Eat after the tharpanam, as your family does it.', 'தர்ப்பணம் (குடும்ப வழக்கப்படி) முடிந்ததும் உணவு.'] },
    pournami: { f: 'pour', c: 'moon', g: 'pournami', bl: ['May your home glow like the full moon', 'நிலவின் ஒளிபோல் வீடு நிறையட்டும்'],
      fast: ['A light meal by day.', 'பகலில் லேசான உணவு.'],
      pray: ['A lamp for Amman at moonrise; Lalitha Sahasranamam.', 'நிலவு உதிக்கும் நேரம் அம்மனுக்கு விளக்கு; லலிதா சகஸ்ரநாமம்.'],
      end: () => ['See the moon, pray, and end with milk payasam.', 'நிலவைக் கண்டு வணங்கி, பால் பாயசத்துடன் நிறைவு.'] },
    shivaratri_m: { f: 'sivan', c: 'shiva', g: 'shivaratri_m', bl: ["May Siva's grace light up the night", 'சிவன் அருள் இரவிலும் ஒளியாகட்டும்'],
      fast: ['Only milk and fruit by day.', 'பகலில் பால், பழம் மட்டும்.'],
      pray: ['Vilvam for Siva at night; Sivapuranam.', 'இரவு சிவனுக்கு வில்வம்; சிவபுராணம்.'],
      end: () => ['After the night pooja, or next morning.', 'இரவு பூஜைக்குப் பின், அல்லது மறுநாள் காலை.'] },
  };
  const VIR_ORDER = ['chathurthi', 'sashti', 'ekadasi', 'pradosham', 'karthigai', 'pournami', 'amavasai', 'shivaratri_m', 'sankatahara'];
  const lv = (v, ...a) => (typeof v === 'function' ? v(...a) : v);
  // the virathams of the coming days (any of the nine), nearest first
  function virList(fromDays, toDays) {
    const td = today(), out = [];
    for (let i = fromDays; i <= toDays; i++) { const o = addDays(td.y, td.m, td.d, i); (evs(o.y, o.m, o.d) || []).filter((e) => VIRS[e.id]).forEach((e) => out.push({ ...o, e, n: i, k: keyOf(o.y, o.m, o.d) })); }
    return out;
  }
  let vSel = null, vShare = null, vShares = {}, vHero = null;
  const virKept = (it) => (S.vlog || {})[it.k + ':' + it.e.id];
  function scrVir(focus) {
    const all = virList(0, 40), mine = all.filter((it) => S.rem[it.e.id]);
    /* v1.17.2 — the card swipes through the rest of this month's virathams (the next 30 days near the month end). The shown one
       stays put (vHero) while you tap its reminder — it used to jump to the next viratham you keep. */
    const td0 = today(), monL = all.filter((it) => it.m === td0.m && it.y === td0.y), slides = (monL.length >= 2 ? monL : all.filter((it) => it.n <= 30)).slice(0, 12);
    const kOf = (it) => it.k + ':' + it.e.id;
    const fIt = focus && all.find((it) => it.e.id === focus);
    if (fIt && !slides.includes(fIt)) slides.unshift(fIt);
    const hero0 = (vHero && slides.find((it) => kOf(it) === vHero)) || fIt || mine.find((it) => slides.includes(it)) || slides[0] || all[0];
    if (hero0) vHero = kOf(hero0);
    let hero = ''; vShares = {};
    const card = (h) => {
      const V = VIRS[h.e.id], x = day(h.y, h.m, h.d);
      const left = h.n === 0 ? t('Today', 'இன்று') : h.n === 1 ? t('Tomorrow', 'நாளை') : t(`${h.n} days to go`, `இன்னும் ${num(h.n)} நாள்`);
      const ex = V.extra && V.extra(x);
      return `<div class="vx-slide" data-k="${kOf(h)}"><div class="vx-silk"><span class="vx-koorai" aria-hidden="true"></span><div class="vx-frame">
          <div class="vx-when">${h.n === 0 ? t('Today', 'இன்று') : h === slides[0] ? t('Next viratham', 'அடுத்த விரதம்') : t('Viratham', 'விரதம்')} · ${fmtDate(h)}</div>
          <span class="vx-god">${Sym.svg(V.f, 'fimg')}</span>
          <div class="vx-nm">${esc(nm([h.e.ta, NN.clean(h.e.en)]))}</div>
          <div class="vx-bless">${t(V.bl[0], V.bl[1])}</div>
          ${ex ? `<div class="vx-ex">${t(ex[0], ex[1])}</div>` : ''}
          <div class="vx-left">🪔 ${left}</div>
          <div class="vx-acts"><a class="btn" href="#pooja/${V.g}/${h.k}">${t('How to keep it', 'விரத முறை')}</a><button class="btn ghost vrem ${S.rem[h.e.id] ? 'on' : 'off'}" data-act="rem" data-id="${h.e.id}" data-keep="1" aria-pressed="${!!S.rem[h.e.id]}">${S.rem[h.e.id] ? I.bell : I.bellOff}<span>${t('Reminder', 'நினைவூட்டல்')}</span></button></div>
        </div><span class="vx-koorai b" aria-hidden="true"></span></div></div>`;
    };
    const dayOf = (h) => {
      const V = VIRS[h.e.id], x = day(h.y, h.m, h.d), g = POOJA.get(V.g), pt = g ? poojaTime(g, h) : null;
      const steps = [[t('Fast', 'விரதம்'), lv(V.fast, h, x)], [t('Worship', 'வழிபாடு'), lv(V.pray, h, x)], [t('Close', 'நிறைவு'), lv(V.end, h, x, pt && pt.time)]];
      vShares[kOf(h)] = { title: S.lang === 'en' ? NN.clean(h.e.en) : h.e.ta, sub: `${h.n === 0 ? PL('Today', 'இன்று') : h.n === 1 ? PL('Tomorrow', 'நாளை') : ''}${h.n <= 1 ? ' · ' : ''}${fmtDate(h)}`,
        rows: steps.map(([hh, l]) => [hh, S.lang === 'en' ? l[0] : l[1]]) };
      return `<div class="vx-day${h === hero0 ? '' : ' hide'}" data-k="${kOf(h)}"><div class="vx-olai"><span class="hole l"></span><span class="hole r"></span>${steps.map(([hh, l]) => `<div class="st"><b>${hh}</b><p>${esc(t(l[0], l[1]))}</p></div>`).join('')}
            <div class="vx-oacts"><a class="vx-obtn" href="#pooja/${V.g}/${h.k}">${t('How to keep it', 'விரத முறை')} ›</a><button class="vx-owa" data-act="vir-share" aria-label="WhatsApp">${WA}${t('Share', 'பகிர்')}</button></div></div></div>`;
    };
    if (hero0) {
      const L = slides.length ? slides : [hero0], i0 = Math.max(0, L.indexOf(hero0));
      hero = `<div class="sec vx-silk-w"><div class="vx-swipe${L.length > 1 ? ' many' : ''}" data-i="${i0}">${L.map(card).join('')}</div>
        ${L.length > 1 ? `<div class="vx-count"><span>${t('This month', 'இந்த மாதம்')}</span><b id="vx-ci">${num(i0 + 1)} / ${num(L.length)}</b><span>${t('swipe', 'நகர்த்துங்கள்')} ›</span></div>` : ''}</div>
        <div class="sec"><div class="sec-h"><span class="t">${t('On the day', 'அன்று எப்படி இருப்பது')}</span></div>${L.map(dayOf).join('')}</div>`;
      vShare = vShares[vHero];
    }
    const up = all.filter((it) => it !== hero0).slice(0, 8);
    const upH = up.length ? `<div class="sec"><div class="sec-h"><span class="t">${t('Coming up', 'வரும் விரதங்கள்')}</span><a href="#month//vir">${t('Month', 'மாதம்')} ›</a></div>
      <div class="vx-row">${up.map((it) => { const V = VIRS[it.e.id]; return `<a class="vx-c vc-${V.c}" href="#vir/${it.e.id}">${S.rem[it.e.id] ? '<span class="vx-tick">✓</span>' : ''}${Sym.svg(V.f, 'fimg')}<b>${esc(nm([it.e.ta, NN.clean(it.e.en)]))}</b><small>${fmtDate(it)}</small><small class="vx-n">${inDays(it.n)}</small></a>`; }).join('')}</div></div>` : '';
    // lamps: only this month's virathams you keep that are already over (today's counts after sunset); tap a lamp to change it
    const td = today(), done = (it) => it.n < 0 || (it.n === 0 && now() > day(it.y, it.m, it.d).set);
    const mon = virList(-(td.d - 1), 0).filter((it) => S.rem[it.e.id] && it.m === td.m && done(it));
    const yes = mon.filter((it) => virKept(it) === 1).length;
    const ask0 = mon.slice().reverse().find((it) => virKept(it) === undefined);
    const sel = mon.find((it) => it.k + ':' + it.e.id === vSel) || ask0;   // the lamp whose question is open
    const st = (it) => (virKept(it) === 1 ? 'lit' : virKept(it) === 0 ? 'no' : 'q');
    const sub = (it) => (st(it) === 'no' ? t('No', 'இல்லை') : st(it) === 'q' ? '?' : '✓');
    const lamps = mine.length || mon.length ? `<div class="sec"><div class="vx-lamps">
        <div class="vx-lt">${t('Lamps you lit this month', 'இந்த மாதம் நீங்கள் ஏற்றிய விளக்குகள்')}<small>${yes ? t(`${yes} viratham${yes > 1 ? 's' : ''} kept — wonderful`, `${num(yes)} விரதம் இருந்தீர்கள் — அருமை`) : t('One lamp for every viratham you keep', 'நீங்கள் இருந்த ஒவ்வொரு விரதத்திற்கும் ஒரு விளக்கு')}</small></div>
        ${mon.length ? `<div class="vx-lrow">${mon.map((it) => `<button class="lp ${st(it)}${sel === it ? ' sel' : ''}" data-act="vsel" data-k="${it.k}:${it.e.id}" aria-label="${esc(nm([it.e.ta, NN.clean(it.e.en)]))} ${fmtDate(it)}"><img class="fimg" src="art/fest/lamp.webp" alt="" aria-hidden="true"><span>${num(it.d)} ${monS(it.m)}</span><em>${sub(it)}</em></button>`).join('')}</div>` : `<p class="vx-lhint">${t('Your lamps will appear here after each viratham this month.', 'இந்த மாதம் ஒவ்வொரு விரதம் முடிந்ததும் விளக்கு இங்கே வரும்.')}</p>`}
        ${sel ? `<div class="vx-ask"><p>${sel.n === 0 ? t('Today', 'இன்று') : sel.n === -1 ? t('Yesterday', 'நேற்று') : fmtDate(sel)} — <b>${esc(nm([sel.e.ta, NN.clean(sel.e.en)]))}</b> ${t('— did you keep the viratham?', 'விரதம் இருந்தீர்களா?')}</p><div class="row"><button class="btn${virKept(sel) === 1 ? ' on' : ''}" data-act="vlog" data-k="${sel.k}:${sel.e.id}" data-v="1">${virKept(sel) === 1 ? '✓ ' : ''}${t('Yes, light a lamp', 'ஆம், விளக்கேற்று')}</button><button class="btn ghost${virKept(sel) === 0 ? ' on' : ''}" data-act="vlog" data-k="${sel.k}:${sel.e.id}" data-v="0">${virKept(sel) === 0 ? '✓ ' : ''}${t('No', 'இல்லை')}</button></div></div>` : mon.length ? `<p class="vx-lhint">${t('Tap any lamp to change your answer.', 'பதிலை மாற்ற எந்த விளக்கையும் தொடுங்கள்.')}</p>` : ''}
      </div></div>` : '';
    const head = `<div class="vx-top"><div class="top"><div class="grow"><h1>${bi('Viratham', 'விரதம்')}</h1><div class="sub">${esc(t(`${x0().tamilMonth[1] || x0().tamilMonth[0]} · ${city().en}`, `${x0().tamilMonth[0]} மாதம் · ${city().ta || city().en}`))}</div></div></div></div>`;
    const allG = `<div class="sec"><a class="cd vx-allg" href="#pooja/all/vir"><img src="art/fest/f-pooja.webp" alt="" aria-hidden="true"><span><b>${t('Every viratham, how to keep it', 'எல்லா விரத முறைகளும்')}</b><small>${t('Pradosham, Ekadasi, Sashti and more — step by step', 'பிரதோஷம், ஏகாதசி, சஷ்டி மற்றும் பல — படிப்படியாக')}</small></span><i aria-hidden="true">›</i></a></div>`;
    return head + hero + upH + allG + lamps + `<p class="note-src">${t('Customs differ from family to family. Follow your elders where they differ.', 'குடும்பத்துக்குக் குடும்பம் வழக்கம் மாறும். வேறுபட்டால் உங்கள் பெரியவர்கள் சொல்வதைப் பின்பற்றுங்கள்.')}</p>`;
  }
  const VIR_NAME = { chathurthi: ['Chathurthi', 'சதுர்த்தி'], sashti: ['Sashti', 'சஷ்டி'], ekadasi: ['Ekadasi', 'ஏகாதசி'], pradosham: ['Pradosham', 'பிரதோஷம்'], karthigai: ['Karthigai', 'கிருத்திகை'], pournami: ['Pournami', 'பௌர்ணமி'], amavasai: ['Amavasai', 'அமாவாசை'], shivaratri_m: ['Masa Shivaratri', 'மாத சிவராத்திரி'], sankatahara: ['Sankatahara Chathurthi', 'சங்கடஹர சதுர்த்தி'] };
  const x0 = () => { const d = today(); return day(d.y, d.m, d.d); };

  /* ---------- Reminders (notifications) ---------- */
  const VR = [['chathurthi', 'Chathurthi', 'சதுர்த்தி'], ['ekadasi', 'Ekadasi', 'ஏகாதசி'], ['pradosham', 'Pradosham', 'பிரதோஷம்'], ['sashti', 'Sashti', 'சஷ்டி'], ['sankatahara', 'Sankatahara Chathurthi', 'சங்கடஹர சதுர்த்தி'], ['amavasai', 'Amavasai', 'அமாவாசை'], ['pournami', 'Pournami', 'பௌர்ணமி'], ['karthigai', 'Karthigai', 'கிருத்திகை'], ['shivaratri_m', 'Masa Shivaratri', 'மாத சிவராத்திரி']];
  function scrAlerts() {
    const td = today();
    S.seen = Date.now(); save();
    const when = (it) => (S.remWhen === 'morn' ? `${fmtDate(it)} · 5:30 AM` : it.n === 0 ? t('Sent last evening, 7:00 PM', 'நேற்று மாலை 7 மணி') : `${fmtDate(addDays(it.y, it.m, it.d, -1))} · 7:00 PM`);
    const tg = (key, on, en, ta, sub) => `<div class="set"><span class="n">${t(en, ta)}${S.lang === 'both' ? `<small class="ta">${ta}</small>` : sub ? `<small>${sub}</small>` : ''}</span><button class="sw ${on ? '' : 'off'}" data-act="tg" data-k="${key}" role="switch" aria-checked="${!!on}" aria-label="${t(en, ta)}"></button></div>`;
    /* v1.17.4 — ONE page for everything that rings (bell on Today, Settings › நினைவூட்டல்கள், #rem): my reminders (3 named pages),
       viratham reminders (the switches that were "என் விரதங்கள்" on the viratham page), daily notifications. No preview list. */
    const k = keyOf(td.y, td.m, td.d), L = remList(td), w = S.water, n = glasses(k);
    const pills = (S.rems || []).filter((r) => r.kind === 'pill'), tasks = (S.rems || []).filter((r) => r.kind === 'task');
    const pT = L.filter((x) => x.r.kind === 'pill'), tT = L.filter((x) => x.r.kind === 'task');
    const tile = (href, art, en, ta, sub, on) => `<a class="rh-tile ${on ? 'on' : ''}" href="${href}"><span class="rh-art">${art}</span><b>${t(en, ta)}</b><small>${sub}</small></a>`;
    const tiles = `<div class="sec"><div class="sec-h"><span class="t">${bi('My reminders', 'என் நினைவூட்டல்கள்')}</span></div><div class="rh-tiles">
      ${tile('#rem/pill', `<span class="rm-ic pill">${pillArt(pills[0] && pills[0].color && pills[0].color !== 'white' ? pills[0] : { shape: 'capsule', color: 'red' })}</span>`, 'Pills', 'மாத்திரை', pills.length ? (pT.length ? t(`${pT.filter((x) => x.done).length} of ${pT.length} today`, `இன்று ${num(pT.filter((x) => x.done).length)} / ${num(pT.length)}`) : t(`${pills.length} set`, `${num(pills.length)} உள்ளது`)) : t('Add', 'சேர்க்க'), pills.length)}
      ${tile('#rem/water', sombu(n, w.goal, 40), 'Water', 'தண்ணீர்', w.on ? t(`${n} of ${w.goal} glasses`, `${num(n)} / ${num(w.goal)} டம்ளர்`) : t('Off', 'அணைப்பு'), w.on)}
      ${tile('#rem/task', `<span class="rm-ic task">${I.check}</span>`, 'To-do', 'செய்ய வேண்டியவை', tasks.length ? (tT.length ? t(`${tT.length} today`, `இன்று ${num(tT.length)}`) : t(`${tasks.length} set`, `${num(tasks.length)} உள்ளது`)) : t('Add', 'சேர்க்க'), tasks.length)}</div></div>`;
    const todayL = L.length ? `<div class="sec"><div class="sec-h"><span class="t">${bi('Today', 'இன்று')}</span><span class="small">${num(L.filter((x) => x.done).length)}/${num(L.length)}</span></div><div class="cd rmc">${L.map((it) => remRow(it, k)).join('')}</div></div>` : '';
    const nextOf = (id) => { for (let i = 0; i <= 45; i++) { const o = addDays(td.y, td.m, td.d, i); if ((evs(o.y, o.m, o.d) || []).some((e) => e.id === id && !e.alt)) return o; } return null; };
    const virs = `<div class="sec"><div class="sec-h"><span class="t">${bi('Viratham reminders', 'விரத நினைவூட்டல்')}</span></div>
      <div class="rh-wq">${t('When should we remind you?', 'எப்போது நினைவூட்ட வேண்டும்?')}</div>
      <div class="rh-when" role="radiogroup">${[['eve', 'Evening before', 'முதல் நாள் மாலை', 'The evening before, at 7:00 PM', 'விரதத்துக்கு முந்தைய நாள் மாலை 7 மணிக்கு'], ['morn', 'That morning', 'அன்று காலை', 'On the day, at 5:30 AM', 'விரத நாள் அதிகாலை 5:30 மணிக்கு'], ['both', 'Both', 'இரண்டும்', 'The evening before and that morning', 'முதல் நாள் மாலையிலும், அன்று காலையிலும்']].map(([id, en, ta, sen, sta]) => { const on = S.remWhen === id;
        return `<button class="rh-opt ${on ? 'on' : ''}" data-act="set" data-k="remWhen" data-v="${id}" role="radio" aria-checked="${on}"><span class="rh-rd" aria-hidden="true">${on ? I.check : ''}</span><span class="rh-ot"><b>${t(en, ta)}${S.lang === 'both' ? `<em>${ta}</em>` : ''}</b><small>${t(sen, sta)}</small></span></button>`; }).join('')}</div>
      <div class="cd flush rh-virs">${VIR_ORDER.map((id) => { const o = nextOf(id), on = !!S.rem[id];
        return `<div class="set rh-vir"><span class="rh-vp">${Sym.svg(VIRS[id].f, 'fimg')}</span><span class="n">${t(VIR_NAME[id][0], VIR_NAME[id][1])}${o ? `<small>${t('Next', 'அடுத்து')} ${fmtDate(o)}</small>` : ''}</span><button class="sw ${on ? '' : 'off'}" data-act="rem" data-id="${id}" role="switch" aria-checked="${on}" aria-label="${t(VIR_NAME[id][0], VIR_NAME[id][1])}"></button></div>`; }).join('')}</div></div>`;
    const at = S.mornAt || '06:00', lbl = { '05:30': '5:30 AM', '06:00': '6:00 AM', '06:30': '6:30 AM', '07:00': '7:00 AM' };
    const daily = `<div class="sec"><div class="sec-h"><span class="t">${bi('Daily notifications', 'தினசரி அறிவிப்புகள்')}</span></div><div class="cd flush">
        ${tg('morning', S.morning, 'Morning panchangam card', 'காலை பஞ்சாங்க அட்டை', S.morning ? lbl[at] : '').replace('<div class="set">', S.morning ? '<div class="set nb">' : '<div class="set">')}
        ${S.morning ? `<div class="rh-times">${Object.keys(lbl).map((v2) => `<button class="chip ${at === v2 ? 'on' : ''}" data-act="set" data-k="mornAt" data-v="${v2}">${lbl[v2]}</button>`).join('')}</div>` : ''}
        ${tg('kuralOn', S.kuralOn !== false, 'Daily Thirukkural · 7:30 AM', 'தினம் ஒரு குறள் · காலை 7:30')}
        ${tg('remFest', S.remFest, 'Big festivals, 3 days before', 'பெரிய பண்டிகை, 3 நாள் முன்')}
        ${tg('remChandra', S.remChandra, 'My Chandrashtamam', 'எனது சந்திராஷ்டமம்', birthOf(S.birth) ? '' : t('Add birth details first', 'முதலில் பிறப்பு விவரம்'))}
        ${tg('remRahu', S.remRahu, '10 minutes before Rahu Kalam', 'ராகு காலத்துக்கு 10 நிமிடம் முன்')}</div></div>`;
    const exact = window.Platform && Platform.isNative && remExactOk === false ? `<div class="sec"><button class="cd rm-exact" data-act="rm-exact">${I.bell}<span><b>${t('Get reminders on the dot', 'சரியான நிமிடத்தில் நினைவூட்ட')}</b><small>${t('Allow “Alarms & reminders” for Thingal once.', 'Thingal-க்கு “Alarms & reminders” அனுமதி ஒருமுறை தாருங்கள்.')}</small></span></button></div>` : '';
    return topBack(bi('Reminders', 'நினைவூட்டல்கள்'), t('Work offline, even without internet', 'இணையம் இல்லாமலும் வரும்')) + (onWeb() ? remWebNote() : '') + exact
      + tiles + todayL + virs + daily
      + `<p class="note-src">${t('Times follow your city, so reminders stay right when you travel or the clocks change. Reminders stay on this phone.', 'உங்கள் நகர நேரப்படி; பயணத்திலும் சரியாக இருக்கும். நினைவூட்டல்கள் இந்தப் போனில் மட்டும்.')}</p>`;
  }
  /* The morning push notification. Text is kept to what Android/iOS show without cutting:
     title ≤ 40 characters, 4 short lines in the expanded view, the kural last. */
  function morningText(o) {
    const td = o || today(), x = day(td.y, td.m, td.d), k = KURAL.ofDay(td.y, td.m, td.d), n1 = mergeSlots(x.nalla)[0], ev = (x.events || [])[0] || null, tn = (en, ta) => (S.lang === 'en' ? en : ta);
    return { title: `${x.tamilMonth[0]} ${x.tamilDay} · ${x.weekday[0]}`, sub: tn('Good morning! 🙏', 'காலை வணக்கம்! 🙏'),
      rows: [['✨', tn('Nalla Neram', 'நல்ல நேரம்'), n1 ? rng(n1.start, n1.end) : '—'], ['🚫', tn('Rahu Kalam', 'ராகு காலம்'), rng(x.rahu[0], x.rahu[1])], ...(ev ? [['🪔', tn('Today', 'இன்று'), S.lang === 'en' ? NN.clean(ev.en) : ev.ta]] : [['🌙', tn('Thithi', 'திதி'), nm(x.thithi.name)]])],
      kural: `${k.l1} ${k.l2}` };
  }
  /* The Royal navy morning card (native Android layout). The app works out every line; Java only draws them.
     The event line says when it starts and ends: "இன்று 5:04 AM முதல் நாளை 6:48 AM வரை". */
  const TH_EV = ['amavasai', 'pournami', 'ekadasi', 'sashti', 'chathurthi', 'sankatahara', 'pradosham', 'shivaratri_m', 'shivaratri'], ST_EV = ['karthigai', 'thiruvonam'];
  const MON3 = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function spanOf(o, kind) {
    const x = day(o.y, o.m, o.d).raw[kind], pv = addDays(o.y, o.m, o.d, -1), px = day(pv.y, pv.m, pv.d).raw[kind];
    if (x.start) return { start: x.start, end: x.end };
    const start = px.idx === x.idx ? (() => { const p2 = addDays(pv.y, pv.m, pv.d, -1), pp = day(p2.y, p2.m, p2.d).raw[kind]; return pp.next === x.idx ? pp.end : null; })() : px.next === x.idx ? px.end : null;
    return { start, end: x.end };
  }
  function spanText(o, sp) {
    const c = city(), en = S.lang === 'en', wd = (ms) => { const q = P.tzParts(c.tz, ms), k = keyOf(q.y, q.m, q.d), rel = [-1, 0, 1].find((n) => { const a = addDays(o.y, o.m, o.d, n); return keyOf(a.y, a.m, a.d) === k; });
      return rel === undefined ? fmtDate(q, true) : en ? ['yesterday', 'today', 'tomorrow'][rel + 1] : ['நேற்று', 'இன்று', 'நாளை'][rel + 1]; };
    if (!sp.end) return '';
    const same = (ms) => { const q = P.tzParts(c.tz, ms); return keyOf(q.y, q.m, q.d) === keyOf(o.y, o.m, o.d); };
    if (sp.start && same(sp.start) && same(sp.end)) return en ? `From ${hm(sp.start)} to ${hm(sp.end)}` : `${hm(sp.start)} முதல் ${hm(sp.end)} வரை`;
    if (!sp.start) return en ? `Until ${wd(sp.end)} ${hm(sp.end)}` : `${wd(sp.end)} ${hm(sp.end)} வரை`;
    return en ? `From ${wd(sp.start)} ${hm(sp.start)} to ${wd(sp.end)} ${hm(sp.end)}` : `${wd(sp.start)} ${hm(sp.start)} முதல் ${wd(sp.end)} ${hm(sp.end)} வரை`;
  }
  /* v1.14 morning card: the same dark card as every alert, with the four times in a grid */
  function morningNotif(o) {
    const x = day(o.y, o.m, o.d), tn = (en, ta) => (S.lang === 'en' ? en : ta), L = S.lang === 'en' ? 1 : 0, n1 = mergeSlots(x.nalla)[0];
    const ev = (x.events || []).find((v) => v.cat === 'major') || (x.events || []).find((v) => v.cat === 'festival') || (x.events || []).find(NN.isViratham);
    const thName = `${x.thithi.waxing ? tn('Valarpirai', 'வளர்பிறை') : tn('Theipirai', 'தேய்பிறை')} ${x.thithi.name[L]}`;
    const title = `${L ? x.weekday[1] : WD_FULL[dowOf(o)]} · ${x.tamilMonth[L] || x.tamilMonth[0]} ${x.tamilDay}`;
    const line = `${tn('Nalla Neram', 'நல்ல நேரம்')} ${n1 ? hm(n1.start) : '—'} · ${tn('Rahu', 'ராகு')} ${hm(x.rahu[0])}`;
    return { kind: 'card', icon: picOf(ev) || Sym.iconFor(x.hols) || 'logo', title, line, tag: tn('Today', 'இன்று'), body: line,
      send: tn('Send to family', 'குடும்பத்துக்கு அனுப்பு'), sendRoute: `#day/${keyOf(o.y, o.m, o.d)}/send`,   // v1.17: one button opens the day's picture in WhatsApp
      grid: [[tn('Nalla Neram', 'நல்ல நேரம்'), n1 ? rng(n1.start, n1.end) : '—', 'good'], [tn('Rahu Kalam', 'ராகு காலம்'), rng(x.rahu[0], x.rahu[1]), 'bad'], [tn('Yamagandam', 'எமகண்டம்'), rng(x.yama[0], x.yama[1]), ''], [tn('Kuligai', 'குளிகை'), rng(x.kuligai[0], x.kuligai[1]), '']],
      foot: `${ev ? (L ? NN.clean(ev.en) : ev.ta) + ' · ' : ''}${thName} · ${x.star.name[L]}` };
  }
  /* the three viratham lines (fast · worship · close) for a notification card; empty if that viratham has no guide */
  function virRows(v, o, x) {
    try { const V = VIRS[v.id]; if (!V) return [];
      const it = { e: v, y: o.y, m: o.m, d: o.d, k: keyOf(o.y, o.m, o.d), n: 0 }, pick = (z) => { const l = lv(z, it, x); return Array.isArray(l) ? (S.lang === 'en' ? l[0] : l[1]) : String(l || ''); };
      return [[t('Fast', 'விரதம்'), pick(V.fast)], [t('Worship', 'வழிபாடு'), pick(V.pray)], [t('Close', 'நிறைவு'), pick(V.end)]].filter((r) => r[1]);
    } catch (e) { return []; }
  }
  function morningCardData(o) {
    const td = o || today(), x = day(td.y, td.m, td.d), tn = (en, ta) => (S.lang === 'en' ? en : ta), n1 = mergeSlots(x.nalla)[0];
    const ev = (x.events || []).find((v) => TH_EV.includes(v.id) || ST_EV.includes(v.id) || v.cat === 'major') || (x.events || [])[0] || null;
    const L = S.lang === 'en' ? 1 : 0, thName = `${x.thithi.waxing ? tn('Valarpirai', 'வளர்பிறை') : tn('Theipirai', 'தேய்பிறை')} ${x.thithi.name[L]}`;
    const evName = ev ? (S.lang === 'en' ? NN.clean(ev.en) : ev.ta) : thName;
    const evTime = ev && ST_EV.includes(ev.id) ? spanText(td, spanOf(td, 'star')) : !ev || TH_EV.includes(ev.id) ? spanText(td, spanOf(td, 'thithi')) : `${thName} · ${spanText(td, { end: x.raw.thithi.end })}`;
    const dot = ev && ['amavasai', 'aadiamavasai', 'thaiamavasai', 'mahalaya'].includes(ev.id) ? 'ama' : ev && ['pournami', 'chithrapournami'].includes(ev.id) ? 'pour' : 'gold';
    const hol = x.hols.find((h) => !h.note);
    return { d: String(td.d), mon: MON3[td.m - 1], tamil: `${x.tamilMonth[L]} ${x.tamilDay} · ${x.weekday[L]}`, year: L ? `${x.tamilYear[1]} year` : `${x.tamilYear[0]} வருடம்`,
      ev: evName, evTime, dot, hol: hol ? (L ? hol.en : holName(hol, hol.cc)) : '',
      gl: tn('Nalla Neram', 'நல்ல நேரம்'), gv: n1 ? rng(n1.start, n1.end) : '—', rl: tn('Rahu Kalam', 'ராகு காலம்'), rv: rng(x.rahu[0], x.rahu[1]),
      title: `${evName} · ${x.tamilMonth[S.lang === 'en' ? 1 : 0]} ${x.tamilDay}`, body: `${tn('Nalla Neram', 'நல்ல நேரம்')} ${n1 ? rng(n1.start, n1.end) : '—'} · ${tn('Rahu', 'ராகு')} ${rng(x.rahu[0], x.rahu[1])}` };
  }
  function morningCard() {
    const at = S.mornAt || '06:00', lbl = { '05:30': '5:30 AM', '06:00': '6:00 AM', '06:30': '6:30 AM', '07:00': '7:00 AM' }, c = morningCardData();
    const icon = `<span class="nf-ic"><svg viewBox="0 0 64 64"><rect width="64" height="64" rx="18" style="fill:var(--logo-bg)"/><path d="M16 42a16 16 0 0 1 32 0z" style="fill:var(--logo-sun)"/><path d="M8 42h48" style="stroke:var(--logo-arc)" stroke-width="5" stroke-linecap="round"/></svg></span>`;
    return `<div class="sec"><div class="sec-h"><span class="t">${bi('Every morning', 'தினமும் காலை')}</span><button class="sw ${S.morning ? '' : 'off'}" data-act="tg" data-k="morning" role="switch" aria-checked="${S.morning}" aria-label="Morning message"></button></div>
      <div class="phone-sh ${S.morning ? '' : 'off'}">
        <div class="nf-label">${t('Lock screen', 'பூட்டுத் திரை')}</div>
        <div class="nf small1">${icon}<div class="nf-col"><div class="nf-app">Thingal <span>· ${lbl[at]}</span></div><div class="rc rc-s"><div class="rc-sr"><b class="rc-d">${num(+c.d)}</b><div><div class="rc-t">${esc(c.ev)} · ${esc(c.tamil.split(' · ')[0])}</div><div class="rc-u">${esc(c.gl)} ${c.gv}</div></div></div><div class="rc-zari thin"></div></div></div></div>
        <div class="nf-label">${t('When opened', 'திறந்தால்')}</div>
        <div class="nf">${icon}<div class="nf-col"><div class="nf-app">Thingal <span>· ${lbl[at]}</span></div>
          <div class="rc"><div class="rc-body"><div class="rc-dc"><b class="rc-d">${num(+c.d)}</b><span>${c.mon}</span></div><div class="rc-main"><div class="rc-tm">${esc(c.tamil)}</div><div class="rc-yr">${esc(c.year)}</div>
            <div class="rc-ev">${esc(c.ev)}${c.evTime ? `<small>${esc(c.evTime)}</small>` : ''}${c.hol ? `<small class="rc-h">${esc(c.hol)}</small>` : ''}</div></div></div>
            <div class="rc-tt"><div>${esc(c.gl)}<b class="g">${c.gv}</b></div><div>${esc(c.rl)}<b class="r">${c.rv}</b></div></div><div class="rc-zari"></div></div></div></div></div>
      <div class="hscroll" style="margin-top:12px">${Object.keys(lbl).map((v2) => `<button class="chip ${at === v2 ? 'on' : ''}" data-act="set" data-k="mornAt" data-v="${v2}">${lbl[v2]}</button>`).join('')}</div>
      <p class="note-src">${t('On by default for everyone. Uses your city’s times, so it stays right wherever you live.', 'அனைவருக்கும் இயல்பாக இயக்கத்தில். உங்கள் ஊர் நேரப்படி.')}</p></div>`;
  }

  /* ---------- Settings ---------- */
  function scrSettings() {
    const c = city(), b = birthOf(S.birth), ch = chartOf(S.birth);
    // small helpers: a tinted icon tile per section, rows, switches and segmented choices
    const ico = (ic, tone) => `<span class="sx-ic ${tone}">${ic}</span>`;
    const link = (h, ic, tone, en, ta, v, sub) => `<a class="sx-r" href="${h}">${ico(ic, tone)}<span class="sx-n">${t(en, ta)}${sub ? `<small>${sub}</small>` : ''}</span>${v ? `<span class="sx-v">${v}</span>` : ''}<span class="sx-go">${I.right}</span></a>`;
    const tg = (k, ic, tone, en, ta, sub) => `<div class="sx-r">${ico(ic, tone)}<span class="sx-n">${t(en, ta)}${sub ? `<small>${sub}</small>` : ''}</span><button class="sw ${S[k] ? '' : 'off'}" data-act="tg" data-k="${k}" role="switch" aria-checked="${!!S[k]}"></button></div>`;
    const seg = (k, opts) => `<div class="seg3">${opts.map(([v, en, ta]) => `<button class="${S[k] === v ? 'on' : ''}" data-act="set" data-k="${k}" data-v="${v}">${t(en, ta)}</button>`).join('')}</div>`;
    const theme = [['system', I.today, 'Auto', 'தானாக', 'Follows the phone', 'போனைப் போல'], ['light', I.today, 'Light', 'பகல்', 'Cream and navy', 'வெளிர்'], ['dark', I.moon, 'Night', 'இரவு', 'Navy and gold', 'கருநீலம்']];
    const sec = (en, ta, body) => `<div class="sx"><div class="sx-h">${t(en, ta)}</div><div class="cd sx-c">${body}</div></div>`;
    return topBack(bi('Settings', 'அமைப்புகள்'), '') + `
      <div class="sx"><a class="cd sx-me" href="#profile"><span class="sx-av">${iniH(S.name, 'T')}</span><span class="sx-n"><b>${esc(S.name || t('Your profile', 'உங்கள் விவரம்'))}</b><small>${ch ? `${RS(ch.moon.sign)} · ${SN(ch.moon.star)} · ` : b ? nm(N.stars[b.star]) + ' · ' : ''}${esc(S.lang === 'ta' ? c.ta : c.en)}</small></span><span class="sx-edit">${t('Edit', 'திருத்து')}</span></a></div>
      ${sec('Everyday', 'அன்றாடம்', link('#alerts', I.bell, 'gold', 'Reminders & notifications', 'நினைவூட்டல்கள்', '', t('Pills, water, to-do, virathams, daily alerts', 'மாத்திரை, தண்ணீர், வேலை, விரதம், தினசரி அறிவிப்பு'))
        + link('#city', I.pin, 'blue', 'City', 'நகரம்', esc(S.lang === 'ta' ? c.ta : c.en))
        + link('#holidays', I.flag, 'red', 'Public holidays', 'அரசு விடுமுறை', flag(holCountries()[0])))}
      ${sec('Calendar', 'நாள்காட்டி', `<div class="sx-b"><div class="sx-l">${t('Festival dates follow', 'பண்டிகை தேதிகள்')}<small>${t('Timings always follow your city', 'நேரங்கள் எப்போதும் உங்கள் நகரப்படி')}</small></div>${seg('festRule', [['city', 'My city', 'என் ஊர்'], ['tn', 'Tamil Nadu', 'தமிழ்நாடு']])}</div>`
        + (abroad() ? tg('showIndia', I.clock, 'blue', 'Show India date and time', 'இந்திய தேதி, நேரம் காட்டு', t('When a festival falls on a different day in India', 'இந்தியாவில் வேறு நாள் என்றால்')) : '')
        + tg('tamilNum', I.text, 'gold', 'Tamil numerals (௧ ௨ ௩)', 'தமிழ் எண்கள் (௧ ௨ ௩)', t('In the calendar and Tamil dates', 'நாள்காட்டியில்'))
        + tg('h24', I.clock, 'blue', '24-hour time', '24 மணி நேரம்'))}
      ${sec('Look and language', 'தோற்றம் · மொழி', `<div class="sx-b"><div class="sx-l">${t('Theme', 'தீம்')}</div><div class="sx-th">${theme.map(([v, ic, en, ta, sen, sta]) => `<button class="sx-t ${v} ${S.theme === v ? 'on' : ''}" data-act="set" data-k="theme" data-v="${v}"><span class="sx-tp"><i></i><i></i><i></i></span><b>${t(en, ta)}</b><small>${t(sen, sta)}</small></button>`).join('')}</div></div>
        <div class="sx-b"><div class="sx-l">${t('Language', 'மொழி')}</div>${seg('lang', [['ta', 'தமிழ்', 'தமிழ்'], ['en', 'English', 'English'], ['both', 'Both', 'இரண்டும்']])}</div>
        <div class="sx-b"><div class="sx-l">${t('Text size', 'எழுத்து அளவு')}<small>${t('Large is easier for elders', 'பெரியவர்களுக்கு எளிது')}</small></div>${seg('size', [['normal', 'A', 'A'], ['large', 'A+', 'A+'], ['xl', 'A++', 'A++']])}</div>${window.Platform && Platform.widget ? `
        <div class="sx-b"><div class="sx-l">${t('Widget theme', 'விட்ஜெட் தீம்')}<small>${t('Home-screen widgets. Auto follows the phone.', 'முகப்புத் திரை விட்ஜெட்கள். தானாக = போனின் தீம்')}</small></div>${seg('wgTheme', [['auto', 'Auto', 'தானாக'], ['dark', 'Dark', 'இருள்'], ['light', 'Light', 'ஒளி']])}</div>` : ''}`)}
      ${(() => { if (vcList === null) vcLoad();   // v1.17.1: read-aloud voice — pick the best Tamil voice on this phone, hear a sample
        const L = vcList || [], cur = S.voice || '', has = !cur || L.some((v) => v.name === cur);
        const row = (name, en, ta, sub) => `<div class="vc-r ${(name === cur || (!has && !name)) ? 'on' : ''}"><button class="vc-pick" data-act="vc-pick" data-v="${esc(name)}" aria-pressed="${name === cur}"><span class="vc-ck" aria-hidden="true">${I.check || '✓'}</span><span class="sx-n">${t(en, ta)}${sub ? `<small>${sub}</small>` : ''}</span></button><button class="vc-play${vcPlay === name ? ' on' : ''}" data-act="vc-play" data-v="${esc(name)}">${vcPlay === name ? `${I.stop}${t('Stop', 'நிறுத்து')}` : `${I.speak}${t('Listen', 'கேள்')}`}</button></div>`;
        const body = (vcList === null ? `<div class="vc-wait">${t('Finding the voices on this phone…', 'இந்தப் போனில் உள்ள குரல்களைத் தேடுகிறது…')}</div>` : '')
          + row('', 'Phone’s usual voice', 'போனின் இயல்பு குரல்', '')
          + L.map((v, i) => row(v.name, `Voice ${i + 1}`, `குரல் ${num(i + 1)}`, v.net ? t('Needs internet', 'இணையம் தேவை') : t('Works offline', 'இணையம் இல்லாமலும்'))).join('')
          + `<div class="sx-b"><div class="sx-l">${t('Speed', 'வேகம்')}</div><div class="seg3"><button class="${S.vRate === 'slow' ? 'on' : ''}" data-act="set" data-k="vRate" data-v="slow">${t('Slower', 'மெதுவாக')}</button><button class="${S.vRate !== 'slow' ? 'on' : ''}" data-act="set" data-k="vRate" data-v="normal">${t('Normal', 'இயல்பு')}</button></div></div>`
          + (window.Platform && Platform.isNative ? `<button class="sx-r" data-act="vc-more">${ico(I.speak, 'blue')}<span class="sx-n">${t('Get more Tamil voices', 'மேலும் தமிழ் குரல்கள்')}<small>${t('Phone settings › Text-to-speech › Google › Install voice data › Tamil', 'போன் அமைப்பு › Text-to-speech › Google › Install voice data › தமிழ்')}</small></span><span class="sx-go">${I.right}</span></button>` : '');
        return sec('Read-aloud voice', 'படிக்கும் குரல்', `<p class="vc-note">${t('Listen to each voice and choose the one you like. The day page reads aloud in this voice.', 'ஒவ்வொரு குரலையும் கேட்டு, பிடித்ததைத் தேர்ந்தெடுங்கள். நாள் பக்கம் இந்தக் குரலில் படிக்கும்.')}</p>${body}`); })()}
      ${sec('Backup', 'பாதுகாப்பு நகல்', `<div class="sx-r">${ico(I.lock, 'green')}<span class="sx-n">${t('Automatic Google backup', 'Google தானியங்கி நகல்')}<small>${window.Platform && Platform.isNative ? t('On. Comes back on a new phone with the same Google account.', 'இயக்கத்தில். அதே Google கணக்குடன் புதிய போனில் திரும்ப வரும்.') : t('Works in the Android app', 'Android செயலியில் வேலை செய்யும்')}</small></span></div>
        <button class="sx-r" data-act="bk-save">${ico(I.share, 'blue')}<span class="sx-n">${t('Save backup file', 'நகல் கோப்பு சேமி')}<small>${S.backupAt ? t('Last: ', 'கடைசி: ') + new Date(S.backupAt).toLocaleDateString() : t('Keep it in Drive, email or a chat to yourself', 'Drive, மின்னஞ்சல் அல்லது உங்களுக்கே அனுப்பி வைக்கவும்')}</small></span><span class="sx-go">${I.right}</span></button>
        <button class="sx-r" data-act="bk-load">${ico(I.left, 'gold')}<span class="sx-n">${t('Restore from file', 'கோப்பிலிருந்து மீட்டெடு')}<small>${t('Birth details, family, dates and reminders come back', 'பிறப்பு விவரம், குடும்பம், நாட்கள், நினைவூட்டல்கள் திரும்ப வரும்')}</small></span><span class="sx-go">${I.right}</span></button>`)}
      <div class="sx"><a class="sx-prem" href="#premium">${I.crown}<span><b>${isPrem() ? t('Premium is on', 'பிரீமியம் இயக்கத்தில்') : t('Thingal Premium', 'திங்கள் பிரீமியம்')}</b><small>${t('No ads · family jathagam · all greeting designs', 'விளம்பரம் இல்லை · குடும்ப ஜாதகம் · எல்லா வாழ்த்துகளும்')}</small></span><span class="sx-go">${I.right}</span></a></div>
      ${sec('About', 'பற்றி', `<button class="sx-r" data-act="share-app"><span class="sx-ic wa">${WA}</span><span class="sx-n">${t('Share the app', 'செயலியைப் பகிர்')}<small>${t('Send Thingal to your family', 'குடும்பத்துக்கு அனுப்புங்கள்')}</small></span><span class="sx-go">${I.right}</span></button>
        <div class="sx-r">${ico(I.rate, 'gold')}<span class="sx-n">${t('Rate on Google Play', 'Google Play-ல் மதிப்பிடுக')}</span></div>
        <div class="sx-r">${ico(I.shield, 'blue')}<span class="sx-n">${t('Privacy', 'தனியுரிமை')}<small>${t('Birth details and reminders stay on your phone', 'பிறப்பு விவரம், நினைவூட்டல்கள் உங்கள் போனில் மட்டும்')}</small></span></div>
        <div class="sx-r">${ico(I.info, 'red')}<span class="sx-n">${t('How we calculate', 'கணக்கிடும் முறை')}<small>${t('Thirukanitha method, Lahiri ayanamsa, your city’s sunrise. Tamil month by the sunset rule.', 'திருக்கணிதம், லாஹிரி அயனாம்சம், உங்கள் ஊர் சூரிய உதயம். தமிழ் மாதம் அஸ்தமன விதிப்படி.')}</small></span></div>`)}
      <div class="sx-foot"><img src="icons/logo.webp" alt="" width="64" height="64"><b>Thingal: Tamil Calendar</b><small>A Mathura One Global Company</small><small class="ver">v1.0</small>
        <button class="skip" data-act="reset">${t('Show the welcome screens again', 'வரவேற்பு மீண்டும் காட்டு')}</button></div>`;
  }

  /* ---------- City picker ---------- */
  let cityQ = '';
  function scrCity() {
    const q = cityQ.toLowerCase(), g = {};
    NN.CITIES.filter((c) => !q || c.en.toLowerCase().includes(q) || c.ta.includes(cityQ)).forEach((c) => { (g[c.region] = g[c.region] || []).push(c); });
    return topBack(bi('Choose your city', 'நகரம்'), t('Sunrise, timings and festival dates follow it', 'உதயம், நேரம், பண்டிகை இதன்படி')) + `<div class="wrap"><input class="search" id="cq" placeholder="${t('Search city', 'நகரம் தேடு')}" value="${esc(cityQ)}" autocomplete="off">
      <button class="btn ghost block" style="margin-top:10px" data-act="locate">${I.loc}${t('Use my location', 'என் இருப்பிடம்')}</button></div>
      ${Object.keys(g).map((r) => `<div class="group"><div class="gl">${D.REGIONS[r][1]}${S.lang !== 'en' ? ' · ' + D.REGIONS[r][0] : ''}</div><div class="cd flush">${g[r].map((c) => `<button class="set" style="width:100%" data-act="pick-city" data-id="${c.id}"><span class="n">${esc(S.lang === 'ta' ? c.ta : c.en)}${S.lang === 'both' ? `<small class="ta">${c.ta}</small>` : ''}</span>${c.id === S.city ? `<span class="pill good">${t('Selected', 'தேர்வு')}</span>` : ''}</button>`).join('')}</div></div>`).join('')}`;
  }

  /* ---------- Premium ---------- */
  /* ---------- Gift codes: Premium given free (family, testers, Play review) ----------
     THG-XXXX-XXXX-XXXX = 12 letters of 5 bits: days (12 bits, 0 = for ever) · serial (16 bits) · signature (32 bits, HMAC-SHA256).
     Checked offline. Each code works once per phone; the same code cannot be added twice. */
  const GA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  async function giftCheck(raw) {
    const c = String(raw || '').toUpperCase().replace(/^THG/, '').replace(/[^0-9A-Z]/g, '').replace(/[O]/g, '0').replace(/[I1]/g, 'L');
    if (c.length !== 12 || [...c].some((ch) => GA.indexOf(ch) < 0)) return null;
    let v = 0n; for (const ch of c) v = v * 32n + BigInt(GA.indexOf(ch));
    const pay = Number(v >> 32n), sig = Number(v & 0xFFFFFFFFn), days = pay >>> 16, serial = pay & 0xFFFF;
    const key = (window.NN_CONFIG || {}).GIFT_KEY || ''; if (!key || !(window.crypto && crypto.subtle)) return null;
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const h = new DataView(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode('THG1:' + pay)));
    return h.getUint32(0) === sig ? { days, serial } : null;
  }
  const giftLine = () => (!S.giftUntil || Date.now() >= S.giftUntil ? '' : S.giftUntil > 4e12 ? t('Gift Premium · for ever', 'பரிசு பிரீமியம் · எப்போதும்') : (() => { const o = ymdOf(S.giftUntil); return `${t('Gift Premium till', 'பரிசு பிரீமியம்')} ${o.d} ${S.lang === 'en' ? MON[o.m - 1] : MON_TA[o.m - 1]} ${o.y}${S.lang === 'en' ? '' : ' வரை'}`; })());
  const ymdOf = (ms) => { const d = new Date(ms); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; };
  function giftBox() {
    if (!(window.NN_CONFIG || {}).GIFT_KEY) return '';   // website: gift codes work in the app only
    const on = giftLine();
    return `<div class="sec"><div class="cd gift-cd"><div class="gift-h">${I.gift}<b>${on || t('Have a gift code?', 'பரிசுக் குறியீடு உள்ளதா?')}</b></div>
      ${on ? '' : `<div class="gift-r"><input id="gift-in" placeholder="THG-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20"><button class="btn sm" data-act="gift">${t('Use', 'பயன்படுத்து')}</button></div>`}</div></div>`;
  }
  function scrPremium() {
    const pr = window.Platform ? Platform.prices() : null;
    // what is free and what Premium adds. Reminders for family dates and thithi stay free on purpose.
    const rows = [['Panchangam, nalla neram, festivals', 'பஞ்சாங்கம், நல்ல நேரம், பண்டிகை', 1], ['Viratham page & all reminders', 'விரதம் பக்கம், எல்லா நினைவூட்டல்களும்', 1],
      ['Pills, water & task reminders', 'மாத்திரை, தண்ணீர், வேலை நினைவூட்டல்', 1], ['Your full jathagam — rasi, navamsam, dasa', 'உங்கள் முழு ஜாதகம் — ராசி, நவாம்சம், தசை', 1],
      ['Birthday, anniversary & thithi reminders', 'பிறந்தநாள், திருமண நாள், திதி நினைவூட்டல்', 1], ['Pooja guides, daily kural, widgets', 'பூஜை முறை, தினம் ஒரு குறள், விட்ஜெட்', 1],
      ['You + 1 family member', 'நீங்களும் 1 குடும்ப உறுப்பினரும்', 1], ['Porutham — 1 check a day', 'பொருத்தம் — தினம் 1 முறை', 1],
      ['No ads', 'விளம்பரம் இல்லை', 0], ['Whole family — up to 10 members', 'முழுக் குடும்பம் — 10 பேர் வரை', 0], ['Family members’ jathagam', 'குடும்பத்தினர் ஜாதகம்', 0],
      ['Unlimited porutham, saved results', 'அளவில்லா பொருத்தம், சேமிப்புடன்', 0], ['All greeting card designs', 'அனைத்து வாழ்த்து வடிவங்கள்', 0]];
    const ok = (v) => (v ? `<span style="color:var(--good)">✓</span>` : `<span style="color:var(--ink-4)">—</span>`);
    const state = TEST_PREM ? `<div class="result">${t('TEST build: Premium is open for checking. Switch TEST_PREMIUM off in js/config.js before the Play Store upload.', 'சோதனை: பிரீமியம் திறந்துள்ளது. Play Store-க்கு முன் config.js-இல் TEST_PREMIUM அணைக்கவும்.')}</div>`
      : S.premium ? `<div class="result">${t('Premium is on. Thank you for supporting us!', 'பிரீமியம் உள்ளது. நன்றி!')}</div>`
      : isPrem() ? `<div class="result">${t('Free pass running', 'இலவச பிரீமியம்')} · ${passLeft()}</div>` : '';
    return topBack(bi('Premium', 'பிரீமியம்'), t('Support a small Tamil team', 'ஒரு சிறிய தமிழ் குழுவை ஆதரியுங்கள்')) + `<div class="sec"><div class="premium"><div class="h3">${t('Thingal Premium', 'திங்கள் பிரீமியம்')}</div><div class="s">${t('For your whole family, with no ads.', 'உங்கள் முழு குடும்பத்திற்கும், விளம்பரம் இல்லாமல்.')}</div></div>${state}</div>
      <div class="sec"><div class="cd"><table class="cmp"><tr><th></th><th>${t('Free', 'இலவசம்')}</th><th>${t('Premium', 'பிரீமியம்')}</th></tr>${rows.map(([en, ta, f]) => `<tr><td>${t(en, ta)}</td><td>${ok(f)}</td><td>${ok(1)}</td></tr>`).join('')}</table></div></div>
      ${S.premium || TEST_PREM ? '' : rewardCard()}
      ${S.premium ? '' : `<div class="sec"><div class="two"><button class="btn ghost block" data-act="buy" data-plan="monthly">${t('Monthly', 'மாதம்')}${pr && pr.monthly ? ' · ' + pr.monthly : ''}</button><button class="btn block" data-act="buy" data-plan="yearly">${t('Yearly · best value', 'ஆண்டு · சிறந்தது')}${pr && pr.yearly ? ' · ' + pr.yearly : ''}</button></div>
      <p class="note-src">${t('Prices come from Google Play in your currency. Cancel any time in Play Store.', 'விலை Google Play-இல் உங்கள் நாணயத்தில். எப்போது வேண்டுமானாலும் ரத்து செய்யலாம்.')}</p></div>`}
      ${giftBox()}
      ${window.Platform && Platform.isNative ? `<button class="skip" data-act="restore">${t('Restore purchases', 'வாங்கியதை மீட்டெடு')}</button>` : !qs.get('preview') ? '' : `<button class="skip" data-act="tg" data-k="premium">${S.premium ? t('Preview: switch Premium off', 'முன்னோட்டம்: அணை') : t('Preview: switch Premium on', 'முன்னோட்டம்: இயக்கு')}</button>`}`;
  }


  /* ---------- Onboarding ---------- */
  let ob = 0;
  function scrWelcome() {
    const steps = `<div class="steps">${[0, 1, 2].map((i) => `<i class="${i <= ob ? 'on' : ''}"></i>`).join('')}</div>`;
    if (ob === 0) return `<div class="ob fade">${steps}<div class="brand"><img src="icons/logo.webp" alt="Thingal" width="110" height="110"></div><h2 style="text-align:center">வணக்கம்!<span class="tl" style="font-family:inherit">Welcome to Thingal</span></h2><p class="muted" style="text-align:center;margin:0 0 6px">${t('Tamil calendar, panchangam and good times — for your city, anywhere in the world.', 'உலகில் எங்கிருந்தாலும் உங்கள் நகரத்திற்கான தமிழ் நாள்காட்டி.')}</p>
      <div class="grow">${[['ta', 'தமிழ்', 'எல்லாம் தமிழில்'], ['en', 'English', 'Everything in English'], ['both', 'தமிழ் + English', 'Tamil names with English help']].map(([v, a, s]) => `<button class="choice ${S.lang === v ? 'on' : ''}" data-act="ob-lang" data-v="${v}"><div><b>${a}</b><small>${s}</small></div><span class="rad"></span></button>`).join('')}</div>
      <button class="btn block" data-act="ob-next">${t('Continue', 'தொடர்க')}</button></div>`;
    if (ob === 1) { const c = city(); return `<div class="ob fade">${steps}<h2>${t('Where do you live?', 'நீங்கள் எங்கு வசிக்கிறீர்கள்?')}${S.lang === 'both' ? '<span class="tl">நீங்கள் எங்கு வசிக்கிறீர்கள்?</span>' : ''}</h2><p class="muted">${t('Sunrise and Rahu Kalam change from city to city. Festivals can fall on a different day abroad.', 'நகரத்திற்கு நகரம் உதயமும் ராகு காலமும் மாறும்.')}</p>
      <button class="btn ghost block" data-act="locate">${I.loc}${t('Use my location', 'என் இருப்பிடம்')}</button>
      <label class="field"><span>${t('Or choose a city', 'அல்லது நகரம் தேர்வு')}</span><select id="ob-city">${cityOptions(S.city)}</select></label>
      <div class="grow">${c.country !== 'IN' ? `<div class="field"><span>${t('Festival dates', 'பண்டிகை தேதிகள்')}</span>${`<div class="seg3">${[['city', 'My city', 'என் ஊர்'], ['tn', 'Tamil Nadu', 'தமிழ்நாடு']].map(([v, en, ta]) => `<button class="${S.festRule === v ? 'on' : ''}" data-act="set" data-k="festRule" data-v="${v}">${t(en, ta)}</button>`).join('')}</div>`}<p class="small" style="margin:8px 4px 0">${t('Most temples abroad follow local dates. We also show the India date when it differs.', 'வெளிநாட்டுக் கோயில்கள் பெரும்பாலும் உள்ளூர் தேதி. இந்திய தேதியும் காட்டுவோம்.')}</p></div>` : `<div class="result">${t('Tamil Nadu government holidays will show in your calendar.', 'தமிழ்நாடு அரசு விடுமுறை காட்டப்படும்.')}</div>`}</div>
      <button class="btn block" data-act="ob-next">${t('Continue', 'தொடர்க')}</button></div>`; }
    return `<div class="ob fade">${steps}<h2>${t('Your stars', 'உங்கள் நட்சத்திரம்')}${S.lang === 'both' ? '<span class="tl">உங்கள் நட்சத்திரம்</span>' : ''}</h2><p class="muted">${t('Optional. See if each day is good for you, and get Chandrashtamam alerts. Stays on your phone.', 'விருப்பம். ஒவ்வொரு நாளும் உங்களுக்கு நல்லதா என அறியலாம்.')}</p>
      <div class="grow">${birthForm(S.birth || {}, false)}</div><button class="btn block" data-act="ob-done">${t('Start', 'தொடங்கு')}</button><button class="skip" data-act="ob-skip">${t('Skip for now', 'இப்போது வேண்டாம்')}</button></div>`;
  }

  /* ---------- Free Premium day for watching one rewarded video ---------- */
  const todayKey = () => { const d = today(); return keyOf(d.y, d.m, d.d); };
  const onWeb = () => !(window.Platform && Platform.isNative);
  // the website always uses the phone layout (css: html.web), in a phone frame on computers
  if (onWeb()) document.documentElement.classList.add('web');
  const appCard = () => `<div class="sec"><a class="gift" href="${(window.NN_CONFIG || {}).playStore}" target="_blank" rel="noopener" style="display:block"><div class="gift-t"><span class="gift-e">📲</span><div><div class="h3">${t('Get the Thingal app', 'திங்கள் செயலியைப் பெறுங்கள்')}</div><div class="s">${t('Morning good times, viratham reminders and kolam every day — even offline.', 'தினமும் நல்ல நேரம், விரத நினைவூட்டல், கோலம் — இணையம் இல்லாமலும்.')}</div></div></div><span class="btn light">${t('Open Google Play', 'Google Play திறக்க')}</span></a></div>`;
  /* Free Premium from videos (Google AdMob rewarded ads):
     1 video  → Premium for 24 hours (once a day).
     While that day pass runs, 3 more videos → the pass becomes 7 days from when it started.
     Bought Premium and the test switch never show these cards. */
  const WEEK_ADS = 3;
  const canDay = () => !isPrem() && S.rewardDay !== todayKey();
  const canWeek = () => !TEST_PREM && !S.premium && S.passKind === 'day' && S.premUntil > Date.now();
  function rewardCard() {
    if (onWeb()) return appCard();
    if (canWeek()) { const n = S.weekAds || 0;
      return `<div class="sec"><div class="gift"><div class="gift-t"><span class="gift-e">🗓️</span><div><div class="h3">${t('Make it a full week', 'ஒரு வாரம் முழுவதும்')}</div>
        <div class="s">${t(`Watch ${WEEK_ADS - n} more short video${WEEK_ADS - n > 1 ? 's' : ''} and Premium stays on for 7 days.`, `இன்னும் ${WEEK_ADS - n} வீடியோ பார்த்தால் 7 நாள் பிரீமியம்.`)}</div>
        <div class="wkdots">${Array.from({ length: WEEK_ADS }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div></div>
        <button class="btn light" data-act="reward" data-k="week">${I.play}${t('Watch video', 'வீடியோ பார்')} ${n + 1}/${WEEK_ADS}</button></div></div>`; }
    if (!canDay()) return '';
    return `<div class="sec"><div class="gift"><div class="gift-t"><span class="gift-e">🎁</span><div><div class="h3">${t('Free Premium for today', 'இன்று இலவச பிரீமியம்')}</div>
      <div class="s">${t('Watch one short video. No ads, family stars and all greeting designs for 24 hours.', 'ஒரு சின்ன வீடியோ பாருங்கள். 24 மணி நேரம் விளம்பரம் இல்லை, குடும்பம், எல்லா வாழ்த்துகளும்.')}</div></div></div>
      <button class="btn light" data-act="reward" data-k="day">${I.play}${t('Watch & unlock', 'பார்த்து பெறுங்கள்')}</button></div></div>`;
  }
  const freeDay = rewardCard;
  function grant(kind) {
    if (kind === 'week') {
      S.weekAds = (S.weekAds || 0) + 1;
      if (S.weekAds >= WEEK_ADS) { S.premUntil = (S.passStart || Date.now()) + 7 * 864e5; S.passKind = 'week'; S.weekAds = 0; save(); return [t('Premium is on for 7 days', '7 நாள் பிரீமியம்!'), t('Enjoy the whole week. Thank you!', 'வாரம் முழுவதும் மகிழுங்கள். நன்றி!')]; }
      save(); return [t(`${S.weekAds} of ${WEEK_ADS} done`, `${WEEK_ADS}-இல் ${S.weekAds} முடிந்தது`), t('One more video for the full week.', 'இன்னும் ஒரு வீடியோ, வாரம் முழுவதும் கிடைக்கும்.')];
    }
    S.passStart = Date.now(); S.premUntil = S.passStart + 24 * 36e5; S.passKind = 'day'; S.weekAds = 0; S.rewardDay = todayKey(); save();
    return [t('Premium unlocked for 24 hours', '24 மணி நேரம் பிரீமியம்!'), t('Want a full week? Watch 3 more videos any time today.', 'வாரம் முழுவதும் வேண்டுமா? இன்று மேலும் 3 வீடியோ பாருங்கள்.')];
  }
  async function openReward(kind) {
    kind = kind === 'week' && canWeek() ? 'week' : 'day';
    if (kind === 'day' && !canDay()) return;
    if (window.Platform && Platform.isNative) { toast(t('Loading the video…', 'வீடியோ வருகிறது…')); const ok = await Platform.rewarded();
      if (ok === true) { const [h] = grant(kind); ART.confetti(); toast(h); render(); }
      else if (ok === 'cancel') toast(t('Watch the video to the end to get Premium.', 'முழு வீடியோ பார்த்தால்தான் பிரீமியம் கிடைக்கும்.'));
      else toast(t('No video right now. Check the internet and try again.', 'இப்போது வீடியோ இல்லை. இணையத்தைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.')); return; }
    // website preview: a 5-second stand-in for the video
    const ov = document.createElement('div'); ov.className = 'ov';
    ov.innerHTML = `<div class="ovc"><div class="small" style="letter-spacing:.06em;text-transform:uppercase">${t('Sponsored video', 'விளம்பர வீடியோ')}</div>
      <div class="vid"><svg viewBox="0 0 100 100" class="prog"><circle cx="50" cy="50" r="44" class="tr"/><circle cx="50" cy="50" r="44" class="pr"/></svg><b id="rw-n">5</b></div>
      <div class="muted" id="rw-msg">${t('In the app this is a 15–30 second Google AdMob video.', 'செயலியில் இது 15–30 விநாடி வீடியோ.')}</div></div>`;
    document.body.appendChild(ov);
    let n = 5; const tick = setInterval(() => {
      n--; const el = document.getElementById('rw-n'); if (el) el.textContent = Math.max(n, 0);
      if (n <= 0) { clearInterval(tick); const [h, sub] = grant(kind); ART.confetti();
        ov.querySelector('.ovc').innerHTML = `<div style="font-size:54px">🎉</div><div class="h3" style="font-size:20px">${h}</div><div class="muted">${sub}</div><button class="btn block" data-act="ov-close" style="margin-top:14px">${t('Lovely', 'சரி')}</button>`; }
    }, 1000);
  }


  /* ---------- Long weekends: public holidays + weekends, with smart leave suggestions ---------- */
  const LW_TAG = [['Start the year with a trip', 'புது வருடம், புது பயணம்'], ['A short break to plan', 'சின்ன ஓய்வு'], ['Turn leave into a holiday', 'லீவு போட்டு ஜாலி'], ['A month of new beginnings', 'புத்தாண்டு மாதம்'], ['Summer break time', 'கோடை விடுமுறை'], ['Beat the heat', 'வெயிலுக்கு ஓய்வு'],
    ['Rainy-day getaways', 'மழைக்கால பயணம்'], ['Freedom weekend', 'சுதந்திர வார இறுதி'], ['Festive long weekends', 'பண்டிகை விடுமுறை'], ['Pooja holidays', 'பூஜை விடுமுறை'], ['Deepavali at home', 'தீபாவளிக்கு ஊருக்கு'], ['End the year happy', 'வருட இறுதி ஜாலி']];
  const WDF = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], WDF_TA = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
  const lwMemo = new Map();
  function longWeekends(y, cc) { const k = y + '|' + cc + '|' + S.lang; if (!lwMemo.has(k)) lwMemo.set(k, longWeekends0(y, cc)); return lwMemo.get(k); }
  function longWeekends0(y, cc) {
    const L = D.HOLIDAYS[y] && D.HOLIDAYS[y][cc]; if (!L || L.observance) return null;
    const hol = {}; L.list.filter((h) => !(h.note && /bank/i.test(h.note))).forEach((h) => { hol[`${y}-${h.d}`] = h; });
    const days = []; for (let ms = Date.UTC(y, 0, 1) - 4 * 864e5; ms <= Date.UTC(y, 11, 31) + 4 * 864e5; ms += 864e5) { const d = new Date(ms), k = d.toISOString().slice(0, 10), wd = d.getUTCDay(); days.push({ k, wd, y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), off: wd === 0 || wd === 6 || !!hol[k], h: hol[k] }); }
    const runOf = (i) => { let a = i, b = i; while (days[a - 1] && days[a - 1].off) a--; while (days[b + 1] && days[b + 1].off) b++; return [a, b]; };
    const plans = new Map();
    const add = (a, b, leaves) => { const k = a + '-' + b, p = plans.get(k); if (b - a + 1 >= 3 && (!p || p.leaves.length > leaves.length)) plans.set(k, { a, b, leaves }); };
    Object.keys(hol).forEach((hk) => {
      const i = days.findIndex((x) => x.k === hk); if (i < 0 || days[i].wd === 0 || days[i].wd === 6) return;
      const [a, b] = runOf(i); add(a, b, []);
      [-1, 1].forEach((dir) => { const gap = []; let j = dir < 0 ? a - 1 : b + 1; while (days[j] && !days[j].off && gap.length < 2) { gap.push(j); j += dir; }
        if (days[j] && days[j].off && gap.length) { const [a2, b2] = runOf(j); const A = Math.min(a, a2), B = Math.max(b, b2); if (B - A + 1 >= 4 && (B - A + 1) / gap.length >= 2) add(A, B, gap.sort((p, q) => p - q)); } });
    });
    // drop a plan if a longer one with the same leave count covers it
    const list = [...plans.values()].filter((p) => ![...plans.values()].some((q) => q !== p && q.a <= p.a && q.b >= p.b && q.leaves.length <= p.leaves.length && (q.b - q.a) > (p.b - p.a)));
    // a free long weekend that one leave day stretches further becomes one card; same-holiday twins keep the first
    const hk = (p) => days.slice(p.a, p.b + 1).filter((x) => x.h).map((x) => x.k).join();
    let L2 = list.filter((p) => !(p.leaves.length === 0 && list.some((q) => q.leaves.length === 1 && q.a <= p.a && q.b >= p.b && (q.base = p.b - p.a + 1))));
    L2 = L2.sort((p, q) => p.a - q.a).filter((p, i, arr) => !arr.slice(0, i).some((q) => hk(q) === hk(p) && q.leaves.length === p.leaves.length && (q.b - q.a) === (p.b - p.a)));
    return L2.map((p) => {
      const span = days.slice(p.a, p.b + 1), hs = span.filter((x) => x.h);
      return { y: span[0].y, m: span[0].m, from: span[0], to: span[span.length - 1], days: span.length, leaves: p.leaves.length, base: p.base || 0, name: hs[0] ? [hs[0].h.ta, hs[0].h.en] : ['', ''], emoji: ART.emoji(hs[0] && hs[0].h), icon: hs[0] ? holIcon(hs[0]) : glyph(null),
        rows: span.map((x) => ({ x, kind: x.h ? 'hol' : p.leaves.includes(days.indexOf(x)) ? 'leave' : 'week', label: x.h ? `${nm([x.h.ta, x.h.en])} (${t(WDF[x.wd].slice(0, 3), WDF_TA[x.wd])})` : p.leaves.includes(days.indexOf(x)) ? `${t('Take leave', 'லீவு போடுங்க')} (${t(WDF[x.wd].slice(0, 3), WDF_TA[x.wd])})` : t(WDF[x.wd], WDF_TA[x.wd]) })) };
    }).filter((p) => p.y === y);
  }
  function lwTeaser() {
    const td = today(), cc = holCountries()[0], yrs = [td.y, td.y + 1]; let nx = null, cnt = 0, yy = td.y;
    for (const y of yrs) { const L = longWeekends(y, cc); if (!L) continue; const f = L.filter((p) => Date.UTC(p.from.y, p.from.m - 1, p.from.d) >= Date.UTC(td.y, td.m - 1, td.d)); if (f.length && !nx) { nx = f[0]; cnt = L.length; yy = y; } }
    if (!nx) return '';
    // the friend's advice: "take 1 day off, enjoy 4 days!"
    const head = nx.leaves ? t(`Take ${nx.leaves} day${nx.leaves > 1 ? 's' : ''} off, ${nb(`enjoy ${nx.days} days!`)}`, `${nx.leaves} நாள் லீவு போட்டா, ${nb(`${nx.days} நாள் ஜாலி!`)}`)
      : t(`${nx.days} days off — ${nb('no leave needed!')}`, `லீவே போடாம ${nb(`${nx.days} நாள் ஜாலி!`)}`);
    const tag = { hol: t('Holiday', 'விடுமுறை'), we: t('Weekend', 'வார இறுதி'), leave: t('Leave!', 'லீவு!') };
    return `<div class="sec"><a class="lwt" href="#lw/${yy}">
      <div class="lwt-h"><span class="lwt-art"><img class="lwt-pic" src="art/fest/q-leave.webp" alt="" aria-hidden="true"></span><div><div class="lwt-k">${t(`Leave plan · ${cnt} in ${yy}`, `லீவு பிளான் · ${yy}-ல் ${cnt}`)}</div><div class="lwt-big">${head}</div>
        <div class="lwt-s">${esc(nm(nx.name))} · <b class="lwt-d">${(() => { const mn = (m) => (S.lang === 'en' ? MON[m - 1].slice(0, 3) : MON_TA[m - 1]); return nx.from.m === nx.to.m ? `${nx.from.d} – ${nx.to.d} ${mn(nx.to.m)}` : `${nx.from.d} ${mn(nx.from.m)} – ${nx.to.d} ${mn(nx.to.m)}`; })()}</b></div></div></div>
      <div class="lwt-strip">${nx.rows.map((r) => { const k = r.kind === 'hol' ? 'hol' : r.kind === 'leave' ? 'leave' : 'we'; return `<i class="lw-${k}"><span>${S.lang === 'ta' ? WD3_TA[r.x.wd] : WD3[r.x.wd].slice(0, 3)}</span><b>${r.x.d}</b><em>${tag[k]}</em></i>`; }).join('')}</div>
      <span class="lwt-go">${t('See the full leave plan', 'முழு லீவு பிளான் பார்')} ›</span></a></div>`;
  }
  let lwCC = null;
  function scrLW(y) {
    y = +y || 2027; const have = Object.keys(D.HOLIDAYS[y] || {}).filter((c) => !D.HOLIDAYS[y][c].observance), cc = lwCC && have.includes(lwCC) ? lwCC : have.includes(holCountries()[0]) ? holCountries()[0] : have[0];
    const L = cc ? longWeekends(y, cc) : null;
    const chips = `<div class="sec" style="margin-top:6px"><div class="hscroll">${have.map((c) => `<button class="chip ${c === cc ? 'on' : ''}" data-act="lwcc" data-c="${c}">${flag(c)}</button>`).join('')}</div></div>`;
    if (!L) return topBack(bi('Leave plan', 'லீவு பிளான்'), String(y)) + chips + `<div class="sec"><div class="cd muted">${t('The holiday list for this year is not loaded yet.', 'இந்த ஆண்டு பட்டியல் இன்னும் இல்லை.')}</div></div>`;
    const free = L.filter((p) => !p.leaves).length, best = L.filter((p) => p.leaves).sort((a, b) => b.days / b.leaves - a.days / a.leaves)[0];
    const byM = {}; L.forEach((p) => { (byM[p.m] = byM[p.m] || []).push(p); });
    const stat = `<div class="sec"><div class="lw-stat"><div><b data-count="${L.length}">${L.length}</b><span>${t('long weekends', 'நீண்ட விடுமுறைகள்')}</span></div><div><b data-count="${free}">${free}</b><span>${t('need no leave', 'லீவு தேவையில்லை')}</span></div>${best ? `<div><b>${best.days}</b><span>${t(`days for ${best.leaves} leave`, `நாள் · ${best.leaves} லீவில்`)}</span></div>` : ''}</div></div>`;
    const cards = Object.keys(byM).map((m) => `<div class="sec"><div class="lwm"><div class="lwm-h"><span class="lwm-cal">${I.cal}</span><div><div class="lwm-t">${S.lang === 'ta' ? MON_TA[m - 1] : MON[m - 1]}</div><span class="lwm-tag">${t(LW_TAG[m - 1][0], LW_TAG[m - 1][1])}</span></div>
      <button class="ib wa-ib" data-act="share-lw" data-m="${m}" data-y="${y}" data-c="${cc}" aria-label="WhatsApp">${WA}</button></div>
      ${byM[m].map((p) => `<div class="lwb"><div class="lwb-h"><span class="lwb-e emo">${p.icon}</span><span class="lwb-t">${esc(nm(p.name))} ${t('break', 'விடுமுறை')}</span><span class="pill ${p.leaves ? 'mixed' : 'good'}">${p.days} ${t('days', 'நாள்')}${p.leaves ? ' · ' + p.leaves + ' ' + t('leave', 'லீவு') : ''}</span></div>${p.base ? `<div class="small" style="margin:-4px 0 6px 30px">${t(`${p.base} days even without leave`, `லீவு இல்லாமலும் ${p.base} நாள்`)}</div>` : ''}
        ${p.rows.map((r) => `<div class="lwr lw-${r.kind}"><span class="dt">${monS(r.x.m)} ${r.x.d}</span><span class="lb">${esc(r.label)}</span></div>`).join('')}</div>`).join('')}</div></div>`).join('');
    const yrs = [2027].map((v) => `<a class="chip ${v === y ? 'on' : ''}" href="#lw/${v}" data-replace="1">${v}</a>`).join('');
    return topBack(bi('Leave plan', 'லீவு பிளான்'), t('Holidays + weekends, with the best days to take leave', 'விடுமுறை + வார இறுதி, எந்த நாள் லீவு போடலாம்')) + chips + stat + cards +
      `<div class="sec"><p class="note-src">${t('Based on', 'ஆதாரம்')}: ${esc(D.HOLIDAYS[y][cc].src)}. ${t('Bank-only holidays are left out. Check your office holiday list too.', 'வங்கி மட்டும் விடுமுறை சேர்க்கப்படவில்லை.')}</p></div>`;
    void yrs;
  }
  async function shareLW(y, m, cc) {
    const L = longWeekends(+y, cc).filter((p) => p.m === +m);
    const en = S.lang === 'en';
    await sendPic(() => ART.sheet({ icon: 'panchangam', title: `${en ? MON[m - 1] : MON_TA[m - 1]} ${y}`, sub: PL(LW_TAG[m - 1][0], LW_TAG[m - 1][1]),
      groups: L.map((p) => ({ head: `${nm(p.name)} ${PL('break', 'விடுமுறை')}`, rows: p.rows.map((r) => ({ chip: true, l: `${num(r.x.d)} ${en ? MON[r.x.m - 1].slice(0, 3) : MON_TA3[r.x.m - 1]}`, v: r.label, tone: r.kind === 'hol' ? 'bad' : r.kind === 'leave' ? 'gold' : '' })) })) }),
      `long-weekends-${y}-${m}.png`, PL('Plan your long weekends with Thingal', 'திங்கள் செயலியில் லீவு பிளான்'));
  }
  async function shareKolam() {
    const td = today(), x = day(td.y, td.m, td.d);
    const cv = await ART.greetCard({ tpl: 'thoranam', kolamDoy: ART.dayOfYear(td.y, td.m, td.d), l1: x.tamilMonth[1] === 'Margazhi' ? 'மார்கழிக் கோலம்' : 'இன்றைய கோலம்', l2: `${x.tamilMonth[0]} ${x.tamilDay} · ${x.weekday[0]}`, l3: 'Kolam of the day', l4: '', from: (S.gFrom != null ? S.gFrom : S.name) || '' });
    cv.toBlob(async (b) => { const r = await ART.shareImage(b, 'kolam-of-the-day.png', t('Today’s kolam from Thingal', 'திங்கள் — இன்றைய கோலம்') + shareTag()); if (r === 'saved') toast(t('Picture saved', 'படம் சேமிக்கப்பட்டது')); }, 'image/png');
  }
  function countUp() {
    if (S.tamilNum) return;
    document.querySelectorAll('[data-count]').forEach((el) => { const to = +el.dataset.count, t0 = performance.now(); const step = (tt) => { const k = Math.min(1, (tt - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
  }

  /* ---------- Phone notifications: planned here, scheduled on the phone by Platform (works offline) ---------- */
  function planNotifications() {
    if (!window.Platform || !Platform.isNative || !S.onboarded) return;
    const td = today(), c = city(), NC = (window.NN_CONFIG || {}).NOTIFY || {}, items = [], tn = (en, ta) => (S.lang === 'en' ? en : ta);
    const at = (o, hh, mm) => new Date(P.localToUtc(c.tz, o.y, o.m, o.d, hh, mm));
    const [mh, mmn] = (S.mornAt || '06:00').split(':').map(Number);
    // Android draws the Royal navy card natively (14 mornings ahead); elsewhere the plain notification is used
    const cards = [], nativeCard = !!(Platform.hasMorningCard && Platform.hasMorningCard());
    const add = (it, card) => { if (nativeCard) cards.push({ kind: 'card', id: it.id, at: +it.at, channel: it.channel, route: it.route, title: card.title || it.title, line: card.line != null ? card.line : it.body, ...card }); else items.push(it); };
    const wdS2 = (o) => (S.lang === 'en' ? WD3 : WD3_TA)[dowOf(o)];
    for (let i = 0; i < (NC.daysAhead || 30); i++) {
      const o = addDays(td.y, td.m, td.d, i);
      if (S.morning && nativeCard && i < 14) cards.push({ ...morningNotif(o), id: 1000 + i, at: +at(o, mh, mmn), channel: NC.channelMorning || 'morning', route: '#day/' + keyOf(o.y, o.m, o.d) });
      // தினம் ஒரு குறள் — its own olai card every morning (Android), or a plain notification elsewhere
      if (S.kuralOn !== false && i < 14) { const k = KURAL.ofDay(o.y, o.m, o.d), [kh, km] = (S.kuralAt || '07:30').split(':').map(Number);
        const kd = { kind: 'kural', id: 1050 + i, at: +at(o, kh, km), channel: NC.channelKural || 'kural', route: '#kural', hd: tn(`Thirukkural · ${k.n}`, `திருக்குறள் · ${k.n}`), ch: S.lang === 'en' ? k.chEn : k.chTa,
          l1: k.l1, l2: k.l2, mean: S.lang === 'en' ? k.en : k.ta, title: tn(`Kural ${k.n} · ${k.chEn}`, `குறள் ${k.n} · ${k.chTa}`), body: `${k.l1} ${k.l2}` };
        if (nativeCard) cards.push(kd); else items.push({ id: kd.id, title: '📜 ' + kd.title, body: kd.body, largeBody: `${k.l1}\n${k.l2}\n\n${kd.mean}`, at: new Date(kd.at), channel: kd.channel, route: '#kural' }); }
      if (S.morning && nativeCard) { /* drawn above */ }
      else if (S.morning) { const n = morningText(o); items.push({ id: 1000 + i, title: '🌅 ' + n.title, body: `${n.rows[0][1]} ${n.rows[0][2]} · ${n.rows[1][1]} ${n.rows[1][2]}`,
        largeBody: n.rows.map((r) => `${r[0]} ${r[1]}: ${r[2]}`).join('\n') + '\n📜 ' + n.kural, at: at(o, mh, mmn), channel: NC.channelMorning, route: '#day/' + keyOf(o.y, o.m, o.d) }); }
    }
    for (let i = 0; i < 60; i++) {
      const o = addDays(td.y, td.m, td.d, i), x = day(o.y, o.m, o.d);
      (evs(o.y, o.m, o.d) || []).filter((v) => (NN.isViratham(v) || PG_REM.includes(v.id)) && S.rem[v.id] && !v.alt).slice(0, 2).forEach((v, j) => {
        const name = S.lang === 'en' ? NN.clean(v.en) : v.ta;
        const line = v.id === 'karadaiyan' && v.at ? tn(`Maasi ends, Panguni begins at ${hm(v.at)}`, `மாசி முடிந்து பங்குனி பிறக்கும் நேரம் ${hm(v.at)}`) : PG_REM.includes(v.id) ? tn('A parigaram day for married life', 'மண வாழ்வுக்கான பரிகார நாள்') : v.id === 'ekadasi' ? tn(`Fast from sunrise ${hm(x.rise)}`, `உதயம் ${hm(x.rise)} முதல் விரதம்`) : v.id === 'pradosham' ? tn(`Pradosha kalam ${rng(x.set - 90 * 60000, x.set + 60 * 60000)}`, `பிரதோஷ காலம் ${rng(x.set - 90 * 60000, x.set + 60 * 60000)}`) : (() => { const nd = P.tzParts(c.tz, x.thithi.end).d !== o.d, tt = hm(x.thithi.end); return S.lang === 'en' ? `${x.thithi.name[1]} till ${tt}${nd ? ' next day' : ''}` : `${x.thithi.name[0]} ${nd ? 'மறுநாள் ' : ''}${tt} வரை`; })();
        const vc = { icon: 'lamp', tag: wdS2(o), rows: virRows(v, o, x) };
        if (S.remWhen !== 'morn') { const pv = addDays(o.y, o.m, o.d, -1); add({ id: 2000 + i * 2 + j, title: `🙏 ${tn('Tomorrow', 'நாளை')}: ${name}`, body: line, at: at(pv, 19, 0), channel: NC.channelViratham, route: PG_REM.includes(v.id) ? '#parigaram//' + v.id : '#vir/' + v.id }, { ...vc, title: `${tn('Tomorrow', 'நாளை')} · ${name}`, line }); }
        if (S.remWhen !== 'eve') add({ id: 2200 + i * 2 + j, title: `🙏 ${tn('Today', 'இன்று')}: ${name}`, body: line, at: at(o, 5, 30), channel: NC.channelViratham, route: PG_REM.includes(v.id) ? '#parigaram//' + v.id : '#vir/' + v.id }, { ...vc, title: `${tn('Today', 'இன்று')} · ${name}`, line });
      });
      if (S.remFest) (x.events || []).filter((v) => v.cat === 'major').slice(0, 1).forEach((v) => { const pv = addDays(o.y, o.m, o.d, -3); add({ id: 3000 + i, title: `🪔 ${S.lang === 'en' ? NN.clean(v.en) : v.ta} · ${tn('in 3 days', '3 நாளில்')}`, body: `${fmtDate(o, true)} · ${tn('Send greetings to family', 'குடும்பத்திற்கு வாழ்த்து அனுப்புங்கள்')}`, at: at(pv, 9, 0), channel: NC.channelFestival, route: '#greet/' + v.id },
        { icon: picOf(v) || 'lamp', title: `${tn('In 3 days', '3 நாளில்')} · ${S.lang === 'en' ? NN.clean(v.en) : v.ta}`, line: tn('Send greetings to the family', 'குடும்பத்துக்கு வாழ்த்து அனுப்புங்கள்'), tag: `${o.d} ${S.lang === 'en' ? MON[o.m - 1].slice(0, 3) : MON_TA3[o.m - 1]}` }); });
    }
    const b = birthOf(S.birth);
    // v1.16.3: one alert per Chandrashtamam spell, with its exact start and end. Starts in the evening/night → the same day at 5 PM;
    // starts in the day → the evening before at 8 PM.
    if (S.remChandra && b) chSpells(b.rasi, 3, now()).filter((sp) => sp.start > now()).forEach((sp, k) => {
      const d0 = P.tzParts(c.tz, sp.start), eve = d0.h >= 17 || d0.h < 5, day0 = d0.h < 5 ? addDays(d0.y, d0.m, d0.d, -1) : { y: d0.y, m: d0.m, d: d0.d };
      const when = eve ? at(day0, 17, 0) : at(addDays(day0.y, day0.m, day0.d, -1), 20, 0); if (when <= now()) return;
      const head = eve ? tn('Chandrashtamam tonight', 'இன்று இரவு சந்திராஷ்டமம்') : tn('Chandrashtamam tomorrow', 'நாளை சந்திராஷ்டமம்');
      const span = tn(`${chAt(sp.start)} to ${chAt(sp.end)}`, `${chAt(sp.start)} முதல் ${chAt(sp.end)} வரை`);
      add({ id: 4000 + k, title: `🌙 ${head}`, body: `${span}. ${tn('Keep it calm. Avoid big decisions.', 'அமைதியாக இருங்கள். பெரிய முடிவுகள் வேண்டாம்.')}`, at: when, channel: NC.channelFestival, route: '#me' },
        { icon: 'pour', title: head, line: span, tag: wdS2(day0) }); });
    upcomingDates(60).forEach(({ e, o }, k) => {
      const nm1 = `${DK[e.kind][2]} ${e.name} · ${tn(DK[e.kind][0], DK[e.kind][1])}`, det = dateDetail(e, o);
      const dIc = e.kind === 'birthday' ? 'bday' : e.kind === 'anniv' ? 'anniv' : 'tharpanam', nm2c = `${e.name} · ${tn(DK[e.kind][0], DK[e.kind][1])}`, wish = e.kind === 'birthday' || e.kind === 'anniv';
      if (o.n >= 1) add({ id: 5000 + k * 2, title: `${tn('Tomorrow', 'நாளை')}: ${nm1}`, body: det || fmtDate(o, true), at: at(addDays(o.y, o.m, o.d, -1), 19, 0), channel: NC.channelFestival, route: '#me' },
        { icon: dIc, title: `${tn('Tomorrow', 'நாளை')} · ${nm2c}`, line: det || fmtDate(o, true), tag: wdS2(o) });
      add({ id: 5001 + k * 2, title: `${tn('Today', 'இன்று')}: ${nm1}`, body: wish ? tn('Send your wishes 🎉', 'வாழ்த்து அனுப்புங்கள் 🎉') : det, at: at(o, 6, 30), channel: NC.channelFestival, route: wish ? '#greet/' + e.kind : '#me' },
        { icon: dIc, title: `${tn('Today', 'இன்று')} · ${nm2c}`, line: wish ? tn('Send your wishes', 'வாழ்த்து அனுப்புங்கள்') : det, tag: tn('Today', 'இன்று') });
    });
    remNotifs(items, at, tn, nativeCard ? cards : null);
    if (nativeCard) Platform.morning(cards);
    Platform.schedule(items);
    if (Platform.widget) Platform.widget(widgetData());
  }

  /* ================= ROUTER ================= */
  let swipe = null, shareFn = null;
  const TABS = [['today', '#today', I.today, 'Today', 'இன்று'], ['month', '#month', I.cal, 'Month', 'மாதம்'], ['vir', '#vir', '<img class="lampimg" src="art/fest/lamp.webp" alt="" aria-hidden="true">', 'Viratham', 'விரதம்', 'mid'], ['me', '#me', I.me, 'For me', 'எனக்கு'], ['explore', '#explore', I.explore, 'Explore', 'மேலும்']];
  function applyTheme() {
    const dark = S.theme === 'dark' || (S.theme === 'system' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'; if (window.Platform) Platform.setTheme(dark); if (window.Platform && Platform.isNative) document.documentElement.classList.add('native'); document.documentElement.dataset.size = S.size; document.documentElement.lang = S.lang === 'ta' ? 'ta' : 'en';
  }
  let lastR = null;   // v1.17.5: the route drawn last, so Month can tell "arrived from elsewhere" from "swiped to another month"
  function render() {
    if (window.Sym) Sym.mount();
    applyTheme();
    const app = document.getElementById('app'); let [r, a, b2] = location.hash.replace(/^#/, '').split('/');
    if (!S.onboarded && r !== 'welcome') r = 'welcome';
    r = r || 'today'; swipe = null; shareFn = null;
    let html = '', tab = null;
    const td = today();
    // true only when we arrive on this link; a redraw of the same page must not re-apply the link's filter or jump
    const fresh = (location.hash || '#today') !== render._lastHash; render._lastHash = location.hash || '#today';
    switch (r) {
      case 'welcome': html = scrWelcome(); break;
      case 'day': { const o = scrDay(a); html = o.html; swipe = ['day', ...o.swipe]; shareFn = o.share; if (fresh && b2 === 'send') setTimeout(() => { const bt = document.querySelector('[data-act="share-day"]'); if (bt) bt.click(); }, 700); break; }
      case 'now': html = scrNow(a, b2); break;
      case 'month': { if (fresh && b2 && ['all', 'fest', 'vir', 'hol', 'vastu', 'good'].includes(b2)) { mFilter = b2; jumpTo = '#mlist'; } else if (lastR !== 'month') mFilter = 'all'; /* bottom nav, shortcuts: the full month */ const o = scrMonth(a); html = o.html; swipe = ['month', ...o.swipe]; tab = 'month'; break; }
      case 'plan': html = scrPlan(a); break;
      case 'me': html = scrMe(); tab = 'me'; break;
      case 'notes': html = scrNotes(); tab = 'me'; break;
      case 'profile': html = scrProfile(); break;
      case 'family': if (!(a !== '' && a !== undefined && (S.family || [])[+a]) && !canAddFam()) { location.replace('#premium'); return; } html = scrFamily(a); break;
      case 'member': html = scrMember(a); break;
      case 'dates': html = scrDates(a, b2); break;
      case 'pooja': if (fresh && a === 'all' && b2 === 'vir') jumpTo = '#pj-month'; html = scrPooja(a, b2); break;
      case 'recipes': html = scrRecipes(); break;
      case 'margazhi': html = scrMargazhi(a, b2); break;
      case 'recipe': html = scrRecipe(a); break;
      case 'fam': html = scrFam(); break;
      case 'dates-list': html = scrDatesList(); break;
      case 'match': html = scrMatch(); break;
      case 'starmatch': html = scrStarMatch(); break;
      case 'rasipalan': if (fresh) { rpOpen = b2 != null && b2 !== '' ? +b2 : null; if (b2) jumpTo = '#rp-' + b2; } html = scrRasiPalan(a); break;
      case 'temples': if (fresh) { pgTOpen = b2 || null; if (b2) jumpTo = '#pgt-' + b2; } html = scrTemples(a); break;
      case 'parigaram': if (fresh) { pgOpen = b2 || null; pgAll = false; pgTAll = false; pgTOpen = null; if (b2) jumpTo = '#pg-' + b2; } html = scrParigaram(a); break;
      case 'vir': if (fresh) vHero = null; html = scrVir(a); tab = 'vir'; break;
      case 'jathagam': html = scrJathagam(a); break;
      case 'explore': html = scrExplore(); tab = 'explore'; break;
      case 'kural': html = scrKural(a); break;
      case 'greet': html = scrGreet(a); break;
      case 'year': html = scrYear(a); break;
      case 'holidays': html = scrHolidays(a); break;
      case 'alerts': html = scrAlerts(); break;
      case 'rem': html = scrRem(a, b2); if (!a && window.Platform && Platform.isNative && remExactOk === null) Platform.exactAlarmOk().then((v) => { remExactOk = v; if (!v && location.hash === '#rem') render(); }); break;
      case 'settings': html = scrSettings(); break;
      case 'city': html = scrCity(); break;
      case 'premium': html = scrPremium(); break;
      case 'lw': html = scrLW(a); break;
      default: html = scrToday(); tab = 'today';
    }
    const AD_PAGES = ['rasipalan', 'recipes', 'recipe', 'pooja', 'kural', 'parigaram', 'starmatch', 'margazhi', 'holidays', 'year'];   // v1.17: long reading pages with no bottom bar
    const adFlat = !tab && AD_PAGES.includes(r);
    const ad = (tab || adFlat) && !isPrem() && window.Platform && Platform.isNative ? `<aside class="adbar${adFlat ? ' flat' : ''}" aria-label="Advertisement"><em>Ad</em>${t('Banner ad · hidden with Premium', 'விளம்பரம் · பிரீமியத்தில் இல்லை')}</aside>` : '';
    // the lamp glows on a viratham day (also when another tab is open); it flickers once when the viratham page is opened
    const vDay = tab && (() => { const d0 = today(); return (evs(d0.y, d0.m, d0.d) || []).some(NN.isViratham); })(), lit = tab === 'vir' && render._tab !== 'vir'; render._tab = tab;
    lastR = r;
    const nav = tab ? `<nav class="tabs">${TABS.map(([id, h, ic, en, ta, k]) => k === 'mid' ? `<a href="${h}" class="mid ${tab === id ? 'on' : ''}${vDay ? ' vday' : ''}${lit ? ' lit' : ''}" aria-label="${t(en, ta)}"><span class="orb">${ic}</span>${t(en, ta)}</a>` : `<a href="${h}" class="${tab === id ? 'on' : ''}"><span class="pip"></span>${ic}${t(en, ta)}</a>`).join('')}</nav>` : '';
    // Same page drawn again (a tap, coming back to the app, the minute tick): keep the scroll place and skip the entrance animations,
    // so it never looks like the app reloaded. A new page starts at the top with its fade-in.
    const key = (location.hash || '#today') + (r === 'welcome' ? '/' + ob : ''), same = key === render._last, keepY = same ? window.scrollY : 0;
    app.innerHTML = `<main class="${same ? '' : 'fade '}scr-${r}">${html}</main>${ad}${nav}`;
    watchMotion();
    // the strip behind the clock and battery: navy on pages that open with the navy day header, page colour elsewhere
    if (window.Platform && Platform.isNative) { const hero = app.firstElementChild && app.firstElementChild.classList.contains('sheet-hd'), cs = getComputedStyle(document.documentElement);
      Platform.setTheme(document.documentElement.dataset.theme === 'dark', hero ? cs.getPropertyValue('--hero-1').trim() : cs.getPropertyValue('--bg').trim(), hero || document.documentElement.dataset.theme === 'dark'); }
    if (window.Platform) Platform.banner(!!ad, adFlat);
    if (interNext && !isPrem() && key !== interNext) { interNext = null; maybeInter(); }
    pills(); webSlides();
    if (!same) window.scrollTo(0, 0);
    else { window.scrollTo(0, keepY); if (!render.play && document.getAnimations) document.getAnimations().forEach((an) => { try { if (an.effect && an.effect.getComputedTiming().iterations !== Infinity) an.finish(); } catch (e) {} }); }
    render._last = key; render.play = false;
    if (jumpTo) { const j = document.querySelector(jumpTo); jumpTo = null; if (j) setTimeout(() => j.scrollIntoView({ block: 'start' }), 60); }
    void td;
    const deck = document.getElementById('deck');
    if (deck) { const dots = document.querySelectorAll('#dots i'); deck.addEventListener('scroll', () => { const w = deck.firstElementChild.offsetWidth + 12, i = Math.round(deck.scrollLeft / w); dots.forEach((el, j) => el.classList.toggle('on', i === j)); }, { passive: true }); }
    ['f-date', 'f-time', 'f-place'].forEach((id) => { const e = document.getElementById(id); if (e) e.addEventListener('input', previewBirth); });
    ['d-date', 'd-time'].forEach((id) => { const e = document.getElementById(id); if (e) e.addEventListener('input', previewDate); });
    previewBirth(); countUp(); fitOlai();
    const cq = document.getElementById('cq'); if (cq) cq.addEventListener('input', () => { cityQ = cq.value; const pos = cq.selectionStart; render(); const n = document.getElementById('cq'); n.focus(); n.setSelectionRange(pos, pos); });
    ['w-from', 'w-to'].forEach((id) => { const e = document.getElementById(id); if (e) e.addEventListener('change', () => { if (e.value) { S.water[id === 'w-from' ? 'from' : 'to'] = e.value; save(); planNotifications(); } }); });
    const nq = document.getElementById('nb-q'); if (nq) nq.addEventListener('input', () => { notesQ = nq.value; const q = nq.value.trim().toLowerCase(), L = document.getElementById('nb-list'); let any = 0;
      L.querySelectorAll('.nb-r').forEach((r) => { const on = !q || r.dataset.q.includes(q); r.hidden = !on; if (on) any++; });
      L.querySelectorAll('.nb-page').forEach((c) => { const v = [...c.querySelectorAll('.nb-r')].some((r) => !r.hidden); c.hidden = !v; c.previousElementSibling.hidden = !v; });
      L.querySelector('.nb-none').hidden = !!any; }); if (notesQ) nq.dispatchEvent(new Event('input'));
    const nt = document.getElementById('nt-in'); if (nt) { let ntT = null; nt.addEventListener('input', () => { clearTimeout(ntT); ntT = setTimeout(() => { S.notes = S.notes || {}; const v = nt.value.trim(); if (v) S.notes[nt.dataset.k] = v; else delete S.notes[nt.dataset.k]; save(); const st = document.getElementById('nt-st'); if (st) st.textContent = t('Saved', 'சேமிக்கப்பட்டது'); }, 500); }); }
    const gt = document.getElementById('g-to'); if (gt) gt.addEventListener('input', () => { if (gFor === 'birthday') S.gTo = gt.value; else S.gA1 = gt.value; save(); clearTimeout(gTimer); gTimer = setTimeout(drawGreet, 400); });
    const gt2 = document.getElementById('g-to2'); if (gt2) gt2.addEventListener('input', () => { S.gA2 = gt2.value; save(); clearTimeout(gTimer); gTimer = setTimeout(drawGreet, 400); });
    // viratham swipe card: open on the shown one; when a card settles, its "on the day" leaf and share picture follow it
    const vsw = document.querySelector('.vx-swipe.many');
    if (vsw) {
      const sl = [...vsw.children], go = +vsw.dataset.i || 0; if (sl[go]) vsw.scrollLeft = sl[go].offsetLeft - sl[0].offsetLeft;
      let tmr = 0; vsw.addEventListener('scroll', () => { clearTimeout(tmr); tmr = setTimeout(() => {
        const x = vsw.scrollLeft; let bi2 = 0; sl.forEach((e, i) => { if (Math.abs(e.offsetLeft - sl[0].offsetLeft - x) < Math.abs(sl[bi2].offsetLeft - sl[0].offsetLeft - x)) bi2 = i; });
        const k = sl[bi2].dataset.k; if (k === vHero) return; vHero = k; vsw.dataset.i = bi2; vShare = vShares[k];
        document.querySelectorAll('.vx-day').forEach((d) => d.classList.toggle('hide', d.dataset.k !== k));
        const ci = document.getElementById('vx-ci'); if (ci) ci.textContent = `${num(bi2 + 1)} / ${num(sl.length)}`;
      }, 110); }, { passive: true });
    }
    const rx = document.getElementById('rcx-in'); if (rx) rx.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); document.querySelector('[data-act="rcx-add"]').click(); } });
    const px = document.getElementById('pjx-in'); if (px) px.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); document.querySelector('[data-act="pjx-add"]').click(); } });
    const gf = document.getElementById('g-from'); if (gf) gf.addEventListener('input', () => { S.gFrom = gf.value; save(); clearTimeout(gTimer); gTimer = setTimeout(drawGreet, 400); });
    const sms = document.getElementById('sm-star'), smr = document.getElementById('sm-rasi');
    if (sms) sms.addEventListener('change', () => { sm.star = +sms.value; sm.rasi = AS.rasisOfStar(sm.star)[0]; sm.open = null; render(); });
    if (smr) smr.addEventListener('change', () => { sm.rasi = +smr.value; sm.open = null; render(); });
    const oc = document.getElementById('ob-city'); if (oc) oc.addEventListener('change', () => setCity(oc.value));
    document.querySelectorAll('[data-act-change="m-star"]').forEach((el) => el.addEventListener('change', () => { const sd = el.dataset.sd; readSide(sd); mSide[sd].star = el.value; mSide[sd].rasi = el.value === '' ? '' : AS.rasisOfStar(+el.value)[0]; render(); }));
  }
  /* Website only: the swipe rows (Today's hero cards, Explore's festivals) get slide arrows and can be dragged with the mouse */
  function webSlides() {
    if (!onWeb()) return;
    document.querySelectorAll('.deck, .ex-fs').forEach((h) => {
      if (h.parentElement.classList.contains('swb')) return;
      const w = document.createElement('div'); w.className = 'swb'; h.parentNode.insertBefore(w, h); w.appendChild(h);
      const step = () => { const c = h.firstElementChild; return c ? c.offsetWidth + 12 : h.clientWidth * 0.8; };
      const mk = (dir) => { const b = document.createElement('button'); b.className = 'hs-btn hs-' + dir; b.setAttribute('aria-label', dir === 'l' ? 'Previous' : 'Next'); b.innerHTML = dir === 'l' ? I.left : I.right;
        b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); h.scrollBy({ left: (dir === 'l' ? -1 : 1) * step(), behavior: 'smooth' }); }; w.appendChild(b); return b; };
      const L = mk('l'), R = mk('r');
      const upd = () => { const max = h.scrollWidth - h.clientWidth - 2; L.classList.toggle('hide', h.scrollLeft <= 2); R.classList.toggle('hide', h.scrollLeft >= max); };
      h.addEventListener('scroll', upd, { passive: true }); requestAnimationFrame(upd);
      // drag with the mouse; a real drag does not open the card under the pointer
      let x0 = 0, s0 = 0, down = false, moved = false;
      h.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; x0 = e.clientX; s0 = h.scrollLeft; });
      h.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - x0; if (Math.abs(dx) > 5) { moved = true; h.classList.add('drag'); } if (moved) h.scrollLeft = s0 - dx; });
      const end = () => { if (!down) return; down = false; if (moved) { h.classList.remove('drag'); const st = step(); h.scrollTo({ left: Math.round(h.scrollLeft / st) * st, behavior: 'smooth' }); } };
      h.addEventListener('pointerup', end); h.addEventListener('pointerleave', end);
      h.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    });
  }
  /* Every horizontal pill row gets arrows and soft edges, so people see there is more to slide. */
  function pills() {
    document.querySelectorAll('.hscroll').forEach((h) => {
      if (h.parentElement.classList.contains('hsw')) return;
      const w = document.createElement('div'); w.className = 'hsw'; h.parentNode.insertBefore(w, h); w.appendChild(h);
      const mk = (dir) => { const b = document.createElement('button'); b.className = 'hs-btn hs-' + dir; b.setAttribute('aria-label', dir === 'l' ? 'Scroll left' : 'Scroll right'); b.innerHTML = dir === 'l' ? I.left : I.right; b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); h.scrollBy({ left: (dir === 'l' ? -1 : 1) * h.clientWidth * 0.7, behavior: 'smooth' }); }; w.appendChild(b); return b; };
      const L = mk('l'), Rr = mk('r');
      const upd = () => { const max = h.scrollWidth - h.clientWidth - 2; L.classList.toggle('hide', h.scrollLeft <= 2); Rr.classList.toggle('hide', h.scrollLeft >= max); w.classList.toggle('more-r', h.scrollLeft < max); w.classList.toggle('more-l', h.scrollLeft > 2); };
      const on = h.querySelector('.on'); if (on) h.scrollLeft = on.offsetLeft - h.clientWidth / 2 + on.offsetWidth / 2;
      h.addEventListener('scroll', upd, { passive: true }); requestAnimationFrame(upd);
    });
  }
  function setCity(id) { S.city = id; S.hol = null; if (NN.cityById(id).country === 'LK' && S.festRule === 'city') S.festRule = 'lk'; memo.clear(); save(); warm(); render(); }

  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); return; }
    const rep = e.target.closest('a[data-replace]'); if (rep) { e.preventDefault(); location.replace(rep.getAttribute('href')); return; }
    const via = e.target.closest('a[data-via]'); if (via) { e.preventDefault(); const to = via.getAttribute('href'), p = via.dataset.via; if (location.hash !== p) { location.hash = p; setTimeout(() => { location.hash = to; }, 30); } else location.hash = to; return; }
    const el = e.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act; e.preventDefault(); e.stopPropagation();
    if (act === 'back') { if (history.length > 1) history.back(); else go('#today'); }
    else if (act === 'rem') { S.rem[el.dataset.id] = !S.rem[el.dataset.id]; save(); if (el.classList.contains('sw')) { el.classList.toggle('off', !S.rem[el.dataset.id]); el.setAttribute('aria-checked', String(!!S.rem[el.dataset.id])); } else render(); toast(S.rem[el.dataset.id] ? t('Reminder on', 'நினைவூட்டல் இயக்கப்பட்டது') : t('Reminder off', 'நினைவூட்டல் அணைக்கப்பட்டது')); }
    else if (act === 'tg') { if (window.Platform) Platform.haptic(); if (el.dataset.k === 'morning' && !S.morning && window.Platform) Platform.notifyPermission(); const k = el.dataset.k; if (k.startsWith('rem.')) S.rem[k.slice(4)] = !S.rem[k.slice(4)]; else S[k] = !S[k]; save(); render(); }
    else if (act === 'rem-ch') { S.remChandra = !S.remChandra; save(); render(); }
    else if (act === 'set') { S[el.dataset.k] = el.dataset.v; if (el.dataset.k === 'festRule') { memo.clear(); warm(); } save(); render(); if (el.dataset.k === 'wgTheme' && window.Platform && Platform.widget) Platform.widget(widgetData()); }
    else if (act === 'tab') { location.replace('#now/' + el.dataset.tab); }
    else if (act === 'mf') { mFilter = el.dataset.f; render(); }
    else if (act === 'hol') { holView = el.dataset.c; render(); } else if (act === 'hol-old') { const c = el.dataset.c, cur = holCountries().slice(), i = cur.indexOf(c); if (i >= 0) { if (cur.length > 1) cur.splice(i, 1); } else cur.push(c); S.hol = cur; memo.clear(); save(); render(); }
    else if (act === 'pick-city') { setCity(el.dataset.id); history.back(); }
    else if (act === 'locate') locate();
    else if (act === 'share-day' && shareFn) { const o = shareFn(); sendPic(() => ART.sheet(daySpec(o)), `thingal-${keyOf(o.y, o.m, o.d)}.png`, ''); }
    else if (act === 'share-kural') shareKural(el.dataset.n);
    else if (act === 'gift') { const inp = document.getElementById('gift-in'); giftCheck(inp && inp.value).then((g) => {
        if (!g) { toast(t('That code is not right — check the letters', 'குறியீடு சரியில்லை — எழுத்துகளைச் சரிபாருங்கள்')); return; }
        S.giftUsed = S.giftUsed || []; if (S.giftUsed.includes(g.serial)) { toast(t('This code is already used on this phone', 'இந்தக் குறியீடு ஏற்கனவே பயன்படுத்தப்பட்டது')); return; }
        S.giftUsed.push(g.serial); const base = Math.max(Date.now(), S.giftUntil || 0); S.giftUntil = g.days === 0 ? 4102444800000 : base + g.days * 864e5; save(); render();
        toast(t('Premium is on — enjoy!', 'பிரீமியம் இயக்கப்பட்டது — மகிழுங்கள்!')); planNotifications(); }); }
    else if (act === 'mem-share') { const sp = memberSpec(el.dataset.i); if (sp) sendPic(() => ART.sheet(sp), 'thingal-family.png', ''); }
    else if (act === 'month-share') { const y = +el.dataset.y, m = +el.dataset.m; sendPic(() => ART.sheet(monthSpec(y, m)), `thingal-${y}-${m}.png`, ''); }
    else if (act === 'vir-share') { const v = vShare; if (v) sendPic(() => ART.olaiCard(v), 'viratham.png', ''); }
    else if (act === 'g-to') { const v = el.dataset.v, bdy = gFor === 'birthday';
      if (bdy) S.gTo = S.gTo === v ? '' : v; else if (S.gA1 === v) S.gA1 = ''; else if (S.gA2 === v) S.gA2 = ''; else if (!S.gA1) S.gA1 = v; else S.gA2 = v;
      save(); render(); }
    else if (act === 'share-greet') { shareGreet(); interNext = location.hash; }
    else if (act === 'gtpl') { gTpl = el.dataset.k; render(); }
    else if (act === 'grel') { gRel = el.dataset.k; gFor = null; history.replaceState(null, '', '#greet'); render(); }
    else if (act === 'gmsg') { gSeq = +el.dataset.i; render(); }
    else if (act === 'share-kolam') shareKolam();
    else if (act === 'share-greet-old') share(`${el.dataset.ta} நல்வாழ்த்துகள்!\nHappy ${el.dataset.en}!${S.name ? '\n— ' + S.name + ' & family' : ''}\n\nThingal: Tamil Calendar`);
    else if (act === 'share-app') share(PL('Thingal: Tamil Calendar — panchangam, good times and viratham reminders for your city.', 'திங்கள்: தமிழ் நாள்காட்டி — உங்கள் ஊருக்கான பஞ்சாங்கம், நல்ல நேரம், விரத நினைவூட்டல்.') + '\n' + ((window.NN_CONFIG || {}).playStore || ''));
    else if (act === 'reward') openReward(el.dataset.k);
    else if (act === 'ov-close') { const o = document.querySelector('.ov'); if (o) o.remove(); render(); }
    else if (act === 'lwcc') { lwCC = el.dataset.c; render(); }
    else if (act === 'share-lw') shareLW(el.dataset.y, el.dataset.m, el.dataset.c);
    else if (act === 'buy') { if (window.Platform && Platform.isNative) Platform.buy(el.dataset.plan).then((r) => r === 'unavailable' && toast(t('Not available yet. Please try later.', 'இப்போது கிடைக்கவில்லை.'))); else window.open((window.NN_CONFIG || {}).playStore, '_blank', 'noopener'); }
    else if (act === 'restore') Platform.restorePurchases().then(() => toast(t('Purchases checked', 'வாங்கியவை சரிபார்க்கப்பட்டன')));
    else if (act === 'save-profile') { const v = { date: val('f-date'), time: val('f-time'), place: val('f-place') }; S.name = val('f-name'); S.birth = v.date ? v : null; save(); toast(t('Saved', 'சேமிக்கப்பட்டது')); history.back(); }
    else if (act === 'clear-profile') { S.birth = null; save(); history.back(); }
    else if (act === 'save-family' && el.dataset.i === undefined && !canAddFam()) go('#premium');   // editing an existing member is always allowed
    else if (act === 'save-family' && el.dataset.i === undefined && (S.family || []).length >= 10) toast(t('Up to 10 family members', '10 பேர் வரை சேர்க்கலாம்'));
    else if (act === 'save-family') { const v = { name: val('f-name'), rel: val('f-rel'), date: val('f-date'), time: val('f-time'), place: val('f-place') }; if (!v.name) { toast(t('Add a name', 'பெயர் சேர்க்கவும்')); return; } if (el.dataset.i !== undefined && S.family[+el.dataset.i]) { Object.assign(S.family[+el.dataset.i], v); toast(t('Saved', 'சேமிக்கப்பட்டது')); } else S.family.push(v); save(); history.back(); }
    else if (act === 'pg-open') { pgOpen = pgOpen === el.dataset.id ? null : el.dataset.id; render(); }
    else if (act === 'pg-temple') { pgTOpen = el.dataset.id; render(); setTimeout(() => { const tg = document.getElementById('pgt-' + pgTOpen); if (tg) { tg.scrollIntoView({ behavior: 'smooth', block: 'center' }); tg.classList.add('flash'); setTimeout(() => tg.classList.remove('flash'), 1400); } }, 60); }
    else if (act === 'pg-topen') { pgTOpen = pgTOpen === el.dataset.id ? null : el.dataset.id; render(); }
    else if (act === 'pg-all') { pgAll = true; render(); }
    else if (act === 'pg-tall') { pgTAll = true; render(); }
    else if (act === 'm-clear') { readSide('g'); readSide('b'); mSide[el.dataset.sd] = { mode: mSide[el.dataset.sd].mode }; render(); }
    else if (act === 'm-new') { mSide.g = { mode: 'birth' }; mSide.b = { mode: 'birth' }; mRes = null; mEdit = false; render(); window.scrollTo(0, 0); }
    else if (act === 'm-edit') { mEdit = true; render(); window.scrollTo(0, 0); }
    else if (act === 'm-mode') { readSide('g'); readSide('b'); mSide[el.dataset.sd].mode = el.dataset.v; render(); }
    else if (act === 'm-fill') { readSide('g'); readSide('b'); const x = personList().find((q) => q.k === el.dataset.k); if (x) Object.assign(mSide[el.dataset.sd], { mode: 'birth', name: x.n, date: x.b.date, time: x.b.time || '', place: x.b.place || S.city }); render(); }
    else if (act === 'm-check') runMatch();
    else if (act === 'mg-share' || act === 'mg-say') { const d = MARGAZHI.forDay(+el.dataset.n), sv = !!el.dataset.sv, v = sv ? d.sv.v : d.tp, nmv = sv ? (d.sv.k === 'tv' ? 'திருவெம்பாவை' : 'திருப்பள்ளியெழுச்சி') : 'திருப்பாவை', vn = sv ? d.sv.n : +el.dataset.n;
      if (act === 'mg-say') { if (window.Platform) Platform.speak(v.l.join('. '), 'ta-IN', 'mg', spkOpt(false)); } else share(`மார்கழி ${vn} · ${nmv} ${vn}\n\n${v.l.join('\n')}\n\n${PL(v.m[1], v.m[0])}`); }
    else if (act === 'rcx-add') { const inp = document.getElementById('rcx-in'), v = inp && inp.value.trim(); if (!v) { inp && inp.focus(); return; } S.rcx = S.rcx || {}; (S.rcx[el.dataset.id] = S.rcx[el.dataset.id] || []).push(v); save(); render(); const n = document.getElementById('rcx-in'); if (n) n.focus(); }
    else if (act === 'rcx-del') { const L2 = (S.rcx || {})[el.dataset.id] || []; L2.splice(+el.dataset.j, 1); save(); render(); }
    else if (act === 'rc-send') { const r = RC.get(el.dataset.id), own = (S.rcx || {})[el.dataset.id] || [], E = S.lang === 'en', T2 = (a) => (E ? a[1] : a[0]);   // v1.17.2: the whole recipe as one picture
      sendPic(() => ART.recipeCard({ kicker: E ? 'Padaiyal recipe' : 'படையல் சமையல்', title: E ? r.en : r.ta, sub: `${r.min} ${E ? 'min' : 'நிமிடம்'} · ${T2(r.makes)}`, icon: r.icon,
        ingH: E ? 'You need' : 'தேவையானவை', ing: r.ing.map((g) => [E ? g[1] : g[0], E ? g[3] : g[2]]), own, stepH: E ? 'Method' : 'செய்முறை', steps: r.steps.map(T2), tip: r.tip ? T2(r.tip) : '' }),
        `recipe-${el.dataset.id}.png`, `${PL(r.en, r.ta)}${shareTag()}`); }
    else if (act === 'rp-open') { const r = +el.dataset.r; rpOpen = rpOpen === r ? null : r; render(); }
    else if (act === 'rp-mine') { S.myRasi = +el.dataset.r; save(); toast(t('Saved as your rasi', 'உங்கள் ராசியாகச் சேமிக்கப்பட்டது')); render(); window.scrollTo(0, 0); }
    else if (act === 'sm-side') { sm.side = el.dataset.v; sm.open = null; render(); }
    else if (act === 'sm-open') { sm.open = sm.open === el.dataset.k ? null : el.dataset.k; render(); }
    else if (act === 'sm-check') { const [s2, r] = el.dataset.k.split('.').map(Number), mine = { mode: 'star', star: String(sm.star), rasi: String(sm.rasi) }, other = { mode: 'star', star: String(s2), rasi: String(r) };
      mSide.g = sm.side === 'g' ? mine : other; mSide.b = sm.side === 'g' ? other : mine; mRes = null; location.hash = '#match'; }
    else if (act === 'm-open') { const m = S.matches[+el.dataset.i]; mRes = { g: m.g, b: m.b, p: AS.porutham(m.g, m.b) }; mEdit = false; render(); window.scrollTo(0, 0); }
    else if (act === 'm-del') { S.matches.splice(+el.dataset.i, 1); save(); render(); }
    else if (act === 'm-share' && mRes) { const r = mRes, en = S.lang === 'en';
      sendPic(() => ART.sheet({ icon: 'muhurtham', title: PL(`Porutham ${r.p.total} / 10`, `பொருத்தம் ${r.p.total} / 10`), sub: `${r.g.name || PL('Bride', 'பெண்')} · ${r.b.name || PL('Groom', 'ஆண்')}`,
        groups: [{ rows: [{ l: r.g.name || PL('Bride', 'பெண்'), v: `${SN(r.g.star)} · ${RS(r.g.rasi)}` }, { l: r.b.name || PL('Groom', 'ஆண்'), v: `${SN(r.b.star)} · ${RS(r.b.rasi)}` }] },
          { head: PL('The 10 poruthams', '10 பொருத்தங்கள்'), rows: r.p.list.map((x) => ({ l: PL(PNAME[x.id][0], PNAME[x.id][1]), v: x.s === 1 ? PL('✓ Matches', '✓ உண்டு') : x.s ? PL('½ Partly', '½ பாதி') : PL('✗ No', '✗ இல்லை'), tone: x.s === 1 ? 'good' : x.s ? 'gold' : 'bad' })) }],
        note: PL('Please confirm with your family astrologer.', 'குடும்ப ஜோதிடரிடம் உறுதி செய்து கொள்ளுங்கள்.') }), 'porutham.png', ''); }
    else if (act === 'share-jath') shareJath(el.dataset.k, !!el.dataset.pdf);
    else if (act === 'bk-save') backupFile();
    else if (act === 'bk-load') restoreFile();
    else if (act === 'rm-done') { if (window.Platform) Platform.haptic(); remMark(el.dataset.k, el.dataset.key); planNotifications(); render(); }
    else if (act === 'w-add' || act === 'w-sub') { if (window.Platform) Platform.haptic(); const hit = addGlass(el.dataset.k, act === 'w-add' ? 1 : -1); render.play = hit; render(); if (hit) toast(t('Well done! Today’s water goal is complete 🎉', 'அருமை! இன்றைய தண்ணீர் இலக்கு முடிந்தது 🎉')); }
    else if (act === 'w-on') { S.water.on = !S.water.on; if (S.water.on && window.Platform) Platform.notifyPermission(); save(); planNotifications(); render(); }
    else if (act === 'w-set') { S.water[el.dataset.f] = +el.dataset.v; save(); planNotifications(); render(); }
    else if (act === 'rm-exact') { if (window.Platform) Platform.exactAlarm().then((v) => { remExactOk = v; planNotifications(); render(); }); }
    else if (act === 'rf') { readRemForm(); const f = scrRem.f, k = el.dataset.f, v = el.dataset.v; f[k] = ['days', 'wd', 'md'].includes(k) ? +v : v; render(); }
    else if (act === 'rf-slot') { readRemForm(); const f = scrRem.f, i = +el.dataset.i, has = f.times.findIndex((x) => slotIdx(x) === i); if (has >= 0) f.times.splice(has, 1); else f.times.push(SLOT[i][0]); f.times.sort((a2, b3) => hhmm(a2) - hhmm(b3)); render(); }
    else if (act === 'rf-pre') { readRemForm(); const p2 = PRESET.find((x) => x[0] === el.dataset.v), f = scrRem.f; f.title = t(p2[1], p2[2]); f.rep = p2[3]; f.time = p2[4]; if (p2[0] === 'gas') f.md = 5; if (p2[0] === 'eb') f.md = 10; if (p2[0] === 'rent') f.md = 1; if (p2[0] === 'temple') f.tev = 'pradosham'; render(); }
    else if (act === 'rf-save') { readRemForm(); const f = scrRem.f;
      if (f.kind === 'pill' && !f.name) { toast(t('Enter the pill name', 'மாத்திரை பெயரைச் சேர்க்கவும்')); return; }
      if (f.kind === 'pill' && !(f.times || []).length) { toast(t('Pick at least one time', 'குறைந்தது ஒரு நேரம் தேர்வு செய்யவும்')); return; }
      if (f.kind === 'task' && !f.title) { toast(t('Enter the task', 'வேலையைச் சேர்க்கவும்')); return; }
      S.rems = S.rems || []; if (!f.id) { f.id = rid(); S.rems.push(f); } else { const i = S.rems.findIndex((r) => r.id === f.id); if (i >= 0) S.rems[i] = f; else S.rems.push(f); }
      scrRem.route = null; save(); if (window.Platform) Platform.notifyPermission(); planNotifications(); toast(t('Saved. We will remind you.', 'சேமிக்கப்பட்டது. நினைவூட்டுவோம்.')); history.back(); }
    else if (act === 'rf-del') { if (!scrRem.del) { scrRem.del = true; render(); return; } S.rems = (S.rems || []).filter((r) => r.id !== scrRem.f.id); scrRem.route = null; save(); planNotifications(); toast(t('Removed', 'நீக்கப்பட்டது')); history.back(); }
    else if (act === 'nt-today') { const td = today(), k = keyOf(td.y, td.m, td.d); noteCard.open = k; go('#day/' + k); }
    else if (act === 'nt-open') { noteCard.open = el.dataset.k; render(); const ta = document.getElementById('nt-in'); if (ta) ta.focus(); }
    else if (act === 'pshare') { const g = POOJA.get(el.dataset.g), left = g.items.map((it, i) => [it, i]), L2 = (x) => t(x[1], x[0]), own = (S.pjx || {})[g.id] || [];   // v1.17.2: no tick boxes — the whole list goes
      share(`🪔 ${t(g.en, g.ta)} — ${t('things to get', 'வாங்க வேண்டியவை')}\n` + [...left.map(([it]) => L2(it)), ...own].map((x) => '▫️ ' + x).join('\n')); }
    else if (act === 'pjx-add') { const inp = document.getElementById('pjx-in'), v = inp && inp.value.trim(); if (!v) { inp && inp.focus(); return; } S.pjx = S.pjx || {}; (S.pjx[el.dataset.g] = S.pjx[el.dataset.g] || []).push(v); save(); render(); const n = document.getElementById('pjx-in'); if (n) n.focus(); }
    else if (act === 'pjx-del') { const L = (S.pjx || {})[el.dataset.g] || [], j = +el.dataset.j; L.splice(j, 1); S.tick[el.dataset.g] = (S.tick[el.dataset.g] || []).filter((x) => typeof x === 'number').concat((S.tick[el.dataset.g] || []).filter((x) => typeof x === 'string' && +x.slice(1) !== j).map((x) => +x.slice(1) > j ? 'x' + (+x.slice(1) - 1) : x)); save(); render(); }
    else if (act === 'preset') { S.tick[el.dataset.g] = []; save(); render(); }
    else if (act === 'vc-pick') { S.voice = el.dataset.v || ''; save(); render(); }
    else if (act === 'vc-play') { const v = el.dataset.v || ''; const again = vcPlay === v; spkStop(); if (again) return;
      const td0 = today(), keepL = S.lang; S.lang = 'ta'; let smp; try { smp = speakText(td0).split('. ').slice(0, 2).join('. ') + '.'; } finally { S.lang = keepL; }   // the picker is for the Tamil voice: the sample is always Tamil
      vcPlay = v; spkId = 'sample-' + Date.now(); el.classList.add('on'); el.innerHTML = `${I.stop}${t('Stop', 'நிறுத்து')}`;
      Platform.speak(smp, 'ta-IN', spkId, { voice: v, rate: S.vRate === 'slow' ? 0.82 : 0.92 }); }
    else if (act === 'vc-more') { if (Platform.voiceSettings) Platform.voiceSettings(); vcList = null; }
    else if (act === 'speak') { const k = el.dataset.k; if (spkKey === k) { spkStop(); return; }
      spkStop(); spkKey = k; spkId = k + '-' + Date.now(); const [y, m, d] = k.split('-').map(Number); el.classList.add('on'); el.innerHTML = I.stop;
      Platform.speak(speakText({ y, m, d }), S.lang === 'en' ? 'en-IN' : 'ta-IN', spkId, spkOpt(S.lang === 'en')).then((r) => { if (r === 'nolang') { spkKey = null; el.classList.remove('on'); toast(t('Install the Tamil voice: Settings › Text-to-speech › Google › Tamil', 'தமிழ் குரலை நிறுவவும்: Settings › Text-to-speech › Google › தமிழ்')); } else if (r !== 'ok') { spkKey = null; el.classList.remove('on'); toast(t('Voice not available on this phone', 'இந்தப் போனில் குரல் வசதி இல்லை')); } }); }
    else if (act === 'mem-del') { if (scrMember.del !== el.dataset.i) { scrMember.del = el.dataset.i; render(); return; } S.family.splice(+el.dataset.i, 1); scrMember.del = null; save(); toast(t('Removed', 'நீக்கப்பட்டது')); history.back(); }
    else if (act === 'hist-more') { histCard.open = el.dataset.k || null; render(); }
    else if (act === 'date-kind') { scrDates.vals = { ...scrDates.vals, name: val('d-name'), date: val('d-date'), time: val('d-time') }; scrDates.kind = el.dataset.v; render(); }
    else if (act === 'date-by') { scrDates.vals = { ...scrDates.vals, name: val('d-name'), date: val('d-date'), time: val('d-time') }; scrDates.by = el.dataset.v; render(); }
    else if (act === 'save-date') { const e = { name: val('d-name'), kind: scrDates.kind || 'birthday', date: val('d-date'), time: val('d-time') }; if ((scrDates.kind || 'birthday') === 'birthday') e.by = scrDates.by || 'english';
      if (!e.name) { toast(t('Add a name', 'பெயர் சேர்க்கவும்')); return; } if (!/^\d{4}-\d\d-\d\d$/.test(e.date)) { toast(t('Pick the date', 'தேதியைத் தேர்ந்தெடுக்கவும்')); return; }
      if (scrDates.edit != null && S.dates[scrDates.edit]) S.dates[scrDates.edit] = e; else S.dates.push(e);
      scrDates.route = null; save(); planNotifications(); toast(t('Saved. We will remind you.', 'சேமிக்கப்பட்டது. நினைவூட்டுவோம்.')); history.back(); }
    else if (act === 'date-del') { if (!scrDates.del) { scrDates.del = true; render(); return; }
      if (scrDates.edit != null) S.dates.splice(scrDates.edit, 1); scrDates.route = null; save(); planNotifications(); toast(t('Removed', 'நீக்கப்பட்டது')); history.back(); }
    else if (act === 'vsel') { vSel = vSel === el.dataset.k ? null : el.dataset.k; render(); }
    else if (act === 'vlog') { S.vlog = S.vlog || {}; S.vlog[el.dataset.k] = +el.dataset.v; vSel = null; if (+el.dataset.v && window.Platform) Platform.haptic(); save(); render.play = true; render(); if (+el.dataset.v) { toast(t('A lamp is lit 🪔', 'விளக்கு ஏற்றப்பட்டது 🪔')); askReview(); } }
    else if (act === 'ptick') { const g = el.dataset.g, i = el.dataset.i[0] === 'x' ? el.dataset.i : +el.dataset.i, L = S.tick[g] = S.tick[g] || []; const j = L.indexOf(i); if (j < 0) L.push(i); else L.splice(j, 1); if (window.Platform) Platform.haptic(); save(); render(); }
    else if (act === 'fam-del') { S.family.splice(+el.dataset.i, 1); save(); render(); }
    else if (act === 'reset') { S.onboarded = false; ob = 0; save(); go('#welcome'); }
    else if (act === 'ob-lang') { S.lang = el.dataset.v; save(); render(); }
    else if (act === 'ob-next') { ob++; render(); }
    else if (act === 'ob-skip' || act === 'ob-done') { if (window.Platform) Platform.notifyPermission(); if (act === 'ob-done') { const v = { date: val('f-date'), time: val('f-time'), place: val('f-place') }; S.name = val('f-name'); S.birth = v.date ? v : null; } S.onboarded = true; save(); location.replace('#today'); render(); }
  });
  async function locate() {
    const p = window.Platform ? await Platform.locate() : null;
    if (!p) { toast(t('Location not allowed. Choose a city.', 'அனுமதி இல்லை. நகரம் தேர்வு செய்யவும்.')); return; }
    let best = null, bd = 1e9;
    NN.CITIES.forEach((c) => { const d = Math.hypot(c.lat - p.lat, (c.lon - p.lon) * Math.cos(p.lat * Math.PI / 180)); if (d < bd) { bd = d; best = c; } });
    if (best) { setCity(best.id); toast(t('Nearest city: ', 'அருகிலுள்ள நகரம்: ') + best.en); }
  }
  // swipe left/right on day sheet and month
  let sx = null, sy = null;
  document.addEventListener('touchstart', (e) => { if (!swipe || e.target.closest('.deck,.hscroll,input,select')) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', (e) => { if (sx == null || !swipe) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) { const to = dx < 0 ? swipe[2] : swipe[1]; if (to) location.replace(`#${swipe[0]}/${to}`); } sx = null; }, { passive: true });

  window.addEventListener('hashchange', () => { if ((spkKey && location.hash.indexOf('#day/' + spkKey) !== 0) || (vcPlay != null && location.hash.indexOf('#settings') !== 0)) spkStop(); });
  if (window.Platform && Platform.onSpeakDone) Platform.onSpeakDone(spkEnded);
  window.addEventListener('hashchange', render);
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => S.theme === 'system' && render());

  /* Festival years take ~1 s each: compute after the first paint, then cache on the phone. */
  function warm() {
    const td = today(), need = [[evCity(), td.y], [evCity(), td.y + 1]];
    if (abroad() && S.showIndia) need.push([NN.cityById('chennai'), td.y], [NN.cityById('chennai'), td.y + 1]);
    const todo = need.filter(([c, y]) => !NN.eventsFor(c, y));
    if (!todo.length) return;
    if (warm.busy) return; warm.busy = true;
    Promise.all(todo.map(([c, y]) => NN.computeYearAsync(c, y))).then(() => { warm.busy = false; memo.clear(); render(); });
  }
  /* Android back button: close a pop-up, go back, or leave the app from Today. */
  window.addEventListener('nn-back', () => {
    const ov = document.querySelector('.ov'); if (ov) { ov.remove(); return; }
    const r = location.hash.replace('#', '').split('/')[0];
    if (!r || r === 'today' || r === 'welcome') Platform.exitApp(); else if (['month', 'me', 'explore', 'vir'].includes(r)) location.replace('#today'); else history.back();
  });
  const openTapped = () => { if (window.Platform && Platform.tappedRoute) Platform.tappedRoute().then((r) => { if (r && r !== location.hash) location.hash = r; }); };
  /* Typing in a box? Don't redraw under the person's fingers (it would wipe what they typed). */
  const busy = () => { const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    return [...document.querySelectorAll('#app main input:not([type=checkbox]):not([type=radio]), #app main textarea')].some((e) => e.value !== e.defaultValue); };
  let lastDay = todayKey();
  window.addEventListener('nn-resume', () => {
    // keep the worked-out days unless the date has changed, so coming back to the app is instant
    const d = todayKey(), newDay = d !== lastDay; lastDay = d;
    if (newDay) { memo.clear(); lwMemo.clear(); warm(); }
    if (newDay || !busy()) render(); planNotifications(); openTapped(); takeWidgetActs();
  });
  (async function boot() {
    if (window.Platform && Platform.isNative && !localStorage.getItem('nn.s.v1')) {
      const saved = await Platform.restore('nn.s.v1');
      if (saved) { try { S = Object.assign({}, DEF, JSON.parse(saved)); S.rem = Object.assign({}, DEF.rem, S.rem); localStorage.setItem('nn.s.v1', saved); } catch (e) {} }
    }
    applyTheme(); if (window.Platform) await Platform.init({ dark: document.documentElement.dataset.theme === 'dark' });
    render(); warm(); openTapped(); takeWidgetActs();
    if (window.Platform) Platform.initBilling((owned) => { if (owned !== !!S.premium) { S.premium = owned; save(); render(); } });
    setTimeout(planNotifications, 2500);
  })();
  // the Today page clock: once a minute, only while the app is on screen (never in the background)
  setInterval(() => { if (!document.hidden && !window.__nnBg && !busy() && /^#?(today)?$/.test(location.hash.replace('#', ''))) render(); }, 60000);
})();
