import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Bouton, C, Carte, Champ, Ecran, s, Titre } from '../../components/ui';
import { uid } from '../../lib/calc';
import { confirmer, informer } from '../../lib/dialogues';
import { useData } from '../../lib/store';
import type { Site } from '../../lib/types';

export default function EditionClient() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { d, enregistrerClient, supprimerClient } = useData();
  const existant = d.clients.find((c) => c.id === id);

  const [nom, setNom] = useState(existant?.nom ?? '');
  const [contact, setContact] = useState(existant?.contact ?? '');
  const [email, setEmail] = useState(existant?.email ?? '');
  const [telephone, setTelephone] = useState(existant?.telephone ?? '');
  const [adresse, setAdresse] = useState(existant?.adresse ?? '');
  const [sites, setSites] = useState<Site[]>(existant?.sites ?? []);
  const [erreur, setErreur] = useState('');

  const enregistrer = () => {
    if (!nom.trim()) return setErreur('Le nom du client est obligatoire.');
    enregistrerClient({
      id: existant?.id ?? uid(),
      nom: nom.trim(),
      contact: contact.trim(),
      email: email.trim(),
      telephone: telephone.trim(),
      adresse: adresse.trim(),
      sites: sites.filter((x) => x.nom.trim()).map((x) => ({ ...x, nom: x.nom.trim() })),
    });
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: existant ? 'Modifier le client' : 'Nouveau client' }} />
      <Ecran>
        <Champ label="Nom / raison sociale *" value={nom} onChangeText={setNom} erreur={erreur} placeholder="Ex. Société ABC" />
        <Champ label="Personne à contacter" value={contact} onChangeText={setContact} />
        <Champ label="E-mail (envoi des factures)" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <Champ label="Téléphone" value={telephone} onChangeText={setTelephone} keyboardType="phone-pad" />
        <Champ label="Adresse de facturation" value={adresse} onChangeText={setAdresse} multiline />

        <Titre action={<Bouton titre="Ajouter" icone="add" variante="texte" onPress={() => setSites((x) => [...x, { id: uid(), nom: '' }])} />}>
          Sites de livraison
        </Titre>
        <Carte style={{ gap: 8 }}>
          {sites.length === 0 && <Text style={s.petit}>Aucun site. Ajoutez-en (siège, entrepôt, résidence…) pour les choisir sur les commandes.</Text>}
          {sites.map((site) => (
            <View key={site.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TextInput
                style={[s.input, { flex: 1 }]}
                value={site.nom}
                placeholder="Nom du site"
                placeholderTextColor="#94A3B8"
                onChangeText={(v) => setSites((x) => x.map((y) => (y.id === site.id ? { ...y, nom: v } : y)))}
              />
              <Pressable
                style={{ padding: 8 }}
                accessibilityLabel="Retirer le site"
                onPress={() => {
                  if (d.commandes.some((c) => c.siteId === site.id))
                    return informer('Site utilisé', 'Des commandes sont rattachées à ce site : renommez-le plutôt.');
                  setSites((x) => x.filter((y) => y.id !== site.id));
                }}
              >
                <Ionicons name="close-circle" size={22} color={C.gris} />
              </Pressable>
            </View>
          ))}
        </Carte>

        <Bouton titre="Enregistrer" icone="checkmark" onPress={enregistrer} />
        {existant && (
          <Bouton
            titre="Supprimer le client"
            variante="texte"
            onPress={() =>
              confirmer('Supprimer ce client ?', existant.nom, () => {
                if (supprimerClient(existant.id)) router.back();
                else informer('Suppression impossible', 'Ce client a des commandes. Supprimez-les d’abord.');
              }, 'Supprimer')
            }
          />
        )}
      </Ecran>
    </>
  );
}
