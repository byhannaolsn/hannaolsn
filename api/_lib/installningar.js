/* Inställningar Hanna ändrar i admin: vart aviseringar om nya bokningar går
   och bekräftelsemejlen kunderna får. Sparas krypterat (innehåller mejladress). */
import { lasDok, sparaDok } from './data.js';
import { fel } from './http.js';

const DOK = 'admin/installningar.enc';

export const TYPER = {
  portratt: 'Porträtt',
  foretag: 'Företag',
  brollop: 'Bröllop',
  kontakt: 'Kontakt',
};

export const PLATSHALLARE = {
  '{förnamn}': 'Kundens förnamn',
  '{namn}': 'Kundens hela namn (eller företagsnamn)',
  '{svar}': 'Allt kunden fyllde i formuläret',
};

const signatur = 'Varma hälsningar,\nHanna\nby.hannaolsn · Höör, Skåne\ninstagram.com/by.hannaolsn';

export const STANDARD = {
  aviseringTill: process.env.MAIL_TO || 'info@hannaolsn.se',
  mallar: {
    portratt: {
      aktiv: true,
      amne: 'Tack för din förfrågan! ✦ by.hannaolsn',
      text: `Hej {förnamn}!\n\nTack för att du hörde av dig – vad roligt att du vill fota med mig! Jag har fått din förfrågan och återkommer så snart jag kan med förslag på tid och upplägg.\n\nDet här skickade du:\n\n{svar}\n\nUndrar du något under tiden är det bara att svara på det här mejlet.\n\n${signatur}`,
    },
    foretag: {
      aktiv: true,
      amne: 'Tack för er förfrågan! ✦ by.hannaolsn',
      text: `Hej {förnamn}!\n\nTack för er förfrågan! Jag går igenom det ni skrivit och hör av mig inom kort för ett första samtal om vad ni behöver.\n\nDet här skickade ni:\n\n{svar}\n\nHar ni frågor under tiden – svara bara på det här mejlet.\n\n${signatur}`,
    },
    brollop: {
      aktiv: true,
      amne: 'Tack för er bröllopsförfrågan! ✦ by.hannaolsn',
      text: `Hej {förnamn}!\n\nFörst och främst: grattis! Tack för att ni vill ha med mig på er dag. Jag kollar om datumet är ledigt och hör av mig så snart jag kan, så bokar vi in ett första digitalt möte.\n\nDet här skickade ni:\n\n{svar}\n\nUndrar ni något under tiden är det bara att svara på det här mejlet.\n\n${signatur}`,
    },
    kontakt: {
      aktiv: true,
      amne: 'Tack för ditt meddelande! ✦ by.hannaolsn',
      text: `Hej {förnamn}!\n\nTack för ditt meddelande – jag har fått det och svarar så snart jag kan.\n\nDet här skrev du:\n\n{svar}\n\n${signatur}`,
    },
  },
};

export async function hamtaInstallningar() {
  const sparat = (await lasDok(DOK)) || {};
  const mallar = {};
  for (const typ of Object.keys(TYPER)) mallar[typ] = { ...STANDARD.mallar[typ], ...(sparat.mallar?.[typ] || {}) };
  return { aviseringTill: sparat.aviseringTill || STANDARD.aviseringTill, mallar };
}

const mejlOk = (s) => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 200;

export async function sparaInstallningar(nya) {
  if (!nya || typeof nya !== 'object') throw fel(400, 'Ogiltiga inställningar.');
  const nu = await hamtaInstallningar();
  if (nya.aviseringTill !== undefined) {
    if (!mejlOk(nya.aviseringTill)) throw fel(400, 'Skriv en giltig mejladress för aviseringar.');
    nu.aviseringTill = nya.aviseringTill.trim();
  }
  for (const [typ, m] of Object.entries(nya.mallar || {})) {
    if (!TYPER[typ]) throw fel(400, 'Okänd mall.');
    const amne = String(m.amne ?? '').trim();
    const text = String(m.text ?? '').trim();
    if (!amne || !text) throw fel(400, `Mallen för ${TYPER[typ]} behöver både ämne och text.`);
    if (amne.length > 200 || text.length > 10_000) throw fel(400, 'Mallen är för lång.');
    nu.mallar[typ] = { aktiv: m.aktiv !== false, amne, text };
  }
  await sparaDok(DOK, nu);
  return nu;
}

/** Fyller i platshållarna i en mall. */
export function fyllI(mall, { namn, falt }) {
  const fornamn = String(namn || '').trim().split(/\s+/)[0] || '';
  const svar = falt.map((f) => `${f.etikett}:\n${f.varde}`).join('\n\n');
  const ers = (s) => s.replace(/\{förnamn\}/g, fornamn).replace(/\{namn\}/g, namn || '').replace(/\{svar\}/g, svar);
  return { amne: ers(mall.amne).replace(/\s*\n\s*/g, ' '), text: ers(mall.text) };
}
