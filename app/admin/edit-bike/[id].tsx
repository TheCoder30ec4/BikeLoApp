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
} from 'react-native';
import { useTheme, fonts } from '@/src/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getBike, updateBike } from '@/src/api/bikes';
import { qk } from '@/src/api/queryKeys';
import { parseApiError } from '@/src/api/parseApiError';
import type { Bike } from '@/src/api/types';
import BikeForm, { type BikeFormValues } from '@/components/BikeForm';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function EditBikeScreen() {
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

  const { data: bike, isLoading: isFetching } = useQuery({
    queryKey: qk.bike(id),
    queryFn: () => getBike(id),
    enabled: !!id,
    initialData: () => queryClient.getQueryData<Bike[]>(qk.bikes)?.find((b) => b.id === id),
  });

  const mutation = useMutation({
    mutationFn: (v: BikeFormValues) =>
      updateBike(id, {
        make: v.make,
        model_name: v.model_name,
        description: v.description,
        year: v.year,
        km_driven: v.km_driven,
        ownership: v.ownership,
        price: v.price,
        insurance: v.insurance,
        is_new: v.is_new,
        is_ad: v.is_ad,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.bikes });
      queryClient.invalidateQueries({ queryKey: qk.bike(id) });
      Alert.alert('Success', 'Inventory item updated!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    },
    onError: (error) => Alert.alert('Error', parseApiError(error)),
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.surface }}>
        <View style={[styles.header, { backgroundColor: theme.surface }]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <MaterialIcons name="arrow-back" size={24} color={theme.secondary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text, fontFamily: fonts.display }]}>Edit listing</Text>
          <View style={{ width: 32 }} />
        </View>
      </SafeAreaView>

      {isFetching ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={{ color: theme.secondary, marginTop: 12 }}>Loading listing details...</Text>
        </View>
      ) : (
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <BikeForm 
            initialData={bike}
            submitLabel="Save changes"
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
