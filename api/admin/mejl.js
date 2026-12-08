/* GET: aviseringsadress + bekräftelsemejlens mallar.
   POST { installningar }  sparar.
   POST { test: typ, mall }  skickar ett testmejl av mallen till aviseringsadressen. */
import { hamtaInstallningar, sparaInstallningar, fyllI, STANDARD, TYPER, PLATSHALLARE } from '../_lib/installningar.js';
import { skickaMejl, mejlAktivt } from '../_lib/mejl.js';
import { send, fail, fel, readJson, requireAdmin, requirePost } from '../_lib/http.js';

const EXEMPEL = {
  namn: 'Alva Exempelsson',
  falt: [
    { etikett: 'Namn', varde: 'Alva Exempelsson' },
    { etikett: 'Mejladress', varde: 'alva@exempel.se' },
    { etikett: 'Meddelande', varde: 'Hej! Det här är ett exempel på vad en kund kan skriva.' },
  ],
};

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      requirePost(req);
      await requireAdmin(req);
      const body = await readJson(req, 100_000);
      if (body.test) {
        if (!TYPER[body.test]) throw fel(400, 'Okänd mall.');
        const inst = await hamtaInstallningar();
        const mall = body.mall && body.mall.amne && body.mall.text ? body.mall : inst.mallar[body.test];
        const { amne, text } = fyllI(mall, EXEMPEL);
        const status = await skickaMejl({ till: inst.aviseringTill, amne: '[TEST] ' + amne, text });
        return send(res, 200, { status, till: inst.aviseringTill }, { 'Cache-Control': 'no-store' });
      }
      await sparaInstallningar(body.installningar);
    } else {
      await requireAdmin(req);
    }
    send(res, 200, {
      installningar: await hamtaInstallningar(),
      standard: STANDARD.mallar, typer: TYPER, platshallare: PLATSHALLARE, exempel: EXEMPEL,
      mejlAktivt: mejlAktivt(),
    }, { 'Cache-Control': 'no-store' });
  } catch (err) { fail(res, err); }
}
