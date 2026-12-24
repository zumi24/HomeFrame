export interface AppMeta {
  name: string;
  applicationId: string;
  versionName: string;
  versionCode: number;
  releaseDate: string;
  minSdk: number;
  targetSdk: number;
  minAndroidLabel: string;
  targetAndroidLabel: string;
}

export const APP_META: AppMeta = {
  name: 'HomeFrame',
  applicationId: 'hu.homeframe.kiosk',
  versionName: '1.3.0',
  versionCode: 13,
  releaseDate: '2026-12-24',
  minSdk: 26,
  targetSdk: 34,
  minAndroidLabel: 'Android 8.0+',
  targetAndroidLabel: 'Android 14 / 15 kompatibilis',
};

export interface HomeFrameConfig {
  tabletName: string;
  haUrl: string;
  immersiveMode: boolean;
  keepScreenOn: boolean;
  autoStartOnBoot: boolean;
  kioskLauncherMode: boolean;
  watchdogEnabled: boolean;
  watchdogTimeoutSec: number;
  hideHaHeader: boolean;
  hideHaSidebar: boolean;
  webZoomPercent: number;
  autoReturnHomeEnabled: boolean;
  autoReturnHomeSeconds: number;
  dailyRefreshEnabled: boolean;
  dailyRefreshHour: number;
  remoteApiEnabled: boolean;
  remoteApiPort: number;
  remoteApiToken: string;
  remoteReturnHomeSeconds: number;
  nightDimEnabled: boolean;
  nightStartHour: number;
  nightEndHour: number;
  dayBrightness: number;
  nightBrightness: number;
  screensaverEnabled: boolean;
  screensaverMinutes: number;
  screensaverPixelShiftEnabled: boolean;
  screensaverShowBatteryEnabled: boolean;
  motionWakeEnabled: boolean;
  motionSensitivity: number;
  batteryWebhookEnabled: boolean;
  batteryWebhookUrl: string;
  batteryIntervalMin: number;
  pinEnabled: boolean;
  pinCode: string;
  githubRepo: string;
  autoUpdateCheckEnabled: boolean;
}

export const DEFAULT_CONFIG: HomeFrameConfig = {
  tabletName: 'eloszoba',
  haUrl: 'http://192.168.1.50:8123',
  immersiveMode: true,
  keepScreenOn: true,
  autoStartOnBoot: true,
  kioskLauncherMode: false,
  watchdogEnabled: true,
  watchdogTimeoutSec: 15,
  hideHaHeader: false,
  hideHaSidebar: false,
  webZoomPercent: 100,
  autoReturnHomeEnabled: false,
  autoReturnHomeSeconds: 120,
  dailyRefreshEnabled: true,
  dailyRefreshHour: 3,
  remoteApiEnabled: false,
  remoteApiPort: 2323,
  remoteApiToken: 'homeframe123',
  remoteReturnHomeSeconds: 120,
  nightDimEnabled: true,
  nightStartHour: 22,
  nightEndHour: 7,
  dayBrightness: 85,
  nightBrightness: 8,
  screensaverEnabled: true,
  screensaverMinutes: 10,
  screensaverPixelShiftEnabled: true,
  screensaverShowBatteryEnabled: true,
  motionWakeEnabled: false,
  motionSensitivity: 55,
  batteryWebhookEnabled: false,
  batteryWebhookUrl: 'http://192.168.1.50:8123/api/webhook/homeframe_battery',
  batteryIntervalMin: 10,
  pinEnabled: false,
  pinCode: '1234',
  githubRepo: '',
  autoUpdateCheckEnabled: true,
};

export interface ChangelogEntry {
  versionName: string;
  versionCode: number;
  date: string;
  summary: string;
  changes: string[];
}

export const CHANGELOG_RELEASES: ChangelogEntry[] = [
  {
    versionName: '1.3.0',
    versionCode: 13,
    date: '2026-12-24',
    summary: 'Teljesen megújult, kétoszlopos rejtett menü 6 letisztult almenüvel és fix alsó mentés sávval',
    changes: [
      'Új, fali tabletre tervezett kétoszlopos rejtett menü 6 átlátható almenüvel: Alap & Felület, Kijelző & Kímélő, Csengő & Távvezérlés, Rendszer & Indulás, Akku & PIN, valamint Frissítés & Mentés.',
      'Fix felső fejléc (verziószám, tablet név, Kézikönyv gomb) és végig látható alsó mentés sáv (Kilépés, Mégse, Mentés és alkalmazás) — többé nem kell lefelé görgetni a mentéshez.',
      'A bal oldali kategória sáv kis állapotösszegzést is mutat (pl. Zoom %, csengő szerver port, verziószám), álló tájolásnál pedig automatikusan felső fülekké alakul.',
      'Beépített offline kézikönyv és verziótörténet frissítve a 6 új almenü részletes térképével (v1.3.0).',
    ],
  },
  {
    versionName: '1.2.0',
    versionCode: 12,
    date: '2026-12-24',
    summary: 'Tablet elnevezés többtabletes 20–80% akkuvédelemhez, képernyőkímélő óramozgatás + akku %, és 1-gombos beállítás mentés/átmásolás',
    changes: [
      'Tablet elnevezés (pl. eloszoba, nappali): az akkumulátor HA Webhook mostantól elküldi a tablet_name mezőt is, így több BMAX tablet akkuját is külön-külön védheted 20%–80% között.',
      'Képernyőkímélő fejlesztések (külön kapcsolhatók): finom óramozgatás (Pixel Shift) percenként a kijelző kíméléséért, és opcionális halvány akku % kijelzés a dátum alatt.',
      'Beállítások mentése és átmásolása (Export / Import): 1 gombnyomással megosztható vagy vágólapra másolható az összes HomeFrame beállítás, és a másik tableten ugyanígy 1 lépésben betölthető.',
      'Beépített offline kézikönyv (2 tabletes 20%–80% akkuvédelem HA YAML mintával) és verziótörténet frissítve v1.2.0-ra.',
    ],
  },
  {
    versionName: '1.1.1',
    versionCode: 11,
    date: '2026-12-24',
    summary: 'Állítható csengő kamera-visszaugrási idő (15 mp – 5 perc) közvetlenül a rejtett menüben és több tabletes csengő-támogatás',
    changes: [
      'Új „Csengő / távnyitás kamera időtartama” csúszka a rejtett menüben (15 másodperctől egészen 5 percig / 300 mp-ig): tabletenként külön állítható, mennyi ideig maradjon nyitva a kapukamera visszaugrás előtt.',
      'Ha a Home Assistant URL-jében nincs külön return_after megadva, a tablet automatikusan a saját rejtett menüjében beállított időt használja — így nem kell a HA-t szerkeszteni az idő módosításához.',
      'Két- vagy többtabletes csengő-automatizálás leírás és frissített YAML minta a beépített offline kézikönyvben.',
    ],
  },
  {
    versionName: '1.1.0',
    versionCode: 10,
    date: '2026-12-24',
    summary: 'Automatikus főoldalra visszaugrás, HA távvezérlő szerver (csengő kamera-felugráshoz), napi memória-frissítés és WebView nagyítás',
    changes: [
      'Automatikus visszaugrás a főoldalra (Auto-Return Home): megadott tétlenségi idő (pl. 120 mp) után gyors SPA váltással visszatér a főképernyőre, így a kamera stream sem marad nyitva.',
      'Beépített helyi HA → Tablet parancsfogadó szerver (port 2323, token védelemmel): Home Assistant automatizálásból felébreszthető a kijelző és csöngetéskor azonnal megnyitható a Kapu Kamera oldal (/open?path=/dashboard-bmax/kapu-kamera&return_after=45), majd magától visszaugrik.',
      'Napi hajnali csendes memória-frissítés (pl. 03:00-kor): tétlen állapotban naponta egyszer kitisztítja a WebView gyorsítótárát és újratölt, így 24/7 futásnál is gyors marad a tablet.',
      'Kijelző nagyítás (WebView Zoom csúszka, 70%–130%): élőben méretezi a teljes dashboardot YAML-módosítás nélkül, különböző méretű tabletekhez.',
      'Beépített offline kézikönyv (csengő kamera-felugrás HA YAML példával) és verziótörténet frissítve v1.1.0-ra.',
    ],
  },
  {
    versionName: '1.0.8',
    versionCode: 9,
    date: '2026-12-24',
    summary: 'OTA frissítési tesztkiadás (v1.0.7 → v1.0.8 törlés nélküli, 1-gombos GitHub frissítés ellenőrzéséhez)',
    changes: [
      'Verzióléptetés v1.0.8-ra (build 9) a tableten belüli 1-gombos GitHub frissítés és az adatmegőrzés (URL, BMAX belépés, kapcsolók) teszteléséhez.',
      'Beépített offline kézikönyv és verziótörténet frissítve v1.0.8-ra.',
    ],
  },
  {
    versionName: '1.0.7',
    versionCode: 8,
    date: '2026-12-24',
    summary: 'Beépített 1-kattintásos GitHub frissítés (OTA), zárképernyő átugrása bootkor és aláíró kulcs ellenőrző',
    changes: [
      'Beépített GitHub frissítéskereső és 1-gombos letöltő/telepítő (AppUpdater + FileProvider) közvetlenül a rejtett menüben — nincs többé szükség Google Drive-ra vagy kézi fájlmozgatásra.',
      'Automatikus GitHub Release közzététel a Build HomeFrame APK munkafolyamatban, így minden új build azonnal elérhető a tablet frissítéskeresőjéből.',
      'Zárképernyő átugrása induláskor (showWhenLocked, turnScreenOn és requestDismissKeyguard), hogy boot után ne a gyári zárolt képernyő, hanem rögtön a HomeFrame dashboard jelenjen meg.',
      'Aláíró kulcs diagnosztika a „Verzió és eszköz” kártyán: pontosan kiírja, hogy saját fix kulccsal (törlés nélküli frissítés) vagy ideiglenes debug kulccsal készült-e az APK.',
      'Beépített offline kézikönyv és verziótörténet frissítve v1.0.7-re.',
    ],
  },
  {
    versionName: '1.0.6',
    versionCode: 7,
    date: '2026-12-24',
    summary: 'Android 12–15 biztos automatikus indulás bootkor, Kezdőlap (Launcher) mód és gyorsabb újracsatlakozás',
    changes: [
      'SYSTEM_ALERT_WINDOW („Megjelenítés más alkalmazások felett”) és akku-kivétel támogatás: megoldja az Android 10–15 háttérindítási blokkolását újraindítás után.',
      'Új, élőben ki-be kapcsolható „Kezdőlap (Kiosk Launcher) mód”: 1 érintéssel alapértelmezett kezdőképernyővé tehető a HomeFrame, így a tablet boot után azonnal a dashboardra indul.',
      'Kímélő 3 másodperces boot-késleltetés a BootReceiverben és azonnali Wi-Fi figyelő (NetworkCallback), hogy ne terhelje a BMAX indulását és Wi-Fi csatlakozás után rögtön töltsön.',
      'Élő Android 12 boot-engedély állapotjelző és 1-kattintásos beállításgombok a rejtett menüben.',
      'Beépített offline kézikönyv és verziótörténet frissítve v1.0.6-ra.',
    ],
  },
  {
    versionName: '1.0.5',
    versionCode: 6,
    date: '2026-12-23',
    summary: '1-kattintásos GitHub Actions aláíró kulcs generátor a törlés nélküli, adatmegőrző APK frissítésekhez',
    changes: [
      'Új „HomeFrame Aláíró Kulcs Generálása (egyszeri)” GitHub Actions munkafolyamat: telepítés nélkül legyártja a saját fix keystore kulcsot és a 4 bemásolható GitHub Secret értéket.',
      'Megerősített Base64 dekódolás és egyértelmű aláírás-visszajelzés az APK fordító munkafolyamatban (szóköz- és sortörés-biztos).',
      'A kulcs beállítása után minden jövőbeli kiadás sima „Frissítés” gombbal települ a tabletre (URL, BMAX bejelentkezés és kapcsolók megmaradnak).',
      'Beépített offline kézikönyv és verziótörténet frissítve v1.0.5-re.',
    ],
  },
  {
    versionName: '1.0.4',
    versionCode: 5,
    date: '2026-12-22',
    summary: 'Valósidejű WebRTC/MSE kamerakép optimalizálás, hardveres videógyorsítás és WebView verzió kijelző',
    changes: [
      'WebView videó-gyorsítás (LAYER_TYPE_HARDWARE), WebRTC/MSE médiaengedélyek (onPermissionRequest) és Chrome-kompatibilis User-Agent a 15–20 mp-es HLS késés megszüntetéséhez.',
      'Ultragyors O(1) Shadow DOM útvonal a HA fejléc/oldalsáv elrejtéséhez — megszűnt a háttérbeli teljes DOM-keresés, így a tablet CPU-ja 100%-ban az élőképnek marad.',
      'A rejtett menü „Verzió és eszköz” kártyája mostantól az Android System WebView pontos verziószámát is kiírja (régi WebView esetén frissítési javaslattal).',
      'Beépített offline kézikönyv és verziótörténet frissítve v1.0.4-re.',
    ],
  },
  {
    versionName: '1.0.3',
    versionCode: 4,
    date: '2026-12-22',
    summary: 'Jól látható verziójelző és eszközinformációs kártya a rejtett menüben',
    changes: [
      'Kiemelt, könnyen leolvasható verziójelző sáv (verziószám + build szám) a rejtett menü tetején.',
      'Új „Verzió és eszköz” blokk a rejtett menü alján: HomeFrame verzió, kiadás dátuma, tablet típusa, Android verzió és akkumulátor állapot.',
      'Beépített offline kézikönyv és verziótörténet frissítve v1.0.3-re.',
    ],
  },
  {
    versionName: '1.0.2',
    versionCode: 3,
    date: '2026-12-22',
    summary: 'Mély Shadow DOM javítás a Home Assistant felső fejlécéhez és két külön elrejtő kapcsoló',
    changes: [
      'A HA fejléc és oldalsáv elrejtése két külön kapcsolóra bontva: „HA felső fejléc elrejtése” és „HA bal oldalsáv elrejtése”.',
      'Új, mély Shadow DOM-ot (hui-root, ha-drawer) folyamatosan figyelő injektáló motor, amely az újabb Home Assistant verziók felső sávját és annak üres helyfoglalását (--header-height: 0px) is biztosan eltünteti.',
      'Kikapcsoláskor élőben, újratöltés nélkül visszaállítja a fejlécet és az oldalsávot.',
      'Beépített offline kézikönyv és verziótörténet frissítve v1.0.2-re.',
    ],
  },
  {
    versionName: '1.0.1',
    versionCode: 2,
    date: '2026-12-22',
    summary: 'GitHub Actions APK fordító munkafolyamat javítása',
    changes: [
      'GitHub Actions workflow javítása: az opcionális aláíró kulcs (KEYSTORE_BASE64) ellenőrzése step-szintű if helyett biztonságos env változóval történik.',
      'Beépített offline kézikönyv és verziótörténet frissítve v1.0.1-re.',
    ],
  },
  {
    versionName: '1.0.0',
    versionCode: 1,
    date: '2026-12-22',
    summary: 'Első kiadás fali Android tabletekhez (BMAX I9 Plus és minden Android 8–15 eszköz)',
    changes: [
      'Valódi teljes képernyős (Immersive Sticky) mód helyi HTTP Home Assistant címekhez is.',
      'Rejtett admin menü a bal felső sarok 5× gyors megérintésével és opcionális 4 számjegyű PIN védelemmel.',
      'Minden fő funkció élőben ki-be kapcsolható közvetlenül a tableten (újrafordítás nélkül).',
      'Watchdog öngyógyítás: Wi-Fi vagy Home Assistant újraindulás után automatikusan újratölti a dashboardot.',
      'Nappali és éjszakai fényerő-ütemezés, sötét óra képernyőkímélő és opcionális elülső kamerás mozgásérzékelés.',
      'Akkumulátor-jelentés Home Assistant Webhookra a 20%–80%-os okoskonnektoros töltésvédelemhez.',
      'Beépített, offline olvasható magyar felhasználói kézikönyv és verziótörténet a rejtett menüben.',
      'Vektoros „Fali Keret & Okosház” Android Adaptive Icon (Material You támogatással).',
    ],
  },
];

export interface ManualItem {
  title: string;
  detail: string;
}

export interface ManualSection {
  id: string;
  title: string;
  intro: string;
  items: ManualItem[];
}

export const MANUAL_SECTIONS: ManualSection[] = [
  {
    id: 'basics',
    title: 'Alapkezelés és a 6 almenü térképe',
    intro:
      'A HomeFrame v1.3.0-tól a rejtett menü 6 tiszta almenüre van bontva, alul pedig végig fixen látszik a Mentés és alkalmazás gomb.',
    items: [
      {
        title: 'Rejtett menü megnyitása',
        detail:
          'Érintsd meg gyorsan 5 alkalommal a kijelző bal felső sarkát (2,5 másodpercen belül). Ha engedélyezted a PIN-kódot, a rendszer bekéri a 4 számjegyet. A bal oldali sávon egyetlen koppintással válthatsz az almenük között.',
      },
      {
        title: 'Mit hol találsz a 6 almenüben?',
        detail:
          '1) Alap & Felület: Tablet neve, HA URL, Újratöltés/Cache, HA fejléc/oldalsáv, Zoom, Automatikus főoldalra visszaugrás.  2) Kijelző & Kímélő: Éjszakai fényerő, Képernyőkímélő óra (óramozgatás, akku %), Mozgásérzékelés.  3) Csengő & Távvezérlés: Tablet IP, Helyi szerver, Kamera időtartam (15 mp – 5 perc), Port, Token.  4) Rendszer & Indulás: Immersive, Ébrentartás, Boot/Kezdőlap, Android 12 engedélyek, Watchdog, Hajnali frissítés.  5) Akku & PIN: 20–80% Webhook és PIN-kód.  6) Frissítés & Mentés: GitHub OTA, Export/Import és Eszközinfó.',
      },
      {
        title: '1-gombos GitHub frissítés és adatmegőrzés',
        detail:
          'A „Frissítés & Mentés” almenüben add meg egyszer a GitHub repódat (pl. felhasznalo/homeframe), és onnantól a „Frissítés keresése most” gombbal a tablet közvetlenül letölti és telepíti az új kiadást. Ha a zöld „✓ Saját fix kulcs” felirat látszik, minden beállításod és bejelentkezésed megmarad.',
      },
      {
        title: 'Azonnali újratöltés és cache törlés',
        detail:
          'Ha a Home Assistantban módosítottad a kártyákat és régi verzió látszik, az „Alap & Felület” almenüben a „Cache törlése” gomb frissen lehúzza a felületet.',
      },
    ],
  },
  {
    id: 'toggles',
    title: 'Kapcsolók részletes magyarázata',
    intro:
      'A rejtett menü minden kapcsolója azonnal életbe lép mentéskor — bármikor ki-be kapcsolhatók.',
    items: [
      {
        title: 'Teljes képernyős (Immersive) mód',
        detail:
          'Teljesen elrejti az Android felső állapotsávját és az alsó navigációs gombokat. Sima http:// helyi IP-címmel is működik, ellentétben a Chrome-mal.',
      },
      {
        title: 'Kijelző folyamatos ébrentartása',
        detail:
          'Megakadályozza, hogy a tablet lezárjon vagy alvó módba lépjen, így a dashboard mindig egy érintésre készen áll.',
      },
      {
        title: 'Automatikus indulás bootkor',
        detail:
          'Áramszünet vagy tablet-újraindítás után 3 másodperc kímélő késleltetéssel elindítja a HomeFrame-et, és átugorja a gyári csúsztatós zárképernyőt. Android 10–15-ön (pl. BMAX Android 12) ehhez a rejtett menüben engedélyezd a „Más appok felett” jogosultságot, vagy kapcsold be a „Kezdőlap (Kiosk Launcher) módot”.',
      },
      {
        title: 'Kezdőlap (Kiosk Launcher) mód',
        detail:
          'A legbiztosabb módszer fali tabletre: bekapcsolva a HomeFrame választható alapértelmezett kezdőképernyőként, így a tablet bekapcsolás után azonnal a Home Assistant dashboardra indul, minden Android 12 háttérkorlátozás nélkül. Kikapcsolva azonnal visszaadja az eredeti tablet kezdőlapot.',
      },
      {
        title: 'Automatikus frissítés keresése (GitHub OTA)',
        detail:
          'Induláskor ellenőrzi a megadott GitHub repó legfrissebb Release kiadását, és ha új verzió van, értesít. A rejtett menüből bármikor egy gombnyomással letölthető és telepíthető az új APK.',
      },
      {
        title: 'Automatikus visszaugrás a főoldalra (Auto-Return Home)',
        detail:
          'Ha megnyitottál egy aloldalt (pl. Kapu Kamera, Locsoló vagy Receptek) és a megadott másodpercig nem érsz a kijelzőhöz, a HomeFrame villámgyorsan visszaugrik az alapértelmezett főoldalra, így a kamera stream sem marad feleslegesen nyitva.',
      },
      {
        title: 'HA → Tablet távvezérlés (csengő kamera-felugrás)',
        detail:
          'Bekapcsolva egy apró helyi parancsfogadó szervert indít a tableten (alapértelmezetten a 2323-as porton, token védelemmel). A Home Assistant egyetlen rest_command hívással felébreszti a képernyőt és átvált a Kapu Kamera nézetre (/open?path=/dashboard-bmax/kapu-kamera), majd a rejtett menüben beállított idő (15 mp – 5 perc) letelte után magától visszaugrik. Több tablet is vezérelhető egyszerre, eltérő IP-címekkel és akár eltérő időzítéssel.',
      },
      {
        title: 'Napi hajnali csendes memória-frissítés',
        detail:
          'A megadott órában (pl. 03:00-kor), amikor senki nem használja a tabletet, naponta egyszer kitisztítja a WebView gyorsítótárát és újratölti a dashboardot. Így 24/7 futásnál hónapokon át gyors marad a BMAX.',
      },
      {
        title: 'Kijelző nagyítás (WebView Zoom, 70%–130%)',
        detail:
          'Élőben nagyítja vagy kicsinyíti a teljes Home Assistant felületet YAML-módosítás nélkül. Különböző felbontású tableteken egyetlen csúszkával beállítható az ideális méret.',
      },
      {
        title: 'Watchdog (öngyógyítás)',
        detail:
          'Figyeli a betöltési és hálózati hibákat, és újraindítás után a Wi-Fi felcsatlakozásakor azonnal betölti a dashboardot. Ha a Home Assistant újraindul, a megadott másodperc után csendben újratölt.',
      },
      {
        title: 'HA felső fejléc elrejtése',
        detail:
          'Mély Shadow DOM elrejtéssel eltünteti a Home Assistant felső sávját és a helyét is kinullázza (HACS kiosk-mode nélkül). Kikapcsoláskor azonnal visszaáll.',
      },
      {
        title: 'HA bal oldalsáv elrejtése',
        detail:
          'Elrejti a Home Assistant bal oldali menüsávját és a menügombot, így a teljes kijelzőt csak a fali kártyáid töltik ki. Átjelentkezéshez bármikor visszakapcsolható.',
      },
      {
        title: 'Éjszakai fényerő-ütemezés',
        detail:
          'Percenként ellenőrzi az órát, és a megadott éjszakai idősávban (pl. 22:00–07:00) automatikusan lehúzza a kijelző fényerejét, reggel pedig visszaemeli.',
      },
      {
        title: 'Képernyőkímélő óra mód, óramozgatás és akku %',
        detail:
          'Tétlenség után egy sötét, szemet kímélő digitális óra nézetre vált. Külön kapcsolható a percenkénti finom óramozgatás (Pixel Shift a kijelző kíméléséért) és a halvány akkumulátor % kijelzés az óra alatt.',
      },
      {
        title: 'Elülső kamerás mozgásérzékelés',
        detail:
          'Alacsony felbontású, takarékos képelemzéssel érzékeli, ha a tablet elé lépsz, és felébreszti a képernyőkímélőt. Első bekapcsoláskor kameraengedélyt kér.',
      },
      {
        title: 'Tablet elnevezés és többtabletes akkumulátor-jelentés (HA Webhook)',
        detail:
          'Add meg a tablet nevét (pl. eloszoba, nappali) a rejtett menüben: a Webhook JSON-ben elküldi a tablet_name, battery és charging értékeket, így több fali tablet töltőjét is külön vezérelheted 20%–80% között.',
      },
      {
        title: 'Beállítások mentése és átmásolása tabletek között (Export / Import)',
        detail:
          'A rejtett menü „Mentés / megosztás” gombjával vágólapra másolhatod vagy Quick Share / Bluetooth / e-mail segítségével átküldheted az összes beállításodat a másik tabletre, ahol a „Betöltés” gombbal egy lépésben visszaállítható.',
      },
    ],
  },
  {
    id: 'troubleshooting',
    title: 'Telepítés és gyors hibaelhárítás',
    intro:
      'Hasznos tippek Android 12-es (BMAX I9 Plus) és más Android 8–15 fali tabletek beállításához.',
    items: [
      {
        title: 'Gyári zárképernyő eltüntetése újraindításkor',
        detail:
          'A v1.0.7+ automatikusan a zárképernyő fölé lép és feloldja a sima csúsztatós zárat. A legtisztább fali működéshez a BMAX Beállítások → Biztonság → Képernyőzár menüben válaszd a „Nincs” opciót.',
      },
      {
        title: 'Miért kért még egyszer törlést a frissítés?',
        detail:
          'Ha a régi verzió még ideiglenes debug kulccsal készült, a saját fix kulcs beállítása után az ELSŐ váltásnál egyszer még törölni kell a régit. Ellenőrizd a rejtett menü „Verzió és eszköz” kártyáján: ha a „✓ Saját fix kulcs” zöld felirat látszik, a következő verzió már törlés nélkül frissül!',
      },
      {
        title: 'Automatikus indulás Android 12-n (BMAX I9 Plus)',
        detail:
          'A rejtett menüben koppints a „Kezdőlap választás” gombra és válaszd a HomeFrame-et, vagy engedélyezd a „Más appok engedély” és „Akku: Korlátlan” gombokat.',
      },
      {
        title: 'Valósidejű kamerakép késés elkerülése',
        detail:
          'A HomeFrame v1.0.4+ hardveres WebView gyorsítást és Chrome-kompatibilis WebRTC beállításokat használ. Ha régi WebView verziót látsz, frissítsd a Play Áruházból az „Android System WebView” appot.',
      },
    ],
  },
];

export const HA_BATTERY_YAML = `# Home Assistant — Többtabletes 20%–80% akkuvédelem (HomeFrame v1.2.0+)
# Mindkét tableten állítsd be a "Tablet neve" mezőt (pl. eloszoba és nappali) és ugyanazt a Webhook URL-t!
alias: "Fali tabletek akkumulátor védelem (20%–80%)"
description: "Külön vezérli az előszobai és nappali BMAX tablet okoskonnektorát a tablet_name alapján"
triggers:
  - trigger: webhook
    webhook_id: homeframe_battery
    allowed_methods:
      - POST
    local_only: true
actions:
  - choose:
      # 1. tablet: eloszoba
      - conditions:
          - condition: template
            value_template: "{{ trigger.json.tablet_name == 'eloszoba' and (trigger.json.battery | int) <= 20 }}"
        sequence:
          - action: switch.turn_on
            target:
              entity_id: switch.bmax_eloszoba_tolto
      - conditions:
          - condition: template
            value_template: "{{ trigger.json.tablet_name == 'eloszoba' and (trigger.json.battery | int) >= 80 }}"
        sequence:
          - action: switch.turn_off
            target:
              entity_id: switch.bmax_eloszoba_tolto
      # 2. tablet: nappali
      - conditions:
          - condition: template
            value_template: "{{ trigger.json.tablet_name == 'nappali' and (trigger.json.battery | int) <= 20 }}"
        sequence:
          - action: switch.turn_on
            target:
              entity_id: switch.bmax_nappali_tolto
      - conditions:
          - condition: template
            value_template: "{{ trigger.json.tablet_name == 'nappali' and (trigger.json.battery | int) >= 80 }}"
        sequence:
          - action: switch.turn_off
            target:
              entity_id: switch.bmax_nappali_tolto
mode: queued`;

export const HA_DOORBELL_YAML = `# 1) Home Assistant configuration.yaml (1 vagy 2 tablethez — írd át az IP-címeket!):
# A visszaugrási időt (15 mp – 5 perc) közvetlenül az egyes tabletek rejtett menüjében állíthatod!
rest_command:
  bmax_kapu_kamera_1:
    url: "http://192.168.50.120:2323/open?path=/dashboard-bmax/kapu-kamera&token=homeframe123"
    method: GET
  bmax_kapu_kamera_2:
    url: "http://192.168.50.121:2323/open?path=/dashboard-bmax/kapu-kamera&token=homeframe123"
    method: GET

# 2) Automatizálás csengőre (mindkét BMAX tabletet felébreszti és megnyitja a kamerát):
alias: "Csengő -> BMAX tabletek ébresztése és kapu kamera"
triggers:
  - trigger: state
    entity_id: binary_sensor.csengo # cseréld a saját csengő szenzorodra
    to: "on"
actions:
  - action: rest_command.bmax_kapu_kamera_1
  - action: rest_command.bmax_kapu_kamera_2
mode: restart`;
