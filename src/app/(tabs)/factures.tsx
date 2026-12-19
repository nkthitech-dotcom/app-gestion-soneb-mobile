import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { BadgeStatut, C, Carte, Puces, Recherche, s, Vide } from '../../components/ui';
import { enRetard, fDate, fMontant, resteAPayer, statut, totalTTC } from '../../lib/calc';
import { useData } from '../../lib/store';

type Filtre = 'Toutes' | 'Impayées' | 'En retard' | 'Payées';

export default function Factures() {
  const { d } = useData();
  const { tva, devise } = d.societe;
  const [q, setQ] = useState('');
  const [filtre, setFiltre] = useState<Filtre>('Impayées');

  const factures = useMemo(() => d.commandes.filter((c) => c.facture), [d.commandes]);

  const liste = useMemo(() => {
    const t = q.trim().toLowerCase();
    return factures
      .filter((c) => {
        if (filtre === 'Impayées') return resteAPayer(c, tva) > 0;
        if (filtre === 'En retard') return enRetard(c, tva);
        if (filtre === 'Payées') return resteAPayer(c, tva) === 0;
        return true;
      })
      .filter((c) => {
        if (!t) return true;
        const client = d.clients.find((x) => x.id === c.clientId)?.nom ?? '';
        return [c.facture!.numero, c.numeroPO, client].some((v) => v.toLowerCase().includes(t));
      })
      .sort((a, b) => b.facture!.date.localeCompare(a.facture!.date));
  }, [factures, filtre, q, tva, d.clients]);

  const totalReste = liste.reduce((s, c) => s + resteAPayer(c, tva), 0);

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: C.fond }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Recherche value={q} onChangeText={setQ} placeholder="N° facture, PO, client…" />
          <Puces
            options={(['Impayées', 'En retard', 'Payées', 'Toutes'] as Filtre[]).map((f) => ({ valeur: f, libelle: f }))}
            valeur={filtre}
            onChange={setFiltre}
          />
          <Text style={{ color: C.gris }}>
            {liste.length} facture(s) · reste à encaisser {fMontant(totalReste, devise)}
          </Text>
        </View>
      }
      data={liste}
      keyExtractor={(c) => c.id}
      renderItem={({ item: c }) => {
        const client = d.clients.find((x) => x.id === c.clientId);
        const reste = resteAPayer(c, tva);
        return (
          <Carte onPress={() => router.push(`/commande/${c.id}`)}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={s.h1}>{c.facture!.numero}</Text>
              <BadgeStatut statut={statut(c, tva)} retard={enRetard(c, tva)} />
            </View>
            <Text style={{ color: C.texte }} numberOfLines={1}>
              {client?.nom ?? '—'} · PO {c.numeroPO}
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={s.petit}>
                Du {fDate(c.facture!.date)} · échéance {fDate(c.facture!.echeance)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={s.petit}>Total {fMontant(totalTTC(c, tva), devise)}</Text>
              <Text style={{ fontWeight: '700', color: reste > 0 ? C.danger : C.succes }}>
                {reste > 0 ? `Reste ${fMontant(reste, devise)}` : 'Soldée'}
              </Text>
            </View>
          </Carte>
        );
      }}
      ListEmptyComponent={<Vide icone="receipt-outline" texte="Aucune facture dans ce filtre." />}
    />
  );
}
