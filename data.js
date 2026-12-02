/*
 * Mobil díjcsomag-adatok a szolgáltatók ÁSZF díjszabási mellékleteiből.
 *
 * Mezők:
 *   op     szolgáltató (Yettel | Telekom | One)
 *   name   csomagnév
 *   st     'e' = értékesíthető (forgalmazott), 'l' = lezárt (már nem értékesített)
 *   cat    'hang' = hang + adat, 'net' = csak mobilinternet
 *   fee    bruttó havidíj Ft (alapár: Yettel e-Komfort nélkül, Telekom e-pack nélkül, One határozatlan idejű)
 *   alt    kedvezményes havidíj (Yettel e-Komfort / Telekom e-pack / One határozott idejű), ha van
 *   data   belföldi adatkeret GB (U = korlátlan)
 *   eu     EU (1. roaming díjzóna) adatkeret GB, null = nincs adat
 *   min    havidíjban foglalt perc bármely belföldi hálózatba (U = korlátlan)
 *   units  true: a keret közös perc+SMS "egység" (Telekom)
 *   minFee percdíj a kereten felül (Ft/perc), null = nincs adat
 *   sms    havidíjban foglalt SMS (U = korlátlan)
 *   smsFee SMS-díj a kereten felül (Ft/db)
 *   prepaid true: feltöltőkártyás (előre fizetett); a havidíj a 30 naponta megújuló díj havira átszámolva
 *   aka    korábbi név (pl. Vodafone-korszak, 2025.01.01. előtt)
 *   note   fontos megjegyzés
 *   src    forrásdokumentum kulcsa (SOURCES), sec = fejezet a dokumentumban
 *
 * A Telekom hang + adat csomagjai két részből állnak (hang díjcsomag + kötelező
 * adatcsomag). Ezeket a TELEKOM_VOICE / TELEKOM_NET listák írják le, a kombinációkat
 * az alkalmazás állítja elő a megengedett párosítások szerint.
 */
(function () {
  const U = Infinity;

  const SOURCES = {
    yettel: {
      title: 'Yettel ÁSZF 1/A. melléklet – Számlás díjszabás és különös szabályok',
      date: '2026.09.01.',
      url: 'https://static.yettel.hu/documents/ZmluYWxfQVNaRl8xQV8yMDI2MDkwMS5wZGY/final-aszf-1a-20260901_la04z5yj.pdf'
    },
    tk_e: {
      title: 'Telekom Lakossági ÁSZF 3/a melléklet – havidíjas mobil – értékesíthető',
      date: '2026.11.01.',
      url: 'https://www.telekom.hu/rolunk/static/sw/file/lakossagi-aszf-3a-melleklet-dijak-mobil-havidijas-ertekesitheto-20261101-rendes.pdf'
    },
    tk_l: {
      title: 'Telekom Lakossági ÁSZF 3/a melléklet – havidíjas mobil – lezárt',
      date: '2026.10.01.',
      url: 'https://www.telekom.hu/rolunk/static/sw/file/lakossagi-aszf-3a-melleklet-dijak-mobil-havidijas-lezart-20261001-rendes.pdf'
    },
    one_e: {
      title: 'One Lakossági ÁSZF 2/A_1. melléklet – Mobil díjszabás, kereskedelmi forgalomban elérhető díjcsomagok',
      date: '2026.12.01.',
      url: 'https://multimedia.one.hu/pdf/one/aszf/20210630Utan/lakossagi/2026/2026-12-01/ASZF_2A_1_mobil_melleklet_hatalyos_20261201.pdf'
    },
    one_l: {
      title: 'One Lakossági ÁSZF 2/A_2. melléklet – Mobil díjszabás, kereskedelmi forgalomban nem elérhető díjcsomagok',
      date: '2026.12.01.',
      url: 'https://multimedia.one.hu/pdf/one/aszf/20210630Utan/lakossagi/2026/2026-12-01/ASZF_2A_2_mobil_melleklet_hatalyos_20261201.pdf'
    }
  };

  const FEE_LABEL = {
    Yettel: { fee: 'e-Komfort nélkül', alt: 'e-Komfort csomaggal' },
    Telekom: { fee: 'e-pack nélkül', alt: 'e-pack kedvezménnyel' },
    One: { fee: 'határozatlan idejű szerződéssel', alt: 'határozott idejű (1–2 év) szerződéssel' }
  };

  // ---------------------------------------------------------------- Yettel
  const Y = (o) => Object.assign({ op: 'Yettel', src: 'yettel', cat: 'hang', units: false }, o);
  const yettel = [
    // II.1 – értékesítés alatt álló hangcsomagok (összesen: a keret belföldön és EU-ban együtt használható)
    Y({ name: 'Yettel Start 2026', st: 'e', fee: 6490, alt: 5490, data: 5, eu: 5, min: 100, minFee: 40, sms: 0, smsFee: 40, sec: 'II.1.2' }),
    Y({ name: 'Yettel Prime XS 2026', st: 'e', fee: 11490, alt: 9990, data: 30, eu: 30, min: 200, minFee: 40, sms: 0, smsFee: 40, sec: 'II.1.3' }),
    Y({ name: 'Yettel Prime S 2026', st: 'e', fee: 14490, alt: 12990, data: 15, eu: 15, min: U, minFee: 0, sms: 0, smsFee: 40, sec: 'II.1.4' }),
    Y({ name: 'Yettel Prime M 2026', st: 'e', fee: 17490, alt: 15990, data: U, eu: 70, min: 250, minFee: 40, sms: 0, smsFee: 40, note: '5 db nemzetközi SMS EU-s országokba', sec: 'II.1.5' }),
    Y({ name: 'Yettel Prime L 2026', st: 'e', fee: 20990, alt: 19490, data: U, eu: 85, min: U, minFee: 0, sms: 0, smsFee: 40, note: '20 perc nemzetközi hívás EU-s országokba', sec: 'II.1.6' }),
    Y({ name: 'Yettel Prime XXL 2026', st: 'e', fee: 26990, alt: 25490, data: U, eu: 110, min: U, minFee: 0, sms: U, smsFee: 0, note: '40 perc nemzetközi hívás EU-s országokba', sec: 'II.1.7' }),
    // II.2 – mobilinternet
    Y({ name: 'Yettel Hordozható Internet 30 GB', st: 'e', cat: 'net', fee: 8210.32, alt: 7210.32, data: 30, eu: 30, min: 0, minFee: null, sms: 0, smsFee: 42.5, note: '+30 GB éjszakai keret', sec: 'II.2.2' }),
    Y({ name: 'Yettel Hordozható Internet 80 GB', st: 'e', cat: 'net', fee: 11340.04, alt: 10340.04, data: 80, eu: 47, min: 0, minFee: null, sms: 0, smsFee: 42.5, note: '+80 GB éjszakai keret', sec: 'II.2.2' }),
    Y({ name: 'Yettel Hordozható Internet 250 GB', st: 'e', cat: 'net', fee: 13025.25, alt: 12025.25, data: 250, eu: 54, min: 0, minFee: null, sms: 0, smsFee: 42.5, note: '+250 GB éjszakai keret', sec: 'II.2.2' }),

    // II.4 – lezárt hangcsomagok
    Y({ name: 'Yettel Junior', st: 'l', fee: 10634.06, alt: 9634.06, data: 5, eu: 5, min: 0, minFee: 25, sms: 0, smsFee: 25, note: 'Gyerekeknek; nemzetközi és emelt díjas hívások alapból tiltva', sec: 'II.4.5' }),
    Y({ name: 'Yettel Teen', st: 'l', fee: 14079.75, alt: 13079.75, data: 100, eu: 56, min: 120, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.6' }),
    Y({ name: 'Yettel Senior', st: 'l', fee: 7877.51, alt: 6877.51, data: 0.5, eu: 0.5, min: 50, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.7' }),

    Y({ name: 'Yettel Start 2024', st: 'l', fee: 5687.51, alt: 4687.51, data: 1, eu: 1, min: 100, minFee: 40, sms: 0, smsFee: 40, note: '2025.02.04-ig Yettel Start', sec: 'II.4.24' }),
    Y({ name: 'Yettel Start Net 2024', st: 'l', fee: 9341.53, alt: 8341.53, data: 10, eu: 10, min: 150, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.25' }),
    Y({ name: 'Yettel Prime Simple Net 2024', st: 'l', fee: 13517.53, alt: 12517.53, data: 50, eu: 50, min: 150, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.26' }),
    Y({ name: 'Yettel Prime Simple 2024', st: 'l', fee: 13517.53, alt: 12517.53, data: 10, eu: 10, min: U, minFee: 0, sms: 0, smsFee: 40, sec: 'II.4.27' }),
    Y({ name: 'Yettel Prime Plus Talk 2024', st: 'l', fee: 17171.52, alt: 16171.52, data: 30, eu: 30, min: U, minFee: 0, sms: 0, smsFee: 40, note: '10 SMS csak EU-ban', sec: 'II.4.28' }),
    Y({ name: 'Yettel Prime Plus 2024', st: 'l', fee: 17171.53, alt: 16171.53, data: U, eu: 71, min: 300, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.29' }),
    Y({ name: 'Yettel Prime Extra 2024', st: 'l', fee: 21347.52, alt: 20347.52, data: U, eu: 100, min: U, minFee: 0, sms: 50, smsFee: 40, sec: 'II.4.30' }),
    Y({ name: 'Yettel Prime Max 2024', st: 'l', fee: 28655.53, alt: 27655.53, data: U, eu: U, min: U, minFee: 0, sms: U, smsFee: 0, note: 'EU-ban is korlátlan adat (méltányos használat)', sec: 'II.4.31' }),

    Y({ name: 'Yettel Start 2025', st: 'l', fee: 5709.53, alt: 5209.53, data: 2, eu: 2, min: 100, minFee: 40, sms: 0, smsFee: 40, note: '2025.07.29-ig Yettel Start', sec: 'II.4.33' }),
    Y({ name: 'Yettel Prime 2025', st: 'l', fee: 10907.52, alt: 9907.52, data: 25, eu: 25, min: 200, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.34' }),
    Y({ name: 'Yettel Prime Simple Net 2025', st: 'l', fee: 13517.53, alt: 12517.53, data: 60, eu: 60, min: 100, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.35' }),
    Y({ name: 'Yettel Prime Simple 2025', st: 'l', fee: 13517.47, alt: 12517.47, data: 15, eu: 15, min: U, minFee: 0, sms: 0, smsFee: 40, sec: 'II.4.36' }),
    Y({ name: 'Yettel Prime Plus 2025', st: 'l', fee: 16649.53, alt: 15649.53, data: U, eu: 69, min: 200, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.37' }),
    Y({ name: 'Yettel Prime Extra 2025', st: 'l', fee: 20303.52, alt: 19303.52, data: U, eu: 83, min: U, minFee: 0, sms: 0, smsFee: 40, sec: 'II.4.38' }),
    Y({ name: 'Yettel Prime Max 2025', st: 'l', fee: 27611.52, alt: 26611.52, data: U, eu: 110, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'II.4.39' }),

    Y({ name: 'Yettel Start (régi)', st: 'l', fee: 6209, alt: 5209, data: 2, eu: 2, min: 100, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.41' }),
    Y({ name: 'Yettel Prime (régi)', st: 'l', fee: 11399, alt: 9899, data: 25, eu: 25, min: 200, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.42' }),
    Y({ name: 'Yettel Prime Simple Net (régi)', st: 'l', fee: 14009, alt: 12509, data: 60, eu: 60, min: 100, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.43' }),
    Y({ name: 'Yettel Prime Simple (régi)', st: 'l', fee: 14009, alt: 12509, data: 15, eu: 15, min: U, minFee: 0, sms: 0, smsFee: 40, sec: 'II.4.44' }),
    Y({ name: 'Yettel Prime Plus (régi)', st: 'l', fee: 17149, alt: 15649, data: U, eu: 69, min: 200, minFee: 40, sms: 0, smsFee: 40, sec: 'II.4.45' }),
    Y({ name: 'Yettel Prime Extra (régi)', st: 'l', fee: 20799, alt: 19299, data: U, eu: 83, min: U, minFee: 0, sms: 0, smsFee: 40, sec: 'II.4.46' }),
    Y({ name: 'Yettel Prime Max (régi)', st: 'l', fee: 28109, alt: 26609, data: U, eu: 110, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'II.4.47' }),

    // II.5 – lezárt mobilinternet
    Y({ name: 'Yettel Hordozható Internet 30 GB (régi)', st: 'l', cat: 'net', fee: 7877.56, alt: 6877.56, data: 30, eu: 30, min: 0, minFee: null, sms: 0, smsFee: 42.5, sec: 'II.5.1' }),
    Y({ name: 'Yettel Hordozható Internet 60 GB', st: 'l', cat: 'net', fee: 9669.32, alt: 8669.32, data: 60, eu: 44, min: 0, minFee: null, sms: 0, smsFee: 42.5, sec: 'II.5.1' }),
    Y({ name: 'Yettel Hordozható Internet 150 GB', st: 'l', cat: 'net', fee: 11461.07, alt: 10461.07, data: 150, eu: 54, min: 0, minFee: null, sms: 0, smsFee: 42.5, sec: 'II.5.1' }),
    Y({ name: 'Yettel Hordozható Internet 25', st: 'l', cat: 'net', fee: 7877.5, alt: 6877.56, data: 25, eu: 25, min: 0, minFee: null, sms: 0, smsFee: 42.5, note: '+25 GB éjszakai keret; lezárva 2023.05.17-től', sec: 'II.5.2' }),
    Y({ name: 'Yettel Hordozható Internet 75', st: 'l', cat: 'net', fee: 10634.11, alt: 9634.11, data: 75, eu: 41, min: 0, minFee: null, sms: 0, smsFee: 42.5, note: '+75 GB éjszakai keret; lezárva 2023.05.17-től', sec: 'II.5.2' }),
    Y({ name: 'Yettel Hordozható Internet 500 GB', st: 'l', cat: 'net', fee: 10617.79, alt: 9617.79, data: 500, eu: 43, min: 0, minFee: null, sms: 0, smsFee: 42.5, note: '2024.09.25-ig Yettel OtthonNet Lite', sec: 'II.5.3' })
  ];

  // ---------------------------------------------------------------- One
  const O = (o) => Object.assign({ op: 'One', cat: 'hang', units: false, src: o.st === 'e' ? 'one_e' : 'one_l' }, o);
  const one = [
    // 2/A_1 – kereskedelmi forgalomban elérhető
    O({ name: 'One Tarifa S', st: 'e', fee: 4990, alt: 4490, data: 3, eu: 3, min: 150, minFee: 25, sms: 0, smsFee: 25, note: 'One-hálózaton belül korlátlan hívás; görgethető adat', sec: 'A.1.1.4' }),
    O({ name: 'One Tarifa Z', st: 'e', fee: 7990, alt: 7490, data: U, eu: 38, min: 0, minFee: 25, sms: 0, smsFee: 25, note: 'Belföldi net max. 5 Mbit/s', sec: 'A.1.1.4' }),
    O({ name: 'One Tarifa M', st: 'e', fee: 7490, alt: 6990, data: 5, eu: 5, min: U, minFee: 0, sms: 0, smsFee: 25, note: 'Görgethető adat', sec: 'A.1.1.4' }),
    O({ name: 'One Tarifa L', st: 'e', fee: 11990, alt: 10990, data: U, eu: 51, min: U, minFee: 0, sms: 0, smsFee: 25, note: 'Belföldi net max. 5 Mbit/s', sec: 'A.1.1.3' }),
    O({ name: 'One Tarifa XL', st: 'e', fee: 15990, alt: 14990, data: U, eu: 69, min: U, minFee: 0, sms: 0, smsFee: 25, note: 'Belföldi net max. 100 Mbit/s', sec: 'A.1.1.3' }),
    O({ name: 'One Tarifa XXL', st: 'e', fee: 16990, alt: 15990, data: U, eu: 72, min: U, minFee: 0, sms: 0, smsFee: 25, note: 'Korlátlan hívás EU-s számokra is; +10 GB osztható adat. (A táblázat 72 GB, a szöveg 71 GB EU-keretet ír.)', sec: 'A.1.1.3' }),
    O({ name: 'One MobilNet 5 GB', st: 'e', cat: 'net', fee: 2075, alt: 2075, data: 5, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, sec: 'A.1.3.2' }),
    O({ name: 'One MobilNet X', st: 'e', cat: 'net', fee: 6990, alt: 6490, data: U, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, sec: 'A.1.3.4' }),
    O({ name: 'One Wifi pótló 790', st: 'e', cat: 'net', fee: 790, alt: 790, data: 5, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, note: 'Csak One vezetékes internet-előfizetés mellé', sec: 'A.1.3.1' }),

    // 2/A_2 – kereskedelmi forgalomban nem elérhető
    O({ name: 'One Mobile Smart', aka: 'Vodafone Red Smart', st: 'l', fee: 15065, alt: 15065, data: 2, eu: 2, min: U, minFee: 0, sms: U, smsFee: 0, note: '2018.07.01-től lezárt', sec: 'A.1.1.1' }),
    O({ name: 'One Mobile Prime', aka: 'Vodafone Red Prime', st: 'l', fee: 18585, alt: 18585, data: 8, eu: 8, min: U, minFee: 0, sms: U, smsFee: 0, note: '2018.07.01-től lezárt', sec: 'A.1.1.1' }),
    O({ name: 'One Mobile Platinum', aka: 'Vodafone Red Platinum', st: 'l', fee: 20625, alt: 20625, data: 20, eu: 20, min: U, minFee: 0, sms: U, smsFee: 0, note: '2018.07.01-től lezárt', sec: 'A.1.1.1' }),
    O({ name: 'One Mobile Infinity', aka: 'Vodafone Red Infinity', st: 'l', fee: 22115, alt: 22115, data: U, eu: 116, min: U, minFee: 0, sms: U, smsFee: 0, note: '2018.07.01-től lezárt', sec: 'A.1.1.1' }),
    O({ name: 'One Go Start', aka: 'Vodafone Go Start', st: 'l', fee: 5425, alt: 4925, data: 0.5, eu: 0.5, min: 100, minFee: 40, sms: 0, smsFee: 40, sec: 'A.1.1.2' }),
    O({ name: 'One Go Extra', aka: 'Vodafone Go Extra', st: 'l', fee: 9480, alt: 9480, data: 1, eu: 1, min: 200, minFee: 40, sms: 0, smsFee: 40, note: 'One-hálózaton belül korlátlan', sec: 'A.1.1.2' }),
    O({ name: 'One Mobile Small', aka: 'Vodafone Red S', st: 'l', fee: 13840, alt: 12840, data: 1, eu: 1, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.3' }),
    O({ name: 'One Mobile Medium', aka: 'Vodafone Red M', st: 'l', fee: 16480, alt: 15480, data: 4, eu: 4, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.3' }),
    O({ name: 'One Mobile Large', aka: 'Vodafone Red L', st: 'l', fee: 20425, alt: 19425, data: 10, eu: 10, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.3' }),
    O({ name: 'One Mobile Infinity+', aka: 'Vodafone Red Infinity+', st: 'l', fee: 24380, alt: 23380, data: U, eu: 116, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.3' }),
    O({ name: 'One Go S', aka: 'Vodafone Go S', st: 'l', fee: 5645, alt: 5145, data: 1, eu: 1, min: 100, minFee: 40, sms: 0, smsFee: 40, sec: 'A.1.1.4' }),
    O({ name: 'One Go M', aka: 'Vodafone Go M', st: 'l', fee: 9595, alt: 9095, data: 2, eu: 2, min: 200, minFee: 40, sms: 0, smsFee: 40, note: 'One-hálózaton belül korlátlan', sec: 'A.1.1.4' }),
    O({ name: 'One Go L', aka: 'Vodafone Go L', st: 'l', fee: 9595, alt: 9095, data: 10, eu: 10, min: 100, minFee: 40, sms: 0, smsFee: 40, sec: 'A.1.1.4' }),
    O({ name: 'One Mobile Live', aka: 'Vodafone Red Live', st: 'l', fee: 16475, alt: 15475, data: 5, eu: 5, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.5' }),
    O({ name: 'One Mobile Live+', aka: 'Vodafone Red Live+', st: 'l', fee: 20425, alt: 19425, data: 10, eu: 10, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.5' }),
    O({ name: 'One Mobile Infinity Pro', aka: 'Vodafone Red Infinity Pro', st: 'l', fee: 28375, alt: 23375, data: U, eu: 116, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.5' }),
    O({ name: 'One Go Basic', aka: 'Vodafone Go Basic', st: 'l', fee: 5645, alt: 5145, data: 1, eu: 1, min: 100, minFee: 40, sms: 0, smsFee: 40, note: 'A keret perc vagy SMS', sec: 'A.1.1.6' }),
    O({ name: 'One Go Max', aka: 'Vodafone Go Max', st: 'l', fee: 9595, alt: 9095, data: 2, eu: 2, min: 200, minFee: 40, sms: 0, smsFee: 40, note: 'One-hálózaton belül korlátlan; a keret perc vagy SMS', sec: 'A.1.1.6' }),
    O({ name: 'One Go Net', aka: 'Vodafone Go Net', st: 'l', fee: 12235, alt: 11735, data: 15, eu: 15, min: 100, minFee: 40, sms: 0, smsFee: 40, sec: 'A.1.1.6' }),
    O({ name: 'One Go Talk', aka: 'Vodafone Go Talk', st: 'l', fee: 11510, alt: 11010, data: 1, eu: 1, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.6' }),
    O({ name: 'One Mobile Free', aka: 'Vodafone Red Free', st: 'l', fee: 16435, alt: 15435, data: U, eu: 116, min: U, minFee: 0, sms: U, smsFee: 0, note: 'Belföldi net max. 10 Mbit/s', sec: 'A.1.1.7' }),
    O({ name: 'One Mobile Max', aka: 'Vodafone Red Max', st: 'l', fee: 20425, alt: 19425, data: U, eu: 116, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.7' }),
    O({ name: 'One Mobile Infinity World', aka: 'Vodafone Red Infinity World', st: 'l', fee: 28385, alt: 23385, data: U, eu: 116, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.7' }),
    O({ name: 'One Go Mini', aka: 'Vodafone Go Mini', st: 'l', fee: 5645, alt: 5145, data: 2, eu: 2, min: 100, minFee: 40, sms: 0, smsFee: 40, sec: 'A.1.1.8' }),
    O({ name: 'One Go Next', aka: 'Vodafone Go Next', st: 'l', fee: 9600, alt: 9100, data: 3, eu: 3, min: 200, minFee: 40, sms: 0, smsFee: 40, sec: 'A.1.1.8' }),
    O({ name: 'One Go Net+', aka: 'Vodafone Go Net+', st: 'l', fee: 12240, alt: 11740, data: 40, eu: 40, min: 100, minFee: 40, sms: 0, smsFee: 40, sec: 'A.1.1.8' }),
    O({ name: 'One Go Talk+', aka: 'Vodafone Go Talk+', st: 'l', fee: 12235, alt: 11735, data: 2, eu: 2, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.8' }),
    O({ name: 'One Mobile Free+', aka: 'Vodafone Red Free+', st: 'l', fee: 16435, alt: 15435, data: U, eu: 116, min: U, minFee: 0, sms: U, smsFee: 0, note: 'Belföldi net max. 10 Mbit/s', sec: 'A.1.1.9' }),
    O({ name: 'One Mobile Max+', aka: 'Vodafone Red Max+', st: 'l', fee: 19095, alt: 18095, data: U, eu: 116, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.9' }),
    O({ name: 'One Mobile Infinity World+', aka: 'Vodafone Red Infinity World+', st: 'l', fee: 27050, alt: 22050, data: U, eu: 116, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.9' }),
    O({ name: 'One Go Light', aka: 'Vodafone Go Light', st: 'l', fee: 5585, alt: 5085, data: 2, eu: 2, min: 130, minFee: 40, sms: 0, smsFee: 40, sec: 'A.1.1.10' }),
    O({ name: 'One Go Midi', aka: 'Vodafone Go Midi', st: 'l', fee: 8865, alt: 8365, data: 3, eu: 3, min: 200, minFee: 40, sms: 0, smsFee: 40, note: 'One-hálózaton belül korlátlan', sec: 'A.1.1.10' }),
    O({ name: 'One Go Super', aka: 'Vodafone Go Super', st: 'l', fee: 12170, alt: 11670, data: 3, eu: 3, min: U, minFee: 0, sms: 0, smsFee: 40, sec: 'A.1.1.10' }),
    O({ name: 'One Go Easy 15', aka: 'Vodafone Go Easy 15', st: 'l', fee: 5910, alt: 5910, data: 15, eu: 15, min: 0, minFee: 20, sms: 0, smsFee: 20, sec: 'A.1.1.11' }),
    O({ name: 'One Mobile Free 5G', aka: 'Vodafone Red Free 5G', st: 'l', fee: 16430, alt: 15430, data: U, eu: 80, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.12' }),
    O({ name: 'One Mobile Max 5G', aka: 'Vodafone Red Max 5G', st: 'l', fee: 20055, alt: 19055, data: U, eu: 83, min: U, minFee: 0, sms: U, smsFee: 0, sec: 'A.1.1.12' }),
    O({ name: 'One Mobile Infinity 5G', aka: 'Vodafone Red Infinity 5G', st: 'l', fee: 27665, alt: 22665, data: U, eu: 113, min: U, minFee: 0, sms: U, smsFee: 0, note: 'Korlátlan hívás EU-s számokra is', sec: 'A.1.1.12' }),
    O({ name: 'One Go Light+', aka: 'Vodafone Go Light+', st: 'l', fee: 5800, alt: 5300, data: 3, eu: 3, min: 130, minFee: 40, sms: 0, smsFee: 40, sec: 'A.1.1.13' }),
    O({ name: 'One Go Easy+', aka: 'Vodafone Go Easy+', st: 'l', fee: 7005, alt: 6505, data: 20, eu: 20, min: 0, minFee: 40, sms: 0, smsFee: 40, note: '50 perc One-hálózaton belül', sec: 'A.1.1.13' }),
    O({ name: 'One Go Midi+', aka: 'Vodafone Go Midi+', st: 'l', fee: 8925, alt: 8425, data: 5, eu: 5, min: 150, minFee: 40, sms: 0, smsFee: 40, note: 'One-hálózaton belül korlátlan', sec: 'A.1.1.13' }),
    O({ name: 'One Go Super+', aka: 'Vodafone Go Super+', st: 'l', fee: 13025, alt: 12525, data: 7, eu: 7, min: U, minFee: 0, sms: 0, smsFee: 40, sec: 'A.1.1.13' }),
    O({ name: 'One Maxi', st: 'l', fee: 16605, alt: 15605, data: U, eu: 70, min: U, minFee: 0, sms: 0, smsFee: 25, sec: 'A.1.1.14' }),
    O({ name: 'One Maxi+', st: 'l', fee: 20775, alt: 19775, data: U, eu: 87, min: U, minFee: 0, sms: 0, smsFee: 25, note: 'Korlátlan hívás EU-s számokra is; +10 GB osztható adat', sec: 'A.1.1.14' }),
    O({ name: 'One Mini', st: 'l', fee: 6205, alt: 5705, data: 3, eu: 3, min: 150, minFee: null, sms: 0, smsFee: 25, note: 'One-hálózaton belül korlátlan', sec: 'A.1.1.15' }),
    O({ name: 'One Easy', st: 'l', fee: 8295, alt: 7795, data: U, eu: null, min: 0, minFee: null, sms: 0, smsFee: 25, sec: 'A.1.1.15' }),
    O({ name: 'One Midi', st: 'l', fee: 9965, alt: 9465, data: 6, eu: 6, min: U, minFee: 0, sms: 0, smsFee: 25, sec: 'A.1.1.15' }),
    O({ name: 'One Xtra', st: 'l', fee: 12425, alt: 11425, data: U, eu: 52, min: U, minFee: 0, sms: 0, smsFee: 25, sec: 'A.1.1.16' }),
    O({ name: 'One Mini 3 GB', st: 'l', fee: 5165, alt: 4665, data: 3, eu: 3, min: 150, minFee: null, sms: 0, smsFee: 25, note: 'One-hálózaton belül korlátlan; 2026.02.02-től lezárt', sec: 'A.1.1.17' }),
    O({ name: 'One Midi 5 GB', st: 'l', fee: 7775, alt: 7275, data: 5, eu: 5, min: U, minFee: 0, sms: 0, smsFee: 25, note: '2026.02.02-től lezárt', sec: 'A.1.1.17' }),
    O({ name: 'One Mobilnet XXL', st: 'l', cat: 'net', fee: 6005, alt: 6005, data: U, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, sec: 'A.1.1.18' }),
    O({ name: 'One HomeNet', aka: 'Vodafone HomeNet', st: 'l', cat: 'net', fee: 6090, alt: 6090, data: 50, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, sec: 'A.1.3.1' }),
    O({ name: 'One MobilNet 4 GB', st: 'l', cat: 'net', fee: 4810, alt: 4300, data: 4, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, sec: 'A.1.3.2' }),
    O({ name: 'One MobilNet 10 GB', st: 'l', cat: 'net', fee: 6950, alt: 5930, data: 10, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, sec: 'A.1.3.2' }),
    O({ name: 'One HomeNet+', aka: 'Vodafone HomeNet+', st: 'l', cat: 'net', fee: 6420, alt: 6420, data: 50, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, note: '+150 GB éjszakai adat (00–06 óra)', sec: 'A.1.3.3' }),
    O({ name: 'One MobilNet 1 GB', st: 'l', cat: 'net', fee: 1030, alt: 1030, data: 1, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, sec: 'A.1.3.5' }),
    O({ name: 'One MobilNet 150 GB', st: 'l', cat: 'net', fee: 9625, alt: 9625, data: 150, eu: 0, min: 0, minFee: null, sms: 0, smsFee: null, note: '+1500 GB éjszakai adat (22–08 óra); külföldön nem használható', sec: 'A.1.3.6' }),
    O({ name: 'One MobilNet Start+', st: 'l', cat: 'net', fee: 4600, alt: 4100, data: 5, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, sec: 'A.1.3.7' }),
    O({ name: 'One MobilNet Medium+', st: 'l', cat: 'net', fee: 6800, alt: 5800, data: 10, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, sec: 'A.1.3.7' }),
    O({ name: 'One Wifi pótló (régi)', st: 'l', cat: 'net', fee: 590, alt: 590, data: 5, eu: null, min: 0, minFee: null, sms: 0, smsFee: null, note: 'Csak One vezetékes internet mellé', sec: 'A.1.3.8' })
  ];

  // ---------------------------------------------------------------- Telekom önálló csomagok
  const T = (o) => Object.assign({ op: 'Telekom', cat: 'net', units: false, min: 0, minFee: null, sms: 0, smsFee: null, src: o.st === 'e' ? 'tk_e' : 'tk_l' }, o);
  const telekomSingle = [
    T({ name: 'Telekom Mobilnet 20 GB 2026', st: 'e', fee: 7130, alt: null, data: 20, eu: 20, sec: '2.2.2' }),
    T({ name: 'Telekom Mobilnet 300 GB 2026', st: 'e', fee: 13250, alt: null, data: 300, eu: 60, sec: '2.2.2' }),
    T({ name: 'Telekom SZIP Mobilinternet', st: 'e', fee: 7697, alt: null, data: U, eu: 0, note: 'Csak otthoni címen, belföldön; 30 GB/nap felett lassítás', sec: '2.2.4' }),
    T({ name: 'Telekom Mobilnet 20 GB 2025', st: 'l', fee: 7297, alt: null, data: 20, eu: 20, sec: '1.1.12' }),
    T({ name: 'Telekom Mobilnet 300 GB 2025', st: 'l', fee: 13561, alt: null, data: 300, eu: 61, sec: '1.1.12' }),
    T({ name: 'Telekom Net&Roll XS', st: 'l', fee: 4053, alt: null, data: 3, eu: 3, sec: '1.2.1' }),
    T({ name: 'Telekom Net&Roll S', st: 'l', fee: 5223, alt: null, data: 8, eu: 8, sec: '1.2.1' }),
    T({ name: 'Telekom Net&Roll M', st: 'l', fee: 9209, alt: null, data: 20, eu: 20, sec: '1.2.1' }),
    T({ name: 'Telekom Net&Roll L', st: 'l', fee: 11822, alt: null, data: 30, eu: 30, sec: '1.2.1' }),
    T({ name: 'Telekom hello holnap Hang&Adat', st: 'l', cat: 'hang', fee: 3927, alt: null, data: 1, eu: 1, min: 0, minFee: 29, sms: 0, smsFee: 29, note: 'A havidíj lebeszélhető; hálózaton belül 19 Ft/perc, 3 kedvenc Telekom-szám 0 Ft', sec: '1.1.1' })
  ];

  // ---------------------------------------------------------------- Telekom hang + kötelező adatcsomag
  // g: generáció (kompatibilitási csoport). netOnly: ha csak bizonyos adatcsomagok választhatók.
  const TV = (o) => Object.assign({ units: false, sms: 0 }, o);
  const TELEKOM_VOICE = [
    TV({ g: '2026', st: 'e', src: 'tk_e', sec: '2.1.1', name: 'Mobil S 2026', fee: 2890, alt: 2390, min: 50, minFee: 37, smsFee: 25 }),
    TV({ g: '2026', st: 'e', src: 'tk_e', sec: '2.1.1', name: 'Mobil M 2026', fee: 4830, alt: 4330, min: 30, minFee: 37, smsFee: 25, note: 'Telekom mobil és otthoni irányba korlátlan' }),
    TV({ g: '2026', st: 'e', src: 'tk_e', sec: '2.1.1', name: 'Mobil L 2026', fee: 7890, alt: 7390, min: U, minFee: 0, smsFee: 25 }),

    TV({ g: '2025', st: 'l', src: 'tk_l', sec: '1.1.10', name: 'Mobil S 2025', fee: 2954, alt: 2084, min: 50, minFee: 37, smsFee: 25 }),
    TV({ g: '2025', st: 'l', src: 'tk_l', sec: '1.1.10', name: 'Mobil M 2025', fee: 4938, alt: 4068, min: 30, minFee: 37, smsFee: 25, note: 'Telekom mobil és otthoni irányba korlátlan' }),
    TV({ g: '2025', st: 'l', src: 'tk_l', sec: '1.1.10', name: 'Mobil L 2025', fee: 8070, alt: 7200, min: U, minFee: 0, smsFee: 25 }),

    TV({ g: '2024', st: 'l', src: 'tk_l', sec: '1.1.8', name: 'Mobil S 2024', fee: 1566, alt: 726, min: 0, minFee: 37, smsFee: 37, netOnly: ['Net 15 GB 2024', 'Net 60 GB 2024'] }),
    TV({ g: '2024', st: 'l', src: 'tk_l', sec: '1.1.8', name: 'Mobil M 2024', fee: 3967, alt: 3127, min: 0, minFee: 37, sms: 1000, smsFee: 37, note: 'Telekom mobil és otthoni irányba korlátlan' }),
    TV({ g: '2024', st: 'l', src: 'tk_l', sec: '1.1.8', name: 'Mobil L 2024', fee: 8038, alt: 7198, min: U, minFee: 0, sms: 1000, smsFee: 37 }),
    TV({ g: '2024', st: 'l', src: 'tk_l', sec: '1.1.8', name: 'Mobil XL 2024', fee: 11484, alt: 10644, min: U, minFee: 0, sms: 1000, smsFee: 37, note: 'Korlátlan hívás EU-ba és nyugat-balkáni országokba is' }),

    TV({ g: '2022', st: 'l', src: 'tk_l', sec: '1.1.7', name: 'Mobil XS 2022', fee: 1639, alt: 799, min: 0, minFee: 37, smsFee: 37, netOnly: ['Net 10 GB 2022', 'Net 50 GB 2022'] }),
    TV({ g: '2022', st: 'l', src: 'tk_l', sec: '1.1.7', name: 'Mobil S 2022', fee: 3288, alt: 2448, min: 80, units: true, minFee: 37, smsFee: 37 }),
    TV({ g: '2022', st: 'l', src: 'tk_l', sec: '1.1.7', name: 'Mobil M 2022', fee: 4802, alt: 3962, min: 30, units: true, minFee: 37, smsFee: 37, note: 'Telekom mobil és otthoni irányba korlátlan' }),
    TV({ g: '2022', st: 'l', src: 'tk_l', sec: '1.1.7', name: 'Mobil L 2022', fee: 9061, alt: 8221, min: U, minFee: 0, sms: 1000, smsFee: 37 }),
    TV({ g: '2022', st: 'l', src: 'tk_l', sec: '1.1.7', name: 'Mobil XL 2022', fee: 12768, alt: 11928, min: U, minFee: 0, sms: U, smsFee: 0, note: 'Korlátlan hívás EU-ba is' }),

    TV({ g: '2020', st: 'l', src: 'tk_l', sec: '1.1.16', name: 'Mobil XS 2020', fee: 1373, alt: 818, min: 0, minFee: 37, smsFee: 37, netOnly: ['Net 4 GB 2020', 'Net 15 GB 2020', 'Net 8 GB 2021', 'Net 25 GB 2021'] }),
    TV({ g: '2020', st: 'l', src: 'tk_l', sec: '1.1.6', name: 'Mobil S 2020', fee: 2974, alt: 2134, min: 50, units: true, minFee: 37, smsFee: 37 }),
    TV({ g: '2020', st: 'l', src: 'tk_l', sec: '1.1.16', name: 'Mobil S 2021', fee: 3299, alt: 2459, min: 80, units: true, minFee: 37, smsFee: 37 }),
    TV({ g: '2020', st: 'l', src: 'tk_l', sec: '1.1.16', name: 'Mobil M 2020', fee: 4810, alt: 3970, min: 30, units: true, minFee: 37, smsFee: 37, note: 'Telekom mobil és otthoni irányba korlátlan' }),
    TV({ g: '2020', st: 'l', src: 'tk_l', sec: '1.1.16', name: 'Mobil L 2020', fee: 10432, alt: 9592, min: U, minFee: 0, sms: U, smsFee: 0 }),
    TV({ g: '2020', st: 'l', src: 'tk_l', sec: '1.1.16', name: 'Mobil XL 2020', fee: 13869, alt: 13029, min: U, minFee: 0, sms: U, smsFee: 0, note: 'Korlátlan hívás EU-ba is' }),

    TV({ g: '2019', st: 'l', src: 'tk_l', sec: '1.1.5', name: 'Mobil S 2019', fee: 4535, alt: 3695, min: 0, minFee: 35, smsFee: 35, note: 'Telekom mobil és otthoni irányba korlátlan' }),
    TV({ g: '2019', st: 'l', src: 'tk_l', sec: '1.1.5', name: 'Mobil M 2019', fee: 8177, alt: 7337, min: 90, units: true, minFee: 35, smsFee: 35, note: 'Telekom mobil és otthoni irányba korlátlan' }),
    TV({ g: '2019', st: 'l', src: 'tk_l', sec: '1.1.5', name: 'Mobil L 2019', fee: 13127, alt: 12287, min: U, minFee: 0, sms: U, smsFee: 0 }),
    TV({ g: '2019', st: 'l', src: 'tk_l', sec: '1.1.5', name: 'Mobil XL 2019', fee: 15876, alt: 15036, min: U, minFee: 0, sms: U, smsFee: 0, note: 'Korlátlan hívás EU-ba is' }),

    TV({ g: '2017', st: 'l', src: 'tk_l', sec: '1.1.4', name: 'Mobil S 2017', fee: 3160, alt: 2730, min: 80, units: true, minFee: 35, smsFee: 35 }),
    TV({ g: '2017', st: 'l', src: 'tk_l', sec: '1.1.4', name: 'Mobil M 2017', fee: 4535, alt: 4105, min: 0, minFee: 35, smsFee: 35, note: 'Telekom mobil irányba korlátlan' }),
    TV({ g: '2017', st: 'l', src: 'tk_l', sec: '1.1.4', name: 'Mobil L 2017', fee: 9471, alt: 8081, min: 150, units: true, minFee: 35, smsFee: 35, note: 'Telekom mobil irányba korlátlan' }),
    TV({ g: '2017XL', st: 'l', src: 'tk_l', sec: '1.1.2', name: 'Mobil XL 2017', fee: 19245, alt: 17855, min: U, minFee: 0, sms: U, smsFee: 0 })
  ];

  const TN = (g, st, src, sec, name, fee, data, eu, note) => ({ g, st, src, sec, name, fee, data, eu, note });
  const TELEKOM_NET = [
    TN(['2026'], 'e', 'tk_e', '2.2.1', 'Net S 2026', 3050, 5, 5),
    TN(['2026'], 'e', 'tk_e', '2.2.1', 'Net M 2026', 7130, 30, 30),
    TN(['2026'], 'e', 'tk_e', '2.2.1', 'Net L 2026', 10700, U, 52),

    TN(['2025'], 'l', 'tk_l', '1.1.11', 'Net S 2025', 3121, 5, 5),
    TN(['2025'], 'l', 'tk_l', '1.1.11', 'Net M 2025', 7297, 30, 30),
    TN(['2025'], 'l', 'tk_l', '1.1.11', 'Net L 2025', 12517, U, 57),
    TN(['2025'], 'l', 'tk_l', '1.1.9', 'Net XL 2025', 15127, U, 60, 'Netflix Alap, Netvédelem, MobilPlusz benne'),

    TN(['2024'], 'l', 'tk_l', '2.2.1', 'Net 5 GB 2024', 3121, 5, 5),
    TN(['2024'], 'l', 'tk_l', '2.2.1', 'Net 15 GB 2024', 6253, 15, 15),
    TN(['2024'], 'l', 'tk_l', '2.2.1', 'Net 60 GB 2024', 9385, 60, 43),
    TN(['2024'], 'l', 'tk_l', '2.2.1', 'Gigaerős Korlátlan Net + HBO Max 2024', 14709, U, 67, 'HBO Max benne'),
    TN(['2024'], 'l', 'tk_l', '2.2.1', 'Gigaerős Korlátlan Net + Netflix 2024', 14709, U, 67, 'Netflix benne'),
    TN(['2024'], 'l', 'tk_l', '2.2.1', 'Gigaerős Korlátlan Net Plus 2024', 13665, U, 62),
    TN(['2024'], 'l', 'tk_l', '2.2.1', 'Gigaerős Korlátlan Net Basic 2024', 12621, U, 57),
    TN(['2024'], 'l', 'tk_l', '2.4', 'Gigaerős Korlátlan Net Okosvilág 2024', 13665, U, 62),
    TN(['2024'], 'l', 'tk_l', '2.4', 'Gigaerős Korlátlan Net Utazás 2024', 13665, U, 60, '+5 GB EU-n kívüli roaming'),

    TN(['2022'], 'l', 'tk_l', '2.3', 'Net 4 GB 2022', 2996, 4, 4),
    TN(['2022'], 'l', 'tk_l', '2.3', 'Net 10 GB 2022', 5470, 10, 10),
    TN(['2022'], 'l', 'tk_l', '2.3', 'Net 50 GB 2022', 9730, 50, 44),
    TN(['2022'], 'l', 'tk_l', '2.3', 'Gigaerős Korlátlan Net Okosvilág 2022', 15096, U, 68),
    TN(['2022'], 'l', 'tk_l', '2.3', 'Gigaerős Korlátlan Net Szórakozás 2022', 15096, U, 68),
    TN(['2022'], 'l', 'tk_l', '2.3', 'Gigaerős Korlátlan Net Utazás 2022', 15096, U, 68, '+2 GB EU-n kívüli roaming'),

    TN(['2020'], 'l', 'tk_l', '1.2.4', 'Net 4 GB 2020', 3009, 4, 4),
    TN(['2020'], 'l', 'tk_l', '1.2.4', 'Net 15 GB 2020', 6858, 15, 15),
    TN(['2020'], 'l', 'tk_l', '1.2.4', 'Gigaerős Net 2020', 10982, U, 50),
    TN(['2020'], 'l', 'tk_l', '1.2.4', 'Gigaerős Net+ 2020', 13731, U, 57),
    TN(['2020'], 'l', 'tk_l', '2.2', 'Net 4 GB 2021', 3099, 4, 4),
    TN(['2020'], 'l', 'tk_l', '2.2', 'Net 8 GB 2021', 4659, 8, 8),
    TN(['2020'], 'l', 'tk_l', '2.2', 'Net 25 GB 2021', 9607, 25, 25),
    TN(['2020'], 'l', 'tk_l', '2.2', 'Gigaerős Net 2021', 10982, U, 50),
    TN(['2020'], 'l', 'tk_l', '2.2', 'Gigaerős Net+ 2021', 14556, U, 66, '+2 GB EU-n kívüli roaming'),

    TN(['2019'], 'l', 'tk_l', '2.1', 'Net 2 GB 2019', 2060, 2, 2),
    TN(['2019'], 'l', 'tk_l', '2.1', 'Net 3 GB 2019', 3009, 3, 3),
    TN(['2019'], 'l', 'tk_l', '2.1', 'Net 4 GB 2019', 3284, 4, 4),
    TN(['2019'], 'l', 'tk_l', '2.1', 'Net 10 GB 2019', 6858, 10, 10),
    TN(['2019'], 'l', 'tk_l', '2.1', 'Korlátlan Net 2019', 12371, U, 56),
    TN(['2019'], 'l', 'tk_l', '2.1', 'Korlátlan Net HBO Max 2019', 14556, U, 66, 'HBO Max benne'),

    TN(['2017'], 'l', 'tk_l', '2.', 'Net Alap 2017', 1772, 1, 1),
    TN(['2017'], 'l', 'tk_l', '2.', 'Net 3 GB 2017', 3147, 3, 3),
    TN(['2017'], 'l', 'tk_l', '2.', 'Net 6 GB 2017', 5484, 6, 6),
    TN(['2017'], 'l', 'tk_l', '2.', 'Net 15 GB 2017', 9333, 15, 15),
    TN(['2017'], 'l', 'tk_l', '2.', 'Korlátlan Net 2017', 13746, U, 62),
    TN(['2017XL'], 'l', 'tk_l', '2.', 'Net 400 MB 2017', 1579, 0.4, 0.4),
    TN(['2017XL'], 'l', 'tk_l', '2.', 'Net 1 GB 2017', 2678, 1, 1),
    TN(['2017XL'], 'l', 'tk_l', '2.', 'Net 4 GB 2017', 4892, 4, 4),
    TN(['2017XL'], 'l', 'tk_l', '2.', 'Net 10 GB 2017', 8508, 10, 10),
    TN(['2017XL'], 'l', 'tk_l', '2.', 'Net 30 GB 2017', 12231, 30, 30),
    TN(['2017XL'], 'l', 'tk_l', '2.', 'Net Korlátlan 2017', 12231, U, 55)
  ];

  // Telekom kombinációk előállítása
  const telekomCombos = [];
  for (const v of TELEKOM_VOICE) {
    const nets = TELEKOM_NET.filter((n) => n.g.includes(v.g) && (!v.netOnly || v.netOnly.includes(n.name)));
    for (const n of nets) {
      telekomCombos.push({
        op: 'Telekom',
        cat: 'hang',
        name: 'Telekom ' + v.name + ' + ' + n.name,
        st: v.st === 'e' && n.st === 'e' ? 'e' : 'l',
        fee: v.fee + n.fee,
        alt: v.alt != null ? v.alt + n.fee : null,
        data: n.data,
        eu: n.eu,
        min: v.min,
        units: v.units,
        minFee: v.minFee,
        sms: v.sms,
        smsFee: v.smsFee,
        note: [v.note, n.note].filter(Boolean).join('; ') || undefined,
        src: v.src === n.src ? v.src : 'tk_l',
        sec: v.sec + ' + ' + n.sec,
        parts: [
          { name: v.name, fee: v.fee, alt: v.alt },
          { name: n.name, fee: n.fee }
        ]
      });
    }
  }


  // ---------------------------------------------------------------- Feltöltőkártyás (előre fizetett) csomagok
  Object.assign(SOURCES, {
    tk_dom: { title: 'Telekom Lakossági ÁSZF 3/a melléklet – Domino (feltöltőkártyás) – értékesíthető', date: '2026.11.01.', url: 'https://www.telekom.hu/rolunk/static/sw/file/lakossagi-aszf-3a-melleklet-dijak-mobil-Domino-ertekesitheto-20261101-rendes.pdf' },
    y_1b: { title: 'Yettel ÁSZF 1/B. melléklet – Kártyás díjszabás', date: '2026.12.04.', url: 'https://www.yettel.hu/letoltes/final-aszf-1b-20261204.pdf' }
  });
  // A „30 naponta” megújuló díjakat havira számoljuk át (egy hónap átlagosan 30,4 nap).
  const M30 = 365 / 12 / 30;
  const PP = (o) => Object.assign({ cat: 'hang', st: 'e', prepaid: true, units: false, sms: 0, alt: null, eu: null }, o, { fee: Math.round(o.fee * 100) / 100 });
  const prepaid = [
    // Telekom Domino
    PP({ op: 'Telekom', src: 'tk_dom', sec: '2.1.1', name: 'Telekom Domino Fix (percdíjas)', fee: 0, data: 0, min: 0, minFee: 29, smsFee: 29, note: 'Havidíj nélkül; netet csak bővítővel lehet használni' }),
    PP({ op: 'Telekom', src: 'tk_dom', sec: '2.1.1 + 2.2.2.3', name: 'Telekom Domino Fix + Net 1,5 GB megújuló', fee: 1290 * M30, data: 1.5, eu: 1.5, min: 0, minFee: 29, smsFee: 29, note: '1290 Ft / 30 nap' }),
    PP({ op: 'Telekom', src: 'tk_dom', sec: '2.1.1 + 2.2.2.3', name: 'Telekom Domino Fix + Net 5 GB megújuló', fee: 2390 * M30, data: 5, eu: 5, min: 0, minFee: 29, smsFee: 29, note: '2390 Ft / 30 nap' }),
    PP({ op: 'Telekom', src: 'tk_dom', sec: '2.1.1 + 2.2.2.3', name: 'Telekom Domino Fix + Korlátlan net 30 napra', fee: 10900 * M30, data: U, eu: 45, min: 0, minFee: 29, smsFee: 29, note: '10 900 Ft / 30 nap' }),
    PP({ op: 'Telekom', src: 'tk_dom', sec: '2.1.1', name: 'Telekom Domino First', fee: 1990 * M30, data: 3, min: 50, minFee: 37, smsFee: 25, note: '1990 Ft / 30 nap; megújuló 3 GB és 50 perc' }),
    PP({ op: 'Telekom', src: 'tk_dom', sec: '2.1.1', name: 'Telekom Domino Next', fee: 6490 * M30, data: 10, min: 50, minFee: 37, smsFee: 25, note: '6490 Ft / 30 nap; megújuló 10 GB és 50 perc' }),
    // One Tuti
    PP({ op: 'One', src: 'one_e', sec: 'B.1.1.2', name: 'One Tuti Feltöltőkártya (percdíjas)', fee: 0, data: 0.1, min: 0, minFee: 19, smsFee: 25, note: 'Havidíj nélkül; havonta 100 MB net' }),
    PP({ op: 'One', src: 'one_e', sec: 'B.1.1.2 + B.1.3.5', name: 'One Tuti + 1,5 GB megújuló adat', fee: 990 * M30, data: 1.6, min: 0, minFee: 19, smsFee: 25, note: '990 Ft / 30 nap (+ havi 100 MB)' }),
    PP({ op: 'One', src: 'one_e', sec: 'B.1.1.2 + B.1.3.5', name: 'One Tuti + 5 GB megújuló adat', fee: 2290 * M30, data: 5.1, min: 0, minFee: 19, smsFee: 25, note: '2290 Ft / 30 nap (+ havi 100 MB)' }),
    PP({ op: 'One', src: 'one_e', sec: 'B.1.1.2 + B.1.3.2', name: 'One Tuti + 12×1 GB adat (éves)', fee: 5690 / 12, data: 1.1, min: 0, minFee: 19, smsFee: 25, note: '5690 Ft egyszer, 12 × 30 napra előre fizetve' }),
    PP({ op: 'One', src: 'one_e', sec: 'B.1.1.2 + B.1.3.3', name: 'One Tuti + korlátlan hívás 30 napra', fee: 4990 * M30, data: 0.1, min: U, minFee: 0, smsFee: 25, note: '4990 Ft / 30 nap' }),
    PP({ op: 'One', src: 'one_e', sec: 'B.1.1.2 + B.1.3.3 + B.1.3.5', name: 'One Tuti + korlátlan hívás + 5 GB megújuló', fee: (4990 + 2290) * M30, data: 5.1, min: U, minFee: 0, smsFee: 25, note: '(4990 + 2290) Ft / 30 nap' }),
    // Yettel kártyás
    PP({ op: 'Yettel', src: 'y_1b', sec: '1.1', name: 'Yettel Feltöltőkártya (percdíjas)', fee: 0, data: 0, min: 0, minFee: 30, smsFee: 30, note: 'Havidíj nélkül' }),
    PP({ op: 'Yettel', src: 'y_1b', sec: '1.1 + 3.1.2', name: 'Yettel Feltöltőkártya + 1 GB megújuló', fee: 1500 * M30, data: 1, min: 0, minFee: 30, smsFee: 30, note: '1500 Ft / 30 nap' }),
    PP({ op: 'Yettel', src: 'y_1b', sec: '1.1 + 3.1.2', name: 'Yettel Feltöltőkártya + 3 GB megújuló', fee: 3125 * M30, data: 3, min: 0, minFee: 30, smsFee: 30, note: '3125 Ft / 30 nap' }),
    PP({ op: 'Yettel', src: 'y_1b', sec: '1.1 + 3.1.2', name: 'Yettel Feltöltőkártya + 10 GB megújuló', fee: 6250 * M30, data: 10, min: 0, minFee: 30, smsFee: 30, note: '6250 Ft / 30 nap' }),
    PP({ op: 'Yettel', src: 'y_1b', sec: '1.2 + 4.13', name: 'Yettel Kártyás Online', fee: 1990 * M30, data: 5, min: 60, minFee: 30, smsFee: 30, note: '1990 Ft / 30 nap; megújuló 5 GB és 60 perc; csak online köthető' })
  ];

  const packages = [].concat(yettel, telekomCombos, telekomSingle, one, prepaid);
  // onnet: a saját hálózaton belüli hívás korlátlan (a perckereten felül)
  const ONNET = /(One-hálózaton belül korlátlan|Telekom mobil( és otthoni)? irányba korlátlan)/;
  packages.forEach((p) => { if (p.min !== U && ONNET.test(p.note || '')) p.onnet = true; });
  packages.forEach((p, i) => { p.id = 'p' + i; });


  // ---------------------------------------------------------------- Otthoni internet és TV (forgalmazott csomagok)
  Object.assign(SOURCES, {
    tk_3c: { title: 'Telekom Lakossági ÁSZF 3/c melléklet – vezetékes internet – értékesíthető', date: '2026.10.01.', url: 'https://www.telekom.hu/rolunk/static/sw/file/lakossagi-aszf-3c-melleklet-dijak-vezetekes-internet-ertekesitheto-20261001-rendes.pdf' },
    tk_3d: { title: 'Telekom Lakossági ÁSZF 3/d melléklet – TV – értékesíthető', date: '2026.11.01.', url: 'https://www.telekom.hu/rolunk/static/sw/file/lakossagi-aszf-3d-melleklet-dijak-tv-ertekesitheto-20261101-rendes.pdf' },
    tk_6: { title: 'Telekom Lakossági ÁSZF 6. melléklet – közös kedvezmények (Magenta 1)', date: '2026.10.01.', url: 'https://www.telekom.hu/rolunk/static/sw/file/lakossagi-aszf-6-igenyelheto-melleklet-kozos-kedvezmenyek-20261001-uj.pdf' },
    one_2b: { title: 'One Lakossági ÁSZF 2/B_1. melléklet – helyhez kötött díjszabás', date: '2026.12.01.', url: 'https://multimedia.one.hu/pdf/one/aszf/20210630Utan/lakossagi/2026/2026-12-01/ASZF_2B_1_helyhez_muholdas_melleklet_hatalyos_20261201.pdf' },
    one_7: { title: 'One Lakossági ÁSZF 7. melléklet – Akciók (sávos kedvezmény)', date: '2026.12.01.', url: 'https://multimedia.one.hu/pdf/one/aszf/20210630Utan/lakossagi/2026/2026-12-01/ASZF_7_melleklet_hatalyos_20261201.pdf' },
    y_1d: { title: 'Yettel ÁSZF 1/D. melléklet – vezetékes internet', date: '2026.10.21.', url: 'https://www.yettel.hu/letoltes/final-aszf-1d-20261021.pdf' },
    y_8m: { title: 'Yettel ÁSZF 8. melléklet – Yettel TV', date: '2026.10.21.', url: 'https://www.yettel.hu/letoltes/final-aszf-8m-20261021.pdf' },
    y_4m: { title: 'Yettel ÁSZF 4. melléklet – Akciók (Yettel Full)', date: '2026.11.30.', url: 'https://www.yettel.hu/letoltes/final-aszf-4m-20261130.pdf' }
  });

  // kind: 'net' otthoni internet | 'tv' televízió
  // speed: max. letöltés Mbit/s; tech: 'vezetékes' | 'mobil' (mobilhálózaton nyújtott otthoni net)
  // level: TV-szint 1 = alap, 2 = közepes, 3 = bő (a csatornakínálat szolgáltatónként eltér)
  // full: a Yettel Full havidíj-kedvezményre jogosult tarifa; entry: egyszeri belépési / telepítési díj
  const HOME = [
    { op: 'Telekom', kind: 'net', name: 'Telekom Net Plusz 202603', fee: 6110, alt: null, speed: null, tech: 'vezetékes', entry: 5100, src: 'tk_3c', sec: '4.1', note: 'Alapsebesség; a sebesség a címtől függ' },
    { op: 'Telekom', kind: 'net', name: 'Telekom Net 250 202603', fee: 6385, alt: null, speed: 250, tech: 'vezetékes', entry: 5100, src: 'tk_3c', sec: '4.1' },
    { op: 'Telekom', kind: 'net', name: 'Telekom Net 500 202603', fee: 7895, alt: null, speed: 500, tech: 'vezetékes', entry: 5100, src: 'tk_3c', sec: '4.1' },
    { op: 'Telekom', kind: 'net', name: 'Telekom Net 1000 202603', fee: 8560, alt: null, speed: 1000, tech: 'vezetékes', entry: 5100, src: 'tk_3c', sec: '4.1' },
    { op: 'Telekom', kind: 'net', name: 'Telekom Gigaerős Optika Net 2000 202603', fee: 9885, alt: null, speed: 2000, tech: 'vezetékes', entry: 5100, src: 'tk_3c', sec: '4.1', note: 'Csak optikai hálózaton' },
    { op: 'Telekom', kind: 'tv', name: 'Telekom TV S 202603', fee: 4690, alt: null, level: 1, src: 'tk_3d', sec: '2.3' },
    { op: 'Telekom', kind: 'tv', name: 'Telekom TV M 202603', fee: 7130, alt: null, level: 2, src: 'tk_3d', sec: '2.3' },
    { op: 'Telekom', kind: 'tv', name: 'Telekom TV L 202603', fee: 8150, alt: null, level: 3, src: 'tk_3d', sec: '2.3' },

    { op: 'One', kind: 'net', name: 'One Net 250 (2026)', fee: 8990, alt: 7990, speed: 250, tech: 'vezetékes', entry: null, src: 'one_2b', sec: 'B.1.1.8 / G.1.1.1' },
    { op: 'One', kind: 'net', name: 'One Net 500 (2026)', fee: 9490, alt: 8490, speed: 500, tech: 'vezetékes', entry: null, src: 'one_2b', sec: 'B.1.1.9 / G.1.1.2' },
    { op: 'One', kind: 'net', name: 'One Optika Gigabit Net (2026)', fee: 9990, alt: 8990, speed: 1000, tech: 'vezetékes', entry: null, src: 'one_2b', sec: 'G.1.1.3', note: 'Optikai (GPON) hálózaton' },
    { op: 'One', kind: 'tv', name: 'One TV Basic (2026)', fee: 6490, alt: 5490, level: 1, src: 'one_2b', sec: 'A.1.1.2' },
    { op: 'One', kind: 'tv', name: 'One TV Medium (2026)', fee: 6990, alt: 5990, level: 2, src: 'one_2b', sec: 'A.1.1.3' },
    { op: 'One', kind: 'tv', name: 'One TV Family (2026)', fee: 7990, alt: 6990, level: 3, src: 'one_2b', sec: 'A.1.1.4' },

    { op: 'Yettel', kind: 'net', name: 'Yettel OtthonNet M', fee: 12490, alt: 11490, speed: 50, tech: 'mobil', entry: 5000, full: true, src: 'yettel', sec: 'II.7.3', note: 'Mobilhálózaton; egyes címeken 2000 Ft-tal olcsóbb' },
    { op: 'Yettel', kind: 'net', name: 'Yettel OtthonNet L', fee: 12490, alt: 11490, speed: 300, tech: 'mobil', entry: 5000, full: true, src: 'yettel', sec: 'II.7.4', note: 'Mobilhálózaton; egyes címeken 2000 Ft-tal olcsóbb' },
    { op: 'Yettel', kind: 'net', name: 'Yettel HiperNet M', fee: 9490, alt: 8490, speed: 500, tech: 'vezetékes', entry: 15000, full: true, src: 'y_1d', sec: '2.1', note: 'Csak a Yettel optikai lefedettségén' },
    { op: 'Yettel', kind: 'net', name: 'Yettel HiperNet L', fee: 10490, alt: 9490, speed: 1000, tech: 'vezetékes', entry: 15000, full: true, src: 'y_1d', sec: '2.2', note: 'Csak a Yettel optikai lefedettségén' },
    { op: 'Yettel', kind: 'tv', name: 'Yettel TV Basic', fee: 4500, alt: null, level: 1, src: 'y_8m', sec: '2.1', note: 'Internetalapú TV (OTT)' },
    { op: 'Yettel', kind: 'tv', name: 'Yettel TV Plus', fee: 6500, alt: null, level: 2, src: 'y_8m', sec: '2.1', note: 'Internetalapú TV (OTT); a Yettel legbővebb csomagja' }
  ];

  // Csomagkedvezmény-szabályok új szerződésre (2026.11.30.)
  const BUNDLE = {
    Yettel: {
      name: 'Yettel Full',
      src: 'y_4m', sec: '3.14',
      // mobil tarifák, amelyek beleszámítanak és kedvezményt kapnak
      eligible: ['Yettel Prime XS 2026', 'Yettel Prime S 2026', 'Yettel Prime M 2026', 'Yettel Prime L 2026', 'Yettel Prime XXL 2026'],
      tiers: [[4, 0.30], [3, 0.20], [2, 0.15]],
      tv: 0.15,
      note: '2 Prime/OtthonNet/HiperNet előfizetés: 15%, 3: 20%, 4 vagy több: 30% a havidíjból; TV: 15%. Csak azonos számlaküldési címnél, különben legfeljebb 15%.'
    },
    Telekom: {
      name: 'Magenta 1',
      src: 'tk_6', sec: '1.3',
      note: 'A 2026.03.12. után értékesített csomagokra nincs havidíj-kedvezmény; a Családi mobil opció díjmentes.'
    },
    One: {
      name: 'Lakossági sávos kedvezmény',
      src: 'one_7', sec: 'A.2.20',
      note: 'A forgalmazott Tarifa csomagok és a 2025.11.14. után bevezetett otthoni csomagok nem jogosultak, így új szerződésnél nincs csomagkedvezmény.'
    }
  };

  // A szolgáltatók hivatalos, cím szerint kereshető lefedettségi térképei (2026.11.30-án ellenőrizve)
  const COVERAGE = {
    Yettel: 'https://www.yettel.hu/lefedettsegi-terkep',
    Telekom: 'https://www.telekom.hu/lakossagi/szolgaltatasok/mobil/lefedettseg',
    One: 'https://www.one.hu/lefedettsegi-terkep'
  };

  // Az NMHH hivatalos Átlagos Havi Költségmutató (ÁHK) kalkulátora – forgalmazott csomagokhoz

  // ---------- Nemzetközi hívás és EU-roaming felár (a mai ÁSZF-díjak minden – régi – csomagra is)
  // Telekom 3/a (2026.11.01) 6.1 és roaming; Yettel 1/A 8.1–8.2 és 1. roaming díjzóna; One 2/A_1 tarifatáblák és nemzetközi díjzónák.
  // A 'eu' érték azt jelenti, hogy az adott szolgáltató az országot az EU-s díjzónába sorolja (EU-s percdíj, EU-s keret).
  const INTL = {
    eu: { Telekom: 37, Yettel: 93.1, One: 76 },
    // EU-roaming adat a méltányos EU-kereten felül, Ft/GB (Ft/MB × 1024)
    roamGb: { Telekom: 0.4352 * 1024, Yettel: 0.44 * 1024, One: 0.3 * 1024 },
    roamMb: { Telekom: 0.4352, Yettel: 0.44, One: 0.3 },
    dest: [
      { id: 'us', name: 'USA, Kanada', Telekom: 99, Yettel: 91, One: 160 },
      { id: 'rs', name: 'Szerbia', Telekom: 159, Yettel: 162, One: 100 },
      { id: 'ua', name: 'Ukrajna', Telekom: 81, Yettel: 142, One: 100 },
      { id: 'gb', name: 'Egyesült Királyság (mobil)', Telekom: 81, Yettel: 162, One: 'eu' },
      { id: 'ch', name: 'Svájc (mobil)', Telekom: 179, Yettel: 162, One: 'eu' },
      { id: 'tr', name: 'Törökország (mobil)', Telekom: 179, Yettel: 162, One: 'eu' }
    ],
    src: {
      Telekom: '3/a melléklet 6.1 (nemzetközi díjzónák), a Mobil 2026 tarifatáblák EU-s percdíja és a roaming túlforgalmazási díj',
      Yettel: '1/A melléklet 8.1–8.2 (nemzetközi díjzónák, EU-n belüli hívás legfeljebb 93,10 Ft/perc) és az 1. roaming díjzóna többletdíja',
      One: '2/A_1 melléklet tarifatáblái, nemzetközi díjzóna-besorolás és az 1. roaming díjzóna adatforgalmi díja'
    }
  };
  // Csomagonkénti kivételek a csomag ÁSZF-leírása alapján:
  //  euCall = U: korlátlan EU-ba; 'shared': a belföldi keretből fogy (Telekom 2025–2026); szám: ennyi EU-perc jár
  for (const p of packages) {
    if (p.cat === 'net') continue;
    const note = p.note || '';
    if (/Korlátlan hívás EU/i.test(note)) p.euCall = U;
    else if (p.op === 'Telekom' && !p.prepaid && /Mobil \S+ 202[56]/.test(p.name)) p.euCall = 'shared';
    else { const m = /(\d+) perc nemzetközi hívás EU/.exec(note); if (m) p.euCall = +m[1]; }
    if (/nyugat-balkán/i.test(note)) p.intlFree = ['rs'];
  }

  const NMHH_AHK = 'https://nmhh.hu/cikk/259508/A_lakossagi_telefondijcsomagok_szolgaltatasai_es_varhato_havi_koltsegei';

  window.TARIFA = { SOURCES, FEE_LABEL, packages, HOME, BUNDLE, COVERAGE, NMHH_AHK, INTL, U, builtAt: '2026-11-30' };
})();
