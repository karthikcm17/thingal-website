/* Thirukkural of the day. Data lives in kural-data.js (kurals 1–1080: Aram and Porul, offline).
   Kamathuppal (1081–1330) is left out on purpose: it is love poetry, not daily guidance, for a family app.
   The order is a fixed shuffle (same seed on every phone), so each day feels new but every user sees the same kural.
   Every kural comes once before any repeats, and two days in a row never share a chapter. */
(function () {
  const D = window.KURAL_DATA;
  const chapterOf = (n) => D.ch.find((c) => n >= c[0] && n <= c[1]);
  function get(n) {
    const r = D.k[n - 1], c = chapterOf(n);
    return { n, l1: r[0], l2: r[1], ta: r[5], en: r[3], tr: r[4], chTa: c[2], chEn: c[3], paalTa: c[4], paalEn: c[5], chNo: Math.ceil(n / 10) };
  }
  let order = null;
  function shuffle() {
    const N = D.k.length, a = Array.from({ length: N }, (_, i) => i + 1);
    let x = 0x7a11ce5; const rnd = () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    const ch = (n) => Math.ceil(n / 10);
    for (let i = 1; i < N; i++) if (ch(a[i]) === ch(a[i - 1]) || (i === N - 1 && ch(a[i]) === ch(a[0]))) {
      for (let j = i + 1; j < N; j++) if (ch(a[j]) !== ch(a[i - 1]) && (j + 1 >= N || ch(a[i]) !== ch(a[j + 1]))) { [a[i], a[j]] = [a[j], a[i]]; break; }
    }
    return a;
  }
  const ofDay = (y, m, d) => { order = order || shuffle(); const N = order.length; return get(order[(((Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2025, 0, 1)) / 864e5)) % N) + N) % N]); };
  window.KURAL = { ofDay, get, count: D.k.length };
})();
