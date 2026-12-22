# HomeFrame v1.0.0

Dedikált Android fali tablet kiosk alkalmazás Home Assistant dashboardhoz (Android 8.0–15, BMAX I9 Plus és minden más Android tablet).

## Fő funkciók (v1.0.0)
- Valódi teljes képernyős (Immersive) mód helyi `http://` Home Assistant szerverhez is
- Rejtett admin menü a bal felső sarok 5× gyors megérintésével (opcionális PIN védelemmel)
- Minden funkció élőben ki-be kapcsolható közvetlenül a tableten
- Watchdog automatikus újracsatlakozás, éjszakai fényerő-ütemezés, sötét óra képernyőkímélő
- Opcionális elülső kamerás mozgásérzékelés és 20%–80% akku-védelmi HA Webhook
- Beépített, verziókövetett magyar felhasználói kézikönyv offline

## APK fordítása 2 perc alatt (Android Studio nélkül, GitHub Actions-szel)
1. Hozz létre egy új (akár privát) repót a GitHubon `HomeFrame` néven.
2. Töltsd fel a kicsomagolt projekt összes fájlját (a `.github` mappával együtt!).
3. Nyisd meg a repóban az **Actions** fület — a fordítás automatikusan elindul.
4. ~2 perc múlva kattints a sikeres futásra, és az **Artifacts** résznél töltsd le a kész `HomeFrame-v1.0.0.apk` fájlt.
5. Másold át a tabletre és telepítsd!

## Fix aláíró kulcs a későbbi zökkenőmentes frissítésekhez (opcionális)
Ha szeretnéd, hogy a későbbi `v1.0.1` / `v1.1.0` frissítések mindig adatvesztés nélkül rátelepüljenek az előzőre:
1. Generálj egyszer egy kulcsot:
   `keytool -genkey -v -keystore homeframe.keystore -alias homeframe -keyalg RSA -keysize 2048 -validity 10000`
2. Kódold Base64-be: `base64 -w 0 homeframe.keystore`
3. A GitHub repóban (*Settings → Secrets and variables → Actions*) add hozzá ezt a 4 titkot:
   - `KEYSTORE_BASE64`
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS` (pl. `homeframe`)
   - `KEY_PASSWORD`
