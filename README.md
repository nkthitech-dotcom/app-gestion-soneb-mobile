# Gestion SONEB : application mobile Android et iPhone

Cette application gère les commandes d'eau de bout en bout :
**bon de commande (PO) → livraison (BL) → facture → paiement**.

Le même code sert pour **Android** (Google Play) et pour **iPhone/iPad** (App Store).
Il est écrit en React Native avec Expo SDK 58 et TypeScript.

## Fonctionnalités

| Écran | Ce qu'on y fait |
|---|---|
| **Accueil** | Voir les commandes à livrer et à facturer, les impayés, les factures en retard, le facturé et l'encaissé du mois, et le reste dû par client |
| **Commandes** | Saisir un PO (client, site de livraison, articles, quantités, prix), le rechercher, filtrer par statut |
| **Détail d'une commande** | 1) Marquer la commande livrée, ce qui crée le n° de BL ; 2) créer la facture ; 3) enregistrer les paiements (virement, chèque, espèces, mobile money) |
| **Documents PDF** | Générer la **facture** et le **bon de livraison** en PDF, puis les envoyer par e-mail ou WhatsApp, ou les imprimer |
| **Factures** | Filtrer les factures impayées, en retard ou payées, avec le total restant à encaisser |
| **Clients** | Gérer les clients et leurs sites (ex. siège, entrepôt, résidence) |
| **Réglages** | Saisir l'en-tête de la société (NIF, RC, banque), la devise (MRU), la TVA, le délai de paiement, le catalogue produits et ses prix, faire une sauvegarde ou une restauration (JSON), ajouter des données de démo |

La numérotation est automatique et repart à zéro chaque année : `BL-2026-0001`, `FAC-2026-0001`. Les préfixes se changent dans les réglages.
Les données sont enregistrées sur le téléphone et l'application marche **sans Internet**.

> Les produits fournis au départ (bonbonne 19 L, pack 1,5 L, citerne) ont un prix de 0.
> Mettez vos vrais articles et tarifs dans **Réglages → Produits et tarifs**.

## 1. Lancer l'application sur votre téléphone (test)

Il faut **Node.js 20 ou plus récent** sur votre ordinateur.

```bash
npm install
```

```bash
npx expo start
```

Si l'application Expo Go ne charge pas le projet, faites une « development build » avec la commande de la section 2 (`--profile development`).
La touche `w` ouvre une version web dans le navigateur, pratique pour un aperçu rapide.

## 2. Construire les applications pour les stores (EAS Build)

Pas besoin de Mac ni d'Android Studio : la compilation se fait dans le cloud d'Expo.

```bash
npm install -g eas-cli
```

```bash
eas login
```

```bash
eas build:configure
```

**Android, APK à installer directement (pour tester) :**

```bash
eas build --platform android --profile preview
```

**Android, AAB pour le Google Play Store :**

```bash
eas build --platform android --profile production
```

**iPhone, pour l'App Store et TestFlight :**

```bash
eas build --platform ios --profile production
```

## 3. Publier sur les stores

```bash
eas submit --platform android
```

```bash
eas submit --platform ios
```

Ce qu'il vous faut :

- **Google Play** : un compte Google Play Console (25 $, payé une seule fois). La toute première publication de l'AAB doit être faite à la main dans la console. Les suivantes passent par `eas submit`.
- **App Store** : un compte Apple Developer (99 $ par an). EAS crée les certificats pour vous. L'app passe d'abord par TestFlight, puis par la validation d'Apple.
- Pour les deux stores : une **politique de confidentialité** (une URL publique), des captures d'écran et une description. L'app ne collecte aucune donnée et ne les envoie à aucun serveur, ce qu'il faut indiquer dans les formulaires « Data safety » (Google) et « App Privacy » (Apple).

Avant de publier, changez dans `app.json` :

- `ios.bundleIdentifier` et `android.package` (actuellement `com.soneb.gestion`). Mettez un identifiant qui vous appartient, par exemple votre nom de domaine à l'envers. **On ne peut plus le changer après la première publication.**
- `icon`, `splash` et `android.adaptiveIcon` : remplacez les images du dossier `assets/` par votre logo.
- `version` : à augmenter à chaque nouvelle version.

## Structure du code

```
src/
  app/                    # écrans (Expo Router : un fichier = un écran)
    (tabs)/               # onglets : Accueil, Commandes, Factures, Clients, Réglages
    commande/[id].tsx     # détail d'une commande : livraison, facture, paiements
    commande/edition.tsx  # saisie et modification d'un bon de commande
    client/[id].tsx       # fiche client et ses sites
    produit/[id].tsx      # fiche produit et prix
    societe.tsx           # en-tête des documents, TVA, devise
  components/             # composants d'interface
  lib/
    types.ts              # modèle de données
    calc.ts               # totaux, statuts, numérotation, formats
    store.tsx             # état global et sauvegarde locale (AsyncStorage)
    documents.ts          # modèles HTML et génération PDF (facture, BL)
    sauvegarde.ts         # export et import JSON
```

## Évolutions possibles

- Synchronisation en ligne entre plusieurs téléphones et un bureau, avec connexion utilisateur (Supabase ou Firebase par exemple).
- Logo de la société sur les PDF.
- Relevé de compte par client et export Excel.
- Photo du BL signé jointe à la commande.
