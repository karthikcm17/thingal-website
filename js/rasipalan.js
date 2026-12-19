/* Thingal — daily rasi palan (v1.17).
   Genuine, rule-based: every line comes from the classical Gochara rule for the Moon (Chandra gochara phala), the result
   of the Moon's sign counted from a person's Janma rasi, as given in Phaladeepika / Brihat Samhita:
     1 comfort, good food, new friends · 2 tiredness, money and speech go out · 3 success and gain · 4 worry, distrust
     5 obstacles, low spirits · 6 money, happiness, enemies and illness recede · 7 honour, good food, money, harmony at home
     8 Chandrashtamam: trouble, keep away from new starts · 9 health and journeys need care · 10 work succeeds, honour
     11 gain, joy, friends · 12 expenses, wandering.
   Favourable houses: 1, 3, 6, 7, 10, 11. House 8 is Chandrashtamam (the same rule the app already uses).
   The wording follows the everyday style of Tamil rasi palan columns, but says nothing the rule does not say.
   No lucky colour / number / direction: no classical rule gives them, so the app does not invent them. */
(function (root) {
  'use strict';
  const GOOD = [1, 3, 6, 7, 10, 11];
  const tone = (h) => (h === 8 ? 'avoid' : GOOD.includes(h) ? 'good' : 'mixed');
  // [Tamil, English] — three lines per house, all inside that house's classical meaning
  const L = {
    1: [['இன்று மனதில் நிம்மதியும் உற்சாகமும் கூடும்.', 'A calm and cheerful day.'], ['விருப்பமான உணவும் சுகமும் கிடைக்கும்.', 'Good food and comfort come your way.'], ['புதிய நட்பு உண்டாகும்; உடல்நலம் சீராக இருக்கும்.', 'New friendships are likely, and health stays steady.']],
    2: [['இன்று செலவுகள் கூடலாம்; பணம் கையாளும்போது கவனம்.', 'Expenses may rise; handle money with care.'], ['பேச்சில் நிதானம் தேவை; வீண் வாக்குவாதம் தவிருங்கள்.', 'Speak gently and keep away from arguments.'], ['உடல் அசதி தோன்றலாம்; போதிய ஓய்வு எடுங்கள்.', 'You may feel tired; rest well.']],
    3: [['இன்று எடுத்த முயற்சிகள் வெற்றி தரும்.', 'Your efforts succeed today.'], ['தைரியமும் தன்னம்பிக்கையும் கூடும்.', 'Courage and confidence grow.'], ['எதிர்பார்த்த ஆதாயம் கைக்கு வரும்.', 'An expected gain comes to you.']],
    4: [['இன்று மனதில் சிறு கவலை தோன்றலாம்.', 'Some worry may cloud the mind today.'], ['பிறரை எளிதில் நம்புவதில் எச்சரிக்கை தேவை.', 'Be careful before trusting others easily.'], ['முக்கிய முடிவுகளை நிதானமாக எடுங்கள்.', 'Take important decisions slowly.']],
    5: [['இன்று காரியங்களில் சிறு தடைகள் வரலாம்.', 'Small obstacles may slow your work today.'], ['மனச் சோர்வு தோன்றலாம்; பொறுமையாக இருங்கள்.', 'Spirits may be low; stay patient.'], ['அவசர முடிவுகளைத் தவிருங்கள்.', 'Avoid hasty decisions.']],
    6: [['இன்று பணவரவு உண்டு; மகிழ்ச்சி கூடும்.', 'Money comes in and happiness grows.'], ['எதிர்ப்புகள் விலகும்; போட்டியில் வெற்றி கிடைக்கும்.', 'Opposition fades; you win where you compete.'], ['உடல்நலம் மேம்படும்; பழைய தொல்லைகள் நீங்கும்.', 'Health improves and old troubles ease.']],
    7: [['இன்று மதிப்பும் மரியாதையும் கூடும்.', 'Respect and honour grow today.'], ['குடும்பத்திலும் வாழ்க்கைத் துணையுடனும் இணக்கம் நிலவும்.', 'Harmony at home and with your spouse.'], ['நல்ல உணவும் பணவரவும் உண்டு.', 'Good food and money come your way.']],
    8: [['இன்று சந்திராஷ்டமம்; புதிய முயற்சிகளைத் தள்ளிவையுங்கள்.', 'Chandrashtamam today; postpone new beginnings.'], ['மனக் குழப்பமும் அசதியும் தோன்றலாம்; நிதானம் தேவை.', 'The mind may feel unsettled and tired; go slowly.'], ['வாக்குவாதங்களைத் தவிர்த்து, இறைவழிபாட்டில் மனதைச் செலுத்துங்கள்.', 'Avoid arguments and turn the mind to prayer.']],
    9: [['இன்று உடல்நலத்தில் கவனம் தேவை.', 'Look after your health today.'], ['பயணங்களில் தடை, தாமதம் வரலாம்.', 'Journeys may meet delays.'], ['மனதில் சிறு வருத்தம் தோன்றலாம்; பெரியோர் சொல் கேளுங்கள்.', 'Some sadness may come; listen to elders.']],
    10: [['இன்று எடுத்த காரியங்கள் நிறைவேறும்.', 'What you take up gets done today.'], ['உத்தியோகத்திலும் தொழிலிலும் முன்னேற்றம் தெரியும்.', 'Progress shows at work and in business.'], ['உங்கள் சொல்லுக்கும் செயலுக்கும் மதிப்பு கிடைக்கும்.', 'Your words and work are valued.']],
    11: [['இன்று பணவரவும் லாபமும் உண்டு.', 'Gains and income come today.'], ['நண்பர்களால் மகிழ்ச்சியும் உதவியும் கிடைக்கும்.', 'Friends bring joy and help.'], ['எதிர்பார்த்த நல்ல செய்தி வந்து சேரும்.', 'Good news you were waiting for arrives.']],
    12: [['இன்று செலவுகள் அதிகரிக்கலாம்; திட்டமிட்டுச் செலவிடுங்கள்.', 'Expenses may rise; spend with a plan.'], ['அலைச்சல் இருக்கும்; போதிய ஓய்வு தேவை.', 'A day of running around; rest enough.'], ['முக்கியப் பொருட்களைக் கவனமாக வைத்திருங்கள்.', 'Keep important things safe.']],
  };
  const TAG = { good: ['Good day', 'நல்ல நாள்'], mixed: ['Take care', 'கவனம்'], avoid: ['Chandrashtamam', 'சந்திராஷ்டமம்'] };
  const house = (rasi, moonSign) => ((moonSign - rasi + 12) % 12) + 1;
  /* the palan of one rasi for one day: the Moon at sunrise decides it; if the Moon changes sign before the next sunrise,
     `next` holds the house from that moment (at = time in ms) */
  function of(rasi, moonSign, nextSign, at) {
    const h = house(rasi, moonSign), out = { rasi, house: h, tone: tone(h), lines: L[h] };
    if (nextSign != null && nextSign !== moonSign) { const h2 = house(rasi, nextSign); out.next = { house: h2, tone: tone(h2), line: L[h2][0], at }; }
    return out;
  }
  root.RasiPalan = { of, house, tone, TAG, GOOD };
})(typeof window !== 'undefined' ? window : globalThis);
