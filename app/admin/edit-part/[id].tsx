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
  StatusBar,
} from 'react-native';
import { Colors } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { partsApi } from '@/api/parts';
import PartForm from '@/components/PartForm';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';

export default function EditPartScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const queryClient = useQueryClient();

  const { data: part, isLoading: isFetching } = useQuery({
    queryKey: ['spare-part', id],
    queryFn: () => partsApi.get(parseInt(id as string)),
    enabled: !!id,
    initialData: () => {
      const parts = queryClient.getQueryData<any[]>(['spare-parts']);
      return parts?.find((p: any) => p.id === parseInt(id as string));
    },
  });

  const mutation = useMutation({
    mutationFn: (data: any) => partsApi.update(parseInt(id as string), data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spare-parts'] });
      queryClient.invalidateQueries({ queryKey: ['spare-part', id] });
      Alert.alert('Success ✨', 'Spare part updated successfully!', [
        { text: 'Return', onPress: () => router.back() }
      ]);
    },
    onError: async (error: any) => {
      let errMsg = 'Failed to update part. Please try again.';
      try {
        if (error.json) {
          const errData = await error.json();
          if (errData.detail) {
            errMsg = Array.isArray(errData.detail) 
              ? errData.detail.map((d: any) => `${d.loc.join('.')}: ${d.msg}`).join('\n')
              : errData.detail;
          }
        }
      } catch (e) {
        console.error('Error parsing error:', e);
      }
      Alert.alert('Update Failed', errMsg);
    },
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
