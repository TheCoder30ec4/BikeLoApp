import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTheme, fonts } from '@/src/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { listBikes, deleteBike } from '@/src/api/bikes';
import { qk } from '@/src/api/queryKeys';
import { parseApiError } from '@/src/api/parseApiError';
import { firstImageUrl } from '@/src/lib/imageUrl';
import { formatPrice } from '@/src/lib/formatPrice';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

export default function ManageBikesScreen() {
  const { colors } = useTheme();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: bikes, isLoading, isError, refetch } = useQuery({
    queryKey: qk.bikes,
    queryFn: listBikes,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteBike,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.bikes });
      Alert.alert('Success', 'Inventory item removed.');
    },
    onError: (error) => {
      Alert.alert('Error', parseApiError(error));
    },
  });

  const handleDelete = (id: string) => {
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
          <Text style={[styles.headerTitle, { color: theme.text, fontFamily: fonts.display }]}>Manage inventory</Text>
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
              {firstImageUrl(bike.images) ? (
                <Image source={{ uri: firstImageUrl(bike.images)! }} style={styles.bikeImg} />
              ) : (
                <View style={[styles.bikeImg, { backgroundColor: theme.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center' }]}>
                  <MaterialIcons name="image-not-supported" size={28} color={theme.secondary} />
                </View>
              )}
              <View style={styles.bikeInfo}>
                <Text style={[styles.bikeTitle, { color: theme.text, fontFamily: fonts.display }]} numberOfLines={1}>{bike.model_name}</Text>
                <Text style={[styles.bikeSub, { color: theme.secondary }]}>{bike.make} • {bike.year}</Text>
                <Text style={[styles.bikePrice, { color: theme.primary, fontFamily: fonts.display }]}>{formatPrice(bike.price)}</Text>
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
