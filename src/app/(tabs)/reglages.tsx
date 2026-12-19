import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Bouton, C, Carte, Ecran, s, Titre } from '../../components/ui';
import { fMontant } from '../../lib/calc';
import { confirmer, informer } from '../../lib/dialogues';
import { exporterSauvegarde, importerSauvegarde } from '../../lib/sauvegarde';
import { donneesInitiales, useData } from '../../lib/store';

export default function Reglages() {
  const { d, remplacerTout, chargerDemo } = useData();

  const importer = async () => {
    try {
      const nd = await importerSauvegarde();
      if (!nd) return;
      confirmer(
        'Restaurer la sauvegarde ?',
        `${nd.commandes.length} commande(s) et ${nd.clients.length} client(s). Les données actuelles de ce téléphone seront remplacées.`,
        () => remplacerTout(nd),
        'Restaurer',
      );
    } catch (e) {
      informer('Import impossible', e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <Ecran>
      <Titre>Société</Titre>
      <Carte onPress={() => router.push('/societe')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={s.h1}>{d.societe.nom || 'Ma société'}</Text>
            <Text style={s.petit}>
              Devise {d.societe.devise} · TVA {d.societe.tva} % · paiement à {d.societe.delaiPaiementJours} j
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.gris} />
        </View>
      </Carte>

      <Titre action={<Bouton titre="Ajouter" icone="add" variante="texte" onPress={() => router.push('/produit/nouveau')} />}>
        Produits et tarifs
      </Titre>
      <Carte>
        {d.produits.length === 0 && <Text style={s.petit}>Aucun produit.</Text>}
        {d.produits.map((p, i) => (
          <Text
            key={p.id}
            onPress={() => router.push(`/produit/${p.id}`)}
            style={[{ paddingVertical: 8, color: C.texte }, i > 0 && { borderTopWidth: 1, borderTopColor: C.bord }]}
          >
            {p.nom}
            <Text style={s.petit}>
              {'  '}
              {fMontant(p.prix, d.societe.devise)} / {p.unite}
            </Text>
          </Text>
        ))}
      </Carte>

      <Titre>Sauvegarde</Titre>
      <Carte style={{ gap: 10 }}>
        <Text style={s.petit}>
          Les données sont enregistrées sur ce téléphone. Exportez régulièrement une sauvegarde (e-mail, Drive…) pour ne rien perdre
          ou pour passer sur un autre appareil.
        </Text>
        <Bouton titre="Exporter une sauvegarde" icone="cloud-upload-outline" variante="contour" onPress={() => exporterSauvegarde(d).catch((e) => informer('Erreur', String(e)))} />
        <Bouton titre="Restaurer une sauvegarde" icone="cloud-download-outline" variante="contour" onPress={importer} />
      </Carte>

      <Titre>Démonstration</Titre>
      <Carte style={{ gap: 10 }}>
        <Bouton
          titre="Ajouter des commandes de démo"
          icone="flask-outline"
          variante="contour"
          onPress={() => confirmer('Données de démonstration', 'Ajouter 5 commandes fictives (PO-DEMO-…) ?', chargerDemo, 'Ajouter')}
        />
        <Bouton
          titre="Tout effacer"
          icone="trash-outline"
          variante="danger"
          onPress={() =>
            confirmer('Tout effacer ?', 'Toutes les commandes, factures et clients de ce téléphone seront supprimés.', () =>
              remplacerTout(donneesInitiales()),
            'Effacer')
          }
        />
      </Carte>
      <Text style={[s.petit, { textAlign: 'center' }]}>Gestion SONEB · v1.0.0</Text>
    </Ecran>
  );
}
