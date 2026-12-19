import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Bouton, Champ, Ecran, Titre } from '../components/ui';
import { parseNombre } from '../lib/calc';
import { informer } from '../lib/dialogues';
import { useData } from '../lib/store';
import type { Societe } from '../lib/types';

export default function EcranSociete() {
  const { d, majSociete } = useData();
  const [f, setF] = useState({
    ...d.societe,
    tva: String(d.societe.tva).replace('.', ','),
    delaiPaiementJours: String(d.societe.delaiPaiementJours),
  });
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const enregistrer = () => {
    const tva = parseNombre(f.tva);
    const delai = parseInt(f.delaiPaiementJours, 10);
    if (!f.nom.trim()) return informer('Nom obligatoire', 'Saisissez le nom de la société.');
    if (!(tva >= 0 && tva < 100)) return informer('TVA invalide', 'Saisissez un pourcentage entre 0 et 99.');
    if (!(delai >= 0)) return informer('Délai invalide', 'Saisissez un nombre de jours.');
    const s: Societe = {
      ...f,
      nom: f.nom.trim(),
      devise: f.devise.trim() || 'MRU',
      prefixeFacture: f.prefixeFacture.trim() || 'FAC',
      prefixeBL: f.prefixeBL.trim() || 'BL',
      tva,
      delaiPaiementJours: delai,
    };
    majSociete(s);
    router.back();
  };

  return (
    <Ecran>
      <Titre>En-tête des documents</Titre>
      <Champ label="Nom de la société *" value={f.nom} onChangeText={set('nom')} />
      <Champ label="Adresse" value={f.adresse} onChangeText={set('adresse')} multiline />
      <Champ label="Téléphone" value={f.telephone} onChangeText={set('telephone')} keyboardType="phone-pad" />
      <Champ label="E-mail" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Champ label="NIF" value={f.nif} onChangeText={set('nif')} />
        </View>
        <View style={{ flex: 1 }}>
          <Champ label="RC" value={f.rc} onChangeText={set('rc')} />
        </View>
      </View>
      <Champ label="Coordonnées bancaires (sur la facture)" value={f.banque} onChangeText={set('banque')} multiline placeholder="Banque, IBAN / RIB" />

      <Titre>Facturation</Titre>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Champ label="Devise" value={f.devise} onChangeText={set('devise')} autoCapitalize="characters" />
        </View>
        <View style={{ flex: 1 }}>
          <Champ label="TVA (%)" value={f.tva} onChangeText={set('tva')} keyboardType="decimal-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Champ label="Paiement (jours)" value={f.delaiPaiementJours} onChangeText={set('delaiPaiementJours')} keyboardType="number-pad" />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Champ label="Préfixe factures" value={f.prefixeFacture} onChangeText={set('prefixeFacture')} autoCapitalize="characters" />
        </View>
        <View style={{ flex: 1 }}>
          <Champ label="Préfixe BL" value={f.prefixeBL} onChangeText={set('prefixeBL')} autoCapitalize="characters" />
        </View>
      </View>
      <Bouton titre="Enregistrer" icone="checkmark" onPress={enregistrer} />
    </Ecran>
  );
}
