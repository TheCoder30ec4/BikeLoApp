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
import type { SparePart, UploadFile } from '@/src/api/types';
import * as ImagePicker from 'expo-image-picker';


export interface PartFormValues {
  name: string;
  brand: string;
  price: number;
  compatible_models: string;
  condition: string;
  description: string;
  is_available: boolean;
  images: UploadFile[];
}

interface PartFormProps {
  initialData?: SparePart;
  onSubmit: (data: PartFormValues) => void;
  isLoading: boolean;
  submitLabel: string;
}

export default function PartForm({ initialData, onSubmit, isLoading, submitLabel }: PartFormProps) {
  const { colors } = useTheme();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };

  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    brand: initialData?.brand || '',
    price: initialData?.price?.toString() || '',
    compatible_models: initialData?.compatible_models || '',
    condition: initialData?.condition || 'New',
    description: initialData?.description || '',
    is_available: initialData?.is_available ?? true,
  });
  const [picked, setPicked] = useState<UploadFile[]>([]);
  const existing = initialData?.images?.map((img) => imageUrl(img.url)) ?? [];

  const [showConditionMenu, setShowConditionMenu] = useState(false);
  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        brand: initialData.brand || '',
        price: initialData.price?.toString() || '',
        compatible_models: initialData.compatible_models || '',
        condition: initialData.condition || 'New',
        description: initialData.description || '',
        is_available: initialData.is_available ?? true,
      });
    }
  }, [initialData]);


  const handleSubmit = () => {
    if (!formData.name.trim()) {
      Alert.alert('Missing Field', 'Part Name is required.');
      return;
    }
    if (!formData.price || parseInt(formData.price) === 0) {
      Alert.alert('Missing Field', 'Valid Price is required.');
      return;
    }

    const data: PartFormValues = {
      ...formData,
      price: parseInt(formData.price, 10) || 0,
      images: picked,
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
        quality: 0.2, // Consistent with bikes upload fix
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
        quality: 0.2,
      });
    }

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      if (existing.length + picked.length >= 5) {
        Alert.alert('Limit reached', 'Maximum capacity of 5 images reached.');
        return;
      }
      const type = asset.mimeType ?? 'image/jpeg';
      const sub = type.split('/')[1] ?? 'jpg';
      const name = asset.fileName ?? `part_photo_${picked.length + 1}.${sub === 'jpeg' ? 'jpg' : sub}`;
      setPicked([...picked, { uri: asset.uri, name, type }]);
    }
  };

  const showImagePickerOptions = () => {
    Alert.alert(
      'Upload Photo',
      'Choose a method to upload your spare part photo',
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
      
      {/* Primary Details Card */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: 'rgba(255,255,255,0.05)' }]}>
        <View style={styles.cardHeaderRow}>
          <Feather name="info" size={24} color={theme.primary} />
          <Text style={[styles.cardTitle, { color: theme.text }]}>Primary Details</Text>
        </View>

        <View style={styles.row}>
          <View style={styles.flex1}>
            <Text style={[styles.label, { color: theme.text }]}>Part Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              placeholder="e.g. Front Brake Pads"
              placeholderTextColor={theme.secondary}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.label, { color: theme.text }]}>Brand</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
              value={formData.brand}
              onChangeText={(text) => setFormData({ ...formData, brand: text })}
              placeholder="e.g. Brembo"
              placeholderTextColor={theme.secondary}
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.flex1}>
            <Text style={[styles.label, { color: theme.text }]}>Compatible Models</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
              value={formData.compatible_models}
              onChangeText={(text) => setFormData({ ...formData, compatible_models: text })}
              placeholder="e.g. Ninja 300, RC 390"
              placeholderTextColor={theme.secondary}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.label, { color: theme.text }]}>Price (INR)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
              value={formData.price}
              onChangeText={(text) => setFormData({ ...formData, price: text })}
              placeholder="e.g. 1500"
              placeholderTextColor={theme.secondary}
              keyboardType="number-pad"
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.flex1}>
            <Text style={[styles.label, { color: theme.text }]}>Condition</Text>
            <TouchableOpacity 
              style={[styles.input, styles.pickerStyle, { backgroundColor: theme.surfaceContainerLow }]}
              onPress={() => setShowConditionMenu(true)}
            >
              <Text style={{ color: theme.text }}>{formData.condition}</Text>
              <MaterialIcons name="keyboard-arrow-down" size={20} color={theme.secondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.flex1}>
            <View style={[styles.checkboxContainer, { backgroundColor: theme.surfaceContainerLow }]}>
              <Switch
                value={formData.is_available}
                onValueChange={(val) => setFormData({ ...formData, is_available: val })}
                trackColor={{ false: theme.surfaceContainerHighest, true: theme.primary }}
              />
              <Text style={[styles.checkboxLabel, { color: theme.text }]}>In Stock & Available</Text>
            </View>
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: theme.text }]}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
            value={formData.description}
            onChangeText={(text) => setFormData({ ...formData, description: text })}
            multiline
            numberOfLines={5}
            placeholder="Detailed description of the part, warranty info, etc..."
            placeholderTextColor={theme.secondary}
          />
        </View>
      </View>

      {/* Images Card */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: 'rgba(255,255,255,0.05)' }]}>
        <View style={styles.cardHeaderRow}>
          <MaterialCommunityIcons name="camera-outline" size={26} color={theme.primary} />
          <Text style={[styles.cardTitle, { color: theme.text }]}>Images</Text>
        </View>

        <TouchableOpacity 
          style={[styles.uploadBox, { borderColor: 'rgba(255,255,255,0.1)' }]} 
          onPress={showImagePickerOptions}
          activeOpacity={0.7}
        >
          <View style={[styles.uploadIconCircle, { borderColor: theme.primary }]}>
            <MaterialCommunityIcons name="upload" size={24} color={theme.primary} />
          </View>
          <Text style={[styles.uploadBoxTitle, { color: theme.text }]}>Click to upload or drag & drop</Text>
          <Text style={[styles.uploadBoxSub, { color: theme.secondary }]}>JPG/PNG (Up to 5MB each)</Text>
          <Text style={[styles.uploadBoxLimit, { color: theme.secondary }]}>Maximum Capacity: 5 images</Text>
          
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
      <View style={styles.footerCol}>
        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: theme.primary }]}
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>{submitLabel || "List Spare Part"}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.discardBtn}>
          <Text style={[styles.discardText, { color: theme.secondary }]}>Cancel</Text>
        </TouchableOpacity>
      </View>

      {/* Condition Dropdown Modal */}
      <Modal visible={showConditionMenu} transparent={true} animationType="fade" onRequestClose={() => setShowConditionMenu(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowConditionMenu(false)}>
          <View style={[styles.dropdownMenu, { backgroundColor: theme.surfaceContainerHigh, borderColor: 'rgba(255,255,255,0.1)' }]}>
            
            {['New', 'Refurbished', 'Used'].map((item) => (
              <TouchableOpacity 
                key={item} 
                style={styles.dropdownItem} 
                onPress={() => { setFormData({...formData, condition: item}); setShowConditionMenu(false); }}
              >
                {formData.condition === item && <MaterialIcons name="check" size={18} color={theme.text} style={{marginRight: 8}}/>}
                <Text style={{color: theme.text, fontSize: 16, marginLeft: formData.condition === item ? 0 : 26}}>{item}</Text>
              </TouchableOpacity>
            ))}

          </View>
        </TouchableOpacity>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 64, padding: 24 },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 16,
  },
  flex1: {
    flex: 1,
    minWidth: 140,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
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
    paddingHorizontal: 12,
    marginTop: 24,
    gap: 8,
  },
  checkboxLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  textArea: {
    height: 100,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  uploadBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  uploadIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  uploadBoxTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
  },
  uploadBoxSub: {
    fontSize: 11,
    marginBottom: 2,
  },
  uploadBoxLimit: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 16,
  },
  browseGalleryBtn: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
  },
  browseGalleryBtnText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '700',
  },
  thumbnailScroll: {
    marginTop: 20,
  },
  thumbnailContainer: {
    marginRight: 12,
    position: 'relative',
    marginTop: 4,
  },
  thumbnailImage: {
    width: 70,
    height: 70,
    borderRadius: 8,
    borderWidth: 1,
  },
  thumbnailRemoveBtn: {
    position: 'absolute',
    top: -5,
    right: -5,
    borderRadius: 10,
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  footerCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 8,
  },
  submitBtn: {
    paddingHorizontal: 24,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 2,
  },
  submitText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  discardBtn: {
    height: 48,
    justifyContent: 'center',
    flex: 1,
    alignItems: 'center',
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
