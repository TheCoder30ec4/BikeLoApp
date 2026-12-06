import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { useTheme } from '@/src/theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getPart, updatePart } from '@/src/api/parts';
import { qk } from '@/src/api/queryKeys';
import { parseApiError } from '@/src/api/parseApiError';
import type { SparePart } from '@/src/api/types';
import PartForm, { type PartFormValues } from '@/components/PartForm';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';

export default function EditPartScreen() {
  const { colors } = useTheme();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };
  const router = useRouter();
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const queryClient = useQueryClient();

  const { data: part, isLoading: isFetching } = useQuery({
    queryKey: qk.part(id),
    queryFn: () => getPart(id),
    enabled: !!id,
    initialData: () => queryClient.getQueryData<SparePart[]>(qk.parts)?.find((p) => p.id === id),
  });

  const mutation = useMutation({
    mutationFn: (v: PartFormValues) =>
      updatePart(id, {
        name: v.name,
        brand: v.brand,
        compatible_models: v.compatible_models,
        price: v.price,
        condition: v.condition,
        description: v.description,
        is_available: v.is_available,
        images: v.images.length ? v.images : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.parts });
      queryClient.invalidateQueries({ queryKey: qk.part(id) });
      Alert.alert('Success', 'Spare part updated successfully!', [
        { text: 'Return', onPress: () => router.back() }
      ]);
    },
    onError: (error) => Alert.alert('Update Failed', parseApiError(error, { maxMb: 5 })),
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle="light-content" />
      
      {/* Premium Header */}
      <BlurView intensity={80} tint="dark" style={styles.headerContainer}>
        <SafeAreaView edges={['top']}>
          <View style={styles.header}>
            <TouchableOpacity 
              style={[styles.backBtn, { backgroundColor: 'rgba(255,255,255,0.05)' }]} 
              onPress={() => router.back()}
            >
              <Ionicons name="chevron-back" size={24} color={theme.text} />
            </TouchableOpacity>
            
            <View style={styles.headerTextContainer}>
              <Text style={[styles.headerTitle, { color: theme.text }]}>Edit Spare Part</Text>
              <Text style={[styles.headerSubtitle, { color: theme.secondary }]}>Modify details for {part?.name || '...'}</Text>
            </View>
          </View>
        </SafeAreaView>
      </BlurView>

      {isFetching ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={{ color: theme.secondary, marginTop: 12 }}>Loading part details...</Text>
        </View>
      ) : (
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <PartForm 
            initialData={part}
            submitLabel="Save Changes"
            isLoading={mutation.isPending}
            onSubmit={(data) => mutation.mutate(data)}
          />
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerContainer: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 2,
  },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
