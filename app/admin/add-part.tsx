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
  StatusBar,
} from 'react-native';
import { Colors } from '@/constants/theme';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { partsApi } from '@/api/parts';
import PartForm from '@/components/PartForm';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';

export default function AddPartScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: partsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spare-parts'] });
      Alert.alert('Success ✨', 'New spare part has been added to the catalog.', [
        { text: 'View Inventory', onPress: () => router.back() }
      ]);
    },
    onError: async (error: any) => {
      let errMsg = 'Failed to add spare part. Please check the data and try again.';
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
      
      Alert.alert('Submission Failed', errMsg);
      console.error('Submission error:', error);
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
              <Text style={[styles.headerTitle, { color: theme.text }]}>Add Spare Part</Text>
              <Text style={[styles.headerSubtitle, { color: theme.secondary }]}>List a new genuine spare part in the inventory.</Text>
            </View>
          </View>
        </SafeAreaView>
      </BlurView>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <PartForm 
          submitLabel="List Spare Part"
          isLoading={mutation.isPending}
          onSubmit={(data) => mutation.mutate(data)}
        />
      </KeyboardAvoidingView>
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
});
