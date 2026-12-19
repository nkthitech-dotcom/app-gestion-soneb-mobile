import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { COULEURS_STATUT } from '../lib/calc';
import type { Statut } from '../lib/types';

export const C = {
  primaire: '#0B5FA5',
  primaireClair: '#E6F0FA',
  fond: '#F3F6FA',
  carte: '#FFFFFF',
  texte: '#0F172A',
  gris: '#64748B',
  bord: '#E2E8F0',
  danger: '#DC2626',
  succes: '#059669',
};

export function Ecran({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.fond }}
      contentContainerStyle={[{ padding: 16, paddingBottom: 48, gap: 12 }, style]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Carte({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.carte, style, pressed && { opacity: 0.7 }]}>
        {children}
      </Pressable>
    );
  return <View style={[s.carte, style]}>{children}</View>;
}

export function Titre({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <View style={s.titreRow}>
      <Text style={s.titre}>{children}</Text>
      {action}
    </View>
  );
}

export function Ligne({ label, valeur, gras }: { label: string; valeur: React.ReactNode; gras?: boolean }) {
  return (
    <View style={s.ligne}>
      <Text style={s.ligneLabel}>{label}</Text>
      <Text style={[s.ligneValeur, gras && { fontWeight: '700' }]}>{valeur}</Text>
    </View>
  );
}

type BoutonProps = {
  titre: string;
  onPress: () => void;
  icone?: keyof typeof Ionicons.glyphMap;
  variante?: 'plein' | 'contour' | 'danger' | 'texte';
  desactive?: boolean;
  style?: ViewStyle;
};

export function Bouton({ titre, onPress, icone, variante = 'plein', desactive, style }: BoutonProps) {
  const couleur = variante === 'danger' ? C.danger : C.primaire;
  const plein = variante === 'plein' || variante === 'danger';
  return (
    <Pressable
      onPress={onPress}
      disabled={desactive}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.bouton,
        plein && { backgroundColor: couleur },
        variante === 'contour' && { borderWidth: 1.5, borderColor: couleur, backgroundColor: C.carte },
        variante === 'texte' && { paddingHorizontal: 6 },
        (pressed || desactive) && { opacity: 0.55 },
        style,
      ]}
    >
      {icone && <Ionicons name={icone} size={18} color={plein ? '#fff' : couleur} />}
      {titre ? <Text style={[s.boutonTexte, { color: plein ? '#fff' : couleur }]}>{titre}</Text> : null}
    </Pressable>
  );
}

export function Champ({ label, erreur, ...props }: TextInputProps & { label: string; erreur?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#94A3B8"
        {...props}
        style={[s.input, props.multiline && { minHeight: 80, textAlignVertical: 'top' }, erreur && { borderColor: C.danger }, props.style]}
      />
      {erreur ? <Text style={{ color: C.danger, fontSize: 12 }}>{erreur}</Text> : null}
    </View>
  );
}

export function Puces<T extends string>({
  label,
  options,
  valeur,
  onChange,
}: {
  label?: string;
  options: { valeur: T; libelle: string }[];
  valeur: T | undefined;
  onChange: (v: T) => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      {label && <Text style={s.label}>{label}</Text>}
      <View style={s.puces}>
        {options.map((o) => {
          const actif = o.valeur === valeur;
          return (
            <Pressable
              key={o.valeur}
              onPress={() => onChange(o.valeur)}
              style={[s.puce, actif && { backgroundColor: C.primaire, borderColor: C.primaire }]}
            >
              <Text style={[s.puceTexte, actif && { color: '#fff' }]}>{o.libelle}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function BadgeStatut({ statut, retard }: { statut: Statut; retard?: boolean }) {
  const couleur = retard ? C.danger : COULEURS_STATUT[statut];
  return (
    <View style={[s.badge, { backgroundColor: couleur + '1A' }]}>
      <Text style={[s.badgeTexte, { color: couleur }]}>{retard ? 'En retard' : statut}</Text>
    </View>
  );
}

export function Vide({ icone, texte }: { icone: keyof typeof Ionicons.glyphMap; texte: string }) {
  return (
    <View style={{ alignItems: 'center', padding: 32, gap: 8 }}>
      <Ionicons name={icone} size={40} color="#CBD5E1" />
      <Text style={{ color: C.gris, textAlign: 'center' }}>{texte}</Text>
    </View>
  );
}

export function Recherche(props: TextInputProps) {
  return (
    <View style={s.recherche}>
      <Ionicons name="search" size={18} color={C.gris} />
      <TextInput placeholderTextColor="#94A3B8" style={{ flex: 1, paddingVertical: 10, fontSize: 15, color: C.texte }} {...props} />
    </View>
  );
}

export const s = StyleSheet.create({
  carte: {
    backgroundColor: C.carte,
    borderRadius: 14,
    padding: 14,
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.bord,
  },
  titreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  titre: { fontSize: 13, fontWeight: '700', color: C.gris, textTransform: 'uppercase', letterSpacing: 0.5 },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  ligneLabel: { color: C.gris, fontSize: 14 },
  ligneValeur: { color: C.texte, fontSize: 14, flexShrink: 1, textAlign: 'right' },
  bouton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  boutonTexte: { fontWeight: '700', fontSize: 15 },
  label: { fontSize: 13, fontWeight: '600', color: C.texte },
  input: {
    backgroundColor: C.carte,
    borderWidth: 1,
    borderColor: C.bord,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: C.texte,
  },
  puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  puce: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.bord,
    backgroundColor: C.carte,
  },
  puceTexte: { color: C.texte, fontSize: 14, fontWeight: '500' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' },
  badgeTexte: { fontSize: 12, fontWeight: '700' },
  recherche: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.carte,
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: C.bord,
  },
  h1: { fontSize: 17, fontWeight: '700', color: C.texte },
  petit: { fontSize: 13, color: C.gris },
});
