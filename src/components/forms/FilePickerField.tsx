import React from 'react';
import { View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import type { UploadFile } from '@/src/api/types';
import { Button, Text } from '@/src/components/ui';
import { space } from '@/src/theme/tokens';
import { ALLOWED_DOC_TYPES, toUploadFile } from './validators';

export function FilePickerField({
  label,
  file,
  onChange,
  error,
  onError,
  disabled,
}: {
  label: string;
  file: UploadFile | null;
  onChange(f: UploadFile | null): void;
  error?: string | null;
  onError(msg: string | null): void;
  disabled?: boolean;
}) {
  const accept = (r: { uri: string; name?: string | null; fileName?: string | null; mimeType?: string | null; size?: number | null; fileSize?: number | null }) => {
    const res = toUploadFile(r);
    if ('error' in res) {
      onError(res.error);
      return;
    }
    onError(null);
    onChange(res.file);
  };

  const pickPdf = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: ALLOWED_DOC_TYPES, copyToCacheDirectory: true });
      if (!r.canceled && r.assets?.[0]) accept(r.assets[0]);
    } catch {
      onError('Could not open the file picker');
    }
  };

  const pickPhoto = async () => {
    try {
      const opts = { mediaTypes: ['images'] as ImagePicker.MediaType[], allowsEditing: false, quality: 0.7 };
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      const r = perm.granted ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (!r.canceled && r.assets?.[0]) accept(r.assets[0]);
    } catch {
      onError('Could not open the camera or photos');
    }
  };

  return (
    <View style={{ gap: space.sm }}>
      <Text variant="small" weight="semibold">
        {label}
      </Text>
      <Button testID="insurance-pick-pdf" title="Choose PDF" variant="secondary" onPress={pickPdf} disabled={disabled} />
      <Button testID="insurance-pick-photo" title="Take/Choose photo" variant="secondary" onPress={pickPhoto} disabled={disabled} />
      {file ? (
        <Text testID="insurance-file-name" variant="small" color="muted">
          {file.name}
        </Text>
      ) : null}
      {error ? (
        <Text variant="small" color="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
