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
  useColorScheme,
} from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bikesApi } from '@/api/bikes';
import BikeForm from '@/components/BikeForm';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function EditBikeScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const queryClient = useQueryClient();

  const { data: bike, isLoading: isFetching } = useQuery({
    queryKey: ['bike', id],
    queryFn: () => bikesApi.get(parseInt(id as string)),
    enabled: !!id,
    initialData: () => {
      const bikes = queryClient.getQueryData<any[]>(['bikes']);
      return bikes?.find((b: any) => b.id === parseInt(id as string));
    },
  });

  const mutation = useMutation({
    mutationFn: (data: any) => bikesApi.update(parseInt(id as string), data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bikes'] });
      queryClient.invalidateQueries({ queryKey: ['bike', id] });
      Alert.alert('Success', 'Inventory item updated!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', 'Failed to update listing. Please try again.');
      console.error(error);
    },
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.surface }}>
        <View style={[styles.header, { backgroundColor: theme.surface }]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <MaterialIcons name="arrow-back" size={24} color={theme.secondary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text, fontFamily: Typography.headline }]}>Edit listing</Text>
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
