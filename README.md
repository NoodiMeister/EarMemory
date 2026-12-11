# EarMemory

Tudengitele jagatav aadress: [https://noodimeister.github.io/EarMemory/](https://noodimeister.github.io/EarMemory/)

Sama link jääb paigale, kui mängu uuendatakse. Registreeritud mängija tase, krediit ja auhinnad jäävad selle brauseri sisse alles.

Kuulmise Memory mäng figuurnotatsiooniga — nagu pilt-Memory, aga mälu treenib **kuulmise** kaudu.

Mäng on neile, kes tahavad heaks muusika kuulajaks end treenida — olgu selleks muusikakooli õpilased, muusikaakadeemia tudengid või muidu iseseisvad muusikaharrastajad. Hea muusiku tunneb tema kuulmise järgi. Kui ta suudab rohkem kui 8 erinevat heli meelde jätta, on ta hea muusik.

Figuurnotatsioon järgib **NoodiMeister** (`noodimeister.ee`) süsteemi:

- **värv** = noot (C punane, D pruun, E hall, F sinine, G must, A kollane, B/H roheline)
- **kujund** = oktaav (MVP: C4–B4 ringid + C5 kolmnurk)

## Käivitamine (veeb)

```bash
npm install
npm run dev
```

## iOS / Android (Capacitor)

Klaver mängib kaasatud sämpleid (`public/audio/piano/`, mängijale ei kuvata). Teised pillid sünteesitakse seadmes Web Audio API-ga. Mõlemad töötavad offline, ilma serverita.

```bash
npm run build:app   # ehita dist/ + sync native projektidesse
npm run cap:ios     # Xcode
npm run cap:android # Android Studio
```

Poe checklist: [docs/STORE.md](docs/STORE.md) · Privaatsusmall: [public/privacy.html](public/privacy.html)

## Arhitektuur

```
src/
  audio/       Web Audio: klaverisämplid + teiste pillide süntees
  notation/    figuurnoodid, värvid, kujundid, sagedused
  game/        olekumasin, jada, elud/krediit, localStorage
  components/  klaviatuur, nupud, tagasiside, tutorial
  i18n/        kasutajale nähtavad tekstid (et esimesena)
  native.ts    Capacitor StatusBar / Splash / App
ios/           Xcode projekt
android/       Android Studio projekt
```

## MVP voog

1. **Tutorial** — landscape, kõrvaklapid, helitugevus, klaviatuuri test.
2. **Vaba mäng** — proovi iga figuuri heli.
3. **Tase 1–24** — iga 3 taseme järel avaneb üks klahv juurde; „Mängi“ esitab alati ühe võrra vähem noote kui avatud klahve (2→1 … 8→7).
4. Tasemetel **10–12** (5 klahvi / 4 nooti) võib jadas üks noot esineda kaks korda.
5. **Elud** (max 5): eksimus −1; terve jada õige → +1 elu.
6. **Krediit**: iga õigesti vastatud heli +1 (salvestatakse).
7. **Lineaarne raskus 1–1000**
   - **1–279:** kohalik mäng seadmes; poes võivad olla reklaamid; **5 €** IAP eemaldab reklaamid.
   - **280+:** neljahääled / jazz / variatsioonid + **online live-turniirid** (valikuline krediidi-auhinnafond).
   - **L1–24:** klahvid/noodid 2→1 … 8→7, L22–24 kõik klahvid / 8 nooti; kuni **3×** „Kuula uuesti“ tasuta, 4. kord −1 elu.
   - **L25+ fraasid (takti):** → 8…16 · 280–650 → 16…24 · 651–1000 → 24…**32**. Ettemängimine ilma klahviviipeta.
   - **Rütm:** 1–12 poolnoodid · 13–24 veerand · 25–50 üksikud 1/8 · 51–69 1/4+1/8 · 70 4/16 · 71–93 1/8+2/16 · 94+ tihedamad 16ndikud.
   - **Tempo:** L1 **60 BPM** → L24 **80 BPM** → L59+ **100 BPM** (esialgne lagi).
   - **Oktaavid:** L1–24 → **1** (C4–C5) · L25–58 → **2** (C3–C5) · L59+ → **3** (C3–C6, lagi).
   - **Stiilid (faas 1):** L1–24 **folk** · L25–99 **kordamööda** classical/folk · L100+ **ainult classical**.
   - **500+:** atonaalsus · **700+:** sügav atonaalsus · **850+:** meister / täisraskus · tipp **1000**.
   - Enne **67**: kolmkõlade õpe; enne **280**: septakordide õpe.

```bash
npm run tournament:server          # WS live-turniirid
npm run api:server                 # auth + reiting (rahvus/kontinent/maailm)
VITE_TOURNAMENT_WS=ws://localhost:8787 VITE_API_URL=http://localhost:8788 npm run dev
```

Alates L280: konto (e-post+parool+riik) → krediidi-reiting + live-turniirid.
