import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTheme } from '@/src/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createBike } from '@/src/api/bikes';
import { qk } from '@/src/api/queryKeys';
import { parseApiError } from '@/src/api/parseApiError';
import BikeForm, { type BikeFormValues } from '@/components/BikeForm';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AddBikeScreen() {
  const { colors } = useTheme();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };
  const router = useRouter();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (v: BikeFormValues) =>
      createBike({
        make: v.make,
        model_name: v.model_name,
        description: v.description,
        year: v.year,
        km_driven: v.km_driven,
        ownership: v.ownership,
        price: v.price,
        insurance: v.insurance,
        is_new: v.is_new,
        ads: v.is_ad,
        images: v.images,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.bikes });
      Alert.alert('Success', 'New bike listed successfully!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    },
    onError: (error) => Alert.alert('Error', parseApiError(error, { maxMb: 5 })),
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.surface }}>
        <View style={[styles.header, { backgroundColor: theme.surface }]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <MaterialIcons name="chevron-left" size={24} color={theme.secondary} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>Add New Listing</Text>
            <Text style={[styles.headerSub, { color: theme.secondary }]}>Expand your inventory with a new bike model or advertisement slot.</Text>
          </View>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <BikeForm 
          submitLabel="Publish listing"
          isLoading={mutation.isPending}
          onSubmit={(data) => mutation.mutate(data)}
        />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 16,
  },
  backBtn: { padding: 4, marginTop: 4 },
  headerTextCol: { flex: 1 },
  headerTitle: { fontSize: 28, fontWeight: '700', marginBottom: 4 },
  headerSub: { fontSize: 13, lineHeight: 18 },
});
