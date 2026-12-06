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
import { listParts, deletePart } from '@/src/api/parts';
import { qk } from '@/src/api/queryKeys';
import { parseApiError } from '@/src/api/parseApiError';
import { firstImageUrl } from '@/src/lib/imageUrl';
import { formatPrice } from '@/src/lib/formatPrice';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

export default function ManagePartsScreen() {
  const { colors } = useTheme();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: parts, isLoading, isError, refetch } = useQuery({
    queryKey: qk.parts,
    queryFn: listParts,
  });

  const deleteMutation = useMutation({
    mutationFn: deletePart,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.parts });
      Alert.alert('Success', 'Inventory item removed.');
    },
    onError: (error) => {
      Alert.alert('Error', parseApiError(error));
    },
  });

  const handleDelete = (id: string) => {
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
          <Text style={[styles.headerTitle, { color: theme.text, fontFamily: fonts.display }]}>Manage parts</Text>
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
              {firstImageUrl(part.images) ? (
                <Image source={{ uri: firstImageUrl(part.images)! }} style={styles.partImg} />
              ) : (
                <View style={[styles.partImg, { backgroundColor: theme.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center' }]}>
                  <MaterialIcons name="image-not-supported" size={28} color={theme.secondary} />
                </View>
              )}
              <View style={styles.partInfo}>
                <Text style={[styles.partTitle, { color: theme.text, fontFamily: fonts.display }]} numberOfLines={1}>{part.name}</Text>
                <Text style={[styles.partSub, { color: theme.secondary }]}>{part.brand} • {part.condition}</Text>
                <Text style={[styles.partPrice, { color: theme.primary, fontFamily: fonts.display }]}>{formatPrice(part.price)}</Text>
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
