import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  useColorScheme,
} from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { bikesApi } from '@/api/bikes';
import BikeForm from '@/components/BikeForm';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AddBikeScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: bikesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bikes'] });
      Alert.alert('Success', 'New bike listed successfully!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    },
    onError: async (error: any) => {
      let errMsg = 'Failed to create listing. Please check the data and try again.';
      try {
        if (error.json) {
          const errData = await error.json();
          console.log('API Validation Error:', JSON.stringify(errData, null, 2));
          errMsg = JSON.stringify(errData);
        }
      } catch (e) {}
      Alert.alert('Error', errMsg);
      console.error('Submission failed:', error);
    },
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
