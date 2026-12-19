/* Thingal — build settings. Change these before the Play Store release.
   ADMOB: replace the Google TEST ids with your own from admob.google.com (keep testing: true until then).
   BILLING: create these two subscriptions in Play Console › Monetise › Subscriptions with the same ids. */
window.NN_CONFIG = {
  version: '1.17.6',
  // TESTING ONLY: true opens every Premium feature so you can check them all on your phone.
  // Set to false before the Play Store upload. `npm run release-check` refuses to pass while it is true.
  TEST_PREMIUM: false,
    // gift codes (THG-XXXX-XXXX-XXXX) are signed with this key; tools/gift-codes.html makes them. Change it only for a new code series.
    GIFT_KEY: '',
  site: 'https://calendar.mathuraone.com',
  playStore: 'https://play.google.com/store/apps/details?id=com.mathuraone.thingal',
  ADMOB: {
    testing: true,
    banner: 'ca-app-pub-3940256099942544/9214589741',   // Google test adaptive banner
    rewarded: 'ca-app-pub-3940256099942544/5224354917',  // Google test rewarded video
    interstitial: 'ca-app-pub-3940256099942544/1033173712'   // Google test interstitial (v1.17: after a greeting is sent, capped)
  },
  BILLING: { monthly: 'nn_premium_monthly', yearly: 'nn_premium_yearly' },
  NOTIFY: { channelMorning: 'morning', channelKural: 'kural', channelViratham: 'viratham', channelFestival: 'festival', smallIcon: 'ic_stat_thingal', daysAhead: 30 }
};
