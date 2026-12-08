/* Bokningar/förfrågningar från formulären. En krypterad fil per bokning:
   bokningar/<tid>-<slump>.enc */
import crypto from 'node:crypto';
import { lasDok, sparaDok, listaDok, taBortDok } from './data.js';
import { fel } from './http.js';
import { TYPER, hamtaInstallningar, fyllI } from './installningar.js';
import { skickaMejl } from './mejl.js';

const PREFIX = 'bokningar/';
const ID = /^\d{13}-[a-z0-9]{12}$/;
const vag = (id) => PREFIX + id + '.enc';

function kollaId(id) {
  if (typeof id !== 'string' || !ID.test(id)) throw fel(400, 'Ogiltigt id.');
}

const text = (v, max) => String(v ?? '').replace(/\r\n?/g, '\n').trim().slice(0, max);

/** Tar emot en ny bokning från ett formulär, sparar den och skickar mejlen. */
export async function nyBokning(indata, { sajt } = {}) {
  const typ = indata?.typ;
  if (!TYPER[typ]) throw fel(400, 'Okänt formulär.');
  const mejl = text(indata.mejl, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mejl)) throw fel(400, 'Skriv en giltig mejladress.');
  const namn = text(indata.namn, 200);
  if (!Array.isArray(indata.falt) || indata.falt.length > 30) throw fel(400, 'Ogiltigt formulär.');
  const falt = indata.falt
    .map((f) => ({ etikett: text(f?.etikett, 120), varde: text(f?.varde, 5000) }))
    .filter((f) => f.etikett && f.varde);

  const id = `${Date.now()}-${crypto.randomBytes(9).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, '0').slice(0, 12)}`;
  const bokning = { id, typ, mottagen: Date.now(), namn, mejl, falt, status: 'ny', mejlstatus: {} };
  await sparaDok(vag(id), bokning);

  // Mejlen: ett fel här ska inte stoppa bokningen – den finns redan i admin.
  const inst = await hamtaInstallningar();
  const [hanna, kund] = await Promise.allSettled([
    skickaMejl({
      till: inst.aviseringTill,
      amne: `Ny förfrågan: ${TYPER[typ]} – ${namn || mejl}`,
      text: `Ny förfrågan via hemsidan (${TYPER[typ]}).\nSvara direkt på det här mejlet så går svaret till ${mejl}.\n\n`
        + falt.map((f) => `${f.etikett}:\n${f.varde}`).join('\n\n')
        + (sajt ? `\n\nSe alla förfrågningar: ${sajt}/admin.html#bokningar` : ''),
      svaraTill: mejl,
    }),
    inst.mallar[typ].aktiv
      ? skickaMejl({ till: mejl, ...fyllI(inst.mallar[typ], { namn, falt }), svaraTill: inst.aviseringTill })
      : Promise.resolve('avstangt'),
  ]);
  const status = (r) => (r.status === 'fulfilled' ? r.value : 'fel: ' + r.reason.message);
  bokning.mejlstatus = { hanna: status(hanna), kund: status(kund) };
  if (hanna.status === 'rejected') console.error(hanna.reason);
  if (kund.status === 'rejected') console.error(kund.reason);
  await sparaDok(vag(id), bokning).catch((e) => console.error(e));
  return bokning;
}

export async function allaBokningar() {
  const filer = (await listaDok(PREFIX)).filter((f) => f.pathname.endsWith('.enc'));
  filer.sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
  const ut = [];
  for (let i = 0; i < filer.length; i += 10) {
    const del = await Promise.all(filer.slice(i, i + 10).map((f) => lasDok(f.pathname).catch((e) => { console.error(e); return null; })));
    ut.push(...del.filter(Boolean));
  }
  return ut;
}

export async function satStatus(id, status) {
  kollaId(id);
  if (!['ny', 'hanterad'].includes(status)) throw fel(400, 'Ogiltig status.');
  const b = await lasDok(vag(id));
  if (!b) throw fel(404, 'Bokningen finns inte.');
  b.status = status;
  await sparaDok(vag(id), b);
  return b;
}

export async function taBortBokning(id) {
  kollaId(id);
  await taBortDok(vag(id));
}
