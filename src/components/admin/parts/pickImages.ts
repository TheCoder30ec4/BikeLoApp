import * as ImagePicker from 'expo-image-picker';
import type { UploadFile } from '@/src/api/types';

export type PickResult = { files: UploadFile[]; error?: string };

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Opens the library for up to `max - current` images. Returns picked files or a user-facing error. */
export async function pickImages(max: number, current: number): Promise<PickResult> {
  const room = max - current;
  if (room <= 0) return { files: [] };
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return { files: [], error: 'Photo access is needed to add pictures' };
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.7,
    allowsMultipleSelection: true,
    selectionLimit: room,
  });
  if (res.canceled) return { files: [] };
  const files: UploadFile[] = [];
  for (const a of res.assets.slice(0, room)) {
    const name = a.fileName ?? a.uri.split('/').pop() ?? 'image.jpg';
    const type = a.mimeType ?? (/\.png$/i.test(name) ? 'image/png' : 'image/jpeg');
    if (type !== 'image/jpeg' && type !== 'image/png') return { files: [], error: 'Only JPG or PNG images are allowed' };
    if (typeof a.fileSize === 'number' && a.fileSize > MAX_IMAGE_BYTES) return { files: [], error: 'Image too large (max 5 MB)' };
    files.push({ uri: a.uri, name, type });
  }
  return { files };
}
