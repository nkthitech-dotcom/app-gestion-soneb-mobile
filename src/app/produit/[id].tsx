import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Bouton, Champ, Ecran } from '../../components/ui';
import { parseNombre, uid } from '../../lib/calc';
import { confirmer } from '../../lib/dialogues';
import { useData } from '../../lib/store';

export default function EditionProduit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { d, enregistrerProduit, supprimerProduit } = useData();
  const existant = d.produits.find((p) => p.id === id);

  const [nom, setNom] = useState(existant?.nom ?? '');
  const [unite, setUnite] = useState(existant?.unite ?? 'unité');
  const [prix, setPrix] = useState(existant ? String(existant.prix).replace('.', ',') : '');
  const [erreurs, setErreurs] = useState<{ nom?: string; prix?: string }>({});

  const enregistrer = () => {
    const p = parseNombre(prix);
    const e = { nom: nom.trim() ? undefined : 'Nom obligatoire.', prix: p >= 0 ? undefined : 'Prix invalide.' };
    setErreurs(e);
    if (e.nom || e.prix) return;
    enregistrerProduit({ id: existant?.id ?? uid(), nom: nom.trim(), unite: unite.trim() || 'unité', prix: p });
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: existant ? 'Modifier le produit' : 'Nouveau produit' }} />
      <Ecran>
        <Champ label="Désignation *" value={nom} onChangeText={setNom} erreur={erreurs.nom} placeholder="Ex. Bonbonne eau 19 L" />
        <Champ label="Unité" value={unite} onChangeText={setUnite} placeholder="bonbonne, pack, m³…" />
        <Champ label={`Prix unitaire HT (${d.societe.devise}) *`} value={prix} onChangeText={setPrix} keyboardType="decimal-pad" erreur={erreurs.prix} />
        <Bouton titre="Enregistrer" icone="checkmark" onPress={enregistrer} />
        {existant && (
          <Bouton
            titre="Supprimer le produit"
            variante="texte"
            onPress={() =>
              confirmer('Supprimer ce produit ?', 'Les commandes existantes gardent leurs lignes.', () => {
                supprimerProduit(existant.id);
                router.back();
              }, 'Supprimer')
            }
          />
        )}
      </Ecran>
    </>
  );
}
