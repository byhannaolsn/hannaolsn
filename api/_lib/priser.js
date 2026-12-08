/* Priser = startvärdena i data/priser-start.json + det Hanna ändrat i admin
   (sparas som { id: belopp } i sajt/priser.json). */
import start from '../../data/priser-start.json' with { type: 'json' };
import { lasDok, sparaDok } from './data.js';
import { fel } from './http.js';

const DOK = 'sajt/priser.json';
const alla = () => start.grupper.flatMap((g) => g.priser);

/** { id: belopp } för hela sajten. */
export async function hamtaPriser() {
  const andrade = (await lasDok(DOK)) || {};
  return Object.fromEntries(alla().map((p) => [p.id, Number.isFinite(andrade[p.id]) ? andrade[p.id] : p.belopp]));
}

/** Grupperad lista för admin, med nuvarande och ursprungligt belopp. */
export async function prislista() {
  const nu = await hamtaPriser();
  return start.grupper.map((g) => ({
    namn: g.namn,
    priser: g.priser.map((p) => ({ ...p, start: p.belopp, belopp: nu[p.id] })),
  }));
}

export async function sparaPriser(nya) {
  if (!nya || typeof nya !== 'object') throw fel(400, 'Ogiltiga priser.');
  const ids = new Set(alla().map((p) => p.id));
  const nu = await hamtaPriser();
  for (const [id, v] of Object.entries(nya)) {
    if (!ids.has(id)) throw fel(400, 'Okänt pris: ' + id);
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0 || n > 10_000_000) throw fel(400, 'Priset måste vara ett heltal i kronor.');
    nu[id] = n;
  }
  await sparaDok(DOK, nu);
  return nu;
}
