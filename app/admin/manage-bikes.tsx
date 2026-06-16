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
import { bikesApi, resolveImageUrl } from '@/api/bikes';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

export default function ManageBikesScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: bikes, isLoading, isError, refetch } = useQuery({
    queryKey: ['bikes'],
    queryFn: bikesApi.list,
  });

  const deleteMutation = useMutation({
    mutationFn: bikesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bikes'] });
      Alert.alert('Success', 'Inventory item removed.');
    },
    onError: () => {
      Alert.alert('Error', 'Failed to remove item. Please try again.');
    },
  });

  const handleDelete = (id: number) => {
    Alert.alert(
      'Remove listing',
      'Are you sure you want to remove this bike from the marketplace?',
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
          <Text style={[styles.headerTitle, { color: theme.text, fontFamily: Typography.headline }]}>Manage inventory</Text>
          <TouchableOpacity 
            style={styles.addBtnContainer} 
            onPress={() => router.push('/admin/add-bike')}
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
        ) : bikes?.length === 0 ? (
          <View style={styles.centerContainer}>
            <Text style={{ color: theme.secondary }}>No bikes listed in the marketplace.</Text>
          </View>
        ) : (
          bikes?.map((bike) => (
            <View key={bike.id} style={[styles.bikeCard, { backgroundColor: theme.surfaceContainerLow }]}>
              <Image 
                source={{ 
                  uri: resolveImageUrl(bike.images?.[0]) || 
                    'https://images.unsplash.com/photo-1558981403-c5f91cbba527?auto=format&fit=crop&w=800&q=80' 
                }} 
                style={styles.bikeImg} 
              />
              <View style={styles.bikeInfo}>
                <Text style={[styles.bikeTitle, { color: theme.text, fontFamily: Typography.headline }]} numberOfLines={1}>{bike.model_name}</Text>
                <Text style={[styles.bikeSub, { color: theme.secondary }]}>{bike.make} • {bike.year}</Text>
                <Text style={[styles.bikePrice, { color: theme.primary, fontFamily: Typography.headline }]}>₹{bike.price.toLocaleString()}</Text>
              </View>
              <View style={styles.bikeActions}>
                <TouchableOpacity 
                  style={[styles.actionBtn, { backgroundColor: 'rgba(0, 122, 255, 0.1)' }]}
                  onPress={() => router.push(`/admin/edit-bike/${bike.id}`)}
                >
                  <MaterialIcons name="edit" size={20} color="#007AFF" />
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionBtn, { backgroundColor: 'rgba(255, 59, 48, 0.1)' }]}
                  onPress={() => handleDelete(bike.id)}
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
  bikeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 20,
    marginBottom: 16,
  },
  bikeImg: { width: 72, height: 72, borderRadius: 16, marginRight: 16 },
  bikeInfo: { flex: 1 },
  bikeTitle: { fontSize: 17, fontWeight: '700', marginBottom: 2 },
  bikeSub: { fontSize: 13, opacity: 0.6, marginBottom: 4 },
  bikePrice: { fontSize: 15, fontWeight: '700' },
  bikeActions: { flexDirection: 'row', gap: 10 },
  actionBtn: { width: 40, height: 40, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
});
