import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { aujourdhui } from './calc';
import type { Donnees } from './types';

export async function exporterSauvegarde(d: Donnees) {
  const json = JSON.stringify(d, null, 2);
  const nom = `gestion-soneb-${aujourdhui()}.json`;
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = nom;
    a.click();
    return;
  }
  const f = new File(Paths.cache, nom);
  if (f.exists) f.delete();
  f.create();
  await f.write(json);
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Sauvegarde Gestion SONEB' });
}

/** Retourne les données lues, ou null si l'utilisateur annule. Lève une erreur si le fichier est invalide. */
export async function importerSauvegarde(): Promise<Donnees | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', '*/*'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  const texte = Platform.OS === 'web' && asset.file ? await asset.file.text() : await new File(asset.uri).text();
  const d = JSON.parse(texte) as Donnees;
  if (d?.version !== 1 || !Array.isArray(d.commandes) || !Array.isArray(d.clients) || !d.societe) {
    throw new Error("Ce fichier n'est pas une sauvegarde Gestion SONEB.");
  }
  return d;
}
