import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { enRetard, fDate, fMontant, statut, totalTTC } from '../lib/calc';
import type { Client, Commande, Societe } from '../lib/types';
import { BadgeStatut, C, Carte, s } from './ui';

export function CarteCommande({ c, clients, societe }: { c: Commande; clients: Client[]; societe: Societe }) {
  const client = clients.find((x) => x.id === c.clientId);
  const site = client?.sites.find((x) => x.id === c.siteId);
  return (
    <Carte onPress={() => router.push(`/commande/${c.id}`)}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={s.h1} numberOfLines={1}>
          {c.numeroPO}
        </Text>
        <BadgeStatut statut={statut(c, societe.tva)} retard={enRetard(c, societe.tva)} />
      </View>
      <Text style={{ color: C.texte }} numberOfLines={1}>
        {client?.nom ?? 'Client supprimé'}
        {site ? ` · ${site.nom}` : ''}
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={s.petit}>
          Reçu le {fDate(c.dateReception)}
          {c.facture ? ` · ${c.facture.numero}` : ''}
        </Text>
        <Text style={{ fontWeight: '700', color: C.texte }}>{fMontant(totalTTC(c, societe.tva), societe.devise)}</Text>
      </View>
    </Carte>
  );
}
