# EarMemory — App Store / Google Play checklist

## Tehniline pipeline

```bash
npm install
npm run build:app    # vite build + cap sync
npm run cap:ios      # avab Xcode
npm run cap:android  # avab Android Studio
```

- **App ID:** `ee.earmemory.app`
- **Web dir:** `dist`
- **Orientatsioon:** iPhone / Android telefonid **ainult landscape** (`Info.plist`, `AndroidManifest` `sensorLandscape`). iPad: kõik orientatsioonid.
- **Heli:** Web Audio süntees (`src/audio/engine.ts` + `instruments.ts`) — offline; klaver / viiul / klarnet taseme järgi
- **Privaatsus (staatiline):** `public/privacy.html` → pärast hostimist pane URL poe listingusse

## App Store järjekord (iOS)

1. [ ] Apple Developer Program + Xcode Team (Signing & Capabilities)
2. [ ] `npm run build:app` → `npm run cap:ios`
3. [ ] Xcode: Marketing Version + Build number
4. [ ] Host `privacy.html` avaliku URL-ina → App Store Connect privacy väli + kontakt-e-post poliitikasse
5. [ ] App Store Connect listing (nimi, kirjeldus, märksõnad, ikoon)
6. [ ] Archive → Upload → **TestFlight** (füüsiline iPhone)
7. [ ] TestFlight: landscape lukk → tutorial (4 sammu) → heli → „Mängi“ → klahvid
8. [ ] IAP/Ads: kas esimeses release’is või hiljem (vt allpool)
9. [ ] Submit for Review (mitte Kids Category, kui AdMob/IAP)

### Poe tekstid (soovitus)

- **Nimi:** EarMemory
- **Lühikirjeldus:** Kuulmise Memory figuurnotatsiooniga — treeni muusikalist mälu.
- **Märksõnad:** music ear training, memory, figurenotes, muusika, kuulmine

## Enne submit’i

### Kontod

- [ ] Apple Developer Program
- [ ] Google Play Console

### Ikoonid ja splash

- [ ] iOS: App Icon 1024×1024 (+ Xcode asset catalog)
- [ ] Android: adaptive icon (foreground/background)
- [ ] Splash taust `#f4efe6` (ühtib `capacitor.config.ts`)

### Privaatsus

- [ ] Host `privacy.html` avaliku URL-ina (nt oma domeen või GitHub Pages)
- [ ] Lisa kontakt-e-post poliitikasse
- [ ] Lisa sama URL App Store Connect / Play Console privacy väljale

### Test seadmetel

- [ ] iPhone **landscape**: tutorial (landscape → kõrvaklapid → helitugevus → klaviatuur) → heli unlock → „Mängi“
- [ ] iPhone: portrait **ei** ole lubatud (süsteem lukustab landscape’i)
- [ ] iPhone silent switch / Bluetooth audio
- [ ] Android telefon: sama voog landscape’is + tagasinupp (Capacitor App)
- [ ] Taustale minek ja tagasitulek (AudioContext resume)

### Vanus / Kids

- [ ] Määra vanuseklass (hariduslik + reklaamid / IAP)
- [ ] **Ära** pane Kids Category, kui kasutad AdMob + IAP (Apple/Google laste-äppide reeglid)
- [ ] Privacy nutrition labels: reklaam SDK + ostude andmed

### Õigused

- Mikrofoni/kaamera õigusi **mitte** küsida (heli on ainult playback/süntees)

### Reklaamid + „Eemalda reklaamid · 5 €“

Kuni tasemeni **280** on kampaania **kohalik** (seadmes). Esimene submit võib olla **ilma** AdMob/IAP-ita.

Poe buildides (kui lisatud):

- [ ] AdMob (või ekvivalent) — banner menüüs + interstitial ~iga 3. taseme järel (`src/monetization/ads.ts`)
- [ ] Non-consumable IAP: `earmemory.remove_ads` · **5 €** (`src/monetization/purchases.ts`)
- [ ] App Store Connect / Play Console: toode + lokaliseeritud hind
- [ ] „Taasta ostud“ nupp (Apple nõue) — juba UI-s
- [ ] Kui ost tehtud: `earmemory.iap.adsRemoved` — reklaame ei näidata

### Live-turniirid + reiting (alates L280)

- [ ] Hosti WS server (`npm run tournament:server`) või cloud
- [ ] Hosti API (`npm run api:server`) — register/login/leaderboard
- [ ] Sea `VITE_TOURNAMENT_WS=wss://…` ja `VITE_API_URL=https://…` buildi ajal
- [ ] Ilma serverita: demo botid + lokaalne konto/edetabel
- [ ] Privacy: konto (e-post), edetabel (nimi+riik+krediit), turniirid
- [ ] Reitingu tabid: rahvus / kontinent / maailm (eluaegne krediit)

## Hiljem

- Server-side krediidi rahakott (anti-cheat)
- Sample-põhine tämber (suurem IPA/APK)
