/* Thingal — Margazhi verses (v1.17). Day n of Margazhi: Thiruppavai n (Andal, 30 verses) and, for the Saiva side,
   Thiruvempavai n on days 1–20 and Thiruppalliyezhuchi (n − 20) on days 21–30 (Manikkavasagar, Thiruvasagam).
   TEXT MUST COME FROM A PUBLISHED EDITION (Project Madurai), never typed from memory.
   Each verse: { l: [8 lines], m: [Tamil meaning, English meaning] }. `ready` turns the feature on once all 60 are filled. */
(function (root) {
  'use strict';
  const TP = [], TV = [], TPE = [];   // filled from Project Madurai: Thiruppavai, Thiruvempavai, Thiruppalliyezhuchi
  const ready = TP.length === 30 && TV.length === 20 && TPE.length === 10;
  const forDay = (n) => (n < 1 || n > 30 ? null : { tp: TP[n - 1], sv: n <= 20 ? { k: 'tv', n, v: TV[n - 1] } : { k: 'tpe', n: n - 20, v: TPE[n - 21] } });
  root.MARGAZHI = { ready, forDay, TP, TV, TPE };
})(typeof window !== 'undefined' ? window : globalThis);
