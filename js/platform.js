/* Thingal — the only file that talks to the phone.
   On Android/iOS it uses Capacitor plugins (window.Capacitor.Plugins); in a browser every call falls back
   to a web equivalent or does nothing, so the same www/ folder runs as the website too. */
(function () {
  'use strict';
  const C = window.Capacitor, P = (C && C.Plugins) || {}, CFG = window.NN_CONFIG || {};
  const isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
  const platform = isNative ? C.getPlatform() : 'web';
  const safe = async (fn, fallback) => { try { return await fn(); } catch (e) { console.warn('[platform]', e && e.message ? e.message : e); return fallback; } };

  /* ---------- start-up: splash, status bar, back button, saved settings ---------- */
  async function init(opts) {
    if (!isNative) return;
    await safe(() => P.SplashScreen.hide({ fadeOutDuration: 250 }));
    setTheme(opts && opts.dark);
    if (P.App) P.App.addListener('backButton', () => window.dispatchEvent(new CustomEvent('nn-back')));
    // background / foreground: the app marks itself paused so timers and looping animations stop (battery)
    // v1.15.5: the ad banner also stops while the app is closed, so the ad system does no work in the background
    if (P.App) P.App.addListener('appStateChange', (s) => { document.documentElement.classList.toggle('nn-bg', !s.isActive); window.__nnBg = !s.isActive; if (!s.isActive) stopSpeak();
      if (bannerOn && P.AdMob) safe(() => (s.isActive ? P.AdMob.resumeBanner() : P.AdMob.hideBanner()));
      if (s.isActive) window.dispatchEvent(new CustomEvent('nn-resume')); });
    if (P.LocalNotifications) {
      const ch = CFG.NOTIFY || {};
      await safe(() => P.LocalNotifications.createChannel({ id: ch.channelMorning, name: 'Morning panchangam', description: 'Today’s good times every morning', importance: 4, visibility: 1, vibration: true }));
      await safe(() => P.LocalNotifications.createChannel({ id: ch.channelViratham, name: 'Viratham reminders', description: 'Fasting days and timings', importance: 4, visibility: 1, vibration: true }));
      await safe(() => P.LocalNotifications.createChannel({ id: ch.channelFestival, name: 'Festivals & personal alerts', description: 'Big festivals and Chandrashtamam', importance: 3, visibility: 1 }));
      await safe(() => P.LocalNotifications.createChannel({ id: 'remind', name: 'My reminders', description: 'Pills, water and tasks', importance: 4, visibility: 1, vibration: true }));
      await safe(() => P.LocalNotifications.createChannel({ id: ch.channelKural || 'kural', name: 'Daily Thirukkural', description: 'One kural every morning', importance: 3, visibility: 1 }));
      // buttons on reminder notifications (they open the app, which records the action)
      await safe(() => P.LocalNotifications.registerActionTypes({ types: [
        { id: 'PILL', actions: [{ id: 'taken', title: 'எடுத்தேன் ✓' }] },   // one button only (v1.16): no snooze
        { id: 'WATER', actions: [{ id: 'drink', title: '+1 டம்ளர்' }] },
        { id: 'TASK', actions: [{ id: 'done', title: 'முடிந்தது ✓' }] }] }));
      P.LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
        const ex = (a && a.notification && a.notification.extra) || {};
        if (a.actionId && a.actionId !== 'tap') { window.dispatchEvent(new CustomEvent('nn-remind-act', { detail: { act: a.actionId, ex, n: a.notification } })); return; }
        if (ex.route) location.hash = ex.route; });
    }
  }
  /* status bar and gesture bar: same colour as the page, icons readable (clock and battery always visible) */
  function setTheme(dark, color, lightIcons) {
    if (!isNative) return;
    const bg = color || getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || (dark ? '#0B1230' : '#FFF8EE');
    if (lightIcons !== undefined) dark = lightIcons;
    const SB = platform === 'android' && C.registerPlugin ? C.registerPlugin('SystemBars') : null;
    if (SB) safe(() => SB.set({ color: toHex(bg), lightIcons: !!dark }));
    else if (P.StatusBar) safe(() => P.StatusBar.setStyle({ style: dark ? 'DARK' : 'LIGHT' }));
  }
  /* '#abc', 'rgb(…)' → '#rrggbb' for Android */
  function toHex(c) { c = c.trim(); if (/^#[0-9a-f]{6}$/i.test(c)) return c; if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + c.slice(1).split('').map((x) => x + x).join('');
    const m = c.match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map((v) => Math.round(+v).toString(16).padStart(2, '0')).join('') : '#FFF8EE'; }
  function exitApp() { if (isNative && P.App) P.App.exitApp(); }

  /* Settings are kept in localStorage (fast) and copied to native Preferences, because Android may clear
     WebView storage when the phone runs low on space. On start we restore from the copy if needed. */
  async function backup(key, json) { if (isNative && P.Preferences) await safe(() => P.Preferences.set({ key, value: json })); }
  async function restore(key) {
    if (!isNative || !P.Preferences) return null;
    const r = await safe(() => P.Preferences.get({ key }), null); return r && r.value ? r.value : null;
  }

  /* ---------- sharing ----------
     Families share on WhatsApp, so on the phone every share goes straight to WhatsApp (our WidgetBridge.waShare);
     if WhatsApp is not installed it falls back to the normal share menu. The backup file always uses the share menu. */
  const bridge = () => { const C = window.Capacitor || {}; return (C.registerPlugin && C.registerPlugin('WidgetBridge')) || P.WidgetBridge; };
  async function wa(text, uri, mime) {
    const W = bridge(); if (!W || !W.waShare) return false;
    const r = await safe(() => W.waShare({ text: text || '', uri: uri || '', mime: mime || '' }), null);
    return !!(r && r.ok);
  }
  async function share(text) {
    if (isNative) { if (await wa(text)) return 'shared'; if (P.Share) { await safe(() => P.Share.share({ text, dialogTitle: 'Share' })); return 'shared'; } }
    if (navigator.share) { try { await navigator.share({ text }); return 'shared'; } catch (e) { return 'cancelled'; } }
    try { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); return 'shared'; } catch (e) { /* fall through */ }
    try { await navigator.clipboard.writeText(text); return 'copied'; } catch (e) { return 'failed'; }
  }
  const toB64 = (blob) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.readAsDataURL(blob); });
  async function shareImage(blob, name, text) { return shareFile(blob, name, text, blob.type || 'image/png', true); }

  /* any file: a picture or PDF goes to WhatsApp (toWa); the backup file opens the share menu — Drive, email, a chat to yourself */
  async function shareFile(blob, name, text, mime, toWa) {
    if (isNative && P.Filesystem) {
      const data = await toB64(blob);
      const w = await safe(() => P.Filesystem.writeFile({ path: name, data, directory: 'CACHE' }), null);
      if (w && w.uri) {
        if (toWa && await wa(text, w.uri, mime)) return 'shared';
        if (P.Share) { await safe(() => P.Share.share({ files: [w.uri], text, dialogTitle: name })); return 'shared'; }
      }
    }
    const file = new File([blob], name, { type: mime || 'application/octet-stream' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text }); return 'shared'; } catch (e) { return 'cancelled'; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); return 'saved';
  }

  /* ---------- location ---------- */
  async function locate() {
    if (isNative && P.Geolocation) {
      await safe(() => P.Geolocation.requestPermissions({ permissions: ['coarseLocation'] }));
      const p = await safe(() => P.Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 10000 }), null);
      return p ? { lat: p.coords.latitude, lon: p.coords.longitude } : null;
    }
    if (!navigator.geolocation) return null;
    return new Promise((res) => navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lon: p.coords.longitude }), () => res(null), { timeout: 8000 }));
  }

  /* ---------- notifications (scheduled on the phone, so they work offline) ----------
     items: [{ id, title, body, largeBody, at: Date, channel, route }]
     Pills need the right minute, so the app declares SCHEDULE_EXACT_ALARM (allowed for calendar and reminder apps).
     On Android 14+ the user switches it on once (exactAlarm()); until then Android delivers a few minutes late. */
  async function exactAlarmOk() { if (!isNative || !P.LocalNotifications || !P.LocalNotifications.checkExactNotificationSetting) return true; const r = await safe(() => P.LocalNotifications.checkExactNotificationSetting(), { exact_alarm: 'granted' }); return r.exact_alarm === 'granted'; }
  async function exactAlarm() { if (isNative && P.LocalNotifications && P.LocalNotifications.changeExactNotificationSetting) await safe(() => P.LocalNotifications.changeExactNotificationSetting()); return exactAlarmOk(); }
  /* one notification now-ish (snooze) without touching the planned ones */
  async function scheduleOne(n) { if (!isNative || !P.LocalNotifications) return; const exact = await exactAlarmOk(); await safe(() => P.LocalNotifications.schedule({ notifications: [{ id: n.id, title: n.title, body: n.body, largeBody: n.largeBody || n.body, summaryText: n.summary, largeIcon: n.largeIcon, iconColor: n.color, channelId: n.channel, smallIcon: (CFG.NOTIFY || {}).smallIcon, isExactNotification: !!exact, isExactMandatory: false, schedule: { at: n.at, allowWhileIdle: true }, actionTypeId: n.action, extra: n.extra || {} }] })); }

  /* ---------- read aloud in Tamil: our native Tts plugin (Android TextToSpeech); the browser voice in the web preview ---------- */
  function ttsPlugin() { const C = window.Capacitor || {}; return isNative ? ((C.registerPlugin && C.registerPlugin('Tts')) || P.Tts) : null; }
  /* v1.17.1: the page is told when reading ends (finished, stopped, or the app went to the background), so the button resets */
  let spkDone = null, spkHooked = false;
  const spkEnd = (e) => { if (spkDone) spkDone(e && e.id != null ? e.id : null); };
  function onSpeakDone(cb) { spkDone = cb; }
  async function speak(text, lang, id, opt) {
    opt = opt || {};
    const T = ttsPlugin();
    if (T) { if (!spkHooked && T.addListener) { spkHooked = true; safe(() => T.addListener('done', spkEnd)); }
      const r = await safe(() => T.speak({ text, lang: lang || 'ta-IN', id: id || 'thingal', voice: opt.voice || '', rate: opt.rate || 0.92 }), { ok: false }); return r && r.ok ? 'ok' : (r && r.reason) || 'failed'; }
    if (window.speechSynthesis) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = lang || 'ta-IN'; u.rate = opt.rate || 0.92; if (opt.voice) { const vv = speechSynthesis.getVoices().find((x) => x.name === opt.voice); if (vv) u.voice = vv; } u.onend = () => spkEnd({ id }); u.onerror = () => spkEnd({ id }); speechSynthesis.speak(u); return 'ok'; }
    return 'none';
  }
  /* v1.17.1: Tamil voices on this phone for the Settings picker: [{ name, net }] (installed first, best first) */
  async function voices(lang) {
    const T = ttsPlugin();
    if (T) { const r = await safe(() => T.voices({ lang: lang || 'ta' }), null); return r && r.voices ? r.voices : []; }
    if (window.speechSynthesis) { let L = speechSynthesis.getVoices(); if (!L.length) await new Promise((res) => { speechSynthesis.onvoiceschanged = res; setTimeout(res, 1500); }); L = speechSynthesis.getVoices();
      return L.filter((v) => (v.lang || '').toLowerCase().startsWith(lang || 'ta')).map((v) => ({ name: v.name, net: !v.localService })); }
    return [];
  }
  async function voiceSettings() { const T = ttsPlugin(); if (T) await safe(() => T.openSettings()); }
  async function stopSpeak() { const T = ttsPlugin(); if (T) await safe(() => T.stop()); else if (window.speechSynthesis) speechSynthesis.cancel(); }
  async function notifyPermission() {
    if (!isNative || !P.LocalNotifications) return 'web';
    const s = await safe(() => P.LocalNotifications.checkPermissions(), { display: 'prompt' });
    if (s.display === 'granted') return 'granted';
    const r = await safe(() => P.LocalNotifications.requestPermissions(), { display: 'denied' });
    return r.display;
  }
  /* Pills, tasks, festivals on Capacitor notifications.
     v1.15.3: (1) ask for an exact alarm only when the phone already allows it — otherwise the plugin opens the
     "Alarms & reminders" screen and holds the whole batch, and pills were lost; (2) set the new alarms first and only
     then remove the ones no longer needed, so a held or failed call never leaves the phone with none;
     (3) one schedule at a time: a newer plan waits for the running one, and only the latest plan is sent. */
  let schedRun = Promise.resolve(), schedNext = null;
  function schedule(items) {
    schedNext = items;
    schedRun = schedRun.then(() => { const it = schedNext; schedNext = null; return it ? scheduleNow(it) : { scheduled: 0 }; }).catch(() => ({ scheduled: 0 }));
    return schedRun;
  }
  async function scheduleNow(items) {
    if (!isNative || !P.LocalNotifications) return { scheduled: 0 };
    const exact = await exactAlarmOk();
    const now = Date.now(), list = items.filter((n) => n.at.getTime() > now + 60000).sort((a, b) => a.at - b.at).slice(0, 400).map((n) => ({
      id: n.id, title: n.title, body: n.body, largeBody: n.largeBody || n.body, summaryText: n.summary || 'Thingal', largeIcon: n.largeIcon || undefined,
      channelId: n.channel, smallIcon: (CFG.NOTIFY || {}).smallIcon, iconColor: n.color || getComputedStyle(document.documentElement).getPropertyValue('--navy').trim(),
      isExactNotification: !!exact, isExactMandatory: false,
      schedule: { at: n.at, allowWhileIdle: true }, actionTypeId: n.action || undefined, extra: Object.assign({ route: n.route || '#today' }, n.extra || {}) }));
    if (list.length) await safe(() => P.LocalNotifications.schedule({ notifications: list }));
    const keep = new Set(list.map((n) => n.id));
    const pend = await safe(() => P.LocalNotifications.getPending(), { notifications: [] });
    const old = (pend.notifications || []).filter((n) => !keep.has(n.id));
    if (old.length) await safe(() => P.LocalNotifications.cancel({ notifications: old.map((n) => ({ id: n.id })) }));
    return { scheduled: list.length };
  }

  /* ---------- ads (AdMob) ----------
     The banner is a native view placed exactly where the page keeps an empty strip above the tab bar. */
  let adsReady = false, bannerOn = false, bannerWanted = false;
  async function initAds() {
    if (!isNative || !P.AdMob || adsReady) return adsReady;
    const A = CFG.ADMOB || {};
    await safe(() => P.AdMob.initialize({ initializeForTesting: !!A.testing }));
    const info = await safe(() => P.AdMob.requestConsentInfo(), null);         // Google UMP: EU/UK consent form when required
    if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') await safe(() => P.AdMob.showConsentForm());
    adsReady = true; return true;
  }
  /* The page keeps a strip above the tab bar exactly as tall as the real banner (--ad-h, reported by AdMob)
     plus an 8 px gap, so the ad never touches the tabs or covers the page. At bigger text sizes the tab bar
     grows with the page zoom, so the banner is placed by the same zoom. Calls are queued so two quick
     page changes can never show two banners. */
  let adQ = Promise.resolve(), adMargin = 0, adListen = false;
  const adMarginNow = () => Math.round(62 * (({ large: 1.1, xl: 1.22 })[document.documentElement.dataset.size] || 1)) + 8;
  // v1.17: flat = an inner reading page with no tab bar, so the banner sits right at the bottom (margin 0)
  let bannerFlat = false;
  function banner(show, flat) { bannerWanted = show; bannerFlat = !!flat; adQ = adQ.then(banner0).catch(() => {}); return adQ; }
  /* v1.17: one interstitial at a natural break (after a greeting was sent, when the person moves on), capped hard:
     never in the first 2 days, at most once in 15 minutes and 3 a day. The app decides when; this only shows it. */
  async function interstitial() {
    if (!isNative || !P.AdMob) return false; const A = CFG.ADMOB || {}; if (!A.interstitial) return false;
    if (!adsReady) await initAds();
    const ok = await safe(async () => { await P.AdMob.prepareInterstitial({ adId: A.interstitial, isTesting: !!A.testing }); await P.AdMob.showInterstitial(); return true; }, false);
    return !!ok;
  }
  async function banner0() {
    const show = bannerWanted;
    if (!isNative || !P.AdMob) return;
    if (show && !adsReady) await initAds();
    if (!adListen && P.AdMob.addListener) { adListen = true; safe(() => P.AdMob.addListener('bannerAdSizeChanged', (z) => { if (z && z.height > 0) document.documentElement.style.setProperty('--ad-h', Math.round(z.height) + 'px'); })); }
    const m = bannerFlat ? 0 : adMarginNow();
    if (show && bannerOn && m !== adMargin) { await safe(() => P.AdMob.removeBanner()); bannerOn = false; }
    if (show === bannerOn) return;
    if (show) { const A = CFG.ADMOB || {}; await safe(() => P.AdMob.showBanner({ adId: A.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: m, isTesting: !!A.testing })); adMargin = m; bannerOn = true; }
    else { await safe(() => P.AdMob.removeBanner()); bannerOn = false; }
  }
  /* Returns true = reward earned, 'cancel' = closed before the end, false = no video (no network / no ad to show),
     null = not available here. Loading gives up after 25 s so the page never waits forever. */
  async function rewarded() {
    if (!isNative || !P.AdMob) return null;                                     // null = not available here (web preview)
    if (!adsReady) await initAds();
    const A = CFG.ADMOB || {};
    const load = P.AdMob.prepareRewardVideoAd({ adId: A.rewarded, isTesting: !!A.testing });
    const ok = await safe(() => Promise.race([load, new Promise((_, no) => setTimeout(() => no(new Error('load timeout')), 25000))]), null);
    if (!ok) return false;
    if (bannerOn) await safe(() => P.AdMob.hideBanner());
    let res = false;
    try { const r = await P.AdMob.showRewardVideoAd(); res = !!(r && (r.amount || r.type)); }
    catch (e) { console.warn('[platform] reward', e && (e.code || e.message)); res = /CANCEL|dismiss/i.test(String((e && (e.code + ' ' + e.message)) || '')) ? 'cancel' : false; }
    if (bannerOn) await safe(() => P.AdMob.resumeBanner());
    return res;
  }

  /* ---------- Play billing (cordova-plugin-purchase) ---------- */
  let store = null, onPremium = () => {};
  function initBilling(cb) {
    onPremium = cb || onPremium;
    if (!isNative || !window.CdvPurchase) return;
    const { store: S, ProductType, Platform: Pf } = window.CdvPurchase, B = CFG.BILLING || {};
    store = S;
    S.register([{ id: B.monthly, type: ProductType.PAID_SUBSCRIPTION, platform: Pf.GOOGLE_PLAY }, { id: B.yearly, type: ProductType.PAID_SUBSCRIPTION, platform: Pf.GOOGLE_PLAY }]);
    S.when().approved((t) => t.verify()).verified((r) => r.finish()).finished(() => check());
    S.when().productUpdated(() => check());
    S.initialize([Pf.GOOGLE_PLAY]).then(check);
  }
  function check() { if (!store) return; const B = CFG.BILLING || {}; onPremium(!!(store.owned(B.monthly) || store.owned(B.yearly))); }
  function prices() { if (!store) return null; const B = CFG.BILLING || {}; const pr = (id) => { const p = store.get(id); const o = p && p.getOffer && p.getOffer(); return o && o.pricingPhases && o.pricingPhases[0] ? o.pricingPhases[0].price : null; }; return { monthly: pr(B.monthly), yearly: pr(B.yearly) }; }
  async function buy(plan) {
    if (!store) return 'web';
    const B = CFG.BILLING || {}, p = store.get(plan === 'yearly' ? B.yearly : B.monthly), o = p && p.getOffer && p.getOffer();
    if (!o) return 'unavailable';
    const err = await o.order(); return err ? 'error' : 'ok';
  }
  async function restorePurchases() { if (!store) return 'web'; await store.restorePurchases(); check(); return 'ok'; }

  /* v1.17: Google Play in-app review (our WidgetBridge.review); true when the sheet flow ran */
  async function review() { if (!isNative) return false; const B = bridge(); if (!B || !B.review) return false; try { const r = await B.review(); return !!(r && r.ok); } catch (e) { return false; } }
  function haptic() { if (isNative && P.Haptics) safe(() => P.Haptics.impact({ style: 'LIGHT' })); }

  /* ---------- Home-screen widget (Android) ----------
     The app hands the next 14 days to our own small native plugin (WidgetBridge), which stores them and
     redraws the widget. The widget then picks today's row itself, so it stays right after midnight. */
  let lastWidget = '';
  function widget(data) {
    if (!isNative || platform !== 'android') return;
    const W = (C.registerPlugin && C.registerPlugin('WidgetBridge')) || P.WidgetBridge; if (!W) return;
    const json = JSON.stringify(data), same = json.replace(/"updated":\d+/, '');
    if (same === lastWidget) return; lastWidget = same;          // nothing changed: skip the native call
    safe(() => W.update({ json }));
  }
  /* taps made on the reminders widget (Taken, +1) since the app last looked; returned once */
  async function widgetActs() {
    if (!isNative || platform !== 'android') return [];
    const W = (C.registerPlugin && C.registerPlugin('WidgetBridge')) || P.WidgetBridge; if (!W) return [];
    const r = await safe(() => W.takeActions(), null); try { return r && r.acts ? JSON.parse(r.acts) : []; } catch (e) { return []; }
  }

  /* ---------- Royal navy morning card (Android) ----------
     Our own native plugin (MorningCard.java) draws the custom card; the app sends it the next 14 mornings.
     Returns false where it is not available (website, iOS), so the app falls back to a plain notification. */
  let MC = null, lastCards = '';
  const mcPlugin = () => MC || (MC = isNative && platform === 'android' ? ((C.registerPlugin && C.registerPlugin('MorningCard')) || P.MorningCard) : null);
  function morning(cards) {
    const M = mcPlugin(); if (!M) return false;
    const json = JSON.stringify(cards);
    if (json !== lastCards) { lastCards = json; safe(() => M.schedule({ json })); }
    return true;
  }
  /* the screen a tapped morning card should open (asked on start and on resume) */
  async function tappedRoute() { const M = mcPlugin(); if (!M) return ''; const r = await safe(() => M.takeRoute(), null); return (r && r.route) || ''; }

  const hasMorningCard = () => !!mcPlugin();
  window.Platform = { voices, voiceSettings, onSpeakDone, widgetActs, exactAlarmOk, exactAlarm, scheduleOne, speak, stopSpeak, morning, hasMorningCard, tappedRoute, widget, shareFile, isNative, platform, init, setTheme, exitApp, backup, restore, share, shareImage, locate, notifyPermission, schedule, initAds, banner, rewarded, initBilling, buy, prices, restorePurchases, haptic, review, interstitial, wantsBanner: () => bannerWanted };
})();
