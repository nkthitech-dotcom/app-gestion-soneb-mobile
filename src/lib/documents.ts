import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { fDate, fNombre, montantTVA, resteAPayer, totalHT, totalPaye, totalTTC } from './calc';
import type { Client, Commande, Societe } from './types';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Type = 'facture' | 'bl';

export function htmlDocument(type: Type, c: Commande, client: Client | undefined, s: Societe) {
  const site = client?.sites.find((x) => x.id === c.siteId)?.nom;
  const titre = type === 'facture' ? 'FACTURE' : 'BON DE LIVRAISON';
  const numero = type === 'facture' ? c.facture?.numero : c.livraison?.numero;
  const date = type === 'facture' ? c.facture?.date : c.livraison?.date;
  const avecPrix = type === 'facture';
  const dev = esc(s.devise);

  const lignes = c.lignes
    .map(
      (l, i) => `<tr>
        <td>${i + 1}</td>
        <td>${esc(l.designation)}</td>
        <td class="r">${fNombre(l.quantite)}</td>
        <td>${esc(l.unite)}</td>
        ${avecPrix ? `<td class="r">${fNombre(l.prix)}</td><td class="r">${fNombre(l.quantite * l.prix)}</td>` : ''}
      </tr>`,
    )
    .join('');

  const totaux = avecPrix
    ? `<table class="tot">
        <tr><td>Total HT</td><td class="r">${fNombre(totalHT(c))} ${dev}</td></tr>
        ${s.tva > 0 ? `<tr><td>TVA ${fNombre(s.tva)} %</td><td class="r">${fNombre(montantTVA(c, s.tva))} ${dev}</td></tr>` : ''}
        <tr class="b"><td>Total TTC</td><td class="r">${fNombre(totalTTC(c, s.tva))} ${dev}</td></tr>
        ${totalPaye(c) > 0 ? `<tr><td>Déjà réglé</td><td class="r">${fNombre(totalPaye(c))} ${dev}</td></tr>
        <tr class="b"><td>Reste à payer</td><td class="r">${fNombre(resteAPayer(c, s.tva))} ${dev}</td></tr>` : ''}
      </table>`
    : '';

  const infosSociete = [s.adresse, s.telephone && `Tél. ${s.telephone}`, s.email, s.nif && `NIF : ${s.nif}`, s.rc && `RC : ${s.rc}`]
    .filter(Boolean)
    .map((x) => esc(String(x)))
    .join('<br/>');

  const pied =
    type === 'facture'
      ? `<p><b>Échéance de paiement :</b> ${fDate(c.facture?.echeance)}</p>
         ${s.banque ? `<p><b>Coordonnées bancaires :</b> ${esc(s.banque)}</p>` : ''}`
      : `<div class="sign">
           <div>Livré par<br/><br/><br/>Signature</div>
           <div>Reçu par : ${esc(c.livraison?.receptionnaire || '')}<br/><br/><br/>Signature et cachet</div>
         </div>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#111;margin:32px;font-size:12px}
  .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0B5FA5;padding-bottom:12px}
  .soc{font-size:22px;font-weight:800;color:#0B5FA5}
  h1{margin:0;font-size:20px;text-align:right}
  .meta{text-align:right;margin-top:6px;line-height:1.6}
  .blocs{display:flex;gap:16px;margin:18px 0}
  .bloc{flex:1;border:1px solid #ddd;border-radius:6px;padding:10px;line-height:1.6}
  .bloc h3{margin:0 0 4px;font-size:11px;color:#666;text-transform:uppercase}
  table.l{width:100%;border-collapse:collapse}
  table.l th{background:#0B5FA5;color:#fff;text-align:left;padding:6px}
  table.l td{border-bottom:1px solid #eee;padding:6px}
  .r, table.l th.r{text-align:right}
  table.tot{margin-left:auto;margin-top:12px;min-width:260px}
  table.tot td{padding:4px 6px}
  table.tot tr.b td{font-weight:700;border-top:1px solid #111}
  .sign{display:flex;justify-content:space-between;margin-top:40px}
  .sign div{width:45%;border-top:1px solid #999;padding-top:6px}
  .notes{margin-top:16px;color:#444}
</style></head><body>
  <div class="head">
    <div><div class="soc">${esc(s.nom)}</div><div>${infosSociete}</div></div>
    <div><h1>${titre}</h1><div class="meta">N° <b>${esc(numero || '')}</b><br/>Date : ${fDate(date)}</div></div>
  </div>
  <div class="blocs">
    <div class="bloc"><h3>Client</h3><b>${esc(client?.nom || '')}</b><br/>${esc(client?.adresse || '')}${client?.contact ? `<br/>Contact : ${esc(client.contact)}` : ''}</div>
    <div class="bloc"><h3>Référence</h3>Bon de commande : <b>${esc(c.numeroPO)}</b><br/>Reçu le : ${fDate(c.dateReception)}${site ? `<br/>Site de livraison : <b>${esc(site)}</b>` : ''}${type === 'facture' && c.livraison ? `<br/>BL : ${esc(c.livraison.numero)} du ${fDate(c.livraison.date)}` : ''}</div>
  </div>
  <table class="l"><thead><tr><th>#</th><th>Désignation</th><th class="r">Qté</th><th>Unité</th>${avecPrix ? `<th class="r">P.U. (${dev})</th><th class="r">Montant (${dev})</th>` : ''}</tr></thead>
  <tbody>${lignes}</tbody></table>
  ${totaux}
  ${pied}
  ${c.notes ? `<p class="notes">${esc(c.notes)}</p>` : ''}
</body></html>`;
}

/** Génère le PDF puis ouvre la feuille de partage (e-mail, WhatsApp, Drive…). */
export async function partagerDocument(type: Type, c: Commande, client: Client | undefined, s: Societe) {
  const html = htmlDocument(type, c, client, s);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  const nom = type === 'facture' ? c.facture?.numero : c.livraison?.numero;
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: `${type === 'facture' ? 'Facture' : 'Bon de livraison'} ${nom ?? ''}`,
  });
}

export async function imprimerDocument(type: Type, c: Commande, client: Client | undefined, s: Societe) {
  await Print.printAsync({ html: htmlDocument(type, c, client, s) });
}
