/* Subha Muhurtham days as published in Tamil panchangam calendars (Tamil Nadu).
   Muhurtham days are chosen by the panchangam makers (thithi, star, lagnam, month), so we carry the published list
   instead of guessing. 2027 = every முகூர்த்த நாள் on the Tamil Nadu monthly calendar sheets (89 days, checked 12 Dec 2026). Update this file once a year with the new year's list. Valarpirai is worked out from the thithi. */
(function (root) {
  'use strict';
  const LIST = {
    '2026-12': [4, 6, 10, 13, 14],
    '2027-01': [4, 20, 28], '2027-02': [1, 5, 8, 10, 11, 12, 18, 25, 26], '2027-03': [4, 10, 11, 12, 15, 17, 18, 24, 25],
    '2027-04': [1, 4, 8, 11, 12, 18, 23, 26], '2027-05': [3, 9, 12, 16, 17, 19, 23, 26, 27], '2027-06': [6, 7, 10, 13, 14, 17, 24, 25],
    '2027-07': [5, 8, 9, 14, 25, 30], '2027-08': [1, 4, 6, 8, 11, 13, 15, 20, 23, 27, 29], '2027-09': [3, 5, 12, 13, 17, 19, 22],
    '2027-10': [1, 4, 10, 11, 14, 20, 22, 27, 28], '2027-11': [1, 5, 10, 11, 18, 25], '2027-12': [2, 8, 9, 16],
  };
  const key = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
  root.Muhurtham = { has: (y, m) => !!LIST[key(y, m)], is: (y, m, d) => (LIST[key(y, m)] || []).includes(d), month: (y, m) => LIST[key(y, m)] || null };
})(typeof window !== 'undefined' ? window : globalThis);
