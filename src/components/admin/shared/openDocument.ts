import { Linking } from 'react-native';
import * as Sharing from 'expo-sharing';
import type { DocumentKind } from '@/src/api/types';

const mimeFor = (uri: string) => (/\.(png)$/i.test(uri) ? 'image/png' : /\.(jpe?g)$/i.test(uri) ? 'image/jpeg' : 'application/pdf');

/** Opens a downloaded document in the system share sheet; falls back to Linking when sharing is unavailable. */
export async function openDocument(uri: string, kind: DocumentKind): Promise<void> {
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: mimeFor(uri), dialogTitle: kind === 'invoice' ? 'Invoice' : 'RC card' });
    return;
  }
  await Linking.openURL(uri);
}
