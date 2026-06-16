import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  Image,
  useColorScheme,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { partsApi, SparePart } from '@/api/parts';
import { resolveImageUrl } from '@/api/bikes';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

import { EditorialHero } from '@/components/EditorialHero';
import { SearchBar } from '@/components/SearchBar';
import { PartCard } from '@/components/PartCard';


export default function SparePartsScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const [searchQuery, setSearchQuery] = useState('');

  const router = useRouter();
  const { data: parts, isLoading, isError, refetch } = useQuery({
    queryKey: ['spare-parts'],
    queryFn: partsApi.list,
    staleTime: 1000 * 60 * 5,
  });

  const filteredParts = parts?.filter(part => 
    part.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    part.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
    part.compatible_models.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={theme.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Editorial Hero Section */}
        <EditorialHero
          badgeText="Genuine parts"
          title="Spare parts & accessories"
          description="Find genuine spare parts and accessories for your bike, scooter or cycle — OEM quality, ready to ship."
          iconName="build"
          iconFamily="MaterialIcons"
          surfaceContainerLowColor={theme.surfaceContainerLow}
        />

        <SearchBar 
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search components..."
          surfaceContainerLowColor={theme.surfaceContainerLow}
          textColor={theme.text}
          secondaryColor={theme.secondary}
        />

        {isLoading && !parts ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : isError ? (
          <View style={styles.centerContainer}>
            <Text style={{ color: theme.primary, marginBottom: 16 }}>Unable to load components.</Text>
            <TouchableOpacity onPress={() => refetch()} style={styles.retryBtn}>
              <LinearGradient colors={[theme.primary, '#8B0010']} style={styles.retryGradient}>
                <Text style={styles.retryText}>Retry</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredParts?.map(part => (
              <PartCard key={part.id} part={part} onPress={() => router.push(`/part/${part.id}`)} />
            ))}
            
            {filteredParts?.length === 0 && (
              <View style={styles.centerContainer}>
                <Ionicons name="cube-outline" size={64} color={theme.secondary} />
                <Text style={[styles.emptyText, { color: theme.secondary }]}>No components found</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  editorialCard: {
    borderRadius: 24,
    padding: 24,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 24,
    marginTop: 16,
  },
  editorialTextContainer: { zIndex: 2 },
  badge: { 
    fontSize: 11, 
    fontWeight: '700', 
    marginBottom: 12, 
    letterSpacing: 0.5 
  },
  editorialTitle: { 
    fontSize: 32, 
    fontWeight: '700', 
    marginBottom: 16, 
    lineHeight: 36,
    maxWidth: '80%',
  },
  editorialDesc: { 
    fontSize: 15, 
    lineHeight: 22,
    opacity: 0.8,
    maxWidth: '90%',
  },
  bgIcon: { position: 'absolute', right: -10, bottom: -20, opacity: 0.08, zIndex: 1 },
  searchSection: {
    marginBottom: 24,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '400',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  grid: {
    gap: 24,
  },
  card: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  cardHeader: {
    height: 280,
    backgroundColor: '#000',
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: '100%',
    opacity: 0.9,
  },
  newBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    zIndex: 3,
  },
  newBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  cardOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  brandName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    opacity: 0.8,
  },
  partName: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 2,
  },
  valuationContainer: {
    alignItems: 'flex-end',
  },
  valuationLabel: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
    opacity: 0.6,
  },
  valuationPrice: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 2,
  },
  cardInfo: {
    padding: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 16,
  },
  infoItem: {
    flex: 1,
  },
  infoLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '700',
    opacity: 0.5,
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  acquireBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
  },
  acquireBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  centerContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 16,
    fontSize: 15,
    fontWeight: '600',
  },
  retryBtn: {
    width: '100%',
  },
  retryGradient: {
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  retryText: {
    color: '#fff',
    fontWeight: '700',
  },
});
