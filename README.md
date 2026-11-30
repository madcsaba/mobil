# Mobiltarifa-összehasonlító

Böngészős eszköz a **Yettel**, a **Telekom** és a **One** lakossági, havidíjas
mobilcsomagjainak összehasonlítására. Az adatok a szolgáltatók ÁSZF-jének
díjszabási mellékleteiből származnak. A forgalmazott és a már nem értékesített
(lezárt) csomagok egyaránt szerepelnek benne.

## Használat

Nyisd meg az `index.html`-t böngészőben. Szerver és build nem kell.

- **Saját havi fogyasztás**: mobilnet (GB), percek, SMS és EU roaming net. Ebből
  számolja a lista a becsült havi költséget (havidíj + kereten felüli percek és
  SMS-ek), és jelzi, ha a csomag adatkerete nem elég.
- **Szűrők**: szolgáltató, állapot (forgalmazott vagy lezárt), típus (hang + net
  vagy csak net), szabad szöveges keresés, rendezés (becsült költség, havidíj,
  adatkeret, Ft/GB, név).
- **Összevetés**: legfeljebb 4 csomag pipálható ki. Ezekről részletes, egymás
  melletti táblázat készül, a forrásdokumentum hivatkozásával és fejezetszámával.

- **Időtáv, díjemelés, kedvezmények**: a költség számolható 1, 12 vagy 24
  hónapra. 12 hónap után az eszköz a megadott éves (inflációkövető) díjemeléssel
  számol. Új szerződésnél hozzáadja a belépési díjat (Telekom 5000 Ft; a One 10 000 Ft-os díját
  jelenleg akció elengedi). Az e-Komfort / e-pack / határozott idejű kedvezmény ki-be
  kapcsolható.
- **Mennyit spórolnék?** (`#valtas`): megadod a mostani csomagodat, és a
  kalkulátor kilistázza azokat a forgalmazott csomagokat, amelyek belefértek a
  fogyasztásodba. Megmutatja, mennyit spórolnál a választott időtávon és évente,
  és figyelmeztet, ha a mostani csomagod lezárt, mert arra nem lehet
  visszaváltani.

- **Háztartás: mobil + net + TV** (`#haztartas`): megadod a háztartás
  mobilosainak fogyasztását, az otthoni internet sebességigényét és a TV-szintet.
  Az eszköz mindhárom szolgáltatónál összeállítja a legolcsóbb megfelelő
  csomagot az új szerződésre érvényes csomagkedvezménnyel (Yettel Full: 15/20/30%,
  TV 15%; Telekom Magenta 1 és One sávos kedvezmény: új csomagokra nincs).
  Mellé tesz egy vegyes változatot, amelyben minden elem a legolcsóbb
  szolgáltatótól jön. A mostani havi számlaösszeggel összevetve megmutatja a
  megtakarítást vagy a többletköltséget.

## Build és közzététel

A `main` ágra kerülő minden módosítás után a GitHub Actions
(`.github/workflows/pages.yml`) lefuttatja a buildet, és közzéteszi az oldalt a
GitHub Pages-en. Pull requestnél csak az ellenőrzés fut.

```bash
node build/build.mjs
```

A build (Node 22, külső csomag nélkül):

- **ellenőrzi az adatokat** (`build/validate.mjs`): hiányzó vagy hibás mező,
  ismeretlen forrás, ismétlődő név, valamint néhány kézzel ellenőrzött
  regressziós ár. Hiba esetén leáll, így hibás díj nem kerül élesbe;
- **csomagonként saját aloldalt** készít (`csomag/<név>/`), saját címmel és
  megosztási előnézettel (Open Graph), a keresők számára sitemap-pel;
- **telepíthető, offline is működő alkalmazást** (PWA) készít manifesttel és
  service workerrel.

A kimenet a `dist/` mappába kerül (ez nincs verziókezelve). A GitHub Pages
beállítása: Settings → Pages → Source: **GitHub Actions**.

## Adatforrások

| Szolgáltató | Dokumentum | Hatály |
|---|---|---|
| Yettel | ÁSZF 1/A. melléklet – Számlás díjszabás (II.1–II.5. fejezet) | 2026.09.01. |
| Telekom | Lakossági ÁSZF 3/a melléklet – havidíjas mobil – értékesíthető | 2026.11.01. |
| Telekom | Lakossági ÁSZF 3/a melléklet – havidíjas mobil – lezárt | 2026.10.01. |
| One | Lakossági ÁSZF 2/A_1. melléklet – elérhető díjcsomagok | 2026.12.01. |
| One | Lakossági ÁSZF 2/A_2. melléklet – nem elérhető díjcsomagok | 2026.12.01. |

A pontos URL-ek a `data.js` fájl `SOURCES` objektumában vannak.

## Felépítés

- `index.html`, `style.css`: az oldal (világos és sötét téma, mobilnézet).
- `data.js`: a csomagadatok. A mezők leírása a fájl elején található.
  A Telekom hang díjcsomagjait (`TELEKOM_VOICE`) és a hozzájuk kötelező
  adatcsomagokat (`TELEKOM_NET`) a fájl generációnként párosítja az ÁSZF szerint
  megengedett kombinációkká.
- `app.js`: szűrés, költségbecslés, összevetés.

## Korlátok

- A havidíjak bruttó listaárak. Az alapár a kedvezmény nélküli díj (Yettel:
  e-Komfort nélkül, Telekom: e-pack nélkül, One: határozatlan idejű szerződés).
  A kedvezményes díj az összevetésben látszik.
- A szolgáltatók évente inflációkövető díjkorrekciót alkalmaznak. Új ÁSZF után a
  `data.js` frissítése szükséges.
- A szolgáltatón belüli korlátlan hívást a „Perc” oszlop nem számolja, ez a
  megjegyzésben szerepel. A Telekom „egység” keretei közösek a percekre és az
  SMS-ekre.
- A feltöltőkártyás, üzleti és flottás csomagok nincsenek benne.
- Az adatokat PDF-ből emeltük ki. Ahol a dokumentum nem egyértelmű, a mező
  értéke `null` („?”), vagy megjegyzés jelzi az eltérést. Szerződéskötés előtt
  mindig a hatályos ÁSZF-et kell ellenőrizni.
