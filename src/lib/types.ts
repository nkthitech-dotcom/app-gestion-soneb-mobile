export type Societe = {
  nom: string;
  adresse: string;
  telephone: string;
  email: string;
  nif: string;
  rc: string;
  banque: string;
  devise: string;
  tva: number; // en %
  delaiPaiementJours: number;
  prefixeFacture: string;
  prefixeBL: string;
};

export type Site = { id: string; nom: string };

export type Client = {
  id: string;
  nom: string;
  contact: string;
  email: string;
  telephone: string;
  adresse: string;
  sites: Site[];
};

export type Produit = { id: string; nom: string; unite: string; prix: number };

export type Ligne = {
  id: string;
  produitId?: string;
  designation: string;
  unite: string;
  quantite: number;
  prix: number;
};

export const MODES_PAIEMENT = ['Virement', 'Chèque', 'Espèces', 'Mobile money'] as const;
export type ModePaiement = (typeof MODES_PAIEMENT)[number];

export type Paiement = {
  id: string;
  date: string; // AAAA-MM-JJ
  montant: number;
  mode: ModePaiement;
  reference: string;
};

export type Livraison = { numero: string; date: string; receptionnaire: string };
export type Facture = { numero: string; date: string; echeance: string };

export type Commande = {
  id: string;
  numeroPO: string;
  clientId: string;
  siteId?: string;
  dateReception: string;
  echeance: string;
  lignes: Ligne[];
  notes: string;
  livraison?: Livraison;
  facture?: Facture;
  paiements: Paiement[];
  creeLe: string;
};

export type Donnees = {
  version: 1;
  societe: Societe;
  clients: Client[];
  produits: Produit[];
  commandes: Commande[];
  compteurs: { facture: number; bl: number; annee: number };
};

export type Statut = 'À traiter' | 'Livrée' | 'Facturée' | 'Partiel' | 'Payée';
