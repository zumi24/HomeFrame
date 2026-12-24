# HomeFrame — Verziótörténet (Changelog)

Minden módosításkor növeljük a `versionName` és a `versionCode` értéket, és az offline kézikönyv is együtt frissül az alkalmazással.

## v1.3.0 (build 13) — 2026-12-24

Teljesen megújult, kétoszlopos rejtett menü 6 letisztult almenüvel és fix alsó mentés sávval

- Új, fali tabletre tervezett kétoszlopos rejtett menü 6 átlátható almenüvel: Alap & Felület, Kijelző & Kímélő, Csengő & Távvezérlés, Rendszer & Indulás, Akku & PIN, valamint Frissítés & Mentés.
- Fix felső fejléc (verziószám, tablet név, Kézikönyv gomb) és végig látható alsó mentés sáv (Kilépés, Mégse, Mentés és alkalmazás) — többé nem kell lefelé görgetni a mentéshez.
- A bal oldali kategória sáv kis állapotösszegzést is mutat (pl. Zoom %, csengő szerver port, verziószám), álló tájolásnál pedig automatikusan felső fülekké alakul.
- Beépített offline kézikönyv és verziótörténet frissítve a 6 új almenü részletes térképével (v1.3.0).

## v1.2.0 (build 12) — 2026-12-24

Tablet elnevezés többtabletes 20–80% akkuvédelemhez, képernyőkímélő óramozgatás + akku %, és 1-gombos beállítás mentés/átmásolás

- Tablet elnevezés (pl. eloszoba, nappali): az akkumulátor HA Webhook mostantól elküldi a tablet_name mezőt is, így több BMAX tablet akkuját is külön-külön védheted 20%–80% között.
- Képernyőkímélő fejlesztések (külön kapcsolhatók): finom óramozgatás (Pixel Shift) percenként a kijelző kíméléséért, és opcionális halvány akku % kijelzés a dátum alatt.
- Beállítások mentése és átmásolása (Export / Import): 1 gombnyomással megosztható vagy vágólapra másolható az összes HomeFrame beállítás, és a másik tableten ugyanígy 1 lépésben betölthető.
- Beépített offline kézikönyv (2 tabletes 20%–80% akkuvédelem HA YAML mintával) és verziótörténet frissítve v1.2.0-ra.

## v1.1.1 (build 11) — 2026-12-24

Állítható csengő kamera-visszaugrási idő (15 mp – 5 perc) közvetlenül a rejtett menüben és több tabletes csengő-támogatás

- Új „Csengő / távnyitás kamera időtartama” csúszka a rejtett menüben (15 másodperctől egészen 5 percig / 300 mp-ig): tabletenként külön állítható, mennyi ideig maradjon nyitva a kapukamera visszaugrás előtt.
- Ha a Home Assistant URL-jében nincs külön return_after megadva, a tablet automatikusan a saját rejtett menüjében beállított időt használja — így nem kell a HA-t szerkeszteni az idő módosításához.
- Két- vagy többtabletes csengő-automatizálás leírás és frissített YAML minta a beépített offline kézikönyvben.

## v1.1.0 (build 10) — 2026-12-24

Automatikus főoldalra visszaugrás, HA távvezérlő szerver (csengő kamera-felugráshoz), napi memória-frissítés és WebView nagyítás

- Automatikus visszaugrás a főoldalra (Auto-Return Home): megadott tétlenségi idő (pl. 120 mp) után gyors SPA váltással visszatér a főképernyőre, így a kamera stream sem marad nyitva.
- Beépített helyi HA → Tablet parancsfogadó szerver (port 2323, token védelemmel): Home Assistant automatizálásból felébreszthető a kijelző és csöngetéskor azonnal megnyitható a Kapu Kamera oldal (/open?path=/dashboard-bmax/kapu-kamera&return_after=45), majd magától visszaugrik.
- Napi hajnali csendes memória-frissítés (pl. 03:00-kor): tétlen állapotban naponta egyszer kitisztítja a WebView gyorsítótárát és újratölt, így 24/7 futásnál is gyors marad a tablet.
- Kijelző nagyítás (WebView Zoom csúszka, 70%–130%): élőben méretezi a teljes dashboardot YAML-módosítás nélkül, különböző méretű tabletekhez.
- Beépített offline kézikönyv (csengő kamera-felugrás HA YAML példával) és verziótörténet frissítve v1.1.0-ra.

## v1.0.8 (build 9) — 2026-12-24

OTA frissítési tesztkiadás (v1.0.7 → v1.0.8 törlés nélküli, 1-gombos GitHub frissítés ellenőrzéséhez)

- Verzióléptetés v1.0.8-ra (build 9) a tableten belüli 1-gombos GitHub frissítés és az adatmegőrzés (URL, BMAX belépés, kapcsolók) teszteléséhez.
- Beépített offline kézikönyv és verziótörténet frissítve v1.0.8-ra.

## v1.0.7 (build 8) — 2026-12-24

Beépített 1-kattintásos GitHub frissítés (OTA), zárképernyő átugrása bootkor és aláíró kulcs ellenőrző

- Beépített GitHub frissítéskereső és 1-gombos letöltő/telepítő (AppUpdater + FileProvider) közvetlenül a rejtett menüben — nincs többé szükség Google Drive-ra vagy kézi fájlmozgatásra.
- Automatikus GitHub Release közzététel a Build HomeFrame APK munkafolyamatban, így minden új build azonnal elérhető a tablet frissítéskeresőjéből.
- Zárképernyő átugrása induláskor (showWhenLocked, turnScreenOn és requestDismissKeyguard), hogy boot után ne a gyári zárolt képernyő, hanem rögtön a HomeFrame dashboard jelenjen meg.
- Aláíró kulcs diagnosztika a „Verzió és eszköz” kártyán: pontosan kiírja, hogy saját fix kulccsal (törlés nélküli frissítés) vagy ideiglenes debug kulccsal készült-e az APK.
- Beépített offline kézikönyv és verziótörténet frissítve v1.0.7-re.

## v1.0.6 (build 7) — 2026-12-24

Android 12–15 biztos automatikus indulás bootkor, Kezdőlap (Launcher) mód és gyorsabb újracsatlakozás

- SYSTEM_ALERT_WINDOW („Megjelenítés más alkalmazások felett”) és akku-kivétel támogatás: megoldja az Android 10–15 háttérindítási blokkolását újraindítás után.
- Új, élőben ki-be kapcsolható „Kezdőlap (Kiosk Launcher) mód”: 1 érintéssel alapértelmezett kezdőképernyővé tehető a HomeFrame, így a tablet boot után azonnal a dashboardra indul.
- Kímélő 3 másodperces boot-késleltetés a BootReceiverben és azonnali Wi-Fi figyelő (NetworkCallback), hogy ne terhelje a BMAX indulását és Wi-Fi csatlakozás után rögtön töltsön.
- Élő Android 12 boot-engedély állapotjelző és 1-kattintásos beállításgombok a rejtett menüben.
- Beépített offline kézikönyv és verziótörténet frissítve v1.0.6-ra.

## v1.0.5 (build 6) — 2026-12-23

1-kattintásos GitHub Actions aláíró kulcs generátor a törlés nélküli, adatmegőrző APK frissítésekhez

- Új „HomeFrame Aláíró Kulcs Generálása (egyszeri)” GitHub Actions munkafolyamat: telepítés nélkül legyártja a saját fix keystore kulcsot és a 4 bemásolható GitHub Secret értéket.
- Megerősített Base64 dekódolás és egyértelmű aláírás-visszajelzés az APK fordító munkafolyamatban (szóköz- és sortörés-biztos).
- A kulcs beállítása után minden jövőbeli kiadás sima „Frissítés” gombbal települ a tabletre (URL, BMAX bejelentkezés és kapcsolók megmaradnak).
- Beépített offline kézikönyv és verziótörténet frissítve v1.0.5-re.

## v1.0.4 (build 5) — 2026-12-22

Valósidejű WebRTC/MSE kamerakép optimalizálás, hardveres videógyorsítás és WebView verzió kijelző

- WebView videó-gyorsítás (LAYER_TYPE_HARDWARE), WebRTC/MSE médiaengedélyek (onPermissionRequest) és Chrome-kompatibilis User-Agent a 15–20 mp-es HLS késés megszüntetéséhez.
- Ultragyors O(1) Shadow DOM útvonal a HA fejléc/oldalsáv elrejtéséhez — megszűnt a háttérbeli teljes DOM-keresés, így a tablet CPU-ja 100%-ban az élőképnek marad.
- A rejtett menü „Verzió és eszköz” kártyája mostantól az Android System WebView pontos verziószámát is kiírja (régi WebView esetén frissítési javaslattal).
- Beépített offline kézikönyv és verziótörténet frissítve v1.0.4-re.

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
