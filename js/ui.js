/* Thingal — small drawing helpers: icons, the moon, the sun's path. Colours come from CSS tokens (var(--…)). */
(function () {
  const S = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const icon = {
    sun: S('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    bell: S('<path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 004 0"/>'),
    sunrise: S('<path d="M4 18h16M7 14a5 5 0 0110 0"/><path d="M12 3v5M9 6l3-3 3 3"/>'),
    sunset: S('<path d="M4 18h16M7 14a5 5 0 0110 0"/><path d="M12 8V3M9 5l3 3 3-3"/>'),
    share: S('<circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M8.3 10.8l6.4-3.6M8.3 13.2l6.4 3.6"/>'),
    left: S('<path d="M15 6l-6 6 6 6"/>'), right: S('<path d="M9 6l6 6-6 6"/>'),
  };

  /** Moon with the right shape for its phase (0 new … 180 full …). */
  function moonPath(phase, r, cx, cy) {
    const k = (1 - Math.cos(phase * Math.PI / 180)) / 2;
    if (k < 0.02) return '';
    if (k > 0.98) return `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx} ${cy + r}A${r} ${r} 0 1 1 ${cx} ${cy - r}Z`;
    const wax = phase < 180, rx = Math.abs(1 - 2 * k) * r;
    const s1 = wax ? 1 : 0, s2 = wax ? (k < 0.5 ? 0 : 1) : (k < 0.5 ? 1 : 0);
    return `M${cx} ${cy - r}A${r} ${r} 0 0 ${s1} ${cx} ${cy + r}A${rx.toFixed(2)} ${r} 0 0 ${s2} ${cx} ${cy - r}Z`;
  }
  function moon(phase, onLight) {
    const lit = onLight ? 'var(--moon-lit-light)' : 'var(--moon-lit)';
    const dark = onLight ? 'var(--moon-dark-light)' : 'var(--moon-dark-night)';
    return `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9.4" style="fill:${dark}"/><path d="${moonPath(phase, 9.4, 10, 10)}" style="fill:${lit}"/></svg>`;
  }

  /** The sun's path from sunrise to sunset, coloured by the 8 Gowri slots, with a gopuram on the horizon. */
  const TONE = { good: 'var(--teal-light)', avoid: 'var(--avoid-light)', mixed: 'var(--gold-light)' };
  function sunPath(slots, f) {
    const W = 340, H = 118, cx = 170, cy = 110, rx = 156, ry = 96;
    const pt = (t) => { const a = Math.PI * (1 - t); return [cx + rx * Math.cos(a), cy - ry * Math.sin(a)]; };
    const arc = (a, b) => { const [x0, y0] = pt(a), [x1, y1] = pt(b); return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${rx} ${ry} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
    const day = f >= 0 && f <= 1, nowIdx = day ? Math.min(7, Math.floor(f * 8)) : -1;
    let segs = '';
    slots.forEach((s, i) => {
      const op = !day ? 0.3 : i < nowIdx ? 0.4 : 1;
      segs += `<path d="${arc(i / 8 + 0.007, (i + 1) / 8 - 0.007)}" style="stroke:${TONE[s.tone]};opacity:${op}" stroke-width="${i === nowIdx ? 6 : 3.5}" stroke-linecap="round" fill="none"/>`;
    });
    // gopuram + low skyline on the horizon
    let g = '', y = cy; const gx = 292;
    [[40, 8], [34, 7], [28, 7], [22, 6], [16, 6]].forEach(([w, h]) => { g += `<rect x="${gx - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="1"/>`; y -= h + 1; });
    g += `<path d="M${gx - 10} ${y}Q${gx} ${y - 10} ${gx + 10} ${y}Z"/><circle cx="${gx}" cy="${y - 13}" r="1.8"/>`;
    [[18, 12, 9], [32, 8, 14], [42, 16, 6], [214, 9, 10], [225, 14, 6], [322, 10, 8]].forEach(([x, w, h]) => { g += `<rect x="${x}" y="${cy - h}" width="${w}" height="${h}" rx="1"/>`; });
    let sun = '';
    if (day) {
      const [sx, sy] = pt(f);
      sun = `<circle cx="${sx}" cy="${sy}" r="16" style="fill:var(--sun);opacity:.28"><animate attributeName="r" values="13;19;13" dur="3.2s" repeatCount="indefinite"/></circle>
             <circle cx="${sx}" cy="${sy}" r="8" style="fill:var(--sun);stroke:var(--white)" stroke-width="2"/>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sun's path today, coloured by good and bad times">
      <path d="${arc(0, 1)}" style="stroke:var(--glass-line)" stroke-width="2" stroke-dasharray="2 6" fill="none"/>
      ${segs}<g style="fill:var(--silhouette)">${g}</g>
      <line x1="4" y1="${cy}" x2="${W - 4}" y2="${cy}" style="stroke:var(--glass-line)" stroke-width="1"/>${sun}</svg>`;
  }

  const STARS = [[8, 14, 1], [22, 30, .8], [46, 9, .9], [63, 22, .7], [80, 12, 1], [91, 34, .7], [35, 44, .6], [72, 40, .6]];
  const stars = (night) => `<svg class="sky-art" aria-hidden="true">${STARS.map(([x, y, r]) => `<circle cx="${x}%" cy="${y}%" r="${r}" style="fill:var(--white);opacity:${night ? .7 : .3}"/>`).join('')}</svg>`;

  window.UI = { icon, moon, sunPath, stars };
})();
