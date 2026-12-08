# by.hannaolsn

Hemsida för by.hannaolsn, foto- och videograf i Skåne. Ren HTML/CSS/JS, inget byggsteg.

## Struktur

```
index.html            Landningssida
css/style.css         All stil – färger, typsnitt och storlekar som variabler överst
js/main.js            Hero-bildbyte (HERO_SLIDES), platshållare, mobilmeny
assets/img/           Riktiga bilder (se ASSETS.md)
assets/placeholders/  Tillfälliga ersättare för stjärna och zebratextur
```

## Kör lokalt

```bash
node --watch dev-server.mjs 5173
```

Öppna sedan http://localhost:5173. Sajten använder rena adresser (`/tjanster`, inte `/tjanster.html`):
länkarna i HTML:en skrivs utan `.html`, och `vercel.json` (`cleanUrls`) gör samma sak på Vercel.
En vanlig filserver (t.ex. `python3 -m http.server`) klarar inte det, så använd `dev-server.mjs`.

## Admin-panelen

`admin.html` är Hannas inloggade läge (länkas inte från sajten). Flikar:

| Flik | Vad hon gör där |
|---|---|
| **Bokningar** | Ser alla förfrågningar från formulären, markerar dem som hanterade, svarar via mejl, tar bort. |
| **Galleri** | Laddar upp och tar bort bilder i `galleri.html`. |
| **Bilder & filmer** | Byter bilder och filmer på sajtens sidor (111 bildplatser + 4 filmer). |
| **Priser** | Ändrar alla priser. De byts överallt på sajten inom ca en minut. |
| **Mejl** | Vart aviseringar går + redigerar bekräftelsemejlet kunden får (ett per formulär). |
| **Inställningar** | Byter lösenord. |

Backend: `api/` (Vercel-funktioner). Allt sparas i **Vercel Blob**. Bokningar, lösenord och
inställningar sparas **krypterat** (storen är publik).

### Priser
- Alla priser och startvärden: `data/priser-start.json`.
- I HTML:en är varje pris märkt `data-pris="id"` och `js/priser.js` byter siffran om Hanna ändrat den.
  Nytt prisställe på sajten = samma märkning + ladda `js/priser.js` på sidan.
- Meta-beskrivningar har `data-pris-mall="… {id} …"`.

### Bilder & filmer på sidorna
- Varje utbytbar bild/film är märkt `data-media="id"` i HTML:en. Listan med startvärden: `data/media-platser.json`.
- **Lägger du till nya bilder på en sida:** kör `node verktyg/media-platser.mjs`. Nya bilder får ett id,
  befintliga behåller sitt (byten Hanna gjort är kopplade till id:t). Dekor (stjärnor, stickers, nålar,
  urklippta avatarer) och startsidans hero hoppas över med flit.
- `js/innehall.js` byter ut det Hanna ändrat (samma skript som priserna, via `/api/innehall`).
  Originalet laddas först och byts när den nya bilden är klar.
- Bilder görs om till WebP på servern. Filmer laddas upp direkt från webbläsaren till Vercel Blob
  (de är för stora för en vanlig funktion) – via `@vercel/blob/client` från esm.sh.
- Film kan också vara en **YouTube-/Vimeo-länk**. Då försvinner den ljudlösa autoloopen: besökaren ser en
  stillbild med play-knapp och filmen startar vid klick. Admin visar en varning om detta.
- Uppladdade filer som inte används längre (ersatta/återställda) tas bort automatiskt.

### Bokningar och mejl
- Formulären (`js/boka.js`) skickar till `/api/boka`. Förfrågan sparas, Hanna får en avisering
  (svarar hon på den går svaret till kunden) och kunden får bekräftelsemejlet.
- Mejl skickas via **Resend**. Utan `RESEND_API_KEY` sparas bokningarna ändå, men inga mejl går iväg.

### Sätta upp på Vercel (en gång)

1. Vercel → projektet → **Storage** → skapa en **Blob**-store (publik åtkomst) och koppla den till projektet. Då sätts `BLOB_READ_WRITE_TOKEN` automatiskt.
2. **Settings → Environment Variables** (Production):
   - `ADMIN_PASSWORD` = `hej123` (startlösenord – Hanna byter själv under Inställningar)
   - `RESEND_API_KEY` och `MAIL_FROM`, se nedan
3. Gör en ny deploy. Logga in på `/admin.html`.

**Glömt lösenordet?** Ta bort filen `admin/losenord.enc` i Blob-storen (Vercel → Storage → Blob → Browser). Då gäller `ADMIN_PASSWORD` igen.

**Byt inte** `BLOB_READ_WRITE_TOKEN` i onödan – krypteringsnyckeln härleds ur den, så gamla bokningar blir oläsbara. (Vill man frikoppla: sätt `DATA_SECRET` till en lång slumpsträng *innan* första bokningen.)

### Koppla mejl (Resend)

1. Skapa konto på [resend.com](https://resend.com) (gratis upp till 3 000 mejl/mån, 100/dag).
2. **Domains → Add domain** → `hannaolsn.se`. Resend visar några DNS-poster (SPF/DKIM, TXT och MX på en underdomän).
   Lägg in dem hos den som har domänens DNS (t.ex. One.com/Loopia/Vercel) och tryck **Verify**. Befintlig mejl till info@ påverkas inte.
3. **API Keys → Create** (behörighet *Sending access*). Kopiera nyckeln.
4. I Vercel: `RESEND_API_KEY` = nyckeln, `MAIL_FROM` = `by.hannaolsn <info@hannaolsn.se>`. Deploya om.
5. I admin → **Mejl** → *Skicka testmejl till mig*.

### Testa admin lokalt

```bash
npm install
cp .env.example .env.local
npm run dev                  # http://localhost:5180 – lösenord hej123
```

Lokalt sparas allt i `.local-blob/` (ignoreras av git) och mejl skrivs ut i terminalen.

## Bilder

Se [ASSETS.md](ASSETS.md) för exakt vilka filer som behövs och var de ska ligga.
