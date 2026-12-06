import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { useTheme } from '@/src/theme';
import { MaterialIcons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { imageUrl } from '@/src/lib/imageUrl';
import type { Bike, UploadFile } from '@/src/api/types';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

// Resize + compress to keep the multipart payload small enough to avoid 413 errors
// when several images are uploaded together.
const compressImage = async (uri: string): Promise<string> => {
  try {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1080 } }],
      { compress: 0.5, format: ImageManipulator.SaveFormat.JPEG }
    );
    return result.uri;
  } catch {
    return uri;
  }
};

export interface BikeFormValues {
  make: string;
  model_name: string;
  description: string;
  year: number;
  km_driven: number;
  ownership: number;
  price: number;
  insurance: boolean;
  is_new: boolean;
  is_ad: boolean;
  images: UploadFile[];
}

interface BikeFormProps {
  initialData?: Bike;
  onSubmit: (data: BikeFormValues) => void;
  isLoading: boolean;
  submitLabel: string;
}

export default function BikeForm({ initialData, onSubmit, isLoading, submitLabel }: BikeFormProps) {
  const { colors } = useTheme();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };

  const [formData, setFormData] = useState({
    make: initialData?.make || '',
    model_name: initialData?.model_name || '',
    year: initialData?.year?.toString() || '',
    km_driven: initialData?.km_driven?.toString() || '',
    ownership: initialData?.ownership?.toString() || '1',
    price: initialData?.price?.toString() || '',
    insurance: initialData?.insurance ?? true,
    is_new: initialData?.is_new ?? false,
    description: initialData?.description || '',
    is_ad: initialData?.is_ad ?? false,
  });
  const [picked, setPicked] = useState<UploadFile[]>([]);
  const existing = initialData?.images?.map((img) => imageUrl(img.url)) ?? [];

  const [showCategoryMenu, setShowCategoryMenu] = useState(false);
  useEffect(() => {
    if (initialData) {
      setFormData({
        make: initialData.make || '',
        model_name: initialData.model_name || '',
        year: initialData.year?.toString() || '',
        km_driven: initialData.km_driven?.toString() || '',
        ownership: initialData.ownership?.toString() || '1',
        price: initialData.price?.toString() || '',
        insurance: initialData.insurance ?? true,
        is_new: initialData.is_new ?? false,
        description: initialData.description || '',
        is_ad: initialData.is_ad ?? false,
      });
    }
  }, [initialData]);


  let categoryText = "Pre-Owned";
  if (formData.is_new) categoryText = "New Arrival";
  if (formData.is_ad) categoryText = "Advertisement Spot";

  const isAd = formData.is_ad;

  const handleSubmit = () => {
    if (!formData.model_name.trim()) {
      Alert.alert('Missing Field', 'Model Name is required.');
      return;
    }
    if (!isAd) {
      if (!formData.make.trim()) {
        Alert.alert('Missing Field', 'Manufacturer (Make) is required.');
        return;
      }
      if (!formData.year || parseInt(formData.year) === 0) {
        Alert.alert('Missing Field', 'Valid Manufacturing Year is required.');
        return;
      }
      if (!formData.price || parseInt(formData.price) === 0) {
        Alert.alert('Missing Field', 'Valid Price is required.');
        return;
      }
    }

    const data: BikeFormValues = {
      ...formData,
      make: isAd ? 'Advertisement' : formData.make,
      year: isAd ? 1900 : (parseInt(formData.year) || 0),
      km_driven: isAd ? 0 : (parseInt(formData.km_driven) || 0),
      ownership: isAd ? 1 : (parseInt(formData.ownership) || 1),
      price: isAd ? 0 : (parseInt(formData.price) || 0),
      insurance: isAd ? false : formData.insurance,
      images: isAd ? picked.slice(0, 1) : picked,
    };
    onSubmit(data);
  };

  const handlePickImage = async (mode: 'camera' | 'gallery') => {
    let result;
    if (mode === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Camera access is required to take photos.');
        return;
      }
      result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.2, // Drastically compress image to avoid 413 Payload Too Large from backend
      });
    } else {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Gallery access is required to select photos.');
        return;
      }
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.2, // Drastically compress image to avoid 413 Payload Too Large
      });
    }

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const maxImages = isAd ? 1 : 6;
      if (existing.length + picked.length >= maxImages) {
        Alert.alert('Limit reached', isAd ? 'Advertisement allows only 1 image.' : 'Maximum capacity of 6 images reached.');
        return;
      }
      const asset = result.assets[0];
      const newUri = await compressImage(asset.uri);
      const compressed = newUri !== asset.uri;
      const type = compressed ? 'image/jpeg' : asset.mimeType ?? 'image/jpeg';
      const ext = type.split('/')[1] === 'jpeg' ? 'jpg' : type.split('/')[1] ?? 'jpg';
      const name = compressed || !asset.fileName ? `bike_photo_${picked.length + 1}.${ext}` : asset.fileName;
      setPicked([...picked, { uri: newUri, name, type }]);
    }
  };

  const showImagePickerOptions = () => {
    Alert.alert(
      'Upload Photo',
      'Choose a method to upload your bike photo',
      [
        { text: 'Take Photo', onPress: () => handlePickImage('camera') },
        { text: 'Choose from Gallery', onPress: () => handlePickImage('gallery') },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setPicked(picked.filter((_, i) => i !== indexToRemove));
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

      {/* Primary Specifications Card */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.outlineVariant }]}>
        <View style={styles.cardHeaderRow}>
          <Feather name="info" size={24} color={theme.primary} />
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            {isAd ? 'Advertisement Details' : 'Primary Specifications'}
          </Text>
        </View>

        {/* Listing Category always visible */}
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: theme.text }]}>Listing Category</Text>
          <TouchableOpacity
            style={[styles.input, styles.pickerStyle, { backgroundColor: theme.surfaceContainerLow }]}
            onPress={() => setShowCategoryMenu(true)}
          >
            <Text style={{ color: theme.text }}>{categoryText}</Text>
            <MaterialIcons name="keyboard-arrow-down" size={20} color={theme.secondary} />
          </TouchableOpacity>
        </View>

        {/* Ad mode: only Model Name + Description */}
        {isAd ? (
          <>
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.text }]}>Ad Title (Model Name)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                value={formData.model_name}
                onChangeText={(text) => setFormData({ ...formData, model_name: text })}
                placeholder="e.g. Summer Sale — Royal Enfield"
                placeholderTextColor={theme.secondary}
              />
            </View>
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.text }]}>Ad Description</Text>
              <TextInput
                style={[styles.input, styles.textArea, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                multiline
                numberOfLines={5}
                placeholder="Write a short compelling description for this ad..."
                placeholderTextColor={theme.secondary}
              />
            </View>
          </>
        ) : (
          <>
            <View style={styles.row}>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.text }]}>Manufacturer (Make)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                  value={formData.make}
                  onChangeText={(text) => setFormData({ ...formData, make: text })}
                  placeholder="e.g. Royal Enfield"
                  placeholderTextColor={theme.secondary}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.text }]}>Model Name</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                  value={formData.model_name}
                  onChangeText={(text) => setFormData({ ...formData, model_name: text })}
                  placeholder="e.g. Classic 350"
                  placeholderTextColor={theme.secondary}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.checkboxContainer, { backgroundColor: theme.surfaceContainerLow }]}>
                <Switch
                  value={formData.insurance}
                  onValueChange={(val) => setFormData({ ...formData, insurance: val })}
                  trackColor={{ false: theme.surfaceContainerHighest, true: theme.primary }}
                />
                <Text style={[styles.checkboxLabel, { color: theme.text }]}>Valid Insurance Included</Text>
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.text }]}>Technical Description & Notes</Text>
              <TextInput
                style={[styles.input, styles.textArea, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                multiline
                numberOfLines={5}
                placeholder="Provide detailed information about the bike's history, condition, and special features..."
                placeholderTextColor={theme.secondary}
              />
            </View>
          </>
        )}
      </View>

      {/* Technical Attributes Card — hidden for ads */}
      {!isAd && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.outlineVariant }]}>
          <View style={styles.cardHeaderRow}>
            <MaterialCommunityIcons name="cog-outline" size={26} color={theme.primary} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>Technical Attributes</Text>
          </View>

          <View style={styles.row}>
            <View style={styles.flex1}>
              <Text style={[styles.label, { color: theme.text }]}>Manufacturing Year</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                value={formData.year}
                onChangeText={(text) => setFormData({ ...formData, year: text })}
                placeholder="2023"
                placeholderTextColor={theme.secondary}
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.flex1}>
              <Text style={[styles.label, { color: theme.text }]}>Total KM Driven</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                value={formData.km_driven}
                onChangeText={(text) => setFormData({ ...formData, km_driven: text })}
                placeholder="0"
                placeholderTextColor={theme.secondary}
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.flex1}>
              <Text style={[styles.label, { color: theme.text }]}>Number of Owners</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                value={formData.ownership}
                onChangeText={(text) => setFormData({ ...formData, ownership: text })}
                placeholder="1"
                placeholderTextColor={theme.secondary}
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.flex1}>
              <Text style={[styles.label, { color: theme.text }]}>Price (INR)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                value={formData.price}
                onChangeText={(text) => setFormData({ ...formData, price: text })}
                placeholder="Price in ₹"
                placeholderTextColor={theme.secondary}
                keyboardType="number-pad"
              />
            </View>
          </View>
        </View>
      )}

      {/* Visual Media Portfolio Card */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.outlineVariant }]}>
        <View style={styles.cardHeaderRow}>
          <MaterialCommunityIcons name="camera-outline" size={26} color={theme.primary} />
          <Text style={[styles.cardTitle, { color: theme.text }]}>Visual Media Portfolio</Text>
        </View>

        <TouchableOpacity
          style={[styles.uploadBox, { borderColor: theme.outlineVariant }]}
          onPress={showImagePickerOptions}
          activeOpacity={0.7}
        >
          <View style={[styles.uploadIconCircle, { borderColor: theme.primary }]}>
            <MaterialCommunityIcons name="upload" size={24} color={theme.primary} />
          </View>
          <Text style={[styles.uploadBoxTitle, { color: theme.text }]}>Click to upload or drag & drop</Text>
          <Text style={[styles.uploadBoxSub, { color: theme.secondary }]}>High-quality JPG/PNG (Up to 5MB each)</Text>
          <Text style={[styles.uploadBoxLimit, { color: isAd ? theme.primary : theme.secondary }]}>
            {isAd ? 'Advertisement: 1 image only' : 'Maximum Capacity: 6 images'}
          </Text>

          <View style={styles.browseGalleryBtn}>
            <Text style={styles.browseGalleryBtnText}>Browse Gallery</Text>
          </View>
        </TouchableOpacity>

        {/* Thumbnail Preview Area */}
        {existing.length + picked.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbnailScroll}>
            {existing.map((uri) => (
              <View key={uri} style={styles.thumbnailContainer}>
                <Image source={{ uri }} style={[styles.thumbnailImage, { borderColor: colors.line }]} />
              </View>
            ))}
            {picked.map((f, index) => (
              <View key={f.uri} style={styles.thumbnailContainer}>
                <Image source={{ uri: f.uri }} style={[styles.thumbnailImage, { borderColor: colors.line }]} />
                <TouchableOpacity
                  style={[styles.thumbnailRemoveBtn, { backgroundColor: theme.primary }]}
                  onPress={() => handleRemoveImage(index)}
                  accessibilityLabel="Remove photo"
                >
                  <MaterialIcons name="close" size={14} color={colors.primaryText} />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}

      </View>

      {/* Footer Buttons */}
      <View style={styles.footerRow}>
        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: theme.primary }]}
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>{submitLabel || "Authorize & List Bike"}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.discardBtn}>
          <Text style={[styles.discardText, { color: theme.secondary }]}>Discard Changes</Text>
        </TouchableOpacity>
      </View>

      {/* Category Dropdown Modal */}
      <Modal visible={showCategoryMenu} transparent={true} animationType="fade" onRequestClose={() => setShowCategoryMenu(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowCategoryMenu(false)}>
          <View style={[styles.dropdownMenu, { backgroundColor: theme.surfaceContainerHigh, borderColor: 'rgba(255,255,255,0.1)' }]}>

            <TouchableOpacity style={styles.dropdownItem} onPress={() => { setFormData({ ...formData, is_new: true, is_ad: false }); setShowCategoryMenu(false); }}>
              {formData.is_new && !formData.is_ad && <MaterialIcons name="check" size={18} color={theme.text} style={{ marginRight: 8 }} />}
              <Text style={{ color: theme.text, fontSize: 16, marginLeft: (formData.is_new && !formData.is_ad) ? 0 : 26 }}>New Arrival</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.dropdownItem} onPress={() => { setFormData({ ...formData, is_new: false, is_ad: false }); setShowCategoryMenu(false); }}>
              {!formData.is_new && !formData.is_ad && <MaterialIcons name="check" size={18} color={theme.text} style={{ marginRight: 8 }} />}
              <Text style={{ color: theme.text, fontSize: 16, marginLeft: (!formData.is_new && !formData.is_ad) ? 0 : 26 }}>Pre-Owned</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.dropdownItem} onPress={() => { setFormData({ ...formData, is_new: false, is_ad: true }); setShowCategoryMenu(false); }}>
              {formData.is_ad && <MaterialIcons name="check" size={18} color={theme.text} style={{ marginRight: 8 }} />}
              <Text style={{ color: theme.text, fontSize: 16, marginLeft: formData.is_ad ? 0 : 26 }}>Advertisement Spot</Text>
            </TouchableOpacity>

          </View>
        </TouchableOpacity>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 64 },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 32,
    marginBottom: 24,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 32,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 24,
  },
  flex1: {
    flex: 1,
    minWidth: 150,
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  input: {
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 48,
    fontSize: 14,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  pickerStyle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 8,
    paddingHorizontal: 16,
    marginTop: 26,
    gap: 12,
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  textArea: {
    height: 120,
    paddingTop: 16,
    textAlignVertical: 'top',
  },
  uploadBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  uploadIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  uploadBoxTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  uploadBoxSub: {
    fontSize: 12,
    marginBottom: 4,
  },
  uploadBoxLimit: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 24,
  },
  browseGalleryBtn: {
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
  },
  browseGalleryBtnText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '700',
  },
  thumbnailScroll: {
    marginTop: 24,
  },
  thumbnailContainer: {
    marginRight: 12,
    position: 'relative',
    marginTop: 8,
  },
  thumbnailImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 1,
  },
  thumbnailRemoveBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    borderRadius: 12,
    padding: 3,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    marginTop: 16,
  },
  submitBtn: {
    paddingHorizontal: 32,
    height: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  discardBtn: {
    height: 52,
    justifyContent: 'center',
  },
  discardText: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dropdownMenu: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
});
