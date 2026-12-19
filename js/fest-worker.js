/* Thingal — works out a year of festivals away from the screen, so the app never freezes on first open,
   on a new year, or after changing city. The page shows straight away and the dates fill in a few seconds later. */
self.window = self;
importScripts('lib/astronomy.browser.min.js', 'engine/panchang.js', 'engine/festivals.js', 'engine/data.js', 'engine/muhurtham.js', 'core.js');
self.onmessage = (e) => {
  const { id, k, cityId, y } = e.data || {};
  try { postMessage({ id, k, ev: self.Festivals.buildYear(self.NN.cityById(cityId), y).events }); }
  catch (err) { postMessage({ id, k, err: String(err && err.message || err) }); }
};
