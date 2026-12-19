import { router, useNavigation } from 'expo-router';
import React, { useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CarteCommande } from '../../components/CarteCommande';
import { C, Puces, Recherche, Vide } from '../../components/ui';
import { statut } from '../../lib/calc';
import { useData } from '../../lib/store';
import type { Statut } from '../../lib/types';

type Filtre = 'Toutes' | Statut;
const FILTRES: Filtre[] = ['Toutes', 'À traiter', 'Livrée', 'Facturée', 'Partiel', 'Payée'];

export default function Commandes() {
  const { d } = useData();
  const nav = useNavigation();
  const [q, setQ] = useState('');
  const [filtre, setFiltre] = useState<Filtre>('Toutes');

  useLayoutEffect(() => {
    nav.setOptions({
      headerRight: () => (
        <Pressable onPress={() => router.push('/commande/edition')} style={{ paddingHorizontal: 16 }} accessibilityLabel="Nouveau bon de commande">
          <Ionicons name="add" size={26} color="#fff" />
        </Pressable>
      ),
    });
  }, [nav]);

  const liste = useMemo(() => {
    const t = q.trim().toLowerCase();
    return d.commandes
      .filter((c) => filtre === 'Toutes' || statut(c, d.societe.tva) === filtre)
      .filter((c) => {
        if (!t) return true;
        const client = d.clients.find((x) => x.id === c.clientId);
        const site = client?.sites.find((x) => x.id === c.siteId)?.nom ?? '';
        return [c.numeroPO, client?.nom ?? '', site, c.facture?.numero ?? '', c.livraison?.numero ?? '']
          .some((v) => v.toLowerCase().includes(t));
      })
      .sort((a, b) => b.dateReception.localeCompare(a.dateReception));
  }, [d, q, filtre]);

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: C.fond }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Recherche value={q} onChangeText={setQ} placeholder="N° PO, client, site, facture…" />
          <Puces options={FILTRES.map((f) => ({ valeur: f, libelle: f }))} valeur={filtre} onChange={setFiltre} />
          <Text style={{ color: C.gris }}>{liste.length} commande(s)</Text>
        </View>
      }
      data={liste}
      keyExtractor={(c) => c.id}
      renderItem={({ item }) => <CarteCommande c={item} clients={d.clients} societe={d.societe} />}
      ListEmptyComponent={<Vide icone="document-text-outline" texte="Aucun bon de commande. Touchez + pour en saisir un." />}
    />
  );
}
