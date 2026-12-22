# HomeFrame — Verziótörténet (Changelog)

Minden módosításkor növeljük a `versionName` és a `versionCode` értéket, és az offline kézikönyv is együtt frissül az alkalmazással.

## v1.0.3 (build 4) — 2026-12-22

Jól látható verziójelző és eszközinformációs kártya a rejtett menüben

- Kiemelt, könnyen leolvasható verziójelző sáv (verziószám + build szám) a rejtett menü tetején.
- Új „Verzió és eszköz” blokk a rejtett menü alján: HomeFrame verzió, kiadás dátuma, tablet típusa, Android verzió és akkumulátor állapot.
- Beépített offline kézikönyv és verziótörténet frissítve v1.0.3-re.

## v1.0.2 (build 3) — 2026-12-22

Mély Shadow DOM javítás a Home Assistant felső fejlécéhez és két külön elrejtő kapcsoló

- A HA fejléc és oldalsáv elrejtése két külön kapcsolóra bontva: „HA felső fejléc elrejtése” és „HA bal oldalsáv elrejtése”.
- Új, mély Shadow DOM-ot (hui-root, ha-drawer) folyamatosan figyelő injektáló motor, amely az újabb Home Assistant verziók felső sávját és annak üres helyfoglalását (--header-height: 0px) is biztosan eltünteti.
- Kikapcsoláskor élőben, újratöltés nélkül visszaállítja a fejlécet és az oldalsávot.
- Beépített offline kézikönyv és verziótörténet frissítve v1.0.2-re.

## v1.0.1 (build 2) — 2026-12-22

GitHub Actions APK fordító munkafolyamat javítása

- GitHub Actions workflow javítása: az opcionális aláíró kulcs (KEYSTORE_BASE64) ellenőrzése step-szintű if helyett biztonságos env változóval történik.
- Beépített offline kézikönyv és verziótörténet frissítve v1.0.1-re.

## v1.0.0 (build 1) — 2026-12-22

Első kiadás fali Android tabletekhez (BMAX I9 Plus és minden Android 8–15 eszköz)

- Valódi teljes képernyős (Immersive Sticky) mód helyi HTTP Home Assistant címekhez is.
- Rejtett admin menü a bal felső sarok 5× gyors megérintésével és opcionális 4 számjegyű PIN védelemmel.
- Minden fő funkció élőben ki-be kapcsolható közvetlenül a tableten (újrafordítás nélkül).
- Watchdog öngyógyítás: Wi-Fi vagy Home Assistant újraindulás után automatikusan újratölti a dashboardot.
- Nappali és éjszakai fényerő-ütemezés, sötét óra képernyőkímélő és opcionális elülső kamerás mozgásérzékelés.
- Akkumulátor-jelentés Home Assistant Webhookra a 20%–80%-os okoskonnektoros töltésvédelemhez.
- Beépített, offline olvasható magyar felhasználói kézikönyv és verziótörténet a rejtett menüben.
- Vektoros „Fali Keret & Okosház” Android Adaptive Icon (Material You támogatással).
