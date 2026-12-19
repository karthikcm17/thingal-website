/* Thingal — art: festival medallions (original symbol art, in the spirit of Tamil printed calendars),
   emoji icons for lists, the mango-leaf thoranam, confetti, and share-image cards drawn on canvas.
   Colours only come from theme tokens (CSS variables). */
(function () {
  'use strict';
  const v = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  /* ---------- symbols (64×64, drawn in --med-ink / --med-2nd) ---------- */
  const INK = 'style="fill:var(--med-ink)"', RED = 'style="fill:var(--med-2nd)"', SINK = 'fill="none" style="stroke:var(--med-ink)"';
  const SYM = {
    // Shiva: lingam with three lines of holy ash, crescent moon above
    shiva: `<path d="M38.5 10.5a7 7 0 1 0 2 10.5 5.6 5.6 0 1 1-2-10.5z" ${INK}/><path d="M24 47V31a8 8 0 0 1 16 0v16z" ${INK}/><path d="M26.5 34h11M26.5 37.5h11M26.5 41h11" style="stroke:var(--med-1)" stroke-width="1.6" stroke-linecap="round"/><circle cx="32" cy="37.5" r="1.6" ${RED}/><path d="M12 47h40a3 3 0 0 1 0 6H12a3 3 0 0 1 0-6z" ${INK}/><path d="M50 49l6 2-6 2z" ${INK}/>`,
    // Murugan: the Vel (spear), with three dots of kumkum
    murugan: `<path d="M32 6c7 8 8.5 16 0 25-8.5-9-7-17 0-25z" ${INK}/><path d="M32 12c3 4 3.5 8 0 12.5-3.5-4.5-3-8.5 0-12.5z" style="fill:var(--med-1)"/><circle cx="32" cy="18.5" r="2" ${RED}/><rect x="30.6" y="30" width="2.8" height="28" rx="1.4" ${INK}/><path d="M26 33h12" ${SINK} stroke-width="2.6" stroke-linecap="round"/><circle cx="32" cy="36" r="2.4" ${INK}/>`,
    // Perumal: the Thiru namam
    perumal: `<path d="M20 12v20a12 12 0 0 0 24 0V12" ${SINK} stroke-width="5.5" stroke-linecap="round"/><path d="M32 16v24" style="stroke:var(--med-2nd)" stroke-width="4" stroke-linecap="round"/><path d="M24 52h16" ${SINK} stroke-width="3" stroke-linecap="round"/>`,
    // Vinayagar: the Pillaiyar suzhi "உ" with a modak below
    vinayagar: `<text x="32" y="38" text-anchor="middle" font-family="NotoTamil, sans-serif" font-size="30" font-weight="500" ${INK}>உ</text><path d="M24 50c0-5 3.5-8 8-10 4.5 2 8 5 8 10z" ${INK}/><path d="M28 45l4-4 4 4" style="stroke:var(--med-1)" stroke-width="1.4" fill="none"/>`,
    // Amman: lotus with kumkum dot
    amman: `<circle cx="32" cy="14" r="3.4" ${RED}/><path d="M32 22c5 6 5 14 0 22-5-8-5-16 0-22z" ${INK}/><path d="M30 44c-8-2-12-9-12-16 6 2 10 7 12 16zM34 44c8-2 12-9 12-16-6 2-10 7-12 16z" ${INK}/><path d="M28 45c-8 1-14-3-17-8 6-1 12 1 17 8zM36 45c8 1 14-3 17-8-6-1-12 1-17 8z" ${INK} opacity=".8"/><path d="M16 50h32" ${SINK} stroke-width="2.4" stroke-linecap="round"/>`,
    // Agal vilakku: lamp with a flickering flame
    diya: `<g class="flame"><path d="M32 10c5 7 6 12 0 18-6-6-5-11 0-18z" style="fill:var(--marigold)"/><path d="M32 17c2 3 2.4 5.5 0 8-2.4-2.5-2-5 0-8z" style="fill:var(--med-1)"/></g><path d="M12 34h40c-2 10-10 16-20 16s-18-6-20-16z" ${INK}/><path d="M44 34l10-4-4 6z" ${INK}/><path d="M26 54h12" ${SINK} stroke-width="3" stroke-linecap="round"/>`,
    // Pongal pot overflowing, with sugarcane
    pongal: `<path d="M50 8L44 56" style="stroke:var(--leaf)" stroke-width="3" stroke-linecap="round"/><path d="M47 22l6-4M46 32l-6-3" style="stroke:var(--leaf)" stroke-width="2" stroke-linecap="round"/><path d="M14 28c2-6 6-8 9-5 2-5 8-6 10-1 3-4 9-2 9 4z" style="fill:var(--med-1);stroke:var(--med-ink)" stroke-width="1.4"/><path d="M16 28h26l-1 4c5 4 6 10 3 15-3 6-8 8-15 8s-12-2-15-8c-3-5-2-11 3-15z" ${INK}/><path d="M17 40h24" style="stroke:var(--med-2nd)" stroke-width="2.4"/><path d="M19 44h20" style="stroke:var(--med-1)" stroke-width="1.6" stroke-dasharray="2 3"/>`,
    full: `<circle cx="32" cy="32" r="17" style="fill:var(--moon-lit)"/><circle cx="26" cy="27" r="3" style="fill:var(--med-1)" opacity=".7"/><circle cx="37" cy="37" r="4" style="fill:var(--med-1)" opacity=".6"/>`,
    new: `<circle cx="32" cy="32" r="17" fill="none" style="stroke:var(--med-ink)" stroke-width="2.4" stroke-dasharray="3 4"/><circle cx="32" cy="32" r="11" ${INK} opacity=".85"/>`,
    star6: `${[0, 60, 120, 180, 240, 300].map((a) => `<circle cx="32" cy="17" r="4" ${INK} transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="5" ${RED}/>`,
    krishna: `<path d="M12 44L52 22" ${SINK} stroke-width="5" stroke-linecap="round"/>${[0, 1, 2, 3].map((i) => `<circle cx="${22 + i * 6}" cy="${38.5 - i * 3.3}" r="1.2" style="fill:var(--med-1)"/>`).join('')}<path d="M40 8c8 3 12 10 10 18-6-2-11-9-10-18z" style="fill:var(--leaf)"/><circle cx="45" cy="16" r="3.2" style="fill:var(--accent-2)"/><circle cx="45" cy="16" r="1.4" ${INK}/>`,
    book: `<path d="M8 18c8-3 16-2 24 3v30c-8-5-16-6-24-3z" ${INK}/><path d="M56 18c-8-3-16-2-24 3v30c8-5 16-6 24-3z" ${INK} opacity=".85"/><path d="M14 26h12M14 31h12M38 26h12M38 31h12" style="stroke:var(--med-1)" stroke-width="1.5"/>`,
    bow: `<path d="M22 8c16 8 16 40 0 48" ${SINK} stroke-width="3.4" stroke-linecap="round"/><path d="M22 8v48" ${SINK} stroke-width="1.2"/><path d="M14 32h38" ${SINK} stroke-width="2.4"/><path d="M52 32l-6-4v8z" ${INK}/>`,
    mace: `<circle cx="32" cy="20" r="11" ${INK}/><path d="M24 15h16M23 21h18M25 27h14" style="stroke:var(--med-1)" stroke-width="1.4"/><rect x="30.4" y="30" width="3.2" height="24" rx="1.6" ${INK}/><circle cx="32" cy="7" r="2.5" ${INK}/>`,
    cross: `<rect x="28.5" y="8" width="7" height="48" rx="2" ${INK}/><rect x="16" y="20" width="32" height="7" rx="2" ${INK}/>`,
    crescent: `<path d="M38 12a20 20 0 1 0 0 40a24 24 0 0 1 0-40z" ${INK}/><path d="M44 26l1.6 4.4 4.6.2-3.6 2.8 1.3 4.5-3.9-2.6-3.9 2.6 1.3-4.5-3.6-2.8 4.6-.2z" ${INK}/>`,
    sun: `<circle cx="32" cy="34" r="10" ${INK}/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M32 14v6" ${SINK} stroke-width="3" stroke-linecap="round" transform="rotate(${a} 32 34)"/>`).join('')}<path d="M10 52h44" ${SINK} stroke-width="2.4" stroke-linecap="round"/>`,
  };
  SYM.house = `<path d="M10 30L32 12l22 18" ${SINK} stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 28v24h32V28" ${INK}/><rect x="28" y="38" width="8" height="14" rx="1" style="fill:var(--med-1)"/><circle cx="32" cy="8" r="2.6" ${RED}/>`;
  const BY_ID = {
    vastu: 'house', morning: 'sun',
    shivaratri: 'shiva', shivaratri_m: 'shiva', pradosham: 'shiva', arudra: 'shiva', aanithiru: 'shiva', maasimagam: 'shiva',
    sashti: 'murugan', skanda: 'murugan', thaipusam: 'murugan', panguniuthiram: 'murugan', vaikasivisakam: 'murugan', karthigai: 'star6',
    ekadasi: 'perumal', vaikunta: 'perumal', sankatahara: 'vinayagar', vinayagar: 'vinayagar',
    aadipooram: 'amman', navaratri: 'amman', vijaya: 'amman', aadiperukku: 'amman',
    deepam: 'diya', deepavali: 'diya', bhogi: 'diya', pongal: 'pongal', mattu: 'pongal', kaanum: 'pongal', puthandu: 'sun', ugadi: 'sun',
    pournami: 'full', chithrapournami: 'full', amavasai: 'new', aadiamavasai: 'new', thaiamavasai: 'new', mahalaya: 'new',
    krishna: 'krishna', ayudha: 'book', ramanavami: 'bow', hanuman: 'mace', christmas: 'cross', easter: 'cross', goodfriday: 'cross', velankanni: 'cross',
  };
  let uid = 0;
  /** A round festival medallion: gold rim, kolam dots ring, symbol in the middle. */
  function medallion(id, size, spin) {
    const s = SYM[BY_ID[id] || id] || SYM.diya, g = 'mg' + (++uid);
    const dots = Array.from({ length: 16 }, (_, i) => `<circle cx="32" cy="3.4" r="1" transform="rotate(${i * 22.5} 32 32)"/>`).join('');
    return `<svg class="med" width="${size || 56}" height="${size || 56}" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="${g}" cx="40%" cy="35%" r="75%"><stop offset="0" style="stop-color:var(--med-1)"/><stop offset="1" style="stop-color:var(--med-2)"/></radialGradient></defs>
      <g class="${spin === false ? '' : 'ring'}" style="fill:var(--med-ring)">${dots}</g><circle cx="32" cy="32" r="26.5" fill="url(#${g})" style="stroke:var(--med-ring)" stroke-width="1.6"/>
      <g transform="translate(32 32) scale(.72) translate(-32 -32)">${s}</g></svg>`;
  }

  /* ---------- emoji for lists (the style of the first file) ---------- */
  const EMO = {
    pongal: '🍯', bhogi: '🔥', mattu: '🐂', kaanum: '🌾', thaipusam: '🔱', shivaratri: '🕉️', shivaratri_m: '🕉️', arudra: '🕉️', aanithiru: '🕉️',
    panguniuthiram: '🪔', puthandu: '🥭', chithrapournami: '🌕', vaikasivisakam: '🦚', aadiamavasai: '🌑', thaiamavasai: '🌑', mahalaya: '🌑',
    aadiperukku: '🌊', maasimagam: '🌊', krishna: '🪈', vinayagar: '🐘', sankatahara: '🐘', ayudha: '📚', vijaya: '🏹', ramanavami: '🏹',
    deepavali: '🪔', deepam: '🕯️', skanda: '🔱', sashti: '🦚', christmas: '🎄', easter: '✝️', goodfriday: '✝️', velankanni: '⛪',
    ekadasi: '🙏', vaikunta: '🙏', pradosham: '🐂', pournami: '🌕', amavasai: '🌑', karthigai: '✨', navaratri: '🪷', aadipooram: '🪷',
    hanuman: '🙏', ugadi: '🌼', vastu: '🏠',
  };
  function emoji(e) {
    if (!e) return '📅';
    if (e.id && EMO[e.id]) return EMO[e.id];
    const t = (e.en || '').toLowerCase();
    return /new year’s|new year's/.test(t) ? '🎉' : /republic|independence/.test(t) ? '🇮🇳' : /ramzan|bakrid|muharram|milad|eid|hari raya/.test(t) ? '🌙'
      : /good friday|easter/.test(t) ? '✝️' : /christmas/.test(t) ? '🎄' : /tamil new year|puthandu/.test(t) ? '🥭' : /telugu|ugadi/.test(t) ? '🌼'
      : /pongal/.test(t) ? '🍯' : /thiruvalluvar/.test(t) ? '📜' : /uzhavar/.test(t) ? '🌾' : /thaipusam/.test(t) ? '🔱' : /deepavali|diwali/.test(t) ? '🪔'
      : /may day|labour/.test(t) ? '⚙️' : /gandhi/.test(t) ? '🕊️' : /mahavir|vesak|buddha|poya/.test(t) ? '☸️' : /krishna/.test(t) ? '🪈'
      : /vinayagar|ganesh/.test(t) ? '🐘' : /ayudha|saraswathi/.test(t) ? '📚' : /vijaya/.test(t) ? '🏹' : '🎊';
  }

  /* ---------- mango-leaf thoranam that hangs across the top of the home page ---------- */
  function thoranam() {
    const n = 11, w = 360 / n; let leaves = '';
    for (let i = 0; i < n; i++) {
      const x = w * i + w / 2, d = (i % 3) * 0.4;
      leaves += `<g class="leaf" style="animation-delay:${d}s;transform-origin:${x}px 6px"><path d="M${x} 6c-6 6-6 18 0 26 6-8 6-20 0-26z" style="fill:${i % 2 ? 'var(--toran-leaf-2)' : 'var(--toran-leaf)'}"/><path d="M${x} 9v20" style="stroke:var(--bg)" stroke-width=".7" opacity=".5"/></g>`;
      if (i < n - 1) leaves += `<circle cx="${x + w / 2}" cy="8" r="3.4" style="fill:var(--toran-flower)"/>`;
    }
    return `<svg class="toran" viewBox="0 0 360 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0 5Q180 11 360 5" fill="none" style="stroke:var(--toran-string)" stroke-width="1.4"/>${leaves}</svg>`;
  }

  /* ---------- confetti (CSS animated) ---------- */
  function confetti(n) {
    const box = document.createElement('div'); box.className = 'confetti';
    const cols = ['--turmeric', '--kumkum', '--accent-2', '--marigold', '--lotus', '--accent'];
    for (let i = 0; i < (n || 46); i++) { const s = document.createElement('i'); s.style.left = Math.random() * 100 + '%'; s.style.background = `var(${cols[i % cols.length]})`; s.style.animationDelay = Math.random() * 0.5 + 's'; s.style.animationDuration = 1.6 + Math.random() * 1.4 + 's'; s.style.transform = `rotate(${Math.random() * 360}deg)`; box.appendChild(s); }
    document.body.appendChild(box); setTimeout(() => box.remove(), 3400);
  }

  /* ---------- share images drawn on canvas (1080 wide, PNG) ---------- */
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function wrap(c, text, x, y, maxW, lh) { const words = String(text).split(' '); let line = '', yy = y; words.forEach((w) => { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { c.fillText(line, x, yy); line = w; yy += lh; } else line = t; }); c.fillText(line, x, yy); return yy; }
  /** spec: { title, tag, emoji, sections:[{head, emoji, rows:[{date, label, kind:'hol'|'leave'|'week'}]}], note, footer } */
  async function card(spec) {
    try { await Promise.all([document.fonts.load('500 40px Jakarta'), document.fonts.load('500 40px NotoTamil')]); } catch (e) {}
    const rowsN = spec.sections.reduce((a, s) => a + s.rows.length + 1.3, 0);
    const W = 1080, H = Math.max(1080, Math.round(430 + rowsN * 74 + (spec.note ? 90 : 0) + 150));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, v('--img-bg-1')); g.addColorStop(1, v('--img-bg-2')); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = v('--kolam-hero'); for (let x = 18; x < W; x += 36) for (let y = 18; y < 360; y += 36) { c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); }
    c.font = '120px serif'; c.textBaseline = 'alphabetic'; c.fillText(spec.emoji || '📅', 70, 205);
    c.fillStyle = v('--hero-ink'); c.font = '500 96px Jakarta, NotoTamil, sans-serif'; c.fillText(spec.title, 230, 190);
    c.font = '500 40px Jakarta, NotoTamil, sans-serif'; const tw = c.measureText(spec.tag).width + 56;
    c.save(); c.translate(230, 220); c.rotate(-0.03); c.fillStyle = v('--img-pill'); rr(c, 0, 0, tw, 70, 35); c.fill(); c.fillStyle = v('--img-pill-ink'); c.fillText(spec.tag, 28, 49); c.restore();
    const px = 60, py = 340, pw = W - 120, ph = H - py - 140;
    c.fillStyle = v('--img-panel'); rr(c, px, py, pw, ph, 44); c.fill();
    let y = py + 70;
    spec.sections.forEach((s, si) => {
      if (si) { c.strokeStyle = v('--img-week'); c.lineWidth = 3; c.beginPath(); c.moveTo(px + 50, y - 34); c.lineTo(px + pw - 50, y - 34); c.stroke(); }
      c.font = '64px serif'; c.fillText(s.emoji || '', px + 40, y + 26);
      c.fillStyle = v('--img-bg-1'); c.font = '500 44px Jakarta, NotoTamil, sans-serif'; const hw = c.measureText(s.head).width + 50; rr(c, px + 130, y - 22, hw, 64, 16); c.fill();
      c.fillStyle = v('--hero-ink'); c.fillText(s.head, px + 155, y + 24); y += 92;
      s.rows.forEach((r) => {
        c.fillStyle = r.kind === 'hol' ? v('--img-hol') : r.kind === 'leave' ? v('--img-leave') : v('--img-week');
        rr(c, px + 130, y - 40, 190, 56, 14); c.fill(); rr(c, px + 340, y - 40, pw - 400, 56, 14); c.fill();
        c.fillStyle = r.kind === 'week' ? v('--img-soft') : v('--img-pill-ink'); c.font = '500 34px Jakarta, NotoTamil, sans-serif';
        c.fillText(r.date, px + 152, y); c.fillText(r.label, px + 362, y); y += 70;
      });
      y += 50;
    });
    if (spec.note) { c.fillStyle = v('--img-soft'); c.font = '400 32px Jakarta, NotoTamil, sans-serif'; wrap(c, spec.note, px + 50, y - 10, pw - 100, 42); }
    c.fillStyle = v('--hero-ink'); c.font = '500 36px Jakarta, NotoTamil, sans-serif'; c.fillText(spec.footer || 'Thingal · Tamil Calendar', 60, H - 60);
    c.fillStyle = v('--hero-soft'); c.font = '400 28px Jakarta, sans-serif'; const u = 'Thingal: Tamil Calendar'; c.fillText(u, W - 60 - c.measureText(u).width, H - 60);
    return new Promise((res) => cv.toBlob((b) => res(b), 'image/png'));
  }
  /* ---------- One premium look for every picture shared to WhatsApp ----------
     navy header band (painted icon, title, gold line), a cream sheet with neat rows, and the Thingal footer.
     spec: { icon, title, sub, groups: [{ head, rows: [{ l, v, tone }] }], note }   tone: 'good' | 'bad' | 'gold' */
  const img = (src) => new Promise((res) => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  async function brandFoot(c, W, y, onDark) {
    const logo = await img('art/logo-card.png');
    if (logo) { c.save(); rr(c, 90, y, 84, 84, 20); c.clip(); c.drawImage(logo, 90, y, 84, 84); c.restore(); }
    c.textAlign = 'left'; c.fillStyle = v(onDark ? '--sh-on-dark' : '--sh-ink'); c.font = '500 40px Jakarta, NotoTamil, sans-serif'; c.fillText('Thingal', 196, y + 38);
    c.fillStyle = v(onDark ? '--sh-gold' : '--sh-soft'); c.font = '400 26px NotoTamil, Jakarta, sans-serif'; c.fillText('தமிழ் நாள்காட்டி', 196, y + 74);
    c.textAlign = 'right'; c.fillStyle = v(onDark ? '--sh-gold' : '--sh-soft'); c.font = '400 25px NotoTamil, Jakarta, sans-serif'; c.fillText('இலவசம் · ஆஃப்லைன்', W - 90, y + 38);
    c.fillStyle = v(onDark ? '--sh-on-dark' : '--sh-ink'); c.font = '500 27px Jakarta, sans-serif'; c.fillText('Google Play', W - 90, y + 74); c.textAlign = 'left';
  }
  function zari(c, x, y, w) { for (let i = 0; x + i * 14 < x + w; i++) { c.fillStyle = v(i % 2 ? '--sh-maroon' : '--sh-gold'); c.beginPath(); c.moveTo(x + i * 14, y + 8); c.lineTo(x + i * 14 + 7, y); c.lineTo(x + i * 14 + 14, y + 8); c.fill(); } }
  function lines(c, text, maxW) { const out = []; let line = ''; String(text).split(' ').forEach((w) => { const t2 = line ? line + ' ' + w : w; if (c.measureText(t2).width > maxW && line) { out.push(line); line = w; } else line = t2; }); if (line) out.push(line); return out; }
  async function sheet(spec) {
    try { await Promise.all([document.fonts.load('500 40px Jakarta'), document.fonts.load('500 40px NotoTamil'), document.fonts.load('400 40px NotoTamil')]); } catch (e) {}
    const W = 1080, padX = 90, colL = 300, valW = W - padX * 2 - 60 - colL;
    const m = document.createElement('canvas').getContext('2d');
    // measure first, so the picture is exactly as tall as its rows
    let bodyH = 40;
    spec.groups.forEach((g, gi) => { if (g.head) bodyH += 70; (g.rows || []).forEach((r) => { m.font = '500 36px Jakarta, NotoTamil, sans-serif'; const n = r.l ? lines(m, r.v, valW).length : lines(m, r.v, W - padX * 2 - 60).length; bodyH += 26 + n * 48; }); if (gi < spec.groups.length - 1) bodyH += 26; });
    if (spec.note) { m.font = '400 30px NotoTamil, Jakarta, sans-serif'; bodyH += 30 + lines(m, spec.note, W - padX * 2 - 60).length * 42; }
    const headH = 320, H = Math.max(1080, headH + bodyH + 60 + 190);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    c.fillStyle = v('--sh-page'); c.fillRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 0, W, headH); g.addColorStop(0, v('--sh-navy-1')); g.addColorStop(1, v('--sh-navy-2')); c.fillStyle = g; c.fillRect(0, 0, W, headH);
    zari(c, 0, headH - 8, W);
    const ic = await img(spec.icon ? `art/fest/${spec.icon}.webp` : null);
    let tx = padX;
    if (ic) { c.drawImage(ic, padX - 6, 78, 168, 168); tx = padX + 190; }
    c.fillStyle = v('--sh-on-dark'); c.font = '500 64px NotoTamil, Jakarta, sans-serif'; const tl = lines(c, spec.title, W - tx - padX);
    tl.slice(0, 2).forEach((l, i) => c.fillText(l, tx, (tl.length > 1 ? 140 : 168) + i * 76));
    c.fillStyle = v('--sh-gold'); c.font = '400 36px NotoTamil, Jakarta, sans-serif'; c.fillText(spec.sub || '', tx, tl.length > 1 ? 278 : 236);
    // the sheet
    const sx = padX - 30, sy = headH + 30, sw = W - sx * 2, sh = bodyH;
    c.save(); c.shadowColor = 'rgba(20,28,60,0.12)'; c.shadowBlur = 30; c.shadowOffsetY = 8; c.fillStyle = v('--sh-card'); rr(c, sx, sy, sw, sh, 36); c.fill(); c.restore();
    let y = sy + 40;
    spec.groups.forEach((gr, gi) => {
      if (gr.head) { c.fillStyle = v('--sh-gold-ink'); c.font = '500 30px NotoTamil, Jakarta, sans-serif'; c.fillText(gr.head, padX, y + 30); y += 70; }
      (gr.rows || []).forEach((r, ri) => {
        const ink = r.tone === 'good' ? '--sh-good' : r.tone === 'bad' ? '--sh-bad' : r.tone === 'gold' ? '--sh-gold-ink' : '--sh-ink';
        c.font = '500 36px Jakarta, NotoTamil, sans-serif';
        const L2 = r.l ? lines(c, r.v, valW) : lines(c, r.v, W - padX * 2 - 60);
        if (r.chip) { c.fillStyle = v('--sh-chip'); c.font = '500 30px Jakarta, NotoTamil, sans-serif'; const cw = Math.min(colL - 30, c.measureText(r.l).width + 40); rr(c, padX, y + 2, cw, 52, 14); c.fill(); c.fillStyle = v('--sh-navy-1'); c.fillText(r.l, padX + 20, y + 39); }
        else if (r.l) { c.fillStyle = v('--sh-soft'); c.font = '400 31px NotoTamil, Jakarta, sans-serif'; c.fillText(r.l, padX, y + 38); }
        c.fillStyle = v(ink); c.font = '500 36px Jakarta, NotoTamil, sans-serif';
        L2.forEach((l, i) => c.fillText(l, r.l ? padX + colL : padX, y + 40 + i * 48));
        y += 26 + L2.length * 48;
        if (ri < gr.rows.length - 1) { c.strokeStyle = v('--sh-line'); c.lineWidth = 1.5; c.beginPath(); c.moveTo(padX, y - 7); c.lineTo(W - padX, y - 7); c.stroke(); }
      });
      if (gi < spec.groups.length - 1) y += 26;
    });
    if (spec.note) { c.fillStyle = v('--sh-soft'); c.font = '400 30px NotoTamil, Jakarta, sans-serif'; lines(c, spec.note, W - padX * 2 - 60).forEach((l, i) => c.fillText(l, padX, y + 36 + i * 42)); }
    c.strokeStyle = v('--sh-line'); c.lineWidth = 1.5; c.beginPath(); c.moveTo(padX, H - 160); c.lineTo(W - padX, H - 160); c.stroke();
    await brandFoot(c, W, H - 130, false);
    return cv;
  }
  /* the palm-leaf picture: viratham "how to keep the day", or any short olai note. spec: { title, sub, rows: [[head, text]] } */
  async function olaiCard(spec) {
    try { await Promise.all([document.fonts.load('500 40px NotoTamil'), document.fonts.load('400 40px NotoTamil')]); } catch (e) {}
    const W = 1080, m = document.createElement('canvas').getContext('2d'); m.font = '500 38px NotoTamil, Jakarta, sans-serif';
    const tw = W - 300 - 130; let bodyH = 0; spec.rows.forEach(([, t2]) => { bodyH += 40 + lines(m, t2, tw).length * 54; });
    const H = Math.max(1080, 360 + bodyH + 120 + 200);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, v('--sh-navy-1')); g.addColorStop(1, v('--sh-navy-2')); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = v('--sh-on-dark'); c.textAlign = 'center'; c.font = '500 62px NotoTamil, Jakarta, sans-serif'; c.fillText(spec.title, W / 2, 150);
    c.fillStyle = v('--sh-gold'); c.font = '400 36px NotoTamil, Jakarta, sans-serif'; c.fillText(spec.sub || '', W / 2, 210); c.textAlign = 'left';
    const ox = 70, oy = 270, ow = W - 140, oh = bodyH + 120;
    const og = c.createLinearGradient(0, oy, 0, oy + oh); og.addColorStop(0, v('--olai-1')); og.addColorStop(.6, v('--olai-2')); og.addColorStop(1, v('--olai-3'));
    c.save(); c.fillStyle = og; rr(c, ox, oy, ow, oh, Math.min(90, oh * 0.3)); c.clip(); c.fillRect(ox, oy, ow, oh);
    c.strokeStyle = v('--olai-line'); c.lineWidth = 1; for (let yy = oy + 14; yy < oy + oh; yy += 14) { c.beginPath(); c.moveTo(ox, yy); c.lineTo(ox + ow, yy); c.stroke(); }
    c.restore();
    [ox + 34, ox + ow - 34].forEach((hx) => { c.fillStyle = v('--olai-hole'); c.beginPath(); c.arc(hx, oy + oh / 2, 10, 0, 7); c.fill(); });
    let y = oy + 76;
    spec.rows.forEach(([h, t2], i) => {
      c.fillStyle = v('--olai-thread'); c.font = '600 34px NotoTamil, Jakarta, sans-serif'; c.fillText(h, 122, y);
      c.fillStyle = v('--olai-ink'); c.font = '500 38px NotoTamil, Jakarta, sans-serif'; const L2 = lines(c, t2, tw); L2.forEach((l, k) => c.fillText(l, 300, y + k * 54));
      y += 40 + L2.length * 54;
      if (i < spec.rows.length - 1) { c.strokeStyle = v('--olai-line'); c.lineWidth = 2; c.beginPath(); c.moveTo(122, y - 34); c.lineTo(W - 122, y - 34); c.stroke(); }
    });
    await brandFoot(c, W, H - 150, true);
    return cv;
  }
  async function shareImage(blob, name, text) {
    if (window.Platform) return window.Platform.shareImage(blob, name, text);
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text }); return 'shared'; } catch (e) { return 'cancelled'; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); return 'saved';
  }


  /* ---------- Pulli (sikku) kolam of the day ----------
     A real dot kolam: a line weaves around a grid of dots, turning back where "mirrors" sit between dots
     (the mirror-curve method that describes sikku kolams). Mirrors are placed with 4-fold symmetry and we keep
     the try that gives the fewest separate loops, so most days are one continuous line, as kolam artists draw.
     The design comes from the day of the year (1–366), so every day differs and the set repeats each year. */
  function rnd(seed) { let x = (seed * 2654435761) % 2147483647; if (x <= 0) x += 2147483646; return () => (x = (x * 16807) % 2147483647) / 2147483647; }
  const kolamCache = new Map();
  function kolamData(doy) {
    if (kolamCache.has(doy)) return kolamCache.get(doy);
    const r = rnd(doy + 7), shape = ['square', 'diamond', 'square', 'diamond', 'cross'][doy % 5];
    const n = shape === 'square' ? [4, 5, 5, 6, 7][Math.floor(r() * 5)] : shape === 'cross' ? 7 : [5, 7, 7, 9][Math.floor(r() * 4)];
    const c = n / 2, has = (x, y) => { if (x < 0 || y < 0 || x >= n || y >= n) return false; const dx = Math.abs(x + 0.5 - c), dy = Math.abs(y + 0.5 - c);
      return shape === 'square' ? true : shape === 'diamond' ? dx + dy <= c : (dx < n / 6 + 0.6 || dy < n / 6 + 0.6); };
    const N = 2 * n, key = (X, Y) => X * 1000 + Y, rot = (X, Y) => [N - Y, X];
    let best = null;
    for (let tries = 0; tries < 24; tries++) {
      const M = new Set(), p = 0.18 + r() * 0.3;
      for (let X = 0; X <= N; X++) for (let Y = 0; Y <= N; Y++) {
        if ((X + Y) % 2 === 0 || M.has(key(X, Y)) || r() > p) continue;
        let q = [X, Y]; for (let k = 0; k < 4; k++) { M.add(key(q[0], q[1])); q = rot(q[0], q[1]); }
      }
      const block = (X, Y) => { // edge midpoint: is it a wall (outside edge or mirror)?
        const [a1, a2] = X % 2 === 0 ? [[X / 2 - 1, (Y - 1) / 2], [X / 2, (Y - 1) / 2]] : [[(X - 1) / 2, Y / 2 - 1], [(X - 1) / 2, Y / 2]];
        const h1 = has(...a1), h2 = has(...a2); return h1 !== h2 || (h1 && h2 && M.has(key(X, Y)));
      };
      const seen = new Set(), loops = [];
      for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
        if (!has(x, y)) continue;
        for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const sx = dx > 0 ? 2 * x : 2 * x + 2, sy = 2 * y + 1; // start on the cell's left or right edge midpoint
          let X = sx, Y = sy, DX = dx, DY = dy; const sk = `${X},${Y},${X + DX},${Y + DY}`; if (seen.has(sk)) continue;
          const pts = []; let guard = 0;
          do {
            const nX = X + DX, nY = Y + DY; seen.add(`${X},${Y},${nX},${nY}`); seen.add(`${nX},${nY},${X},${Y}`); pts.push([X, Y]); X = nX; Y = nY;
            if (X % 2 === 0) { if (block(X, Y)) DX = -DX; } else if (block(X, Y)) DY = -DY;
          } while (!(X === sx && Y === sy && DX === dx && DY === dy) && ++guard < 5000);
          if (pts.length > 2) loops.push(pts);
        }
      }
      if (!best || loops.length < best.loops.length) best = { loops, n, has };
      if (best.loops.length === 1) break;
    }
    kolamCache.set(doy, best); return best;
  }
  const KSTYLE = [['--kb-1', '--kl-1'], ['--kb-2', '--kl-1'], ['--kb-3', '--kl-1'], ['--kb-4', '--kl-2']];
  function kolam(doy, size, opt) {
    opt = opt || {}; const K = kolamData(doy), n = K.n, pad = 1.1, vb = 2 * n + 2 * pad, st = KSTYLE[doy % KSTYLE.length];
    let dots = ''; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (K.has(x, y)) dots += `<circle cx="${2 * x + 1}" cy="${2 * y + 1}" r=".16"/>`;
    const paths = K.loops.map((pts) => { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let d = '', L = pts.length;
      const s0 = m(pts[L - 1], pts[0]); d = `M${s0[0]} ${s0[1]}`; for (let i = 0; i < L; i++) { const pc = pts[i], e = m(pts[i], pts[(i + 1) % L]); d += `Q${pc[0]} ${pc[1]} ${e[0]} ${e[1]}`; } return d + 'Z'; });
    // Drawn like a hand: one line at a steady pace (loops one after another), a short rest to admire it,
    // then every line lifts at once and only the dots (pulli) stay — and it begins again.
    const len = 4000, w = K.loops.map((pts) => pts.length), tot = w.reduce((a, b) => a + b, 0);
    const draw = Math.min(14, Math.max(6, tot * 0.05)), hold = 2.8, fade = 0.5, rest = 0.9, cyc = draw + hold + fade + rest;
    const pc = (sec) => ((sec / cyc) * 100).toFixed(2) + '%', id = 'k' + doy;
    let at = 0;
    const keys = w.map((wi, i) => { const a = at, b = at + (wi / tot) * draw; at = b;
      return `@keyframes ${id}_${i}{0%,${pc(a)}{stroke-dashoffset:${len};opacity:1}${pc(b)},${pc(draw + hold)}{stroke-dashoffset:0;opacity:1}${pc(draw + hold + fade)},100%{stroke-dashoffset:0;opacity:0}}`; }).join('');
    const anim = opt.plain ? '' : `<style>${keys}.kolam-day.draw.${id} path{animation-duration:${cyc.toFixed(2)}s}${w.map((_, i) => `.kolam-day.draw.${id} path:nth-child(${i + 1}){animation-name:${id}_${i}}`).join('')}</style>`;
    return `<svg class="kolam-day ${opt.plain ? '' : 'draw ' + id}" width="${size}" height="${size}" viewBox="${-pad} ${-pad} ${vb} ${vb}" aria-hidden="true">${anim}
      ${opt.noBg ? '' : `<rect x="${-pad}" y="${-pad}" width="${vb}" height="${vb}" rx="${vb * 0.08}" style="fill:var(${st[0]})"/>`}
      <g style="fill:var(${st[1]})" opacity=".9">${dots}</g>
      <g fill="none" style="stroke:var(${st[1]})" stroke-width="${opt.sw || 0.17}" stroke-linecap="round" stroke-linejoin="round">${paths.map((d) => `<path d="${d}" pathLength="${len}"/>`).join('')}</g></svg>`;
  }
  const dayOfYear = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5);

  /* ---------- SVG → image with theme colours resolved (an SVG drawn as an image cannot read CSS variables) ---------- */
  function svgImg(svg) {
    let out = svg.replace(/var\((--[a-z0-9-]+)\)/gi, (_, n) => v(n) || '#000');
    if (!/xmlns=/.test(out)) out = out.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(out); });
  }
  const MARK = `<svg viewBox="0 0 64 64"><rect width="64" height="64" rx="18" style="fill:var(--logo-bg)"/><circle cx="22" cy="17" r="2.6" style="fill:var(--logo-dot)"/><circle cx="32" cy="12" r="2.6" style="fill:var(--logo-dot)"/><circle cx="42" cy="17" r="2.6" style="fill:var(--logo-dot)"/><path d="M16 42a16 16 0 0 1 32 0z" style="fill:var(--logo-sun)"/><path d="M8 42h48" style="stroke:var(--logo-arc)" stroke-width="4" stroke-linecap="round"/><path d="M16 50h32" style="stroke:var(--logo-arc)" stroke-width="3" stroke-linecap="round" opacity=".55"/></svg>`;

  /* ---------- greeting card templates (1080 × 1350) ---------- */
  const TPL = {
    kolam: { bg: ['--gk-bg1', '--gk-bg2'], ink: '--gk-ink', acc: '--gk-acc', deco: () => { let d = ''; for (let x = 30; x < 1080; x += 44) for (let y = 30; y < 1350; y += 44) d += `<circle cx="${x}" cy="${y}" r="2.6" style="fill:var(--gk-acc)" opacity=".18"/>`; return d + `<rect x="40" y="40" width="1000" height="1270" rx="40" fill="none" style="stroke:var(--gk-acc)" stroke-width="3"/><rect x="58" y="58" width="964" height="1234" rx="30" fill="none" style="stroke:var(--gk-acc)" stroke-width="1.5" stroke-dasharray="4 10"/>`; } },
    temple: { bg: ['--gt-bg1', '--gt-bg2'], ink: '--gt-ink', acc: '--gt-acc', deco: () => { let g = ''; for (let i = 0; i < 25; i++) { const x = 20 + i * 43, y = 34 + Math.sin(i / 24 * Math.PI) * 60; g += `<circle cx="${x}" cy="${y}" r="20" style="fill:${i % 2 ? 'var(--gt-acc)' : 'var(--marigold)'}"/>`; }
      return g + `<path d="M180 1350V1180h80v-50h60v-60h60v-60h60v-70h80v70h60v60h60v60h60v50h80v170z" style="fill:var(--gt-bg1)" opacity=".55"/><rect x="40" y="120" width="1000" height="1190" rx="36" fill="none" style="stroke:var(--gt-acc)" stroke-width="3"/>`; } },
    lotus: { light: true, bg: ['--gl-bg1', '--gl-bg2'], ink: '--gl-ink', acc: '--gl-acc', deco: () => { let p = ''; for (let i = -4; i <= 4; i++) p += `<path d="M540 1350C${540 + i * 110 - 70} 1210 ${540 + i * 110 - 20} 1120 ${540 + i * 125} 1080C${540 + i * 110 + 20} 1120 ${540 + i * 110 + 70} 1210 540 1350Z" style="fill:var(--gl-acc)" opacity="${0.18 + (4 - Math.abs(i)) * 0.06}"/>`;
      return p; } },
    thoranam: { light: true, bg: ['--gc-bg', '--gc-bg2'], ink: '--gc-ink', acc: '--gc-acc', deco: () => { let l = '<path d="M0 30Q540 80 1080 30" fill="none" style="stroke:var(--gc-acc)" stroke-width="4"/>'; for (let i = 0; i < 16; i++) { const x = 34 + i * 68, y = 34 + Math.sin(i / 15 * Math.PI) * 24; l += `<path d="M${x} ${y}c-22 24-22 70 0 100 22-30 22-76 0-100z" style="fill:${i % 2 ? 'var(--toran-leaf-2)' : 'var(--toran-leaf)'}"/>`; if (i < 15) l += `<circle cx="${x + 34}" cy="${y + 8}" r="13" style="fill:var(--marigold)"/>`; }
      let k = ''; for (let i = 0; i < 13; i++) k += `<circle cx="${120 + i * 70}" cy="1300" r="5" style="fill:var(--gc-acc)"/>`; return l + k; } },
  };
  TPL.marigold = { bg: ['--gm-bg1', '--gm-bg2'], ink: '--gm-ink', acc: '--gm-acc', deco: () => { let g = ''; for (const x of [70, 1010]) for (let i = 0; i < 26; i++) g += `<circle cx="${x + Math.sin(i) * 6}" cy="${20 + i * 52}" r="${22 - (i % 2) * 4}" style="fill:${i % 2 ? 'var(--turmeric)' : 'var(--gm-flower)'}"/>`;
    for (let i = 0; i < 9; i++) g += `<path d="M${140 + i * 100} 0q50 70 100 0" fill="none" style="stroke:var(--gm-acc)" stroke-width="3" opacity=".6"/>`; return g; } };
  /* v1.15 — four more traditional designs */
  TPL.silk = { bg: ['--gsk-bg1', '--gsk-bg2'], ink: '--gsk-ink', acc: '--gsk-acc', deco: () => {
    // Kanchi silk: gold zari bands with a temple border (koorai) top and bottom, thin zari lines down the sides
    let g = ''; const band = (y, up) => { let t = `<rect x="0" y="${y}" width="1080" height="64" style="fill:var(--gsk-zari)" opacity=".92"/>`;
      for (let x = 0; x < 1080; x += 54) t += `<path d="M${x} ${up ? y : y + 64}l27 ${up ? 46 : -46}l27 ${up ? -46 : 46}z" style="fill:var(--gsk-bg2)"/>`;
      return t + `<rect x="0" y="${up ? y + 70 : y - 12}" width="1080" height="5" style="fill:var(--gsk-zari)" opacity=".8"/>`; };
    g += band(0, true) + band(1286, false);
    [64, 1016].forEach((x) => { g += `<rect x="${x - 2}" y="96" width="4" height="1158" style="fill:var(--gsk-zari)" opacity=".55"/><rect x="${x + (x < 540 ? 12 : -16)}" y="96" width="2" height="1158" style="fill:var(--gsk-zari)" opacity=".35"/>`; });
    for (let y = 140; y < 1240; y += 90) [64, 1016].forEach((x) => { g += `<path d="M${x} ${y - 12}l10 12l-10 12l-10-12z" style="fill:var(--gsk-zari)" opacity=".7"/>`; });
    return g; } };
  TPL.jasmine = { light: true, bg: ['--gj-bg1', '--gj-bg2'], ink: '--gj-ink', acc: '--gj-acc', deco: () => {
    // jasmine strings hanging from the top, a few buds and leaves; soft and bright
    let g = `<path d="M0 26Q540 70 1080 26" fill="none" style="stroke:var(--gj-acc)" stroke-width="3" opacity=".7"/>`;
    const flower = (x, y, r) => { let f = ''; for (let k = 0; k < 5; k++) { const a = k * 72 * Math.PI / 180; f += `<ellipse cx="${x + Math.cos(a) * r * 0.62}" cy="${y + Math.sin(a) * r * 0.62}" rx="${r * 0.5}" ry="${r * 0.3}" transform="rotate(${k * 72} ${x + Math.cos(a) * r * 0.62} ${y + Math.sin(a) * r * 0.62})" style="fill:var(--gj-petal)"/>`; } return f + `<circle cx="${x}" cy="${y}" r="${r * 0.22}" style="fill:var(--gj-acc)"/>`; };
    [[96, 300], [220, 210], [860, 210], [984, 300]].forEach(([x, len]) => { const top = 30 + Math.sin(x / 1080 * Math.PI) * 40;
      g += `<path d="M${x} ${top}v${len}" style="stroke:var(--gj-leaf)" stroke-width="2.5"/>`;
      for (let y = top + 22; y < top + len; y += 34) g += flower(x, y, 19);
      g += `<path d="M${x} ${top + len}c-10 10-10 26 0 34c10-8 10-24 0-34z" style="fill:var(--gj-leaf)"/>`; });
    for (let x = 320; x <= 760; x += 44) g += flower(x, 54 + Math.sin(x / 1080 * Math.PI) * 6, 15);
    [[110, 1270, -20], [970, 1270, 20]].forEach(([x, y, r]) => { g += `<g transform="rotate(${r} ${x} ${y})"><path d="M${x} ${y}c-60-20-90-70-80-120c50 10 90 50 80 120z" style="fill:var(--gj-leaf)" opacity=".85"/>${flower(x - 30, y - 70, 18)}${flower(x + 10, y - 30, 14)}</g>`; });
    return g; } };
  TPL.vilakku = { bg: ['--gv-bg1', '--gv-bg2'], ink: '--gv-ink', acc: '--gv-acc', deco: () => {
    // two brass kuthuvilakku at the bottom corners with a warm light, a fine gold frame
    let g = `<rect x="44" y="44" width="992" height="1262" rx="30" fill="none" style="stroke:var(--gv-acc)" stroke-width="2" opacity=".55"/>`;
    const lamp = (x) => { const k = 0.62, by = 470; const T2 = (d) => d.replace(/(-?\d+(?:\.\d+)?)/g, (m) => m); // keep paths readable
      return `<g transform="translate(${x} ${by}) scale(${k}) translate(${-x} -1310)"><g style="fill:var(--gv-brass)">
      <path d="M${x - 70} 1310h140l-20-26h-100z"/><rect x="${x - 9}" y="1080" width="18" height="206" rx="6"/>
      <path d="M${x - 40} 1180h80l-10 14h-60z"/><path d="M${x - 75} 1066q75 46 150 0l-12 18q-63 30-126 0z"/>
      <path d="M${x - 12} 1040h24l8 22h-40z"/><path d="M${x - 6} 1000q6-20 12 0v40h-12z"/></g>
      <g style="fill:var(--gv-flame)">${[-62, -30, 0, 30, 62].map((d) => `<path d="M${x + d} 1040c-9 -14 -6 -30 0 -42c6 12 9 28 0 42z"/>`).join('')}</g>
      <circle cx="${x}" cy="1010" r="150" style="fill:url(#gvGlow)"/></g>`; };
    return `<defs><radialGradient id="gvGlow"><stop offset="0" style="stop-color:var(--gv-flame)" stop-opacity=".35"/><stop offset="1" style="stop-color:var(--gv-flame)" stop-opacity="0"/></radialGradient></defs>` + g + lamp(180) + lamp(900); } };
  TPL.mango = { light: true, bg: ['--gmg-bg1', '--gmg-bg2'], ink: '--gmg-ink', acc: '--gmg-acc', deco: () => {
    // mango-leaf thoranam across the top, banana leaves rising in the bottom corners
    let g = `<path d="M0 22Q540 62 1080 22" fill="none" style="stroke:var(--gmg-acc)" stroke-width="3"/>`;
    for (let i = 0; i < 23; i++) { const x = 24 + i * 47, y = 24 + Math.sin(i / 22 * Math.PI) * 38;
      g += `<path d="M${x} ${y}c-14 14-14 50 0 72c14-22 14-58 0-72z" style="fill:${i % 2 ? 'var(--gmg-leaf2)' : 'var(--gmg-leaf)'}"/><path d="M${x} ${y + 4}v62" style="stroke:var(--gmg-bg1)" stroke-width="1.5" opacity=".6"/>`;
      if (i % 3 === 1) g += `<circle cx="${x + 23}" cy="${y + 8}" r="9" style="fill:var(--gmg-flower)"/>`; }
    [[0, 1], [1080, -1]].forEach(([x, s2]) => { for (let k = 0; k < 3; k++) { const a = (18 + k * 16) * s2;
      g += `<g transform="rotate(${a + 22 * s2} ${x} 1350)"><path d="M${x} 1350c${22 * s2} -120 ${22 * s2} -230 0 -320c${-22 * s2} 90 ${-30 * s2} 200 0 320z" style="fill:var(--gmg-leaf)" opacity="${0.9 - k * 0.18}"/><path d="M${x} 1350v-300" style="stroke:var(--gmg-bg1)" stroke-width="2" opacity=".5"/></g>`; } });
    return g; } };
  TPL.peacock = { bg: ['--gp-bg1', '--gp-bg2'], ink: '--gp-ink', acc: '--gp-acc', deco: () => { let f = ''; [[120, 1180, -30], [960, 1180, 30], [80, 160, 200], [1000, 160, 160]].forEach(([x, y, r]) => { f += `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0C-40 -90 -30 -200 0 -260C30 -200 40 -90 0 0Z" style="fill:var(--gp-feather)" opacity=".55"/><ellipse cx="0" cy="-200" rx="34" ry="46" style="fill:var(--gp-acc)"/><ellipse cx="0" cy="-196" rx="22" ry="30" style="fill:var(--gp-bg2)"/><ellipse cx="0" cy="-192" rx="11" ry="15" style="fill:var(--gp-eye)"/></g>`; }); return f; } };
  TPL.emerald = { bg: ['--ge-bg1', '--ge-bg2'], ink: '--ge-ink', acc: '--ge-acc', deco: () => { let g = ''; const star = (x, y, r) => `<path d="M${x} ${y - r}L${x + r * 0.29} ${y - r * 0.29}L${x + r} ${y}L${x + r * 0.29} ${y + r * 0.29}L${x} ${y + r}L${x - r * 0.29} ${y + r * 0.29}L${x - r} ${y}L${x - r * 0.29} ${y - r * 0.29}Z" fill="none" style="stroke:var(--ge-acc)" stroke-width="2" opacity=".35"/>`;
    for (let x = 60; x < 1080; x += 120) for (let y = 60; y < 1350; y += 120) g += star(x, y, 34) + `<g transform="rotate(45 ${x} ${y})">${star(x, y, 34)}</g>`;
    [[180, 0, 160], [900, 0, 240]].forEach(([x, y0, l]) => { g += `<path d="M${x} 0v${l}" style="stroke:var(--ge-acc)" stroke-width="2"/><path d="M${x - 26} ${l}h52l-8 70h-36z" style="fill:var(--ge-acc)"/><circle cx="${x}" cy="${l + 36}" r="10" style="fill:var(--ge-bg1)"/>`; }); return g; } };
  TPL.starry = { bg: ['--gs-bg1', '--gs-bg2'], ink: '--gs-ink', acc: '--gs-acc', deco: () => { let g = ''; const r = rnd(42); for (let i = 0; i < 90; i++) g += `<circle cx="${r() * 1080}" cy="${r() * 1350}" r="${1 + r() * 3}" style="fill:var(--gs-ink)" opacity="${0.3 + r() * 0.5}"/>`;
    g += `<path d="M540 40l14 40 42 2-33 26 12 40-35-23-35 23 12-40-33-26 42-2z" style="fill:var(--gs-acc)"/>`; [[140, 1350, 260], [940, 1350, 220]].forEach(([x, y, h]) => { g += `<path d="M${x} ${y - h}l${h * 0.4} ${h}h${-h * 0.8}z" style="fill:var(--gs-tree)" opacity=".8"/>`; }); return g; } };
  // premium: royal maroon with a gold mandala
  TPL.royal = { bg: ['--gr-bg1', '--gr-bg2'], ink: '--gr-ink', acc: '--gr-acc', deco: () => { let g = ''; const cx = 540, cy = 400;
    for (let r = 120; r <= 420; r += 60) g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" style="stroke:var(--gr-acc)" stroke-width="${r % 120 ? 1.2 : 2.4}" opacity=".32"/>`;
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, x = cx + Math.cos(a) * 330, y = cy + Math.sin(a) * 330; g += `<path d="M${cx} ${cy} Q${cx + Math.cos(a + .14) * 220} ${cy + Math.sin(a + .14) * 220} ${x} ${y} Q${cx + Math.cos(a - .14) * 220} ${cy + Math.sin(a - .14) * 220} ${cx} ${cy}Z" fill="none" style="stroke:var(--gr-acc)" stroke-width="1.4" opacity=".28"/>`; }
    for (const [x, y] of [[110, 110], [970, 110], [110, 1240], [970, 1240]]) g += `<g transform="translate(${x} ${y})" opacity=".55"><circle r="38" fill="none" style="stroke:var(--gr-acc)" stroke-width="2"/><circle r="10" style="fill:var(--gr-acc)"/></g>`;
    return g; } };
  // premium: temple gopuram at dusk under the stars
  TPL.gopuram = { bg: ['--gg-bg1', '--gg-bg2'], ink: '--gg-ink', acc: '--gg-acc', deco: () => { let g = '<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="transparent"/><stop offset="1" style="stop-color:var(--gg-sky)" stop-opacity=".45"/></linearGradient></defs><rect x="0" y="700" width="1080" height="650" fill="url(#dusk)"/>';
    for (let i = 0; i < 60; i++) g += `<circle cx="${(i * 197) % 1080}" cy="${(i * 113) % 560 + 40}" r="${1 + (i % 3)}" style="fill:var(--gg-acc)" opacity="${.25 + (i % 4) * .12}"/>`;
    let tiers = ''; for (const side of [190, 890]) for (let k = 0; k < 6; k++) { const w = 220 - k * 30, y = 1170 - k * 44; tiers += `<rect x="${side - w / 2}" y="${y - 44}" width="${w}" height="44" rx="5"/>`; }
    return g + `<g style="fill:var(--gg-bg1)" opacity=".55">${tiers}</g><g style="fill:var(--gg-acc)" opacity=".7"><circle cx="190" cy="892" r="8"/><circle cx="890" cy="892" r="8"/></g>`; } };
  // gold-foil text and a soft glow behind the picture make the card feel premium
  function foil(c, x0, x1, base) { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, base); g.addColorStop(0.5, v('--foil-hi')); g.addColorStop(1, base); return g; }
  /* v1.17.2 — the whole padaiyal recipe as one picture: header with its painting, தேவையானவை (with the user's own added items),
     செய்முறை as numbered steps, the tip, and the Thingal footer. Same look as the other share sheets in both app themes.
     spec: { title, sub, icon, ingH, ing: [[name, qty]], own: [name], stepH, steps: [text], tip } */
  async function recipeCard(spec) {
    try { await Promise.all([document.fonts.load('500 40px Jakarta'), document.fonts.load('500 40px NotoTamil'), document.fonts.load('400 40px NotoTamil')]); } catch (e) {}
    const W = 1080, padX = 90, inW = W - padX * 2, qW = 250, nW = inW - qW - 70, stW = inW - 96;
    const m = document.createElement('canvas').getContext('2d');
    const F = { name: '500 34px NotoTamil, Jakarta, sans-serif', qty: '500 31px NotoTamil, Jakarta, sans-serif', step: '400 33px NotoTamil, Jakarta, sans-serif', head: '500 32px NotoTamil, Jakarta, sans-serif', tip: '400 30px NotoTamil, Jakarta, sans-serif' };
    const rows = spec.ing.map(([n, q]) => { m.font = F.name; const nl = lines(m, n, nW); m.font = F.qty; const ql = q ? lines(m, q, qW) : []; return { nl, ql, h: 24 + Math.max(nl.length, ql.length || 1) * 46 }; })
      .concat((spec.own || []).map((n) => { m.font = F.name; const nl = lines(m, n, nW); return { nl, ql: [], h: 24 + nl.length * 46, own: true }; }));
    const steps = spec.steps.map((t2) => { m.font = F.step; const l = lines(m, t2, stW); return { l, h: 30 + l.length * 46 }; });
    m.font = F.tip; const tipL = spec.tip ? lines(m, spec.tip, inW - 60) : [];
    const ingH = 40 + 70 + rows.reduce((a, r) => a + r.h, 0) + 20, stepH = 40 + 70 + steps.reduce((a, r) => a + r.h, 0) + 10, tipH = tipL.length ? 34 + tipL.length * 42 + 24 : 0;
    const headH = 320, gap = 30, H = headH + gap + ingH + gap + stepH + (tipH ? gap + tipH : 0) + 60 + 170;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    c.fillStyle = v('--sh-page'); c.fillRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 0, W, headH); g.addColorStop(0, v('--sh-navy-1')); g.addColorStop(1, v('--sh-navy-2')); c.fillStyle = g; c.fillRect(0, 0, W, headH);
    zari(c, 0, headH - 8, W);
    const ic = await img(spec.icon ? `art/fest/${spec.icon}.webp` : null); let tx = padX;
    if (ic) { c.drawImage(ic, padX - 6, 78, 168, 168); tx = padX + 190; }
    c.textAlign = 'left'; c.fillStyle = v('--sh-gold'); c.font = '500 28px NotoTamil, Jakarta, sans-serif'; c.fillText(spec.kicker || '', tx, 118);
    c.fillStyle = v('--sh-on-dark'); c.font = '500 62px NotoTamil, Jakarta, sans-serif'; const tl = lines(c, spec.title, W - tx - padX);
    tl.slice(0, 2).forEach((l, i) => c.fillText(l, tx, 186 + i * 72));
    c.fillStyle = v('--sh-gold'); c.font = '400 32px NotoTamil, Jakarta, sans-serif'; c.fillText(spec.sub || '', tx, tl.length > 1 ? 300 - 8 : 246);
    const panel = (y, h) => { c.save(); c.shadowColor = v('--sh-shadow') || 'transparent'; c.shadowBlur = 30; c.shadowOffsetY = 8; c.fillStyle = v('--sh-card'); rr(c, padX - 30, y, W - (padX - 30) * 2, h, 36); c.fill(); c.restore(); };
    const head = (txt, y) => { c.fillStyle = v('--sh-gold-ink'); c.font = F.head; c.textAlign = 'left'; c.fillText(txt, padX, y + 34); c.fillStyle = v('--sh-line'); c.fillRect(padX, y + 54, inW, 2); };
    // தேவையானவை
    let y = headH + gap; panel(y, ingH); head(spec.ingH, y + 30); y += 40 + 70;
    rows.forEach((r, i) => {
      c.fillStyle = v('--sh-gold'); c.font = '500 24px Jakarta, sans-serif'; c.textAlign = 'left'; c.fillText('✦', padX, y + 38);
      c.fillStyle = v(r.own ? '--sh-navy-1' : '--sh-ink'); c.font = F.name; r.nl.forEach((l, k) => c.fillText(l, padX + 44, y + 40 + k * 46));
      c.textAlign = 'right'; c.fillStyle = v('--sh-gold-ink'); c.font = F.qty; r.ql.forEach((l, k) => c.fillText(l, W - padX, y + 40 + k * 46)); c.textAlign = 'left';
      y += r.h; if (i < rows.length - 1) { c.fillStyle = v('--sh-line'); c.fillRect(padX + 44, y - 10, inW - 44, 1.5); }
    });
    // செய்முறை
    y = headH + gap + ingH + gap; panel(y, stepH); head(spec.stepH, y + 30); y += 40 + 70;
    steps.forEach((st, i) => {
      c.fillStyle = v('--sh-chip'); rr(c, padX, y + 4, 56, 52, 14); c.fill();
      c.fillStyle = v('--sh-navy-1'); c.font = '500 30px Jakarta, sans-serif'; c.textAlign = 'center'; c.fillText(String(i + 1), padX + 28, y + 41); c.textAlign = 'left';
      c.fillStyle = v('--sh-ink'); c.font = F.step; st.l.forEach((l, k) => c.fillText(l, padX + 96, y + 40 + k * 46));
      y += st.h;
    });
    // tip band
    if (tipH) { y = headH + gap + ingH + gap + stepH + gap; c.fillStyle = v('--sh-chip'); rr(c, padX - 30, y, W - (padX - 30) * 2, tipH, 30); c.fill();
      c.fillStyle = v('--sh-ink'); c.font = F.tip; tipL.forEach((l, k) => c.fillText(l, padX, y + 64 + k * 42)); }
    c.strokeStyle = v('--sh-line'); c.lineWidth = 1.5; c.beginPath(); c.moveTo(padX, H - 160); c.lineTo(W - padX, H - 160); c.stroke();
    await brandFoot(c, W, H - 130, false);
    return cv;
  }
  async function greetCard(o) {
    try { await Promise.all([document.fonts.load('500 60px NotoTamil'), document.fonts.load('500 60px Jakarta')]); } catch (e) {}
    const T = TPL[o.tpl] || TPL.kolam, W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, v(T.bg[0])); g.addColorStop(1, v(T.bg[1])); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const deco = await svgImg(`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${T.deco()}</svg>`); if (deco) c.drawImage(deco, 0, 0);
    const glow = c.createRadialGradient(W / 2, 360, 20, W / 2, 360, 300); glow.addColorStop(0, v('--card-glow')); glow.addColorStop(1, 'transparent'); c.fillStyle = glow; c.fillRect(0, 60, W, 600);
    if (o.olai) { // palm-leaf manuscript with the two kural lines
      const x = 50, y = 300, w = 980, h = 300, g2 = c.createLinearGradient(0, y, 0, y + h);
      g2.addColorStop(0, v('--olai-1')); g2.addColorStop(0.55, v('--olai-2')); g2.addColorStop(1, v('--olai-3'));
      c.save(); rr(c, x, y, w, h, 34);
      c.shadowColor = v('--olai-shadow'); c.shadowBlur = 40; c.shadowOffsetY = 18; c.fillStyle = g2; c.fill(); c.shadowColor = 'transparent'; c.clip();
      c.fillStyle = v('--olai-fibre'); for (let yy = y; yy < y + h; yy += 9) c.fillRect(x, yy, w, 2);
      c.restore();
      [x + 70, x + w - 70].forEach((hx, i) => { c.fillStyle = v('--olai-hole'); c.beginPath(); c.arc(hx, y + h / 2, 11, 0, 7); c.fill(); c.fillStyle = v('--olai-thread'); c.fillRect(i ? hx + 8 : hx - 58, y + h / 2 - 2, 50, 4); });
      c.fillStyle = v('--olai-ink'); c.textAlign = 'center';
      let fs = 64; const longest = o.olai[0].length > o.olai[1].length ? o.olai[0] : o.olai[1];
      do { c.font = `500 ${fs}px NotoTamil, sans-serif`; fs -= 2; } while (c.measureText(longest).width > 740 && fs > 28);
      c.fillText(o.olai[0], W / 2, y + h / 2 - 14); c.fillText(o.olai[1], W / 2, y + h / 2 + fs + 20);
    }
    let im = null; if (o.img) im = await new Promise((res) => { const i2 = new Image(); i2.onload = () => res(i2); i2.onerror = () => res(null); i2.src = o.img; });
    if (im) { { c.save(); c.beginPath(); c.arc(W / 2, 360, 175, 0, 7); c.clip(); const sc = Math.max(350 / im.width, 350 / im.height); c.drawImage(im, W / 2 - im.width * sc / 2, 360 - im.height * sc / 2, im.width * sc, im.height * sc); c.restore(); c.strokeStyle = v(T.acc); c.lineWidth = 8; c.beginPath(); c.arc(W / 2, 360, 179, 0, 7); c.stroke(); } }
    // painted festival icon (art/fest), on a soft golden glow, in place of the drawn medallion
    let ic = null; if (o.icon && !im && !o.olai) ic = await new Promise((res) => { const i2 = new Image(); i2.onload = () => res(i2); i2.onerror = () => res(null); i2.src = o.icon; });
    if (ic) { const gg = c.createRadialGradient(W / 2, 360, 20, W / 2, 360, 200); gg.addColorStop(0, v('--fi-glow')); gg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gg; c.fillRect(W / 2 - 220, 140, 440, 440); c.drawImage(ic, W / 2 - 160, 200, 320, 320); }
    const ky = o.kolamDoy ? 70 : 0; if (ky) { c.save(); c.translate(0, ky); }   // v1.17.2: the kolam card — kolam and titles one line lower, clear of the thoranam
    const med = im || ic || o.olai ? null : await svgImg(o.kolamDoy ? kolam(o.kolamDoy, 420, { plain: true, sw: 0.2 }) : medallion(o.sym, 300, false)); if (med) { if (o.kolamDoy) c.drawImage(med, W / 2 - 210, 150, 420, 420); else c.drawImage(med, W / 2 - 170, 190, 340, 340); }
    c.textAlign = 'center'; c.fillStyle = v(T.ink);
    const fit = (txt, font, max, size) => { let sz = size; do { c.font = `${font} ${sz}px NotoTamil, Jakarta, sans-serif`; sz -= 4; } while (c.measureText(txt).width > max && sz > 30); };
    if (!o.olai) { fit(o.l1, '500', 820, 92); c.fillText(o.l1, W / 2, 660); }
    // the wish line: shrink to fit; a long double name (மாட்டுப் பொங்கல் · திருவள்ளுவர் தினம் …) goes on two balanced lines instead
    const MX = o.olai ? 900 : 820; let l2a = [o.l2], dy = 0;
    fit(o.l2, '500', MX, o.olai ? 56 : 70);
    if (c.measureText(o.l2).width > MX) {
      const w = String(o.l2).split(' '); let best = null;
      for (let k = 1; k < w.length; k++) { const a = w.slice(0, k).join(' '), b = w.slice(k).join(' '), m = Math.max(c.measureText(a).width, c.measureText(b).width); if (!best || m < best[0]) best = [m, a, b]; }
      l2a = [best[1].replace(/ ·$/, ''), best[2].replace(/^· /, '')]; let sz = o.olai ? 52 : 62;
      do { c.font = `500 ${sz}px NotoTamil, Jakarta, sans-serif`; sz -= 2; } while (Math.max(...l2a.map((x) => c.measureText(x).width)) > MX && sz > 34);
      dy = 34;
    }
    c.fillStyle = T.light ? v(T.acc) : foil(c, W / 2 - 400, W / 2 + 400, v(T.acc));
    if (l2a.length === 2) { c.fillText(l2a[0], W / 2, 730); c.fillText(l2a[1], W / 2, 796); } else c.fillText(o.l2, W / 2, 760);
    c.fillStyle = v(T.ink); c.globalAlpha = 0.85; fit(o.l3, '400', 880, 44); c.fillText(o.l3, W / 2, 840 + dy); c.globalAlpha = 1;
    if (o.l4) { c.globalAlpha = 0.8; fit(o.l4, '400', 880, 36); c.fillText(o.l4, W / 2, 905 + dy); c.globalAlpha = 1; }
    if (o.mean) { // the simple Tamil meaning, wrapped to at most three lines under the chapter name
      c.globalAlpha = 0.9; c.font = "400 36px NotoTamil, Jakarta, sans-serif"; const words = o.mean.split(' '), lines = []; let ln = '';
      words.forEach((w) => { const tt = ln ? ln + ' ' + w : w; if (c.measureText(tt).width > 900 && ln) { lines.push(ln); ln = w; } else ln = tt; }); if (ln) lines.push(ln);
      if (lines.length > 3) { lines.length = 3; lines[2] = lines[2].replace(/\s*\S*$/, '') + '…'; }
      lines.forEach((l, i) => c.fillText(l, W / 2, 915 + i * 50)); c.globalAlpha = 1;
    }
    if (ky) c.restore();
    if (o.from) { c.textAlign = 'center'; c.fillStyle = v(T.acc); fit(o.from, '500', 880, 46); c.fillText(o.from, W / 2, ky ? 1050 : 1010); }   // restore() above resets the alignment
    // premium double gold frame on every card
    c.save(); c.strokeStyle = T.light ? v(T.acc) : foil(c, 0, W, v(T.acc)); c.lineWidth = 4; rr(c, 34, 34, W - 68, H - 68, 40); c.stroke();
    c.lineWidth = 1.5; c.globalAlpha = .7; rr(c, 50, 50, W - 100, H - 100, 30); c.stroke(); c.restore();
    // footer: the app icon, the name, and a quiet "free · offline · Google Play" on the right
    c.save(); c.globalAlpha = T.light ? .82 : .7; c.fillStyle = v(T.bg[1] || T.bg[0]); rr(c, 86, 1166, W - 172, 150, 28); c.fill(); c.restore();
    c.save(); c.strokeStyle = v(T.acc); c.globalAlpha = .45; c.lineWidth = 1.5; c.beginPath(); c.moveTo(110, 1176); c.lineTo(W - 110, 1176); c.stroke(); c.restore();
    const logo = await new Promise((res) => { const i3 = new Image(); i3.onload = () => res(i3); i3.onerror = () => res(null); i3.src = 'art/logo-card.png'; });
    if (logo) { c.save(); rr(c, 110, 1200, 92, 92, 22); c.clip(); c.drawImage(logo, 110, 1200, 92, 92); c.restore(); }
    const ink = T.light ? v(T.ink) : v('--card-foot-ink'), soft = T.light ? v(T.acc) : v('--card-foot-soft');
    c.textAlign = 'left'; c.fillStyle = ink; c.font = '500 44px Jakarta, NotoTamil, sans-serif'; c.fillText('Thingal', 224, 1242);
    c.fillStyle = soft; c.font = '400 28px NotoTamil, Jakarta, sans-serif'; c.fillText('தமிழ் நாள்காட்டி', 224, 1282);
    c.textAlign = 'right'; c.fillStyle = soft; c.font = '400 26px NotoTamil, Jakarta, sans-serif'; c.fillText('இலவசம் · ஆஃப்லைன்', W - 110, 1242);
    c.fillStyle = ink; c.font = '500 28px Jakarta, sans-serif'; c.fillText('Google Play', W - 110, 1282);
    return cv;
  }

  window.ART = { sheet, recipeCard, olaiCard, brandFoot, medallion, emoji, thoranam, confetti, card, shareImage, kolam, kolamData, dayOfYear, greetCard, hasSymbol: (id) => !!BY_ID[id], symbolOf: (id) => BY_ID[id] || id };
})();
