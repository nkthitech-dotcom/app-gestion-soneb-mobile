import { Alert, Platform } from 'react-native';

export function confirmer(titre: string, message: string, onOk: () => void, libelleOk = 'Confirmer') {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titre}\n\n${message}`)) onOk();
    return;
  }
  Alert.alert(titre, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: libelleOk, style: 'destructive', onPress: onOk },
  ]);
}

export function informer(titre: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${titre}\n\n${message}`);
    return;
  }
  Alert.alert(titre, message);
}
