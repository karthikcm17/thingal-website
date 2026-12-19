/* Thingal festival icons: one painted icon per festival or viratham, stored in art/fest/*.webp.
   Used on cards, the day page, lists and pooja guides — never on the month grid.
   Two levels:
   - Sym.forEvents() gives the day's "kind" keys (vinayagar, murugan, ...) which drive the one-line meaning notes;
   - Sym.icon(eventId) / Sym.svg(key) pick the actual picture, most specific first (Thaipusam has its own icon, plain Sashti gets the vel). */
(function (root) {
  'use strict';
  // kind of day → used for the meaning line on the day page (first match wins)
  const BY = [
    ['vinayagar', ['sankatahara', 'chathurthi', 'vinayagar']],
    ['murugan', ['sashti', 'skanda', 'thaipusam', 'panguniuthiram', 'vaikasivisakam']],
    ['nandi', ['pradosham']],
    ['sivan', ['shivaratri_m', 'shivaratri', 'arudra', 'maasimagam', 'kedaragowri']],
    ['perumal', ['ekadasi', 'thiruvonam', 'vaikunta', 'krishna', 'ramanavami']],
    ['karthigai', ['karthigai', 'deepam']],
    ['ama', ['amavasai', 'aadiamavasai', 'thaiamavasai', 'mahalaya']],
    ['pour', ['pournami', 'chithrapournami']],
  ];
  const ORDER = ['pour', 'ama', 'vinayagar', 'murugan', 'nandi', 'sivan', 'perumal', 'karthigai', 'muhurtham'];

  // event id → icon file (art/fest/<name>.webp)
  const ICON = {
    sashti: 'vel', panguniuthiram: 'panguniuthiram', vaikasivisakam: 'visakam',
    thaipusam: 'thaipusam', skanda: 'skanda',
    pradosham: 'nandi', mattu: 'thiruvalluvar',
    shivaratri: 'mahashivaratri', shivaratri_m: 'masasivaratri', maasimagam: 'maasimagam', aanithiru: 'aanithiru',
    arudra: 'arudra',
    ekadasi: 'namam', ramanavami: 'ramanavami', hanuman: 'hanuman',
    vaikunta: 'vaikunta', thiruvonam: 'thiruvonam',
    sankatahara: 'sankatahara', chathurthi: 'chathurthi', vinayagar: 'vinayagar',
    karthigai: 'kiruthigai', deepam: 'deepam', deepavali: 'deepavali',
    pongal: 'pongal', kaanum: 'uzhavar', bhogi: 'thoranam', puthandu: 'puthandu', ugadi: 'ugadi',
    amavasai: 'ama', aadiamavasai: 'aadiamavasai', thaiamavasai: 'thaiamavasai', mahalaya: 'tharpanam',
    pournami: 'pour', chithrapournami: 'chithrapournami',
    navaratri: 'golu', ayudha: 'ayudha', vijaya: 'vijaya',
    varalakshmi: 'varalakshmi', aadivelli: 'aadivelli', aadipooram: 'aadipooram', karadaiyan: 'karadaiyan', kedaragowri: 'kedaragowri',
    krishna: 'krishna', aadiperukku: 'aadiperukku', vastu: 'vastu',
    goodfriday: 'goodfriday', easter: 'easter', christmas: 'christmas', velankanni: 'velankanni',
  };
  // public holidays have no id: their picture comes from the name (Christian, Muslim, national days, New Year).
  // Republic / Independence pictures are India's (Red Fort, India Gate), so only for Indian holidays.
  const BY_NAME = [
    [/Independence Day/, 'independence', 'IN'], [/Republic Day/, 'republic', 'IN'],
    [/Good Friday|Karfreitag/, 'goodfriday'], [/Easter|Ostermontag|Pâques/, 'easter'], [/Christmas|Noël|Weihnachtstag/, 'christmas'],
    [/Ramzan|Eid ul-Fitr|Id-Ul-Fitr|Eid Al Fitr|Hari Raya Puasa/i, 'ramzan'], [/Bakrid|Idul Adha|Eid Al Adha|Hari Raya Haji/i, 'bakrid'],
    [/Milad|Prophet/, 'milad'], [/Muharram|Hijri New Year/, 'muharram'],
    [/^(New Year(’s Day)?( \(day 2\))?|New Year’s Day \d{4} \(observed\)|Jour de l’an|Neujahr)$/, 'newyear'],
    // Hindu and Tamil holidays share the festival pictures
    [/Uzhavar/i, 'uzhavar'], [/Pongal/i, 'pongal'], [/Thiruvalluvar/, 'thiruvalluvar'], [/Thaip(u|oo)sam/i, 'thaipusam'],
    [/Tamil New Year/, 'puthandu'], [/Telugu New Year|Ougadi|Ugadi/, 'ugadi'], [/Krishna Jayant|Janmashtami|Gokulashtami/i, 'krishna'],
    [/Vinayagar|Vinayakar|Ganesh Chat/i, 'vinayagar'], [/Ayudha|Ayutha/i, 'ayudha'], [/Vijaya ?dasami/i, 'vijaya'], [/Deepavali|Divali|Diwali/i, 'deepavali'],
    [/Shivarat|Sivarat|Shivaratree/i, 'sivan'], [/Poya|Vesak|Wesak/, 'pour'], [/Chinese New Year|Spring Festival/, 'newyear'],
    [/Mahavir/, 'mahavir'], [/Gandhi/, 'gandhi'], [/closing of accounts/i, 'bank'], [/May Day|Labou?r Day|Workers|Fête du Travail|Tag der Arbeit/, 'mayday'],
  ];
  const byName = (en, cc) => { if (!en) return null; const r = BY_NAME.find(([re, , only]) => re.test(en) && (!only || !cc || cc === only)); return r ? r[1] : null; };
  // any other public holiday (it has a country, no id): the common holiday picture
  const holPic = (e) => byName(e.en, e.cc) || (e.cc ? 'f-holiday' : null);
  // feature pictures (Explore tiles, greeting chooser, notification tiles)
  const FEAT = ['f-pooja', 'f-horai', 'f-fest', 'f-holiday', 'f-family', 'f-remind', 'f-kural', 'f-porutham', 'f-jathagam', 'f-rasi', 'f-baby',
    'bday', 'anniv', 'lamp', 'lotus-dark', 'lotus-light', 'q-month', 'q-nalla', 'q-leave', 'q-greet', 'thiruvalluvar', 'uzhavar', 'bank', 'mahavir', 'mayday', 'gandhi', 'newyear', 'republic', 'independence', 'ramzan', 'bakrid', 'milad', 'muharram'];
  // a "kind" key, used where only the kind is known (lists, pooja guides)
  const KIND = { vinayagar: 'sankatahara', murugan: 'vel', nandi: 'nandi', sivan: 'sivan', perumal: 'namam', karthigai: 'kiruthigai', ama: 'ama', pour: 'pour', muhurtham: 'muhurtham' };
  // v1.16.3: every picture is now painted on its own white disc, so none needs the extra cream disc (class od) any more
  const DISC = new Set([]);
  const OCC = ['vastu', 'tharpanam', 'panchangam', 'occ-house', 'occ-marriage', 'occ-vehicle', 'occ-business', 'occ-naming', 'occ-travel', 'occ-gold', 'occ-ear', 'occ-valai'];
  const FILES = new Set(Object.values(ICON).concat(Object.values(KIND), OCC, FEAT));

  function forEvents(evs, muhurtham) {
    const out = new Set();
    (evs || []).forEach((e) => { const b = BY.find(([, ids]) => ids.includes(e.id)); if (b) out.add(b[0]); });
    if (muhurtham) out.add('muhurtham');
    return ORDER.filter((s) => out.has(s));
  }
  const fileOf = (key) => (FILES.has(key) ? key : KIND[key] || ICON[key] || null);
  const img = (f, cls) => `<img class="${cls || 'sym'} fi${DISC.has(f) ? ' od' : ''}" src="art/fest/${f}.webp" alt="" aria-hidden="true" loading="lazy" decoding="async">`;
  /** picture for a kind key, an icon name or an event id; '' when there is none */
  const svg = (key, cls) => { const f = fileOf(key); return f ? img(f, cls) : ''; };
  /** icon name for an event id, or null */
  const icon = (id) => ICON[id] || null;
  /** the best icon for a list of events (first event that has one) */
  const iconFor = (evs) => { for (const e of evs || []) { if (ICON[e.id]) return ICON[e.id]; if (!e.id || /^h-/.test(e.id)) { const n = holPic(e); if (n) return n; } } return null; };

  root.Sym = { forEvents, svg, icon, iconFor, byName, file: fileOf, has: (id) => !!ICON[id], disc: (f) => DISC.has(f), mount() {}, NAMES: { vinayagar: ['Vinayagar', 'விநாயகர்'], murugan: ['Murugan', 'முருகன்'], nandi: ['Pradosham', 'பிரதோஷம்'], sivan: ['Sivan', 'சிவன்'], perumal: ['Perumal', 'பெருமாள்'], karthigai: ['Karthigai', 'கிருத்திகை'], ama: ['Amavasai', 'அமாவாசை'], pour: ['Pournami', 'பௌர்ணமி'], muhurtham: ['Subha Muhurtham', 'சுப முகூர்த்தம்'] } };
})(typeof window !== 'undefined' ? window : globalThis);
