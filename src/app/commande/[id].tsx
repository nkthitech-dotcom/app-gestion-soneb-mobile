import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BadgeStatut, Bouton, C, Carte, Champ, Ecran, Ligne, Puces, s, Titre, Vide } from '../../components/ui';
import {
  aujourdhui,
  dateValide,
  enRetard,
  fDate,
  fMontant,
  fNombre,
  montantTVA,
  parseNombre,
  resteAPayer,
  statut,
  totalHT,
  totalPaye,
  totalTTC,
} from '../../lib/calc';
import { confirmer, informer } from '../../lib/dialogues';
import { imprimerDocument, partagerDocument } from '../../lib/documents';
import { useData } from '../../lib/store';
import { MODES_PAIEMENT, type ModePaiement } from '../../lib/types';

function Etape({ n, titre, fait }: { n: number; titre: string; fait: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: fait ? C.succes : C.primaireClair,
        }}
      >
        {fait ? <Ionicons name="checkmark" size={16} color="#fff" /> : <Text style={{ color: C.primaire, fontWeight: '700' }}>{n}</Text>}
      </View>
      <Text style={s.h1}>{titre}</Text>
    </View>
  );
}

export default function DetailCommande() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { d, livrer, annulerLivraison, facturer, annulerFacture, ajouterPaiement, supprimerPaiement, supprimerCommande } = useData();
  const c = d.commandes.find((x) => x.id === id);
  const { tva, devise } = d.societe;

  const [dateBL, setDateBL] = useState(aujourdhui());
  const [recep, setRecep] = useState('');
  const [dateFac, setDateFac] = useState(aujourdhui());
  const [montant, setMontant] = useState('');
  const [datePaie, setDatePaie] = useState(aujourdhui());
  const [mode, setMode] = useState<ModePaiement>('Virement');
  const [ref, setRef] = useState('');
  const [occupe, setOccupe] = useState(false);

  if (!c) return <Vide icone="alert-circle-outline" texte="Commande introuvable." />;

  const client = d.clients.find((x) => x.id === c.clientId);
  const site = client?.sites.find((x) => x.id === c.siteId);
  const reste = resteAPayer(c, tva);

  const doc = async (type: 'facture' | 'bl', action: 'partager' | 'imprimer') => {
    setOccupe(true);
    try {
      await (action === 'partager' ? partagerDocument : imprimerDocument)(type, c, client, d.societe);
    } catch (e) {
      informer('Erreur', e instanceof Error ? e.message : String(e));
    } finally {
      setOccupe(false);
    }
  };

  const validerPaiement = () => {
    const m = parseNombre(montant || String(reste));
    if (!(m > 0)) return informer('Montant invalide', 'Saisissez un montant supérieur à 0.');
    if (!dateValide(datePaie)) return informer('Date invalide', 'Format attendu : AAAA-MM-JJ');
    if (m > reste + 0.001)
      return informer('Montant trop élevé', `Le reste à payer est de ${fMontant(reste, devise)}.`);
    ajouterPaiement(c.id, { montant: m, date: datePaie, mode, reference: ref.trim() });
    setMontant('');
    setRef('');
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: c.numeroPO,
          headerRight: () => (
            <Pressable onPress={() => router.push({ pathname: '/commande/edition', params: { id: c.id } })} style={{ paddingHorizontal: 8 }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Modifier</Text>
            </Pressable>
          ),
        }}
      />
      <Ecran>
        <Carte>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[s.h1, { flex: 1 }]}>{client?.nom ?? 'Client supprimé'}</Text>
            <BadgeStatut statut={statut(c, tva)} retard={enRetard(c, tva)} />
          </View>
          {site && <Ligne label="Site" valeur={site.nom} />}
          <Ligne label="Bon de commande" valeur={c.numeroPO} />
          <Ligne label="Reçu le" valeur={fDate(c.dateReception)} />
          {c.echeance ? <Ligne label="Livraison souhaitée" valeur={fDate(c.echeance)} /> : null}
          {c.notes ? <Text style={[s.petit, { marginTop: 4 }]}>{c.notes}</Text> : null}
        </Carte>

        <Titre>Articles</Titre>
        <Carte>
          {c.lignes.map((l) => (
            <View key={l.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingVertical: 4 }}>
              <Text style={{ flex: 1, color: C.texte }}>
                {l.designation}
                <Text style={s.petit}>
                  {'\n'}
                  {fNombre(l.quantite)} {l.unite} × {fMontant(l.prix, devise)}
                </Text>
              </Text>
              <Text style={{ color: C.texte, fontWeight: '600' }}>{fMontant(l.quantite * l.prix, devise)}</Text>
            </View>
          ))}
          <View style={{ height: 1, backgroundColor: C.bord, marginVertical: 4 }} />
          <Ligne label="Total HT" valeur={fMontant(totalHT(c), devise)} />
          {tva > 0 && <Ligne label={`TVA ${tva} %`} valeur={fMontant(montantTVA(c, tva), devise)} />}
          <Ligne label="Total TTC" valeur={fMontant(totalTTC(c, tva), devise)} gras />
        </Carte>

        {/* 1. Livraison */}
        <Carte style={{ gap: 10 }}>
          <Etape n={1} titre="Livraison (BL)" fait={!!c.livraison} />
          {c.livraison ? (
            <>
              <Ligne label="N° BL" valeur={c.livraison.numero} gras />
              <Ligne label="Livré le" valeur={fDate(c.livraison.date)} />
              {c.livraison.receptionnaire ? <Ligne label="Reçu par" valeur={c.livraison.receptionnaire} /> : null}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Bouton style={{ flex: 1 }} titre="Envoyer le BL" icone="share-outline" desactive={occupe} onPress={() => doc('bl', 'partager')} />
                <Bouton titre="" icone="print-outline" variante="contour" desactive={occupe} onPress={() => doc('bl', 'imprimer')} />
              </View>
              {!c.facture && (
                <Bouton
                  titre="Annuler la livraison"
                  variante="texte"
                  onPress={() => confirmer('Annuler la livraison ?', `Le BL ${c.livraison!.numero} sera retiré de cette commande.`, () => annulerLivraison(c.id))}
                />
              )}
            </>
          ) : (
            <>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Champ label="Date de livraison" value={dateBL} onChangeText={setDateBL} placeholder="AAAA-MM-JJ" />
                </View>
                <View style={{ flex: 1.3 }}>
                  <Champ label="Réceptionnaire" value={recep} onChangeText={setRecep} placeholder="Nom sur site" />
                </View>
              </View>
              <Bouton
                titre="Marquer livrée et créer le BL"
                icone="cube-outline"
                onPress={() => (dateValide(dateBL) ? livrer(c.id, dateBL, recep.trim()) : informer('Date invalide', 'Format attendu : AAAA-MM-JJ'))}
              />
            </>
          )}
        </Carte>

        {/* 2. Facture */}
        <Carte style={{ gap: 10 }}>
          <Etape n={2} titre="Facture" fait={!!c.facture} />
          {c.facture ? (
            <>
              <Ligne label="N° facture" valeur={c.facture.numero} gras />
              <Ligne label="Date" valeur={fDate(c.facture.date)} />
              <Ligne label="Échéance" valeur={fDate(c.facture.echeance)} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Bouton style={{ flex: 1 }} titre="Envoyer la facture" icone="share-outline" desactive={occupe} onPress={() => doc('facture', 'partager')} />
                <Bouton titre="" icone="print-outline" variante="contour" desactive={occupe} onPress={() => doc('facture', 'imprimer')} />
              </View>
              <Bouton
                titre="Annuler la facture"
                variante="texte"
                onPress={() =>
                  confirmer(
                    'Annuler la facture ?',
                    `La facture ${c.facture!.numero} et ses paiements seront retirés. Le numéro ne sera pas réutilisé.`,
                    () => annulerFacture(c.id),
                  )
                }
              />
            </>
          ) : (
            <>
              {!c.livraison && <Text style={s.petit}>Conseil : créez d’abord le BL pour le joindre à la facture.</Text>}
              <Champ label="Date de facture" value={dateFac} onChangeText={setDateFac} placeholder="AAAA-MM-JJ" />
              <Bouton
                titre="Créer la facture"
                icone="receipt-outline"
                onPress={() => (dateValide(dateFac) ? facturer(c.id, dateFac) : informer('Date invalide', 'Format attendu : AAAA-MM-JJ'))}
              />
            </>
          )}
        </Carte>

        {/* 3. Paiements */}
        {c.facture && (
          <Carte style={{ gap: 10 }}>
            <Etape n={3} titre="Paiement" fait={reste === 0 && totalPaye(c) > 0} />
            {c.paiements.map((p) => (
              <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.texte, fontWeight: '600' }}>{fMontant(p.montant, devise)}</Text>
                  <Text style={s.petit}>
                    {fDate(p.date)} · {p.mode}
                    {p.reference ? ` · ${p.reference}` : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={() => confirmer('Supprimer ce paiement ?', fMontant(p.montant, devise), () => supprimerPaiement(c.id, p.id))}
                  style={{ padding: 8 }}
                  accessibilityLabel="Supprimer le paiement"
                >
                  <Ionicons name="trash-outline" size={18} color={C.danger} />
                </Pressable>
              </View>
            ))}
            <Ligne label="Déjà réglé" valeur={fMontant(totalPaye(c), devise)} />
            <Ligne label="Reste à payer" valeur={fMontant(reste, devise)} gras />
            {reste > 0 && (
              <>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Champ label={`Montant (${devise})`} value={montant} onChangeText={setMontant} placeholder={fNombre(reste)} keyboardType="decimal-pad" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Champ label="Date" value={datePaie} onChangeText={setDatePaie} placeholder="AAAA-MM-JJ" />
                  </View>
                </View>
                <Puces options={MODES_PAIEMENT.map((m) => ({ valeur: m, libelle: m }))} valeur={mode} onChange={setMode} />
                <Champ label="Référence (n° virement, chèque…)" value={ref} onChangeText={setRef} />
                <Bouton titre="Enregistrer le paiement" icone="cash-outline" onPress={validerPaiement} />
              </>
            )}
          </Carte>
        )}

        <Bouton
          titre="Supprimer la commande"
          icone="trash-outline"
          variante="texte"
          style={{ marginTop: 8 }}
          onPress={() =>
            confirmer('Supprimer la commande ?', `PO ${c.numeroPO} — cette action est définitive.`, () => {
              router.back();
              supprimerCommande(c.id);
            }, 'Supprimer')
          }
        />
      </Ecran>
    </>
  );
}
