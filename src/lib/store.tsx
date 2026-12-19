import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ajouterJours, aujourdhui, prochainNumero, uid } from './calc';
import type { Client, Commande, Donnees, Paiement, Produit, Societe } from './types';

const CLE = 'gestion-soneb:donnees:v1';

export const donneesInitiales = (): Donnees => ({
  version: 1,
  societe: {
    nom: 'SONEB',
    adresse: '',
    telephone: '',
    email: '',
    nif: '',
    rc: '',
    banque: '',
    devise: 'MRU',
    tva: 0,
    delaiPaiementJours: 30,
    prefixeFacture: 'FAC',
    prefixeBL: 'BL',
  },
  clients: [
    {
      id: 'cli-a',
      nom: 'Client exemple A',
      contact: '',
      email: '',
      telephone: '',
      adresse: '',
      sites: [
        { id: 'site-a1', nom: 'Siège' },
        { id: 'site-a2', nom: 'Entrepôt' },
      ],
    },
    {
      id: 'cli-b',
      nom: 'Client exemple B',
      contact: '',
      email: '',
      telephone: '',
      adresse: '',
      sites: [{ id: 'site-b1', nom: 'Résidence' }],
    },
  ],
  // Exemples : modifiez les articles et les prix dans Réglages > Produits.
  produits: [
    { id: 'prd-bonbonne', nom: 'Bonbonne eau 19 L', unite: 'bonbonne', prix: 0 },
    { id: 'prd-pack', nom: 'Pack eau 1,5 L (x6)', unite: 'pack', prix: 0 },
    { id: 'prd-citerne', nom: 'Livraison citerne', unite: 'm³', prix: 0 },
  ],
  commandes: [],
  compteurs: { facture: 0, bl: 0, annee: new Date().getFullYear() },
});

type Ctx = {
  pret: boolean;
  d: Donnees;
  majSociete: (s: Societe) => void;
  enregistrerClient: (c: Client) => void;
  supprimerClient: (id: string) => boolean;
  enregistrerProduit: (p: Produit) => void;
  supprimerProduit: (id: string) => void;
  enregistrerCommande: (c: Commande) => void;
  supprimerCommande: (id: string) => void;
  livrer: (id: string, date: string, receptionnaire: string) => void;
  annulerLivraison: (id: string) => void;
  facturer: (id: string, date: string) => void;
  annulerFacture: (id: string) => void;
  ajouterPaiement: (id: string, p: Omit<Paiement, 'id'>) => void;
  supprimerPaiement: (id: string, paiementId: string) => void;
  remplacerTout: (d: Donnees) => void;
  chargerDemo: () => void;
};

const DataContext = createContext<Ctx | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [d, setD] = useState<Donnees>(donneesInitiales);
  const [pret, setPret] = useState(false);
  const charge = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(CLE)
      .then((txt) => {
        if (txt) setD(JSON.parse(txt));
      })
      .catch(() => {})
      .finally(() => {
        charge.current = true;
        setPret(true);
      });
  }, []);

  useEffect(() => {
    if (charge.current) AsyncStorage.setItem(CLE, JSON.stringify(d)).catch(() => {});
  }, [d]);

  const majCommande = useCallback(
    (id: string, f: (c: Commande, d: Donnees) => { c: Commande; d?: Partial<Donnees> }) =>
      setD((prev) => {
        const actuelle = prev.commandes.find((x) => x.id === id);
        if (!actuelle) return prev;
        const r = f(actuelle, prev);
        return {
          ...prev,
          ...r.d,
          commandes: prev.commandes.map((x) => (x.id === id ? r.c : x)),
        };
      }),
    [],
  );

  const api = useMemo<Ctx>(
    () => ({
      pret,
      d,
      majSociete: (societe) => setD((p) => ({ ...p, societe })),
      enregistrerClient: (c) =>
        setD((p) => ({
          ...p,
          clients: p.clients.some((x) => x.id === c.id)
            ? p.clients.map((x) => (x.id === c.id ? c : x))
            : [...p.clients, c],
        })),
      supprimerClient: (id) => {
        if (d.commandes.some((c) => c.clientId === id)) return false;
        setD((p) => ({ ...p, clients: p.clients.filter((x) => x.id !== id) }));
        return true;
      },
      enregistrerProduit: (pr) =>
        setD((p) => ({
          ...p,
          produits: p.produits.some((x) => x.id === pr.id)
            ? p.produits.map((x) => (x.id === pr.id ? pr : x))
            : [...p.produits, pr],
        })),
      supprimerProduit: (id) => setD((p) => ({ ...p, produits: p.produits.filter((x) => x.id !== id) })),
      enregistrerCommande: (c) =>
        setD((p) => ({
          ...p,
          commandes: p.commandes.some((x) => x.id === c.id)
            ? p.commandes.map((x) => (x.id === c.id ? c : x))
            : [c, ...p.commandes],
        })),
      supprimerCommande: (id) => setD((p) => ({ ...p, commandes: p.commandes.filter((x) => x.id !== id) })),
      livrer: (id, date, receptionnaire) =>
        majCommande(id, (c, dd) => {
          if (c.livraison) return { c: { ...c, livraison: { ...c.livraison, date, receptionnaire } } };
          const { numero, compteurs } = prochainNumero(dd, 'bl');
          return { c: { ...c, livraison: { numero, date, receptionnaire } }, d: { compteurs } };
        }),
      annulerLivraison: (id) => majCommande(id, (c) => ({ c: { ...c, livraison: undefined } })),
      facturer: (id, date) =>
        majCommande(id, (c, dd) => {
          const echeance = ajouterJours(date, dd.societe.delaiPaiementJours);
          if (c.facture) return { c: { ...c, facture: { ...c.facture, date, echeance } } };
          const { numero, compteurs } = prochainNumero(dd, 'facture');
          return { c: { ...c, facture: { numero, date, echeance } }, d: { compteurs } };
        }),
      annulerFacture: (id) => majCommande(id, (c) => ({ c: { ...c, facture: undefined, paiements: [] } })),
      ajouterPaiement: (id, p) =>
        majCommande(id, (c) => ({ c: { ...c, paiements: [...c.paiements, { ...p, id: uid() }] } })),
      supprimerPaiement: (id, pid) =>
        majCommande(id, (c) => ({ c: { ...c, paiements: c.paiements.filter((x) => x.id !== pid) } })),
      remplacerTout: (nd) => setD(nd),
      chargerDemo: () => setD((p) => ajouterDemo(p)),
    }),
    [d, pret, majCommande],
  );

  return <DataContext.Provider value={api}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData doit être utilisé dans <DataProvider>');
  return ctx;
}

/** Ajoute quelques commandes fictives pour découvrir l'application. */
function ajouterDemo(p: Donnees): Donnees {
  let d: Donnees = {
    ...p,
    produits: p.produits.map((x) => (x.prix > 0 ? x : { ...x, prix: x.unite === 'm³' ? 450 : x.unite === 'pack' ? 120 : 80 })),
  };
  const prod = (i: number) => d.produits[i % d.produits.length];
  const ligne = (i: number, q: number) => {
    const pr = prod(i);
    return { id: uid(), produitId: pr.id, designation: pr.nom, unite: pr.unite, quantite: q, prix: pr.prix };
  };
  const t = aujourdhui();
  type Exemple = { cli: number; site: number; jours: number; etape: 0 | 1 | 2 | 3 | 4; lignes: [number, number][] };
  const exemples: Exemple[] = [
    { cli: 0, site: 0, jours: -45, etape: 4, lignes: [[0, 40], [1, 20]] },
    { cli: 0, site: 1, jours: -38, etape: 3, lignes: [[0, 60]] },
    { cli: 1, site: 0, jours: -20, etape: 2, lignes: [[2, 12]] },
    { cli: 0, site: 0, jours: -6, etape: 1, lignes: [[0, 30], [1, 10]] },
    { cli: 1, site: 0, jours: -1, etape: 0, lignes: [[0, 25]] },
  ];
  exemples.forEach((e, i) => {
    const client = d.clients[e.cli % Math.max(1, d.clients.length)];
    if (!client) return;
    const date = ajouterJours(t, e.jours);
    const c: Commande = {
      id: uid(),
      numeroPO: `PO-DEMO-${String(i + 1).padStart(3, '0')}`,
      clientId: client.id,
      siteId: client.sites[e.site % Math.max(1, client.sites.length)]?.id,
      dateReception: date,
      echeance: ajouterJours(date, 3),
      lignes: e.lignes.map(([pi, q]) => ligne(pi, q)),
      notes: 'Commande de démonstration',
      paiements: [],
      creeLe: new Date().toISOString(),
    };
    if (e.etape >= 1) {
      const r = prochainNumero(d, 'bl');
      c.livraison = { numero: r.numero, date: ajouterJours(date, 1), receptionnaire: 'Magasinier' };
      d = { ...d, compteurs: r.compteurs };
    }
    if (e.etape >= 2) {
      const r = prochainNumero(d, 'facture');
      const fd = ajouterJours(date, 2);
      c.facture = { numero: r.numero, date: fd, echeance: ajouterJours(fd, d.societe.delaiPaiementJours) };
      d = { ...d, compteurs: r.compteurs };
    }
    const ttc = c.lignes.reduce((s, l) => s + l.quantite * l.prix, 0) * (1 + d.societe.tva / 100);
    if (e.etape === 3) c.paiements.push({ id: uid(), date: ajouterJours(date, 10), montant: Math.round(ttc / 2), mode: 'Virement', reference: 'VIR-001' });
    if (e.etape === 4) c.paiements.push({ id: uid(), date: ajouterJours(date, 15), montant: ttc, mode: 'Virement', reference: 'VIR-002' });
    d = { ...d, commandes: [c, ...d.commandes] };
  });
  return d;
}
