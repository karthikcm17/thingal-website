/* Curated data: cities and official public holidays.
 * Cities: lat/lon + IANA time zone (DST handled by the device's Intl database).
 * Holidays: from each government's gazette for 2027 — re-verify yearly.
 */
(function (root) {
  const C = (id, ta, en, lat, lon, tz, country, region) => ({ id, ta, en, lat, lon, tz, country, region });
  const CITIES = [
    C('chennai','சென்னை','Chennai',13.0827,80.2707,'Asia/Kolkata','IN','india'),
    C('madurai','மதுரை','Madurai',9.9252,78.1198,'Asia/Kolkata','IN','india'),
    C('coimbatore','கோயம்புத்தூர்','Coimbatore',11.0168,76.9558,'Asia/Kolkata','IN','india'),
    C('trichy','திருச்சி','Tiruchirappalli',10.7905,78.7047,'Asia/Kolkata','IN','india'),
    C('tirunelveli','திருநெல்வேலி','Tirunelveli',8.7139,77.7567,'Asia/Kolkata','IN','india'),
    C('salem','சேலம்','Salem',11.6643,78.146,'Asia/Kolkata','IN','india'),
    C('puducherry','புதுச்சேரி','Puducherry',11.9416,79.8083,'Asia/Kolkata','IN','india'),
    C('bengaluru','பெங்களூரு','Bengaluru',12.9716,77.5946,'Asia/Kolkata','IN','india'),
    C('mumbai','மும்பை','Mumbai',19.076,72.8777,'Asia/Kolkata','IN','india'),
    C('delhi','டெல்லி','Delhi',28.6139,77.209,'Asia/Kolkata','IN','india'),
    C('jaffna','யாழ்ப்பாணம்','Jaffna',9.6615,80.0255,'Asia/Colombo','LK','lanka'),
    C('colombo','கொழும்பு','Colombo',6.9271,79.8612,'Asia/Colombo','LK','lanka'),
    C('trincomalee','திருகோணமலை','Trincomalee',8.5874,81.2152,'Asia/Colombo','LK','lanka'),
    C('batticaloa','மட்டக்களப்பு','Batticaloa',7.7102,81.6924,'Asia/Colombo','LK','lanka'),
    C('kualalumpur','கோலாலம்பூர்','Kuala Lumpur',3.139,101.6869,'Asia/Kuala_Lumpur','MY','sea'),
    C('penang','பினாங்கு','Penang',5.4141,100.3288,'Asia/Kuala_Lumpur','MY','sea'),
    C('ipoh','ஈப்போ','Ipoh',4.5975,101.0901,'Asia/Kuala_Lumpur','MY','sea'),
    C('singapore','சிங்கப்பூர்','Singapore',1.3521,103.8198,'Asia/Singapore','SG','sea'),
    C('yangon','யாங்கோன்','Yangon',16.8409,96.1735,'Asia/Yangon','MM','sea'),
    C('dubai','துபாய்','Dubai',25.2048,55.2708,'Asia/Dubai','AE','gulf'),
    C('abudhabi','அபுதாபி','Abu Dhabi',24.4539,54.3773,'Asia/Dubai','AE','gulf'),
    C('doha','தோஹா','Doha',25.2854,51.531,'Asia/Qatar','QA','gulf'),
    C('riyadh','ரியாத்','Riyadh',24.7136,46.6753,'Asia/Riyadh','SA','gulf'),
    C('muscat','மஸ்கட்','Muscat',23.588,58.3829,'Asia/Muscat','OM','gulf'),
    C('kuwait','குவைத்','Kuwait City',29.3759,47.9774,'Asia/Kuwait','KW','gulf'),
    C('portlouis','போர்ட் லூயிஸ்','Port Louis',-20.1609,57.5012,'Indian/Mauritius','MU','africa'),
    C('reunion','ரீயூனியன்','Saint-Denis, Réunion',-20.8821,55.4504,'Indian/Reunion','RE','africa'),
    C('durban','டர்பன்','Durban',-29.8587,31.0218,'Africa/Johannesburg','ZA','africa'),
    C('johannesburg','ஜோகன்னஸ்பர்க்','Johannesburg',-26.2041,28.0473,'Africa/Johannesburg','ZA','africa'),
    C('london','லண்டன்','London',51.5074,-0.1278,'Europe/London','GB','europe'),
    C('paris','பாரிஸ்','Paris',48.8566,2.3522,'Europe/Paris','FR','europe'),
    C('berlin','பெர்லின்','Berlin',52.52,13.405,'Europe/Berlin','DE','europe'),
    C('zurich','சூரிச்','Zurich',47.3769,8.5417,'Europe/Zurich','CH','europe'),
    C('oslo','ஒஸ்லோ','Oslo',59.9139,10.7522,'Europe/Oslo','NO','europe'),
    C('copenhagen','கோபன்ஹேகன்','Copenhagen',55.6761,12.5683,'Europe/Copenhagen','DK','europe'),
    C('toronto','டொரண்டோ','Toronto',43.6532,-79.3832,'America/Toronto','CA','americas'),
    C('montreal','மொன்றியல்','Montreal',45.5019,-73.5674,'America/Toronto','CA','americas'),
    C('vancouver','வான்கூவர்','Vancouver',49.2827,-123.1207,'America/Vancouver','CA','americas'),
    C('newyork','நியூயார்க்','New York',40.7128,-74.006,'America/New_York','US','americas'),
    C('edison','எடிசன், NJ','Edison, New Jersey',40.5187,-74.4121,'America/New_York','US','americas'),
    C('washington','வாஷிங்டன்','Washington DC',38.9072,-77.0369,'America/New_York','US','americas'),
    C('atlanta','அட்லாண்டா','Atlanta',33.749,-84.388,'America/New_York','US','americas'),
    C('chicago','சிகாகோ','Chicago',41.8781,-87.6298,'America/Chicago','US','americas'),
    C('dallas','டல்லாஸ்','Dallas',32.7767,-96.797,'America/Chicago','US','americas'),
    C('houston','ஹூஸ்டன்','Houston',29.7604,-95.3698,'America/Chicago','US','americas'),
    C('sanjose','சான் ஹோசே','San Jose (Bay Area)',37.3382,-121.8863,'America/Los_Angeles','US','americas'),
    C('losangeles','லாஸ் ஏஞ்சல்ஸ்','Los Angeles',34.0522,-118.2437,'America/Los_Angeles','US','americas'),
    C('seattle','சியாட்டில்','Seattle',47.6062,-122.3321,'America/Los_Angeles','US','americas'),
    C('georgetown','ஜார்ஜ்டவுன்','Georgetown, Guyana',6.8013,-58.1551,'America/Guyana','GY','americas'),
    C('portofspain','போர்ட் ஆஃப் ஸ்பெயின்','Port of Spain',10.6549,-61.5019,'America/Port_of_Spain','TT','americas'),
    C('sydney','சிட்னி','Sydney',-33.8688,151.2093,'Australia/Sydney','AU','oceania'),
    C('melbourne','மெல்போர்ன்','Melbourne',-37.8136,144.9631,'Australia/Melbourne','AU','oceania'),
    C('perth','பெர்த்','Perth',-31.9505,115.8605,'Australia/Perth','AU','oceania'),
    C('auckland','ஆக்லாந்து','Auckland',-36.8485,174.7633,'Pacific/Auckland','NZ','oceania'),
    C('suva','சுவா','Suva, Fiji',-18.1248,178.4501,'Pacific/Fiji','FJ','oceania')
  ];
  const REGIONS = { india: ['இந்தியா','India'], lanka: ['இலங்கை','Sri Lanka'], sea: ['தென்கிழக்கு ஆசியா','Southeast Asia'],
    gulf: ['வளைகுடா','Gulf'], africa: ['ஆப்பிரிக்கா · இந்தியப் பெருங்கடல்','Africa & Indian Ocean'], europe: ['ஐரோப்பா','Europe'],
    americas: ['அமெரிக்கக் கண்டங்கள்','Americas'], oceania: ['ஓசியானியா','Oceania'] };

  const H = (d, ta, en, note) => ({ d, ta, en, note });
  const HOLIDAYS = { 2027: {
    IN: { label: ['தமிழ்நாடு அரசு விடுமுறை','Tamil Nadu public holiday'], src: 'G.O.(Ms.) No. 613, 6 Oct 2026', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('01-15','பொங்கல்','Pongal'), H('01-16','திருவள்ளுவர் தினம்','Thiruvalluvar Day'),
      H('01-17','உழவர் திருநாள்','Uzhavar Thirunal'), H('01-22','தைப்பூசம்','Thaipusam'), H('01-26','குடியரசு தினம்','Republic Day'),
      H('03-10','ரம்ஜான்','Ramzan (Eid ul-Fitr)'), H('03-26','புனித வெள்ளி','Good Friday'), H('04-01','வங்கி ஆண்டு கணக்கு முடிவு','Annual closing of accounts','Banks only'),
      H('04-07','தெலுங்கு வருடப்பிறப்பு','Telugu New Year'), H('04-14','தமிழ்ப் புத்தாண்டு · அம்பேத்கர் பிறந்தநாள்','Tamil New Year · Ambedkar’s Birthday'),
      H('04-19','மகாவீர் ஜெயந்தி','Mahavir Jayanti'), H('05-01','மே தினம்','May Day'), H('05-17','பக்ரீத்','Bakrid'), H('06-15','மொகரம்','Muharram'),
      H('08-15','சுதந்திர தினம் · மீலாது நபி','Independence Day · Milad-un-Nabi'), H('08-25','கிருஷ்ண ஜெயந்தி','Krishna Jayanthi'),
      H('09-04','விநாயகர் சதுர்த்தி','Vinayagar Chathurthi'), H('10-02','காந்தி ஜெயந்தி','Gandhi Jayanti'), H('10-08','ஆயுத பூஜை','Ayudha Pooja'),
      H('10-09','விஜயதசமி','Vijayadasami'), H('10-28','தீபாவளி','Deepavali'), H('12-25','கிறிஸ்துமஸ்','Christmas') ] },
    LK: { label: ['இலங்கை','Sri Lanka'], src: 'Gazette No. 2493/05 (Holidays Act No. 29 of 1971)', list: [
      H('01-15','தைப்பொங்கல்','Tamil Thai Pongal Day'), H('01-22','துருது பௌர்ணமி போயா','Duruthu Full Moon Poya'), H('02-04','சுதந்திர தினம்','National Day'), H('02-20','நவம் பௌர்ணமி போயா','Navam Full Moon Poya'), H('03-06','மகா சிவராத்திரி','Mahasivarathri Day'), H('03-10','நோன்புப் பெருநாள்','Id-Ul-Fitr'), H('03-22','மெதின் பௌர்ணமி போயா','Madin Full Moon Poya'), H('03-26','புனித வெள்ளி','Good Friday'), H('04-13','சித்திரைப் புத்தாண்டு முதல் நாள்','Sinhala & Tamil New Year Eve'), H('04-14','சித்திரைப் புத்தாண்டு','Sinhala & Tamil New Year'), H('04-20','பக் பௌர்ணமி போயா','Bak Full Moon Poya'), H('05-01','மே தினம்','Labour Day'), H('05-17','ஹஜ் பெருநாள்','Idul Adha'), H('05-19','வெசாக் பௌர்ணமி போயா','Vesak Full Moon Poya'), H('05-20','வெசாக் (மறுநாள்)','Vesak Poya Holiday'), H('06-18','பொசன் பௌர்ணமி போயா','Poson Full Moon Poya'), H('07-18','எசல பௌர்ணமி போயா','Esala Full Moon Poya'), H('08-15','மீலாது நபி','Milad-Un-Nabi'), H('08-16','நிக்கினி பௌர்ணமி போயா','Nikini Full Moon Poya'), H('09-15','பினர பௌர்ணமி போயா','Binara Full Moon Poya'), H('10-15','வப் பௌர்ணமி போயா','Vap Full Moon Poya'), H('10-28','தீபாவளி','Deepavali'), H('11-13','இல் பௌர்ணமி போயா','Ill Full Moon Poya'), H('12-13','உந்துவப் பௌர்ணமி போயா','Unduvap Full Moon Poya'), H('12-25','கிறிஸ்துமஸ்','Christmas') ] },
    MY: { label: ['மலேசியா','Malaysia (federal)'], src: 'PM’s Dept list via FMM GI/15/2026, 27 Aug 2026', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day','Most states'), H('01-22','தைப்பூசம்','Thaipusam','KL, Putrajaya, Johor, N. Sembilan, Perak, Penang, Selangor'),
      H('02-06','சீனப் புத்தாண்டு','Chinese New Year'), H('02-07','சீனப் புத்தாண்டு (2ம் நாள்)','Chinese New Year (day 2)'),
      H('03-10','நோன்புப் பெருநாள்','Hari Raya Puasa','Expected'), H('03-11','நோன்புப் பெருநாள் (2ம் நாள்)','Hari Raya Puasa (day 2)','Expected'),
      H('05-01','தொழிலாளர் தினம்','Workers’ Day'), H('05-17','ஹஜ் பெருநாள்','Hari Raya Haji','Expected'), H('05-20','வெசாக் தினம்','Wesak Day'),
      H('06-06','இஸ்லாமியப் புத்தாண்டு','Awal Muharram'), H('06-07','மாமன்னர் பிறந்தநாள்','Agong’s Birthday'), H('08-15','நபிகள் நாயகம் பிறந்தநாள்','Prophet’s Birthday'),
      H('08-31','தேசிய தினம்','National Day'), H('09-16','மலேசிய தினம்','Malaysia Day'), H('10-28','தீபாவளி','Deepavali','All states except Sarawak'), H('12-25','கிறிஸ்துமஸ்','Christmas') ] },
    SG: { label: ['சிங்கப்பூர்','Singapore'], src: 'MOM, 18 Jun 2026', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('02-06','சீனப் புத்தாண்டு','Chinese New Year'), H('02-07','சீனப் புத்தாண்டு (2ம் நாள்)','Chinese New Year (day 2)'),
      H('02-08','சீனப் புத்தாண்டு (மாற்று விடுமுறை)','Chinese New Year (observed)'), H('03-10','நோன்புப் பெருநாள்','Hari Raya Puasa'), H('03-26','புனித வெள்ளி','Good Friday'),
      H('05-01','தொழிலாளர் தினம்','Labour Day'), H('05-17','ஹஜ் பெருநாள்','Hari Raya Haji'), H('05-20','வெசாக் தினம்','Vesak Day'), H('08-09','தேசிய தினம்','National Day'),
      H('10-28','தீபாவளி','Deepavali'), H('12-25','கிறிஸ்துமஸ்','Christmas') ] },
    MU: { label: ['மொரிஷியஸ்','Mauritius'], src: 'Fixed holidays per law; Hindu, Chinese and Muslim dates expected until the yearly gazette', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year'), H('01-02','புத்தாண்டு (2ம் நாள்)','New Year (day 2)'), H('01-22','தைப்பூசக் காவடி','Thaipoosam Cavadee','Expected'),
      H('02-01','அடிமை ஒழிப்பு தினம்','Abolition of Slavery'), H('02-06','சீன வசந்த விழா','Chinese Spring Festival','Expected'), H('03-06','மகா சிவராத்திரி','Maha Shivaratree','Expected'),
      H('03-10','நோன்புப் பெருநாள்','Eid ul-Fitr','Expected'), H('03-12','தேசிய தினம்','National Day'), H('04-07','உகாதி','Ougadi','Expected'), H('05-01','தொழிலாளர் தினம்','Labour Day'),
      H('09-05','விநாயகர் சதுர்த்தி','Ganesh Chathurthi','Expected'), H('10-28','தீபாவளி','Divali','Expected'), H('11-01','அனைத்து புனிதர் தினம்','All Saints Day'),
      H('11-02','ஒப்பந்தத் தொழிலாளர் வருகை தினம்','Arrival of Indentured Labourers'), H('12-25','கிறிஸ்துமஸ்','Christmas') ] },
    CA: { label: ['கனடா · ஒன்டாரியோ','Canada · Ontario'], src: 'Federal and Ontario statutory holidays (Employment Standards Act); January is Tamil Heritage Month', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('02-15','குடும்ப தினம்','Family Day','Ontario and most provinces'), H('03-26','புனித வெள்ளி','Good Friday'),
      H('05-24','விக்டோரியா தினம்','Victoria Day'), H('07-01','கனடா தினம்','Canada Day'), H('08-02','சிவிக் விடுமுறை','Civic Holiday','Most employers in Ontario'),
      H('09-06','தொழிலாளர் தினம்','Labour Day'), H('09-30','உண்மை மற்றும் நல்லிணக்க தினம்','Truth and Reconciliation Day','Federal workplaces'),
      H('10-11','நன்றி நவிலல் தினம்','Thanksgiving'), H('11-11','நினைவு தினம்','Remembrance Day','Federal workplaces'),
      H('12-27','கிறிஸ்துமஸ் (மாற்று)','Christmas (observed)'), H('12-28','பாக்சிங் டே (மாற்று)','Boxing Day (observed)') ] },
    GB: { label: ['ஐக்கிய இராச்சியம்','United Kingdom · England & Wales'], src: 'UK bank holidays (gov.uk); Scotland and N. Ireland add their own', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('03-26','புனித வெள்ளி','Good Friday'), H('03-29','ஈஸ்டர் திங்கள்','Easter Monday'),
      H('05-03','மே மாத வங்கி விடுமுறை','Early May bank holiday'), H('05-31','வசந்தகால வங்கி விடுமுறை','Spring bank holiday'), H('08-30','கோடைகால வங்கி விடுமுறை','Summer bank holiday'),
      H('12-27','கிறிஸ்துமஸ் (மாற்று)','Christmas (substitute day)'), H('12-28','பாக்சிங் டே (மாற்று)','Boxing Day (substitute day)') ] },
    US: { label: ['அமெரிக்கா','United States (federal)'], src: 'Federal holidays (5 U.S.C. 6103); weekend dates moved to the nearest weekday', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('01-18','மார்ட்டின் லூதர் கிங் தினம்','Martin Luther King Jr. Day'), H('02-15','ஜனாதிபதிகள் தினம்','Presidents’ Day'),
      H('05-31','நினைவு தினம்','Memorial Day'), H('06-18','ஜூன்டீன்த் (மாற்று)','Juneteenth (observed)'), H('07-05','சுதந்திர தினம் (மாற்று)','Independence Day (observed)'),
      H('09-06','தொழிலாளர் தினம்','Labor Day'), H('10-11','கொலம்பஸ் தினம்','Columbus Day'), H('11-11','படைவீரர் தினம்','Veterans Day'), H('11-25','நன்றி நவிலல் தினம்','Thanksgiving'),
      H('12-24','கிறிஸ்துமஸ் (மாற்று)','Christmas (observed)'), H('12-31','புத்தாண்டு (மாற்று)','New Year’s Day 2028 (observed)') ] },
    AU: { label: ['ஆஸ்திரேலியா','Australia · NSW'], src: 'NSW public holidays; other states differ for Labour Day and King’s Birthday', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('01-26','ஆஸ்திரேலியா தினம்','Australia Day'), H('03-26','புனித வெள்ளி','Good Friday'), H('03-27','ஈஸ்டர் சனி','Easter Saturday'),
      H('03-29','ஈஸ்டர் திங்கள்','Easter Monday'), H('04-25','அன்சாக் தினம்','Anzac Day'), H('06-14','மன்னர் பிறந்தநாள்','King’s Birthday'), H('10-04','தொழிலாளர் தினம்','Labour Day'),
      H('12-27','கிறிஸ்துமஸ் (மாற்று)','Christmas (additional day)'), H('12-28','பாக்சிங் டே (மாற்று)','Boxing Day (additional day)') ] },
    NZ: { label: ['நியூசிலாந்து','New Zealand'], src: 'Holidays Act 2003 (Mondayised dates)', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('01-04','புத்தாண்டு (2ம் நாள், மாற்று)','Day after New Year’s (observed)'), H('02-08','வைதாங்கி தினம் (மாற்று)','Waitangi Day (observed)'),
      H('03-26','புனித வெள்ளி','Good Friday'), H('03-29','ஈஸ்டர் திங்கள்','Easter Monday'), H('04-26','அன்சாக் தினம் (மாற்று)','Anzac Day (observed)'), H('06-07','மன்னர் பிறந்தநாள்','King’s Birthday'),
      H('06-25','மாதாரிக்கி','Matariki'), H('10-25','தொழிலாளர் தினம்','Labour Day'), H('12-27','கிறிஸ்துமஸ் (மாற்று)','Christmas (observed)'), H('12-28','பாக்சிங் டே (மாற்று)','Boxing Day (observed)') ] },
    ZA: { label: ['தென் ஆப்பிரிக்கா','South Africa'], src: 'Public Holidays Act 36 of 1994 (Sunday holidays move to Monday)', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('03-22','மனித உரிமைகள் தினம் (மாற்று)','Human Rights Day (observed)'), H('03-26','புனித வெள்ளி','Good Friday'), H('03-29','குடும்ப தினம்','Family Day'),
      H('04-27','விடுதலை தினம்','Freedom Day'), H('06-16','இளைஞர் தினம்','Youth Day'), H('08-09','மகளிர் தினம்','National Women’s Day'), H('09-24','பாரம்பரிய தினம்','Heritage Day'),
      H('12-16','நல்லிணக்க தினம்','Day of Reconciliation'), H('12-27','நல்லெண்ண தினம் (மாற்று)','Day of Goodwill (observed)') ] },
    AE: { label: ['ஐக்கிய அரபு அமீரகம்','UAE'], src: 'Cabinet Resolution 27 of 2024; Islamic dates expected until moon sighting', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('03-09','நோன்புப் பெருநாள்','Eid Al Fitr','Expected'), H('03-10','நோன்புப் பெருநாள்','Eid Al Fitr','Expected'), H('03-11','நோன்புப் பெருநாள்','Eid Al Fitr','Expected'),
      H('05-15','அரஃபா தினம்','Arafah Day','Expected'), H('05-16','ஹஜ் பெருநாள்','Eid Al Adha','Expected'), H('05-17','ஹஜ் பெருநாள்','Eid Al Adha','Expected'), H('05-18','ஹஜ் பெருநாள்','Eid Al Adha','Expected'),
      H('06-06','இஸ்லாமியப் புத்தாண்டு','Hijri New Year','Expected'), H('08-14','நபிகள் நாயகம் பிறந்தநாள்','Prophet’s Birthday','Expected'), H('12-02','ஈத் அல் எத்திஹாத்','Eid Al Etihad'), H('12-03','ஈத் அல் எத்திஹாத்','Eid Al Etihad') ] },
    FR: { label: ['பிரான்ஸ்','France'], src: 'Code du travail L3133-1', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','Jour de l’an'), H('03-29','ஈஸ்டர் திங்கள்','Lundi de Pâques'), H('05-01','தொழிலாளர் தினம்','Fête du Travail'), H('05-06','விண்ணேற்ற விழா','Ascension'),
      H('05-08','வெற்றி தினம்','Victoire 1945'), H('05-17','பெந்தகோஸ்து திங்கள்','Lundi de Pentecôte'), H('07-14','தேசிய தினம்','Fête nationale'), H('08-15','மரியன்னை விண்ணேற்பு','Assomption'),
      H('11-01','அனைத்து புனிதர் தினம்','Toussaint'), H('11-11','போர் நிறுத்த தினம்','Armistice'), H('12-25','கிறிஸ்துமஸ்','Noël') ] },
    RE: { label: ['ரீயூனியன்','Réunion (France)'], src: 'French public holidays plus 20 December (abolition of slavery)', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','Jour de l’an'), H('03-29','ஈஸ்டர் திங்கள்','Lundi de Pâques'), H('05-01','தொழிலாளர் தினம்','Fête du Travail'), H('05-06','விண்ணேற்ற விழா','Ascension'),
      H('05-08','வெற்றி தினம்','Victoire 1945'), H('05-17','பெந்தகோஸ்து திங்கள்','Lundi de Pentecôte'), H('07-14','தேசிய தினம்','Fête nationale'), H('08-15','மரியன்னை விண்ணேற்பு','Assomption'),
      H('11-01','அனைத்து புனிதர் தினம்','Toussaint'), H('11-11','போர் நிறுத்த தினம்','Armistice'), H('12-20','அடிமை ஒழிப்பு தினம்','Fête de l’abolition de l’esclavage'), H('12-25','கிறிஸ்துமஸ்','Noël') ] },
    DE: { label: ['ஜெர்மனி','Germany (nationwide)'], src: 'Nationwide holidays; states add more', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','Neujahr'), H('03-26','புனித வெள்ளி','Karfreitag'), H('03-29','ஈஸ்டர் திங்கள்','Ostermontag'), H('05-01','தொழிலாளர் தினம்','Tag der Arbeit'),
      H('05-06','விண்ணேற்ற விழா','Christi Himmelfahrt'), H('05-17','பெந்தகோஸ்து திங்கள்','Pfingstmontag'), H('10-03','ஜெர்மன் ஒற்றுமை தினம்','Tag der Deutschen Einheit'),
      H('12-25','கிறிஸ்துமஸ்','1. Weihnachtstag'), H('12-26','கிறிஸ்துமஸ் (2ம் நாள்)','2. Weihnachtstag') ] },
    CH: { label: ['சுவிட்சர்லாந்து','Switzerland (most cantons)'], src: 'Federal Day 1 August; other holidays set by each canton', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('03-26','புனித வெள்ளி','Good Friday','Most cantons'), H('03-29','ஈஸ்டர் திங்கள்','Easter Monday','Most cantons'),
      H('05-06','விண்ணேற்ற விழா','Ascension'), H('05-17','பெந்தகோஸ்து திங்கள்','Whit Monday','Most cantons'), H('08-01','தேசிய தினம்','Swiss National Day'),
      H('12-25','கிறிஸ்துமஸ்','Christmas'), H('12-26','புனித ஸ்டீபன் தினம்','St Stephen’s Day','Most cantons') ] },
    NO: { label: ['நார்வே','Norway'], src: 'Lov om helligdager og helligdagsfred', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('03-25','பெரிய வியாழன்','Maundy Thursday'), H('03-26','புனித வெள்ளி','Good Friday'), H('03-29','ஈஸ்டர் திங்கள்','Easter Monday'),
      H('05-01','தொழிலாளர் தினம்','Labour Day'), H('05-06','விண்ணேற்ற விழா','Ascension Day'), H('05-17','அரசியலமைப்பு தினம் · பெந்தகோஸ்து திங்கள்','Constitution Day · Whit Monday'),
      H('12-25','கிறிஸ்துமஸ்','Christmas Day'), H('12-26','கிறிஸ்துமஸ் (2ம் நாள்)','Boxing Day') ] },
    DK: { label: ['டென்மார்க்','Denmark'], src: 'Danish public holidays (Great Prayer Day removed from 2024)', list: [
      H('01-01','ஆங்கிலப் புத்தாண்டு','New Year’s Day'), H('03-25','பெரிய வியாழன்','Maundy Thursday'), H('03-26','புனித வெள்ளி','Good Friday'), H('03-29','ஈஸ்டர் திங்கள்','Easter Monday'),
      H('05-06','விண்ணேற்ற விழா','Ascension Day'), H('05-17','பெந்தகோஸ்து திங்கள்','Whit Monday'), H('12-25','கிறிஸ்துமஸ்','Christmas Day'), H('12-26','கிறிஸ்துமஸ் (2ம் நாள்)','Boxing Day') ] }
  } };

  root.TCData = { CITIES, REGIONS, HOLIDAYS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
if (typeof module !== 'undefined') module.exports = (typeof globalThis !== 'undefined' ? globalThis : this).TCData;
