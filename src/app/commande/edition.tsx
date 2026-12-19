import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Bouton, C, Carte, Champ, Ecran, Ligne as LigneInfo, Puces, s, Titre } from '../../components/ui';
import { ajouterJours, aujourdhui, dateValide, fMontant, parseNombre, uid } from '../../lib/calc';
import { useData } from '../../lib/store';
import type { Commande, Produit } from '../../lib/types';

type LigneEdit = { id: string; produitId?: string; designation: string; unite: string; quantite: string; prix: string };

const enTexte = (n: number) => String(n).replace('.', ',');

export default function EditionCommande() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { d, enregistrerCommande } = useData();
  const existante = d.commandes.find((c) => c.id === id);

  const [numeroPO, setNumeroPO] = useState(existante?.numeroPO ?? '');
  const [clientId, setClientId] = useState<string | undefined>(existante?.clientId ?? (d.clients.length === 1 ? d.clients[0].id : undefined));
  const [siteId, setSiteId] = useState<string | undefined>(existante?.siteId);
  const [dateReception, setDateReception] = useState(existante?.dateReception ?? aujourdhui());
  const [echeance, setEcheance] = useState(existante?.echeance ?? ajouterJours(aujourdhui(), 3));
  const [notes, setNotes] = useState(existante?.notes ?? '');
  const [lignes, setLignes] = useState<LigneEdit[]>(
    existante?.lignes.map((l) => ({ ...l, quantite: enTexte(l.quantite), prix: enTexte(l.prix) })) ?? [],
  );
  const [erreurs, setErreurs] = useState<Record<string, string>>({});

  const client = d.clients.find((c) => c.id === clientId);
  const verrouille = !!existante?.facture;

  const total = useMemo(
    () => lignes.reduce((sum, l) => sum + (parseNombre(l.quantite) || 0) * (parseNombre(l.prix) || 0), 0),
    [lignes],
  );

  const ajouter = (p?: Produit) =>
    setLignes((ls) => [
      ...ls,
      { id: uid(), produitId: p?.id, designation: p?.nom ?? '', unite: p?.unite ?? 'unité', quantite: '1', prix: p ? enTexte(p.prix) : '0' },
    ]);
  const maj = (lid: string, champ: keyof LigneEdit, v: string) =>
    setLignes((ls) => ls.map((l) => (l.id === lid ? { ...l, [champ]: v } : l)));
  const retirer = (lid: string) => setLignes((ls) => ls.filter((l) => l.id !== lid));

  const enregistrer = () => {
    const e: Record<string, string> = {};
    if (!numeroPO.trim()) e.po = 'Saisissez le numéro du bon de commande.';
    else if (d.commandes.some((c) => c.id !== existante?.id && c.clientId === clientId && c.numeroPO.trim().toLowerCase() === numeroPO.trim().toLowerCase()))
      e.po = 'Ce numéro de PO existe déjà pour ce client.';
    if (!clientId) e.client = 'Choisissez un client.';
    if (!dateValide(dateReception)) e.date = 'Format attendu : AAAA-MM-JJ';
    if (echeance && !dateValide(echeance)) e.echeance = 'Format attendu : AAAA-MM-JJ';
    if (lignes.length === 0) e.lignes = 'Ajoutez au moins un article.';
    lignes.forEach((l) => {
      if (!l.designation.trim()) e.lignes = 'Chaque ligne doit avoir une désignation.';
      if (!(parseNombre(l.quantite) > 0)) e.lignes = 'Les quantités doivent être supérieures à 0.';
      if (!(parseNombre(l.prix) >= 0)) e.lignes = 'Prix unitaire invalide.';
    });
    setErreurs(e);
    if (Object.keys(e).length) return;

    const c: Commande = {
      id: existante?.id ?? uid(),
      numeroPO: numeroPO.trim(),
      clientId: clientId!,
      siteId: client?.sites.some((x) => x.id === siteId) ? siteId : undefined,
      dateReception,
      echeance,
      notes: notes.trim(),
      lignes: lignes.map((l) => ({
        id: l.id,
        produitId: l.produitId,
        designation: l.designation.trim(),
        unite: l.unite.trim() || 'unité',
        quantite: parseNombre(l.quantite),
        prix: parseNombre(l.prix),
      })),
      livraison: existante?.livraison,
      facture: existante?.facture,
      paiements: existante?.paiements ?? [],
      creeLe: existante?.creeLe ?? new Date().toISOString(),
    };
    enregistrerCommande(c);
    if (existante) router.back();
    else router.replace(`/commande/${c.id}`);
  };

  return (
    <Ecran>
      {verrouille && (
        <Carte style={{ backgroundColor: '#FEF3C7', borderColor: '#FCD34D' }}>
          <Text style={{ color: '#92400E' }}>
            Cette commande est déjà facturée ({existante?.facture?.numero}). Modifier les lignes changera le montant de la facture.
          </Text>
        </Carte>
      )}
      <Champ label="N° du bon de commande (PO) *" value={numeroPO} onChangeText={setNumeroPO} placeholder="Ex. PO-2026-0412" autoCapitalize="characters" erreur={erreurs.po} />

      <Puces
        label="Client *"
        options={d.clients.map((c) => ({ valeur: c.id, libelle: c.nom }))}
        valeur={clientId}
        onChange={(v) => {
          setClientId(v);
          setSiteId(undefined);
        }}
      />
      {erreurs.client && <Text style={{ color: C.danger, fontSize: 12 }}>{erreurs.client}</Text>}
      {d.clients.length === 0 && (
        <Bouton titre="Créer un client" icone="add" variante="contour" onPress={() => router.push('/client/nouveau')} />
      )}

      {client && client.sites.length > 0 && (
        <Puces label="Site de livraison" options={client.sites.map((x) => ({ valeur: x.id, libelle: x.nom }))} valeur={siteId} onChange={setSiteId} />
      )}

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Champ label="Reçu le *" value={dateReception} onChangeText={setDateReception} placeholder="AAAA-MM-JJ" erreur={erreurs.date} />
        </View>
        <View style={{ flex: 1 }}>
          <Champ label="Livraison souhaitée" value={echeance} onChangeText={setEcheance} placeholder="AAAA-MM-JJ" erreur={erreurs.echeance} />
        </View>
      </View>

      <Titre>Articles</Titre>
      {lignes.map((l) => (
        <Carte key={l.id} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Champ label="Désignation" value={l.designation} onChangeText={(v) => maj(l.id, 'designation', v)} />
            </View>
            <Pressable onPress={() => retirer(l.id)} style={{ padding: 10 }} accessibilityLabel="Supprimer la ligne">
              <Ionicons name="trash-outline" size={20} color={C.danger} />
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Champ label="Quantité" value={l.quantite} onChangeText={(v) => maj(l.id, 'quantite', v)} keyboardType="decimal-pad" />
            </View>
            <View style={{ flex: 1 }}>
              <Champ label="Unité" value={l.unite} onChangeText={(v) => maj(l.id, 'unite', v)} />
            </View>
            <View style={{ flex: 1.2 }}>
              <Champ label={`P.U. (${d.societe.devise})`} value={l.prix} onChangeText={(v) => maj(l.id, 'prix', v)} keyboardType="decimal-pad" />
            </View>
          </View>
          <Text style={[s.petit, { textAlign: 'right' }]}>
            = {fMontant((parseNombre(l.quantite) || 0) * (parseNombre(l.prix) || 0), d.societe.devise)}
          </Text>
        </Carte>
      ))}
      {erreurs.lignes && <Text style={{ color: C.danger, fontSize: 12 }}>{erreurs.lignes}</Text>}

      <Text style={s.label}>Ajouter un article</Text>
      <View style={s.puces}>
        {d.produits.map((p) => (
          <Pressable key={p.id} onPress={() => ajouter(p)} style={s.puce}>
            <Text style={s.puceTexte}>+ {p.nom}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => ajouter()} style={[s.puce, { borderStyle: 'dashed' }]}>
          <Text style={s.puceTexte}>+ Ligne libre</Text>
        </Pressable>
      </View>

      <Carte>
        <LigneInfo label="Total HT" valeur={fMontant(total, d.societe.devise)} gras />
        {d.societe.tva > 0 && (
          <LigneInfo label={`Total TTC (TVA ${d.societe.tva} %)`} valeur={fMontant(total * (1 + d.societe.tva / 100), d.societe.devise)} />
        )}
      </Carte>

      <Champ label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Instructions de livraison, contact sur site…" />
      <Bouton titre={existante ? 'Enregistrer les modifications' : 'Enregistrer le bon de commande'} icone="checkmark" onPress={enregistrer} />
    </Ecran>
  );
}
