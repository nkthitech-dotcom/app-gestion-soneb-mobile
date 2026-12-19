import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { C } from '../components/ui';
import { DataProvider, useData } from '../lib/store';

function Contenu() {
  const { pret } = useData();
  if (!pret)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.fond }}>
        <ActivityIndicator color={C.primaire} size="large" />
      </View>
    );
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: C.primaire },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
        headerBackTitle: 'Retour',
        contentStyle: { backgroundColor: C.fond },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="commande/[id]" options={{ title: 'Commande' }} />
      <Stack.Screen name="commande/edition" options={{ title: 'Bon de commande', presentation: 'modal' }} />
      <Stack.Screen name="client/[id]" options={{ title: 'Client', presentation: 'modal' }} />
      <Stack.Screen name="produit/[id]" options={{ title: 'Produit', presentation: 'modal' }} />
      <Stack.Screen name="societe" options={{ title: 'Ma société' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <DataProvider>
        <StatusBar style="light" />
        <Contenu />
      </DataProvider>
    </SafeAreaProvider>
  );
}
