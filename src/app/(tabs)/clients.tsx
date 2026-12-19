import { Ionicons } from '@expo/vector-icons';
import { router, useNavigation } from 'expo-router';
import React, { useLayoutEffect } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { C, Carte, s, Vide } from '../../components/ui';
import { fMontant, resteAPayer } from '../../lib/calc';
import { useData } from '../../lib/store';

export default function Clients() {
  const { d } = useData();
  const nav = useNavigation();

  useLayoutEffect(() => {
    nav.setOptions({
      headerRight: () => (
        <Pressable onPress={() => router.push('/client/nouveau')} style={{ paddingHorizontal: 16 }} accessibilityLabel="Nouveau client">
          <Ionicons name="add" size={26} color="#fff" />
        </Pressable>
      ),
    });
  }, [nav]);

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: C.fond }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}
      data={[...d.clients].sort((a, b) => a.nom.localeCompare(b.nom))}
      keyExtractor={(c) => c.id}
      renderItem={({ item: c }) => {
        const cmds = d.commandes.filter((x) => x.clientId === c.id);
        const reste = cmds.reduce((sum, x) => sum + (x.facture ? resteAPayer(x, d.societe.tva) : 0), 0);
        return (
          <Carte onPress={() => router.push(`/client/${c.id}`)}>
            <Text style={s.h1}>{c.nom}</Text>
            {c.sites.length > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="location-outline" size={14} color={C.gris} />
                <Text style={s.petit} numberOfLines={1}>
                  {c.sites.map((x) => x.nom).join(' · ')}
                </Text>
              </View>
            )}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={s.petit}>{cmds.length} commande(s)</Text>
              {reste > 0 && <Text style={{ color: C.danger, fontWeight: '700' }}>Doit {fMontant(reste, d.societe.devise)}</Text>}
            </View>
          </Carte>
        );
      }}
      ListEmptyComponent={<Vide icone="business-outline" texte="Aucun client. Touchez + pour en ajouter un." />}
    />
  );
}
