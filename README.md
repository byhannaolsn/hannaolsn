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
python3 -m http.server 5173
```

Öppna sedan http://localhost:5173. (Galleriet visar då startbilderna; admin kräver `npm run dev`, se nedan.)

## Galleri och admin

- `galleri.html` visar alla bilder i ett rutnät. De hämtas från `/api/galleri`.
- `admin.html` är Hannas inloggade läge (länkas inte från sajten). Där laddar hon upp och tar bort bilder.
- Uppladdade bilder förminskas i webbläsaren (max 2560 px) och görs om till **WebP** på servern, så originalfiler (JPG/PNG från kamera eller mobil) går bra.
- Startbilderna står i `data/galleri-start.json` och ligger kvar i repot. Tar Hanna bort en startbild döljs den bara från galleriet.
- Backend: `api/` (Vercel-funktioner). Bilderna lagras i **Vercel Blob**.

### Sätta upp på Vercel (en gång)

1. Vercel → projektet → **Storage** → skapa en **Blob**-store (publik åtkomst) och koppla den till projektet. Då sätts `BLOB_READ_WRITE_TOKEN` automatiskt.
2. **Settings → Environment Variables**: lägg till `ADMIN_PASSWORD` med Hannas lösenord (Production).
3. Gör en ny deploy. Hanna loggar in på `/admin.html`.

Byts lösenordet loggas alla ut.

### Testa admin lokalt

```bash
npm install
cp .env.example .env.local   # skriv in ett testlösenord
npm run dev                  # http://localhost:5180
```

Lokalt sparas uppladdningar i `.local-blob/` (ignoreras av git).

## Bilder

Se [ASSETS.md](ASSETS.md) för exakt vilka filer som behövs och var de ska ligga.
