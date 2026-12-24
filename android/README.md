# HomeFrame v1.2.0

Dedikált Android fali tablet kiosk alkalmazás Home Assistant dashboardhoz (Android 8.0–15, BMAX I9 Plus és minden más Android tablet).

## Fő funkciók (v1.2.0)
- Valódi teljes képernyős (Immersive) mód helyi `http://` Home Assistant szerverhez is
- Android 12–15 biztos automatikus indulás bootkor (Más appok felett engedély + opcionális Kezdőlap/Launcher mód + azonnali Wi-Fi figyelő)
- Rejtett admin menü a bal felső sarok 5× gyors megérintésével (opcionális PIN védelemmel és kiemelt verziójelzővel)
- Külön kapcsolható HA felső fejléc és bal oldalsáv elrejtés
- Hardveres videó-gyorsítás és Chrome-kompatibilis WebRTC kamerakép
- HA → Tablet helyi távvezérlő szerver (csengőre felébred, megnyitja a kamerát, állítható 15 mp–5 perc visszaugrási idővel)
- Automatikus visszaugrás a főoldalra tétlenség után, napi hajnali csendes memória-frissítés, kijelző Zoom (70%–130%)
- Watchdog automatikus újracsatlakozás, éjszakai fényerő-ütemezés, sötét óra képernyőkímélő (óramozgatással és akku %-kal)
- Tablet elnevezés többtabletes 20%–80% akkuvédelemhez, 1-gombos beállítás mentés/átmásolás és GitHub OTA frissítés
- Beépített, verziókövetett magyar felhasználói kézikönyv offline

## Törlés nélküli APK frissítések (egyszeri 1-kattintásos kulcsgenerálás)
1. A GitHubon nyisd meg az **Actions** fület → bal oldalon kattints a **HomeFrame Aláíró Kulcs Generálása (egyszeri)** elemre → **Run workflow**.
2. 30 másodperc múlva töltsd le a `homeframe-signing-secrets` Artifact fájlt, és nyisd meg belőle a `GITHUB_SECRETS.txt` fájlt.
3. A GitHub repóban (*Settings → Secrets and variables → Actions → New repository secret*) add hozzá a 4 értéket:
   - `KEY_ALIAS`
   - `KEYSTORE_PASSWORD`
   - `KEY_PASSWORD`
   - `KEYSTORE_BASE64`
4. Töröld a `homeframe-signing-secrets` Artifactot a biztonság kedvéért, majd futtasd a **Build HomeFrame APK** munkafolyamatot!
