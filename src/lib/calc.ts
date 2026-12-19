import type { Commande, Donnees, Statut } from './types';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const pad = (n: number) => String(n).padStart(2, '0');

export const aujourdhui = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const ajouterJours = (iso: string, jours: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + jours);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
};

export const dateValide = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
};

/** 2026-07-23 -> 23/07/2026 */
export const fDate = (iso?: string) => {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

/** Format monétaire indépendant de l'Intl de l'appareil : 12 345,50 */
export const fNombre = (n: number) => {
  const neg = n < 0;
  const abs = Math.abs(Math.round(n * 100) / 100);
  const [ent, dec] = abs.toFixed(2).split('.');
  const groupes = ent.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
  return (neg ? '-' : '') + groupes + (dec === '00' ? '' : ',' + dec);
};

export const fMontant = (n: number, devise: string) => `${fNombre(n)} ${devise}`;

export const parseNombre = (s: string) => {
  const n = parseFloat(s.replace(/\s|\u202F/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};

export const totalHT = (c: Commande) => c.lignes.reduce((s, l) => s + l.quantite * l.prix, 0);
export const montantTVA = (c: Commande, tva: number) => (totalHT(c) * tva) / 100;
export const totalTTC = (c: Commande, tva: number) => totalHT(c) + montantTVA(c, tva);
export const totalPaye = (c: Commande) => c.paiements.reduce((s, p) => s + p.montant, 0);
export const resteAPayer = (c: Commande, tva: number) =>
  Math.max(0, Math.round((totalTTC(c, tva) - totalPaye(c)) * 100) / 100);

export const statut = (c: Commande, tva: number): Statut => {
  if (c.facture) {
    const paye = totalPaye(c);
    if (paye > 0 && resteAPayer(c, tva) === 0) return 'Payée';
    if (paye > 0) return 'Partiel';
    return 'Facturée';
  }
  if (c.livraison) return 'Livrée';
  return 'À traiter';
};

export const enRetard = (c: Commande, tva: number) =>
  !!c.facture && resteAPayer(c, tva) > 0 && c.facture.echeance < aujourdhui();

export const COULEURS_STATUT: Record<Statut, string> = {
  'À traiter': '#D97706',
  Livrée: '#2563EB',
  Facturée: '#7C3AED',
  Partiel: '#DB2777',
  Payée: '#059669',
};

/** Prochain numéro de document, remis à zéro chaque année : FAC-2026-0001 */
export const prochainNumero = (d: Donnees, type: 'facture' | 'bl') => {
  const annee = new Date().getFullYear();
  const compteurs =
    d.compteurs.annee === annee ? { ...d.compteurs } : { facture: 0, bl: 0, annee };
  compteurs[type] += 1;
  const prefixe = type === 'facture' ? d.societe.prefixeFacture : d.societe.prefixeBL;
  const numero = `${prefixe}-${annee}-${String(compteurs[type]).padStart(4, '0')}`;
  return { numero, compteurs };
};
