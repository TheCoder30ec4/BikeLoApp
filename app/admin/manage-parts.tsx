import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  useColorScheme,
} from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { partsApi } from '@/api/parts';
import { resolveImageUrl } from '@/api/bikes';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

export default function ManagePartsScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: parts, isLoading, isError, refetch } = useQuery({
    queryKey: ['spare-parts'],
    queryFn: partsApi.list,
  });

  const deleteMutation = useMutation({
    mutationFn: partsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spare-parts'] });
      Alert.alert('Success', 'Inventory item removed.');
    },
    onError: () => {
      Alert.alert('Error', 'Failed to remove item. Please try again.');
    },
  });

  const handleDelete = (id: number) => {
    Alert.alert(
      'Remove listing',
      'Are you sure you want to remove this spare part from the catalog?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive', 
          onPress: () => deleteMutation.mutate(id) 
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.surface }}>
        <View style={[styles.header, { backgroundColor: theme.surface }]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <MaterialIcons name="arrow-back" size={24} color={theme.secondary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text, fontFamily: Typography.headline }]}>Manage parts</Text>
          <TouchableOpacity 
            style={styles.addBtnContainer} 
            onPress={() => router.push('/admin/add-part')}
          >
            <LinearGradient
              colors={[theme.primary, '#8B0010']}
              style={styles.addBtn}
            >
              <MaterialIcons name="add" size={24} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : isError ? (
          <View style={styles.centerContainer}>
            <Text style={{ color: theme.error, marginBottom: 16 }}>Failed to load inventory.</Text>
            <TouchableOpacity onPress={() => refetch()}>
              <Text style={{ color: theme.primary, fontWeight: '700' }}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : parts?.length === 0 ? (
          <View style={styles.centerContainer}>
            <Text style={{ color: theme.secondary }}>No parts listed in the catalog.</Text>
          </View>
        ) : (
          parts?.map((part) => (
            <View key={part.id} style={[styles.partCard, { backgroundColor: theme.surfaceContainerLow }]}>
              <Image 
                source={{ 
                  uri: resolveImageUrl(part.images?.[0]) || 
                    'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=400&q=80' 
                }} 
                style={styles.partImg} 
              />
              <View style={styles.partInfo}>
                <Text style={[styles.partTitle, { color: theme.text, fontFamily: Typography.headline }]} numberOfLines={1}>{part.name}</Text>
                <Text style={[styles.partSub, { color: theme.secondary }]}>{part.brand} • {part.condition}</Text>
                <Text style={[styles.partPrice, { color: theme.primary, fontFamily: Typography.headline }]}>₹{part.price.toLocaleString()}</Text>
              </View>
              <View style={styles.partActions}>
                <TouchableOpacity 
                  style={[styles.actionBtn, { backgroundColor: 'rgba(0, 122, 255, 0.1)' }]}
                  onPress={() => router.push(`/admin/edit-part/${part.id}`)}
                >
                  <MaterialIcons name="edit" size={20} color="#007AFF" />
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionBtn, { backgroundColor: 'rgba(255, 59, 48, 0.1)' }]}
                  onPress={() => handleDelete(part.id)}
                >
                  <MaterialIcons name="delete-outline" size={20} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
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
  headerTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.5 },
  addBtnContainer: { borderRadius: 16, overflow: 'hidden' },
  addBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 24, paddingBottom: 100 },
  centerContainer: { padding: 64, alignItems: 'center', justifyContent: 'center' },
  partCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 20,
    marginBottom: 16,
  },
  partImg: { width: 72, height: 72, borderRadius: 16, marginRight: 16 },
  partInfo: { flex: 1 },
  partTitle: { fontSize: 17, fontWeight: '700', marginBottom: 2 },
  partSub: { fontSize: 13, opacity: 0.6, marginBottom: 4 },
  partPrice: { fontSize: 15, fontWeight: '700' },
  partActions: { flexDirection: 'row', gap: 10 },
  actionBtn: { width: 40, height: 40, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
});
