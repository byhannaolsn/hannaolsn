# Filer som behövs – landningssidan

Lägg filerna i exakt dessa mappar med exakt dessa namn. Så fort en fil finns på plats ersätter
den platshållaren automatiskt. Ingen kod behöver ändras. Saknade filer listas i webbläsarens
konsol (`[by.hannaolsn] Saknade bildfiler`).

Skicka gärna bilderna i full kvalitet. Jag komprimerar och konverterar dem (WebP) innan sidan går live.

---

## 1. Varumärke — `assets/img/brand/`

| Fil | Vad | Format / storlek |
|---|---|---|
| ✅ `logo.png` | HO-loggan i vitt, transparent bakgrund | Klar (från Canva, sida 3). 548×240 px. En SVG skulle bli ännu skarpare om den finns |
| ✅ `stjarna.png` | Massiv femuddig kromstjärna, används till alla stjärnor på startsidan | Klar (från Canva, sida 4) |
| ✅ `stjarna-*.png` | Övriga kromstjärnor (4-, 5- och 6-uddiga), sparade för kommande sidor | Klara (från Canva, sida 4) |
| ✅ `zebra.jpg` | Zebratextur som fyller namnet "by.hannaolsn" | Klar (från Canva, sida 49). 2400×1000 px |

## 2. Hero-bilder — `assets/img/hero/`

Varje bild i headern består av **tre filer** med samma nummer (01, 02, …). Det är 14 bilder.
Miniatyrraden upprepar sig själv så att den alltid går kant till kant, även på extra breda skärmar.
Fler eller färre bilder går bra, säg bara till.

| Fil | Vad | Format / storlek |
|---|---|---|
| `NN-bakgrund.jpg` | Hela fotot, som det ska se ut | JPG, **liggande 3:2, minst 2400×1600 px** |
| `NN-person.png` | **Samma foto, samma storlek och beskärning**, men med allt utom personen/personerna borttaget | PNG med transparent bakgrund, **exakt samma pixelmått som bakgrunden** |
| `NN-miniatyr.jpg` | Liten version till bildraden | JPG, **stående 3:4, 480×640 px** |

**Viktigt för person-filen:** den läggs exakt ovanpå bakgrunden. Det är så namnet och
stjärnorna hamnar *bakom* personen. Exportera därför båda från samma original, utan att
beskära eller ändra storlek på bara den ena. I Canva fungerar *Bakgrundsborttagaren*: duplicera
designen, ta bort bakgrunden och exportera som PNG med transparent bakgrund.

Tänk på kompositionen: namnet ligger ungefär **30–55 % ner** i bilden och sträcker sig över nästan
hela bredden. Personen behöver alltså överlappa det området för att effekten ska synas.
På mobil beskärs bilden till stående format. För varje bild kan man ställa in vilken punkt som ska
hållas i bild (`focus` i `js/main.js`).

Checklista (bild 12 visas när sidan laddas). Alla 14 klara, exporterade från Canva sida 7–48 den 26 nov 2026. Motiven nedan är min tolkning och används som alt-text, rätta gärna:

| Nr | Motiv | bakgrund | person | miniatyr |
|---|---|:-:|:-:|:-:|
| 01 | Dansare i vitt framför gyllene draperi | ✅ | ✅ | ✅ |
| 02 | Brudpar håller varandras händer, kväll | ✅ | ✅ | ✅ |
| 03 | Man i kamelfärgad kappa, skarpt ljus | ✅ | ✅ | ✅ |
| 04 | Två dansare med armarna uppsträckta | ✅ | ✅ | ✅ |
| 05 | Man som håller tal | ✅ | ✅ | ✅ |
| 06 | Brudpar går ut genom kyrkan | ✅ | ✅ | ✅ |
| 07 | Man i väst med skugga på väggen | ✅ | ✅ | ✅ |
| 08 | Brudpar dansar i en dörröppning | ✅ | ✅ | ✅ |
| 09 | Kvinna med lockigt hår, grå bakgrund | ✅ | ✅ | ✅ |
| 10 | Kvinna med långt lockigt hår | ✅ | ✅ | ✅ |
| 11 | Brudpar i trädgård med golden retriever | ✅ | ✅ | ✅ |
| 12 | Dansgrupp på fem i studio **(startbild)** | ✅ | ✅ | ✅ |
| 13 | Kvinna i mörkgrön kostym | ✅ | ✅ | ✅ |
| 14 | Person i turkos på en äng | ✅ | ✅ | ✅ |

Skicka också en kort beskrivning av varje bild om motiven ovan inte stämmer. De används som
alt-text för skärmläsare och Google.

## 3. Tjänstekort — `assets/img/tjanster/`

| Fil | Vad | Format / storlek |
|---|---|---|
| ✅ `portratt.jpg` | Kort 1: Porträtt/portfolio (par som poserar i vatten, svartvitt) | Klar (från Canva, sida 50). 1200×1800 px |
| ✅ `kommersiellt.jpg` | Kort 2: Kommersiellt/företag (kvinna i skinnjacka, kväll i staden) | Klar (sida 51) |
| ✅ `brollop.jpg` | Kort 3: Foto/film bröllop (brudpar som kysser varandra, svartvitt) | Klar (sida 52) |

## 4. Omdömen — `assets/img/omdomen/`

En bild per omdöme, från just den kundens fotografering. Bilden byts tillsammans med citatet.

| Fil | Vad | Format / storlek |
|---|---|---|
| ✅ `01.jpg` | Omdöme 1: bröllop, Hermantorpsgården (brudpar som skrattar) | Klar. 1333×2000 px, beskärs till 4:5 |
| ✅ `02.jpg` | Omdöme 2: porträtt, Malmö (kvinna i vit skjorta) | Klar |
| ✅ `03.jpg` | Omdöme 3: porträtt, Skåne (man i gammal källare) | Klar |

Citat och namn är inlagda. Fler eller färre omdömen går bra.

## 5. Bra att ha senare

- Favicon: loggan som kvadratisk PNG eller SVG, minst 512×512 px
- Delningsbild för sociala medier: 1200×630 px JPG
- Texter till Tjänster, Bakom kameran och Kontakt

## 5. Om Hanna — `assets/img/om/`

| Fil | Vad | Format / storlek |
|---|---|---|
| ✅ `hanna.webp` | Hanna med kameran, urklippt (står i zebrabågen bland fun facts) | Klar (från Canva, sida 53). 1000×1133 px, transparent WebP. Det vita strecket över ansiktet i originalet är retuscherat bort |

---

# Porträttsidan — `portratt.html`

Bilderna kommer från Drive-mappen med porträtt (3 dec 2026, inklusive de fyra nya från 2 dec). Alla bilder i mappen syns minst en gång på sidan, konverterade till WebP i
`assets/img/portratt/`. Alla platser är markerade med kommentarer i `portratt.html`.

| Plats | Bilder |
|---|---|
| Hero (collaget) | ✅ `sini-dusch` |
| Manifestet (4 små bilder i texten) | ✅ `elli`, `elin-vogue`, `esthe-8`, `elma-32` |
| Hannas favoriter (20 polaroider) | ✅ `elin-vogue`, `esthe-60`, `bayer`, `dsc02770`, `dsc09618`, `alero`, `samira-8`, `carl-pernille-142`, `elma`, `sini-rock`, `samira-28`, `helga`, `sini-38`, `dsc00048`, `sini-44`, `gabriella`, `sini-13`, `benji`, `dsc09509` |
| Fotoautomaten | ✅ `carl-pernille-132`, `tyra`, `bella-elias` |
| Frimärkena (priser) | ✅ `dsc02770` (Foto), `dsc00638` (Film) |
| Omdöme | ✅ Julia Åkesson, Snogeröd: `julia-2` (stor bild, skickad separat) och `julia` (liten rund bild vid namnet) |

Fler bilder i albumet: kopiera en `<li class="print">`. Liggande bilder får klassen `print--wide`.
Alt-texterna är min tolkning av bilderna, rätta gärna namn och motiv.

# Scrapbook-element — `assets/img/scrapbook/`

✅ 15 urklippta element från Canva (sida 68), transparent WebP: `klackar`, `silverhjarta`,
`harklamma-zebra`, `paljettstjarna`, `fjaril`, `mobil`, `discokula`, `rosett`,
`solglasogon`, `tarningar`, `zebrahjarta`, `halsband`, `nagellack`, `frimarke`, `nyckelring-stjarna`.

> **Får inte användas (kundens beslut 8 dec 2026):** pussmunnen (`lappar`), körsbären (`korsbar`)
> och drinken (`martini`) från porträttbladet, tiaran och pärlhalsbandet från bröllopsbladet,
> samt klackskorna (`klackar-lack`) och handväskan från företagsbladet. Filerna är borttagna och ska
> inte läggas tillbaka på någon sida. Övriga element från bladen är fria att använda.

Används som flyttbara klistermärken i heron och som "nålar" på polaroiderna på porträttsidan.

Utklippta ur Canva-sidan med de enskilda elementen, exporterad i pro-kvalitet (9600 px bred), 640 px per element.
`halsband` finns inte på den nya sidan och är kvar i den äldre, lite suddigare versionen.

# Film — `assets/film/`

| Fil | Vad |
|---|---|
| ✅ `040-teaser.mp4` | 14 sekunder ur aftermovien från 040 Summer Camp (1:26–1:40), utan ljud. Ska loopa på företagssidan (låg tidigare på porträttsidan). 960 px, 1,75 MB |
| ✅ `040-poster.webp` | Stillbild som visas innan filmen laddat |
| ✅ `040-aftermovie.mp4` | Hela aftermovien med ljud (3:14), 720p. Laddas först när man trycker på "Se hela filmen" |
| ✅ `gimme.mp4` | Dansfilmen "Gimme More" (1:00, liggande 1280×720, 7,8 MB; originalet var filmat på sidan och är roterat). Visas på **porträttsidan**: loopar ljudlöst och spelas med ljud när man trycker på knappen |

**Placering (kundens beslut 8 dec 2026):** Gimme på porträttsidan. 040-filmen (som tidigare låg på porträttsidan) ska till **företagssidan** när den byggs; i Drive finns även "040 DANCE CAMP-26.mp4". Bröllopssidan återanvänder `assets/video/brollop-i-maj.mp4`.

Källa: Drive-mappen med filmer ("FINAL AfterMovie 040.mov"). Dance camp-filmen ("040 DANCE CAMP-26")
finns också nedladdad och kan läggas in på samma sätt.

# Bakom kameran — `bakom-kameran.html`

Texten kommer från nuvarande sajt (hannaolsn.se/new-page-1). Bilderna kommer från Drive-mappen med Hanna och BTS (3 dec 2026), alla 10 som WebP i `assets/img/bakom-kameran/`.

| Plats | Bilder |
|---|---|
| Toppen | ✅ `hanna-portratt` |
| Berättelsen | ✅ `hanna-kamera` (stor), `hanna-liten` (polaroid "Lilla Hanna") |
| Känslan (BTS-rad) | ✅ `bts-skratt`, `bts-studio`, `bts-fest`, `bts-studio-2` |
| Faktakorten | ✅ `hanna-kamera-2`, `hanna-hjalm`, `hanna-rod` |

# Företagssidan — `foretag.html`

Samma collage som porträttsidan, men med företagskänsla: svart och krämvitt som bas, grönt som accent,
rutat papper, skrivplatta, negativremsa och kvitton (`css/foretag.css` ovanpå `css/portratt.css`).
Klistermärkena kommer från företagsbladet (`assets/img/scrapbook/foretag/`), inga förbjudna stickers används.

Bilderna kommer från Drive-mappen med företagsbilder (8 dec 2026). Alla 11 bilder i mappen syns minst en gång,
som WebP i `assets/img/foretag/`.

| Plats | Bilder |
|---|---|
| Hero (skrivplattan) | ✅ `neuwxjoanna-42` |
| Manifestet (4 små bilder i texten) | ✅ `fannys-mars-19`, `q-pipe-43`, `tobiasstudio-23`, `biostock-23` |
| Senaste uppdragen (10 polaroider) | ✅ `neuwxjoanna-72`, `q-pipe-43`, `tobiasstudio-23`, `fannys-mars-19`, `biostock-23`, `neuwxjoanna-42`, `dsc05126`, `tuva-iciw`, `tobiasstudio-32`, `biostock-78` |
| Negativremsan | ✅ `tuva-iciw`, `fannys-mars-19`, `biostock-78` |
| Omdöme | ✅ Aster, Malmö: `neuwxjoanna-32` (stor bild och liten rund bild vid namnet) |
| Film | ✅ 040 Dance Camp: `040-teaser.mp4` loopar, `040-aftermovie.mp4` med ljud |

Priserna (kvittona) är samma paket som i `boka-foretag.html`.

# Bröllopssidan — `brollop.html`

Samma collage som porträtt- och företagssidan, men med bröllopskänsla: sammet i vinrött, krämvitt med
tyllprickar, en spetsduk (`assets/img/brand/spets.svg`), sidenband, vaxsigill och paketen som inbjudningskort
(`css/brollop.css` ovanpå `css/portratt.css`). Klistermärkena kommer från bröllopsbladet
(`assets/img/scrapbook/brollop/`). Tiaran och pärlhalsbandet används inte.

Bilderna kommer från Drive-mappen med bröllopsbilder (8 dec 2026). Alla 35 bilder i mappen syns minst en gång,
som WebP i `assets/img/brollop/`. `mj-286` är exporterad på nytt från originalet (stående); kopian i galleriet ligger upp och ner.

| Plats | Bilder |
|---|---|
| Hero (inbjudningskortet) | ✅ `danielpaola-77` |
| Manifestet (4 små bilder i texten) | ✅ `jonasjohanna-84`, `lm-50`, `danielpaola-16`, `dsc05860` |
| Albumet (22 polaroider) | ✅ alla övriga, se kommentarerna i `brollop.html` |
| Engångskamerans kort | ✅ `mj-bw-367`, `lm-265`, `dsc04247` |
| Paketen (kaméer) | ✅ `mf-79` (Porträtt & vigsel), `fanniewilliam-172` (Halvdag), `mj-189` (Heldag) |
| Omdöme | ✅ Fannie & William, Bosjöklosters kyrka: `fanniewilliam-9` (stor bild) och `fanniewilliam-240` (rund bild vid namnet) |
| Film | ✅ `assets/video/brollop-i-maj.mp4` (0:33, utan ljud) |

Priserna (inbjudningskorten) är samma paket som i `boka-brollop.html`.
