package hu.homeframe.kiosk

/**
 * Automatikusan verziókövetett beépített magyar felhasználói kézikönyv.
 * Minden verzióléptetéskor a BuildConfig.VERSION_NAME / VERSION_CODE értékkel együtt frissül.
 */
object AppManual {
    data class ReleaseNote(
        val version: String,
        val buildCode: Int,
        val date: String,
        val summary: String,
        val changes: List<String>
    )

    data class ManualItem(
        val title: String,
        val detail: String
    )

    data class ManualSection(
        val title: String,
        val intro: String,
        val items: List<ManualItem>
    )

    val releaseNotes: List<ReleaseNote> = listOf(
        ReleaseNote(
            version = "v1.3.0",
            buildCode = 13,
            date = "2026-12-24",
            summary = "Teljesen megújult, kétoszlopos rejtett menü 6 letisztult almenüvel és fix alsó mentés sávval",
            changes = listOf(
                "Új, fali tabletre tervezett kétoszlopos rejtett menü 6 átlátható almenüvel: Alap & Felület, Kijelző & Kímélő, Csengő & Távvezérlés, Rendszer & Indulás, Akku & PIN, valamint Frissítés & Mentés.",
                "Fix felső fejléc (verziószám, tablet név, Kézikönyv gomb) és végig látható alsó mentés sáv (Kilépés, Mégse, Mentés és alkalmazás) — többé nem kell lefelé görgetni a mentéshez.",
                "A bal oldali kategória sáv kis állapotösszegzést is mutat (pl. Zoom %, csengő szerver port, verziószám), álló tájolásnál pedig automatikusan felső fülekké alakul.",
                "Beépített offline kézikönyv és verziótörténet frissítve a 6 új almenü részletes térképével (v1.3.0)."
            )
        ),
        ReleaseNote(
            version = "v1.2.0",
            buildCode = 12,
            date = "2026-12-24",
            summary = "Tablet elnevezés többtabletes 20–80% akkuvédelemhez, képernyőkímélő óramozgatás + akku %, és 1-gombos beállítás mentés/átmásolás",
            changes = listOf(
                "Tablet elnevezés (pl. eloszoba, nappali): az akkumulátor HA Webhook mostantól elküldi a tablet_name mezőt is, így több BMAX tablet akkuját is külön-külön védheted 20%–80% között.",
                "Képernyőkímélő fejlesztések (külön kapcsolhatók): finom óramozgatás (Pixel Shift) percenként a kijelző kíméléséért, és opcionális halvány akku % kijelzés a dátum alatt.",
                "Beállítások mentése és átmásolása (Export / Import): 1 gombnyomással megosztható vagy vágólapra másolható az összes HomeFrame beállítás, és a másik tableten ugyanígy 1 lépésben betölthető.",
                "Beépített offline kézikönyv (2 tabletes 20%–80% akkuvédelem HA YAML mintával) és verziótörténet frissítve v1.2.0-ra."
            )
        ),
        ReleaseNote(
            version = "v1.1.1",
            buildCode = 11,
            date = "2026-12-24",
            summary = "Állítható csengő kamera-visszaugrási idő (15 mp – 5 perc) közvetlenül a rejtett menüben és több tabletes csengő-támogatás",
            changes = listOf(
                "Új „Csengő / távnyitás kamera időtartama” csúszka a rejtett menüben (15 másodperctől egészen 5 percig / 300 mp-ig): tabletenként külön állítható, mennyi ideig maradjon nyitva a kapukamera visszaugrás előtt.",
                "Ha a Home Assistant URL-jében nincs külön return_after megadva, a tablet automatikusan a saját rejtett menüjében beállított időt használja — így nem kell a HA-t szerkeszteni az idő módosításához.",
                "Két- vagy többtabletes csengő-automatizálás leírás és frissített YAML minta a beépített offline kézikönyvben."
            )
        ),
        ReleaseNote(
            version = "v1.1.0",
            buildCode = 10,
            date = "2026-12-24",
            summary = "Automatikus főoldalra visszaugrás, HA távvezérlő szerver (csengő kamera-felugráshoz), napi memória-frissítés és WebView nagyítás",
            changes = listOf(
                "Automatikus visszaugrás a főoldalra (Auto-Return Home): megadott tétlenségi idő (pl. 120 mp) után gyors SPA váltással visszatér a főképernyőre, így a kamera stream sem marad nyitva.",
                "Beépített helyi HA → Tablet parancsfogadó szerver (port 2323, token védelemmel): Home Assistant automatizálásból felébreszthető a kijelző és csöngetéskor azonnal megnyitható a Kapu Kamera oldal (/open?path=/dashboard-bmax/kapu-kamera&return_after=45), majd magától visszaugrik.",
                "Napi hajnali csendes memória-frissítés (pl. 03:00-kor): tétlen állapotban naponta egyszer kitisztítja a WebView gyorsítótárát és újratölt, így 24/7 futásnál is gyors marad a tablet.",
                "Kijelző nagyítás (WebView Zoom csúszka, 70%–130%): élőben méretezi a teljes dashboardot YAML-módosítás nélkül, különböző méretű tabletekhez.",
                "Beépített offline kézikönyv (csengő kamera-felugrás HA YAML példával) és verziótörténet frissítve v1.1.0-ra."
            )
        ),
        ReleaseNote(
            version = "v1.0.8",
            buildCode = 9,
            date = "2026-12-24",
            summary = "OTA frissítési tesztkiadás (v1.0.7 → v1.0.8 törlés nélküli, 1-gombos GitHub frissítés ellenőrzéséhez)",
            changes = listOf(
                "Verzióléptetés v1.0.8-ra (build 9) a tableten belüli 1-gombos GitHub frissítés és az adatmegőrzés (URL, BMAX belépés, kapcsolók) teszteléséhez.",
                "Beépített offline kézikönyv és verziótörténet frissítve v1.0.8-ra."
            )
        ),
        ReleaseNote(
            version = "v1.0.7",
            buildCode = 8,
            date = "2026-12-24",
            summary = "Beépített 1-kattintásos GitHub frissítés (OTA), zárképernyő átugrása bootkor és aláíró kulcs ellenőrző",
            changes = listOf(
                "Beépített GitHub frissítéskereső és 1-gombos letöltő/telepítő (AppUpdater + FileProvider) közvetlenül a rejtett menüben — nincs többé szükség Google Drive-ra vagy kézi fájlmozgatásra.",
                "Automatikus GitHub Release közzététel a Build HomeFrame APK munkafolyamatban, így minden új build azonnal elérhető a tablet frissítéskeresőjéből.",
                "Zárképernyő átugrása induláskor (showWhenLocked, turnScreenOn és requestDismissKeyguard), hogy boot után ne a gyári zárolt képernyő, hanem rögtön a HomeFrame dashboard jelenjen meg.",
                "Aláíró kulcs diagnosztika a „Verzió és eszköz” kártyán: pontosan kiírja, hogy saját fix kulccsal (törlés nélküli frissítés) vagy ideiglenes debug kulccsal készült-e az APK.",
                "Beépített offline kézikönyv és verziótörténet frissítve v1.0.7-re."
            )
        ),
        ReleaseNote(
            version = "v1.0.6",
            buildCode = 7,
            date = "2026-12-24",
            summary = "Android 12–15 biztos automatikus indulás bootkor, Kezdőlap (Launcher) mód és gyorsabb újracsatlakozás",
            changes = listOf(
                "SYSTEM_ALERT_WINDOW („Megjelenítés más alkalmazások felett”) és akku-kivétel támogatás: megoldja az Android 10–15 háttérindítási blokkolását újraindítás után.",
                "Új, élőben ki-be kapcsolható „Kezdőlap (Kiosk Launcher) mód”: 1 érintéssel alapértelmezett kezdőképernyővé tehető a HomeFrame, így a tablet boot után azonnal a dashboardra indul.",
                "Kímélő 3 másodperces boot-késleltetés a BootReceiverben és azonnali Wi-Fi figyelő (NetworkCallback), hogy ne terhelje a BMAX indulását és Wi-Fi csatlakozás után rögtön töltsön.",
                "Élő Android 12 boot-engedély állapotjelző és 1-kattintásos beállításgombok a rejtett menüben.",
                "Beépített offline kézikönyv és verziótörténet frissítve v1.0.6-ra."
            )
        ),
        ReleaseNote(
            version = "v1.0.5",
            buildCode = 6,
            date = "2026-12-23",
            summary = "1-kattintásos GitHub Actions aláíró kulcs generátor a törlés nélküli, adatmegőrző APK frissítésekhez",
            changes = listOf(
                "Új „HomeFrame Aláíró Kulcs Generálása (egyszeri)” GitHub Actions munkafolyamat: telepítés nélkül legyártja a saját fix keystore kulcsot és a 4 bemásolható GitHub Secret értéket.",
                "Megerősített Base64 dekódolás és egyértelmű aláírás-visszajelzés az APK fordító munkafolyamatban (szóköz- és sortörés-biztos).",
                "A kulcs beállítása után minden jövőbeli kiadás sima „Frissítés” gombbal települ a tabletre (URL, BMAX bejelentkezés és kapcsolók megmaradnak).",
                "Beépített offline kézikönyv és verziótörténet frissítve v1.0.5-re."
            )
        ),
        ReleaseNote(
            version = "v1.0.4",
            buildCode = 5,
            date = "2026-12-22",
            summary = "Valósidejű WebRTC/MSE kamerakép optimalizálás, hardveres videógyorsítás és WebView verzió kijelző",
            changes = listOf(
                "WebView videó-gyorsítás (LAYER_TYPE_HARDWARE), WebRTC/MSE médiaengedélyek (onPermissionRequest) és Chrome-kompatibilis User-Agent a 15–20 mp-es HLS késés megszüntetéséhez.",
                "Ultragyors O(1) Shadow DOM útvonal a HA fejléc/oldalsáv elrejtéséhez — megszűnt a háttérbeli teljes DOM-keresés, így a tablet CPU-ja 100%-ban az élőképnek marad.",
                "A rejtett menü „Verzió és eszköz” kártyája mostantól az Android System WebView pontos verziószámát is kiírja (régi WebView esetén frissítési javaslattal).",
                "Beépített offline kézikönyv és verziótörténet frissítve v1.0.4-re."
            )
        ),
        ReleaseNote(
            version = "v1.0.3",
            buildCode = 4,
            date = "2026-12-22",
            summary = "Jól látható verziójelző és eszközinformációs kártya a rejtett menüben",
            changes = listOf(
                "Kiemelt, könnyen leolvasható verziójelző sáv (verziószám + build szám) a rejtett menü tetején.",
                "Új „Verzió és eszköz” blokk a rejtett menü alján: HomeFrame verzió, kiadás dátuma, tablet típusa, Android verzió és akkumulátor állapot.",
                "Beépített offline kézikönyv és verziótörténet frissítve v1.0.3-re."
            )
        ),
        ReleaseNote(
            version = "v1.0.2",
            buildCode = 3,
            date = "2026-12-22",
            summary = "Mély Shadow DOM javítás a Home Assistant felső fejlécéhez és két külön elrejtő kapcsoló",
            changes = listOf(
                "A HA fejléc és oldalsáv elrejtése két külön kapcsolóra bontva: „HA felső fejléc elrejtése” és „HA bal oldalsáv elrejtése”.",
                "Új, mély Shadow DOM-ot (hui-root, ha-drawer) folyamatosan figyelő injektáló motor, amely az újabb Home Assistant verziók felső sávját és annak üres helyfoglalását (--header-height: 0px) is biztosan eltünteti.",
                "Kikapcsoláskor élőben, újratöltés nélkül visszaállítja a fejlécet és az oldalsávot.",
                "Beépített offline kézikönyv és verziótörténet frissítve v1.0.2-re."
            )
        ),
        ReleaseNote(
            version = "v1.0.1",
            buildCode = 2,
            date = "2026-12-22",
            summary = "GitHub Actions APK fordító munkafolyamat javítása",
            changes = listOf(
                "GitHub Actions workflow javítása: az opcionális aláíró kulcs (KEYSTORE_BASE64) ellenőrzése step-szintű if helyett biztonságos env változóval történik.",
                "Beépített offline kézikönyv és verziótörténet frissítve v1.0.1-re."
            )
        ),
        ReleaseNote(
            version = "v1.0.0",
            buildCode = 1,
            date = "2026-12-22",
            summary = "Első kiadás fali Android tabletekhez (BMAX I9 Plus és minden Android 8–15 eszköz)",
            changes = listOf(
                "Valódi teljes képernyős (Immersive Sticky) mód helyi HTTP Home Assistant címekhez is.",
                "Rejtett admin menü a bal felső sarok 5× gyors megérintésével és opcionális 4 számjegyű PIN védelemmel.",
                "Minden fő funkció élőben ki-be kapcsolható közvetlenül a tableten (újrafordítás nélkül).",
                "Watchdog öngyógyítás: Wi-Fi vagy Home Assistant újraindulás után automatikusan újratölti a dashboardot.",
                "Nappali és éjszakai fényerő-ütemezés, sötét óra képernyőkímélő és opcionális elülső kamerás mozgásérzékelés.",
                "Akkumulátor-jelentés Home Assistant Webhookra a 20%–80%-os okoskonnektoros töltésvédelemhez.",
                "Beépített, offline olvasható magyar felhasználói kézikönyv és verziótörténet a rejtett menüben.",
                "Vektoros „Fali Keret & Okosház” Android Adaptive Icon (Material You támogatással)."
            )
        )
    )

    val sections: List<ManualSection> = listOf(
        ManualSection(
            title = "Alapkezelés és a 6 almenü térképe",
            intro = "A HomeFrame v1.3.0-tól a rejtett menü 6 tiszta almenüre van bontva, alul pedig végig fixen látszik a Mentés és alkalmazás gomb.",
            items = listOf(
                ManualItem("Rejtett menü megnyitása", "Érintsd meg gyorsan 5 alkalommal a kijelző bal felső sarkát (2,5 másodpercen belül). Ha engedélyezted a PIN-kódot, a rendszer bekéri a 4 számjegyet. A bal oldali sávon egyetlen koppintással válthatsz az almenük között."),
                ManualItem("Mit hol találsz a 6 almenüben?", "1) Alap & Felület: Tablet neve, HA URL, Újratöltés/Cache, HA fejléc/oldalsáv, Zoom, Automatikus főoldalra visszaugrás.  2) Kijelző & Kímélő: Éjszakai fényerő, Képernyőkímélő óra (óramozgatás, akku %), Mozgásérzékelés.  3) Csengő & Távvezérlés: Tablet IP, Helyi szerver, Kamera időtartam (15 mp – 5 perc), Port, Token.  4) Rendszer & Indulás: Immersive, Ébrentartás, Boot/Kezdőlap, Android 12 engedélyek, Watchdog, Hajnali frissítés.  5) Akku & PIN: 20–80% Webhook és PIN-kód.  6) Frissítés & Mentés: GitHub OTA, Export/Import és Eszközinfó."),
                ManualItem("1-gombos GitHub frissítés és adatmegőrzés", "A „Frissítés & Mentés” almenüben add meg egyszer a GitHub repódat (pl. felhasznalo/homeframe), és onnantól a „Frissítés keresése most” gombbal a tablet közvetlenül letölti és telepíti az új kiadást. Ha a zöld „✓ Saját fix kulcs” felirat látszik, minden beállításod és bejelentkezésed megmarad."),
                ManualItem("Azonnali újratöltés és cache törlés", "Ha a Home Assistantban módosítottad a kártyákat és régi verzió látszik, az „Alap & Felület” almenüben a „Cache törlése” gomb frissen lehúzza a felületet.")
            )
        ),
        ManualSection(
            title = "Kapcsolók részletes magyarázata",
            intro = "A rejtett menü minden kapcsolója azonnal életbe lép mentéskor — bármikor ki-be kapcsolhatók.",
            items = listOf(
                ManualItem("Teljes képernyős (Immersive) mód", "Teljesen elrejti az Android felső állapotsávját és az alsó navigációs gombokat. Sima http:// helyi IP-címmel is működik, ellentétben a Chrome-mal."),
                ManualItem("Kijelző folyamatos ébrentartása", "Megakadályozza, hogy a tablet lezárjon vagy alvó módba lépjen, így a dashboard mindig egy érintésre készen áll."),
                ManualItem("Automatikus indulás bootkor", "Áramszünet vagy tablet-újraindítás után 3 másodperc kímélő késleltetéssel elindítja a HomeFrame-et, és átugorja a gyári csúsztatós zárképernyőt. Android 10–15-ön (pl. BMAX Android 12) ehhez a rejtett menüben engedélyezd a „Más appok felett” jogosultságot, vagy kapcsold be a „Kezdőlap (Kiosk Launcher) módot”."),
                ManualItem("Kezdőlap (Kiosk Launcher) mód", "A legbiztosabb módszer fali tabletre: bekapcsolva a HomeFrame választható alapértelmezett kezdőképernyőként, így a tablet bekapcsolás után azonnal a Home Assistant dashboardra indul, minden Android 12 háttérkorlátozás nélkül. Kikapcsolva azonnal visszaadja az eredeti tablet kezdőlapot."),
                ManualItem("Automatikus frissítés keresése (GitHub OTA)", "Induláskor ellenőrzi a megadott GitHub repó legfrissebb Release kiadását, és ha új verzió van, értesít. A rejtett menüből bármikor egy gombnyomással letölthető és telepíthető az új APK."),
                ManualItem("Automatikus visszaugrás a főoldalra (Auto-Return Home)", "Ha megnyitottál egy aloldalt (pl. Kapu Kamera, Locsoló vagy Receptek) és a megadott másodpercig nem érsz a kijelzőhöz, a HomeFrame villámgyorsan visszaugrik az alapértelmezett főoldalra, így a kamera stream sem marad feleslegesen nyitva."),
                ManualItem("HA → Tablet távvezérlés (csengő kamera-felugrás)", "Bekapcsolva egy apró helyi parancsfogadó szervert indít a tableten (alapértelmezetten a 2323-as porton, token védelemmel). A Home Assistant egyetlen rest_command hívással felébreszti a képernyőt és átvált a Kapu Kamera nézetre (/open?path=/dashboard-bmax/kapu-kamera), majd a rejtett menüben beállított idő (15 mp – 5 perc) letelte után magától visszaugrik. Több tablet is vezérelhető egyszerre, eltérő IP-címekkel és akár eltérő időzítéssel."),
                ManualItem("Napi hajnali csendes memória-frissítés", "A megadott órában (pl. 03:00-kor), amikor senki nem használja a tabletet, naponta egyszer kitisztítja a WebView gyorsítótárát és újratölti a dashboardot. Így 24/7 futásnál hónapokon át gyors marad a BMAX."),
                ManualItem("Kijelző nagyítás (WebView Zoom, 70%–130%)", "Élőben nagyítja vagy kicsinyíti a teljes Home Assistant felületet YAML-módosítás nélkül. Különböző felbontású tableteken egyetlen csúszkával beállítható az ideális méret."),
                ManualItem("Watchdog (öngyógyítás)", "Figyeli a betöltési és hálózati hibákat, és újraindítás után a Wi-Fi felcsatlakozásakor azonnal betölti a dashboardot. Ha a Home Assistant újraindul, a megadott másodperc után csendben újratölt."),
                ManualItem("HA felső fejléc elrejtése", "Mély Shadow DOM elrejtéssel eltünteti a Home Assistant felső sávját és a helyét is kinullázza (HACS kiosk-mode nélkül). Kikapcsoláskor azonnal visszaáll."),
                ManualItem("HA bal oldalsáv elrejtése", "Elrejti a Home Assistant bal oldali menüsávját és a menügombot, így a teljes kijelzőt csak a fali kártyáid töltik ki. Átjelentkezéshez bármikor visszakapcsolható."),
                ManualItem("Éjszakai fényerő-ütemezés", "Percenként ellenőrzi az órát, és a megadott éjszakai idősávban (pl. 22:00–07:00) automatikusan lehúzza a kijelző fényerejét, reggel pedig visszaemeli."),
                ManualItem("Képernyőkímélő óra mód, óramozgatás és akku %", "Tétlenség után egy sötét, szemet kímélő digitális óra nézetre vált. Külön kapcsolható a percenkénti finom óramozgatás (Pixel Shift a kijelző kíméléséért) és a halvány akkumulátor % kijelzés az óra alatt."),
                ManualItem("Elülső kamerás mozgásérzékelés", "Alacsony felbontású, takarékos képelemzéssel érzékeli, ha a tablet elé lépsz, és felébreszti a képernyőkímélőt. Első bekapcsoláskor kameraengedélyt kér."),
                ManualItem("Tablet elnevezés és többtabletes akkumulátor-jelentés (HA Webhook)", "Add meg a tablet nevét (pl. eloszoba, nappali) a rejtett menüben: a Webhook JSON-ben elküldi a tablet_name, battery és charging értékeket, így több fali tablet töltőjét is külön vezérelheted 20%–80% között."),
                ManualItem("Beállítások mentése és átmásolása tabletek között (Export / Import)", "A rejtett menü „Mentés / megosztás” gombjával vágólapra másolhatod vagy Quick Share / Bluetooth / e-mail segítségével átküldheted az összes beállításodat a másik tabletre, ahol a „Betöltés” gombbal egy lépésben visszaállítható.")
            )
        ),
        ManualSection(
            title = "Telepítés és gyors hibaelhárítás",
            intro = "Hasznos tippek Android 12-es (BMAX I9 Plus) és más Android 8–15 fali tabletek beállításához.",
            items = listOf(
                ManualItem("Gyári zárképernyő eltüntetése újraindításkor", "A v1.0.7+ automatikusan a zárképernyő fölé lép és feloldja a sima csúsztatós zárat. A legtisztább fali működéshez a BMAX Beállítások → Biztonság → Képernyőzár menüben válaszd a „Nincs” opciót."),
                ManualItem("Miért kért még egyszer törlést a frissítés?", "Ha a régi verzió még ideiglenes debug kulccsal készült, a saját fix kulcs beállítása után az ELSŐ váltásnál egyszer még törölni kell a régit. Ellenőrizd a rejtett menü „Verzió és eszköz” kártyáján: ha a „✓ Saját fix kulcs” zöld felirat látszik, a következő verzió már törlés nélkül frissül!"),
                ManualItem("Automatikus indulás Android 12-n (BMAX I9 Plus)", "A rejtett menüben koppints a „Kezdőlap választás” gombra és válaszd a HomeFrame-et, vagy engedélyezd a „Más appok engedély” és „Akku: Korlátlan” gombokat."),
                ManualItem("Valósidejű kamerakép késés elkerülése", "A HomeFrame v1.0.4+ hardveres WebView gyorsítást és Chrome-kompatibilis WebRTC beállításokat használ. Ha régi WebView verziót látsz, frissítsd a Play Áruházból az „Android System WebView” appot.")
            )
        )
    )

    val batteryAutomationYaml: String = "# Home Assistant — Többtabletes 20%–80% akkuvédelem (HomeFrame v1.2.0+)\n# Mindkét tableten állítsd be a \"Tablet neve\" mezőt (pl. eloszoba és nappali) és ugyanazt a Webhook URL-t!\nalias: \"Fali tabletek akkumulátor védelem (20%–80%)\"\ndescription: \"Külön vezérli az előszobai és nappali BMAX tablet okoskonnektorát a tablet_name alapján\"\ntriggers:\n  - trigger: webhook\n    webhook_id: homeframe_battery\n    allowed_methods:\n      - POST\n    local_only: true\nactions:\n  - choose:\n      # 1. tablet: eloszoba\n      - conditions:\n          - condition: template\n            value_template: \"{{ trigger.json.tablet_name == 'eloszoba' and (trigger.json.battery | int) <= 20 }}\"\n        sequence:\n          - action: switch.turn_on\n            target:\n              entity_id: switch.bmax_eloszoba_tolto\n      - conditions:\n          - condition: template\n            value_template: \"{{ trigger.json.tablet_name == 'eloszoba' and (trigger.json.battery | int) >= 80 }}\"\n        sequence:\n          - action: switch.turn_off\n            target:\n              entity_id: switch.bmax_eloszoba_tolto\n      # 2. tablet: nappali\n      - conditions:\n          - condition: template\n            value_template: \"{{ trigger.json.tablet_name == 'nappali' and (trigger.json.battery | int) <= 20 }}\"\n        sequence:\n          - action: switch.turn_on\n            target:\n              entity_id: switch.bmax_nappali_tolto\n      - conditions:\n          - condition: template\n            value_template: \"{{ trigger.json.tablet_name == 'nappali' and (trigger.json.battery | int) >= 80 }}\"\n        sequence:\n          - action: switch.turn_off\n            target:\n              entity_id: switch.bmax_nappali_tolto\nmode: queued"

    val doorbellAutomationYaml: String = "# 1) Home Assistant configuration.yaml (1 vagy 2 tablethez — írd át az IP-címeket!):\n# A visszaugrási időt (15 mp – 5 perc) közvetlenül az egyes tabletek rejtett menüjében állíthatod!\nrest_command:\n  bmax_kapu_kamera_1:\n    url: \"http://192.168.50.120:2323/open?path=/dashboard-bmax/kapu-kamera&token=homeframe123\"\n    method: GET\n  bmax_kapu_kamera_2:\n    url: \"http://192.168.50.121:2323/open?path=/dashboard-bmax/kapu-kamera&token=homeframe123\"\n    method: GET\n\n# 2) Automatizálás csengőre (mindkét BMAX tabletet felébreszti és megnyitja a kamerát):\nalias: \"Csengő -> BMAX tabletek ébresztése és kapu kamera\"\ntriggers:\n  - trigger: state\n    entity_id: binary_sensor.csengo # cseréld a saját csengő szenzorodra\n    to: \"on\"\nactions:\n  - action: rest_command.bmax_kapu_kamera_1\n  - action: rest_command.bmax_kapu_kamera_2\nmode: restart"
}
