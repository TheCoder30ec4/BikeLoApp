import * as ImagePicker from 'expo-image-picker';
import type { UploadFile } from '@/src/api/types';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MSG_TOO_LARGE = 'Image too large (max 5 MB)';
export const MSG_TYPE = 'Only JPG or PNG images are allowed';
export const MSG_PERMISSION = 'Photo access is needed to add pictures';

export interface PickResult {
  files: UploadFile[];
  error?: string;
}

/** Opens the library for up to `max - current` images. Returns null when nothing can/was picked. */
export async function pickImages(max: number, current: number): Promise<PickResult | null> {
  const limit = max - current;
  if (limit <= 0) return null;
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return { files: [], error: MSG_PERMISSION };
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.7,
    allowsMultipleSelection: true,
    selectionLimit: limit,
  });
  if (res.canceled) return null;
  const files: UploadFile[] = [];
  let error: string | undefined;
  for (const a of res.assets.slice(0, limit)) {
    const name = a.fileName ?? a.uri.split('/').pop() ?? 'image.jpg';
    const type = a.mimeType ?? (/\.png$/i.test(name) ? 'image/png' : 'image/jpeg');
    if (type !== 'image/jpeg' && type !== 'image/png') error = MSG_TYPE;
    else if (typeof a.fileSize === 'number' && a.fileSize > MAX_IMAGE_BYTES) error = MSG_TOO_LARGE;
    else files.push({ uri: a.uri, name, type });
  }
  return { files, error };
}
