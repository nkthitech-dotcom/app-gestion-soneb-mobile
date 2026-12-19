import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { CarteCommande } from '../../components/CarteCommande';
import { Bouton, C, Carte, Ecran, Ligne, s, Titre, Vide } from '../../components/ui';
import { aujourdhui, enRetard, fMontant, resteAPayer, statut, totalTTC } from '../../lib/calc';
import { useData } from '../../lib/store';

function Kpi({ libelle, valeur, icone, couleur }: { libelle: string; valeur: string; icone: keyof typeof Ionicons.glyphMap; couleur: string }) {
  return (
    <Carte style={{ flex: 1, minWidth: '45%' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name={icone} size={16} color={couleur} />
        <Text style={s.petit}>{libelle}</Text>
      </View>
      <Text style={{ fontSize: 20, fontWeight: '800', color: C.texte }} numberOfLines={1} adjustsFontSizeToFit>
        {valeur}
      </Text>
    </Carte>
  );
}

export default function Accueil() {
  const { d } = useData();
  const { tva, devise } = d.societe;

  const st = useMemo(() => {
    const mois = aujourdhui().slice(0, 7);
    let aTraiter = 0, aFacturer = 0, impaye = 0, retard = 0, factureMois = 0, encaisseMois = 0;
    const parClient = new Map<string, number>();
    for (const c of d.commandes) {
      const stt = statut(c, tva);
      if (stt === 'À traiter') aTraiter++;
      if (stt === 'Livrée') aFacturer++;
      if (c.facture) {
        const r = resteAPayer(c, tva);
        impaye += r;
        if (r > 0) parClient.set(c.clientId, (parClient.get(c.clientId) ?? 0) + r);
        if (enRetard(c, tva)) retard++;
        if (c.facture.date.startsWith(mois)) factureMois += totalTTC(c, tva);
      }
      for (const p of c.paiements) if (p.date.startsWith(mois)) encaisseMois += p.montant;
    }
    const actions = d.commandes
      .filter((c) => ['À traiter', 'Livrée'].includes(statut(c, tva)) || enRetard(c, tva))
      .sort((a, b) => (a.echeance || a.dateReception).localeCompare(b.echeance || b.dateReception))
      .slice(0, 6);
    return { aTraiter, aFacturer, impaye, retard, factureMois, encaisseMois, parClient, actions };
  }, [d.commandes, tva]);

  return (
    <Ecran>
      <Bouton titre="Nouveau bon de commande" icone="add-circle-outline" onPress={() => router.push('/commande/edition')} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Kpi libelle="À livrer" valeur={String(st.aTraiter)} icone="cube-outline" couleur="#D97706" />
        <Kpi libelle="À facturer" valeur={String(st.aFacturer)} icone="document-outline" couleur="#2563EB" />
        <Kpi libelle="Impayés" valeur={fMontant(st.impaye, devise)} icone="wallet-outline" couleur="#7C3AED" />
        <Kpi libelle="Factures en retard" valeur={String(st.retard)} icone="alert-circle-outline" couleur={C.danger} />
      </View>

      <Carte>
        <Text style={s.h1}>Ce mois-ci</Text>
        <Ligne label="Facturé" valeur={fMontant(st.factureMois, devise)} />
        <Ligne label="Encaissé" valeur={fMontant(st.encaisseMois, devise)} gras />
      </Carte>

      {st.parClient.size > 0 && (
        <>
          <Titre>Reste à encaisser par client</Titre>
          <Carte>
            {[...st.parClient.entries()].map(([id, montant]) => (
              <Ligne key={id} label={d.clients.find((c) => c.id === id)?.nom ?? '—'} valeur={fMontant(montant, devise)} />
            ))}
          </Carte>
        </>
      )}

      <Titre>À faire</Titre>
      {st.actions.length === 0 ? (
        <Vide icone="checkmark-done-circle-outline" texte="Rien en attente. Les nouveaux bons de commande apparaîtront ici." />
      ) : (
        st.actions.map((c) => <CarteCommande key={c.id} c={c} clients={d.clients} societe={d.societe} />)
      )}
    </Ecran>
  );
}
