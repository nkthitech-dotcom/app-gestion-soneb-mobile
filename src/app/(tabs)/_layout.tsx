import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import type { ColorValue } from 'react-native';
import { C } from '../../components/ui';

type Icone = keyof typeof Ionicons.glyphMap;

const onglet = (titre: string, icone: Icone) => ({
  title: titre,
  tabBarIcon: ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={icone} color={color as string} size={size} />,
});

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.primaire },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: C.primaire,
        tabBarInactiveTintColor: C.gris,
      }}
    >
      <Tabs.Screen name="index" options={{ ...onglet('Accueil', 'speedometer-outline'), headerTitle: 'Gestion SONEB' }} />
      <Tabs.Screen name="commandes" options={onglet('Commandes', 'document-text-outline')} />
      <Tabs.Screen name="factures" options={onglet('Factures', 'receipt-outline')} />
      <Tabs.Screen name="clients" options={onglet('Clients', 'business-outline')} />
      <Tabs.Screen name="reglages" options={onglet('Réglages', 'settings-outline')} />
    </Tabs>
  );
}
