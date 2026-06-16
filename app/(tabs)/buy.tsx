import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { bikesApi, resolveImageUrl } from '@/api/bikes';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  ActivityIndicator,
  useColorScheme,
  Modal,
  Pressable,
} from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { useRouter } from 'expo-router';
import { EditorialHero } from '@/components/EditorialHero';
import { SearchBar } from '@/components/SearchBar';
import { BikeCard } from '@/components/BikeCard';


export default function BuyBikesScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();
  
  // Basic Search State
  const [searchQuery, setSearchQuery] = useState('');
  
  // Advanced Filter State
  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedYearRange, setSelectedYearRange] = useState('All eras');

  const { data: bikes, isLoading, isError, refetch } = useQuery({
    queryKey: ['bikes'],
    queryFn: bikesApi.list,
  });

  // Extract unique brands from data
  const uniqueManufacturers = useMemo(() => {
    if (!bikes) return [];
    const makes = bikes.map(b => b.make);
    return [...new Set(makes)].sort();
  }, [bikes]);

  const filteredBikes = useMemo(() => {
    if (!bikes) return [];
    
    return bikes.filter(bike => {
      // 1. Text Search
      const matchesSearch = 
        searchQuery === '' || 
        bike.make.toLowerCase().includes(searchQuery.toLowerCase()) ||
        bike.model_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        bike.description?.toLowerCase().includes(searchQuery.toLowerCase());

      // 2. Price Filter
      const bikePriceLakhs = bike.price / 100000;
      const minP = parseFloat(minPrice) || 0;
      const maxP = parseFloat(maxPrice) || Infinity;
      const matchesPrice = bikePriceLakhs >= minP && bikePriceLakhs <= maxP;

      // 3. Brand Filter
      const matchesBrand = 
        selectedBrands.length === 0 || 
        selectedBrands.some(b => b.toLowerCase() === bike.make.toLowerCase());

      // 4. Year Filter
      let matchesYear = true;
      if (selectedYearRange === '2023+') matchesYear = bike.year >= 2023;
      else if (selectedYearRange === '2022+') matchesYear = bike.year >= 2022;
      else if (selectedYearRange === '2021+') matchesYear = bike.year >= 2021;
      else if (selectedYearRange === '2020+') matchesYear = bike.year >= 2020;

      return matchesSearch && matchesPrice && matchesBrand && matchesYear;
    });
  }, [bikes, searchQuery, minPrice, maxPrice, selectedBrands, selectedYearRange]);

  const getStatusBadge = (bike: any) => {
    if (bike.is_ad) return { text: 'Sponsored', color: '#005AB0', textColor: '#fff' };
    if (bike.is_new) return { text: 'New arrival', color: theme.primary, textColor: '#fff' };
    return null;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Editorial Header */}
        <EditorialHero
          badgeText="Verified inventory"
          title="Buy bikes & scooters"
          description="Browse our curated collection of motorcycles, scooters and bicycles — all verified, all ready to ride."
          iconName="motorcycle"
          iconFamily="MaterialIcons"
          surfaceContainerLowColor={theme.surfaceContainerLow}
        />

        {/* Search */}
        <SearchBar 
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search machines..."
          surfaceContainerLowColor={theme.surfaceContainerLow}
          textColor={theme.text}
          secondaryColor={theme.secondary}
          primaryColor={theme.primary}
          onFilterPress={() => setIsFilterVisible(true)}
        />


        {/* Listings */}
        {isLoading ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={{ color: theme.secondary, marginTop: 12 }}>Fetching inventory...</Text>
          </View>
        ) : isError ? (
          <View style={styles.errorContainer}>
            <Ionicons name="cloud-offline-outline" size={48} color={theme.primary} />
            <Text style={[styles.errorText, { color: theme.text }]}>Unable to load marketplace.</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
              <LinearGradient colors={[theme.primary, '#8B0010']} style={styles.retryGradient}>
                <Text style={styles.retryText}>Retry</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        ) : filteredBikes.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="search-off" size={64} color={theme.secondary} />
            <Text style={[styles.emptyText, { color: theme.text }]}>No machines match your criteria.</Text>
            <TouchableOpacity onPress={() => { setSearchQuery(''); setSelectedBrands([]); setSelectedYearRange('All eras'); }}>
              <Text style={{ color: theme.primary, marginTop: 12, fontWeight: '700' }}>Clear all filters</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredBikes.map((bike) => (
              <BikeCard 
                key={bike.id} 
                bike={bike}
                statusBadge={getStatusBadge(bike)}
                onPress={() => router.push(`/bike/${bike.id}`)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Advanced Filter Modal */}
      <Modal
        visible={isFilterVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsFilterVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setIsFilterVisible(false)} />
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.refineTitle, { fontFamily: Typography.headline }]}>Refine search</Text>
                <View style={[styles.accentBar, { backgroundColor: theme.primary }]} />
              </View>
              <TouchableOpacity onPress={() => setIsFilterVisible(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Direct Search Section */}
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionLabel}>Search by keywords</Text>
                <View style={[styles.modalInputWrapper, { backgroundColor: theme.surfaceContainerLow }]}>
                  <Ionicons name="search" size={20} color={theme.secondary} style={{ marginRight: 8 }} />
                  <TextInput
                    style={[styles.modalInput, { color: theme.text }]}
                    placeholder="Brand, model, or category..."
                    placeholderTextColor={theme.secondary}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                </View>
              </View>

              {/* Price Range Section */}
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionLabel}>Price range (₹ Lakhs)</Text>
                <View style={styles.priceInputRow}>
                  <View style={styles.priceFieldCol}>
                    <Text style={styles.priceFieldLabel}>Min</Text>
                    <TextInput
                      style={[styles.priceInput, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                      keyboardType="numeric"
                      value={minPrice}
                      onChangeText={setMinPrice}
                      placeholder="0"
                      placeholderTextColor={theme.secondary}
                    />
                  </View>
                  <Text style={[styles.priceSeparator, { color: theme.secondary }]}>to</Text>
                  <View style={styles.priceFieldCol}>
                    <Text style={styles.priceFieldLabel}>Max</Text>
                    <TextInput
                      style={[styles.priceInput, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                      keyboardType="numeric"
                      value={maxPrice}
                      onChangeText={setMaxPrice}
                      placeholder="Max"
                      placeholderTextColor={theme.secondary}
                    />
                  </View>
                </View>
              </View>

              {/* Manufacturers Section */}
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionLabel}>Manufacturers</Text>
                <View style={styles.chipGrid}>
                  {uniqueManufacturers.map(brand => {
                    const isSelected = selectedBrands.includes(brand);
                    return (
                      <TouchableOpacity 
                        key={brand}
                        onPress={() => {
                          if (isSelected) {
                            setSelectedBrands(prev => prev.filter(b => b !== brand));
                          } else {
                            setSelectedBrands(prev => [...prev, brand]);
                          }
                        }}
                        style={[
                          styles.brandChip, 
                          { backgroundColor: isSelected ? theme.primary : theme.surfaceContainerLow }
                        ]}
                      >
                        <Text style={[styles.brandChipText, { color: isSelected ? '#fff' : theme.text }]}>{brand}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Model Year Section */}
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionLabel}>Model year</Text>
                <View style={styles.chipGrid}>
                  {['All eras', '2023+', '2022+', '2021+', '2020+'].map(yr => {
                    const isSelected = selectedYearRange === yr;
                    return (
                      <TouchableOpacity 
                        key={yr}
                        onPress={() => setSelectedYearRange(yr)}
                        style={[
                          styles.yearGridChip, 
                          { backgroundColor: isSelected ? theme.primary : theme.surfaceContainerLow }
                        ]}
                      >
                        <Text style={[styles.yearChipText, { color: isSelected ? '#fff' : theme.text }]}>{yr}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Reset Button */}
              <TouchableOpacity 
                style={[styles.resetBtn, { backgroundColor: theme.surfaceContainerLow }]}
                onPress={() => {
                  setSearchQuery('');
                  setMinPrice('');
                  setMaxPrice('');
                  setSelectedBrands([]);
                  setSelectedYearRange('All eras');
                }}
              >
                <Text style={[styles.resetBtnText, { color: theme.primary }]}>Reset all filters</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 120 },
  grid: { gap: 24 },
  loaderContainer: { padding: 48, alignItems: 'center', justifyContent: 'center' },
  errorContainer: { padding: 48, alignItems: 'center', justifyContent: 'center' },
  errorText: { fontSize: 15, fontWeight: '600', marginTop: 16, textAlign: 'center', opacity: 0.7 },
  retryBtn: { marginTop: 16, width: '100%' },
  retryGradient: { paddingVertical: 14, borderRadius: 16, alignItems: 'center' },
  retryText: { color: '#fff', fontWeight: '700' },
  emptyContainer: { padding: 64, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 15, fontWeight: '600', marginTop: 16, textAlign: 'center', opacity: 0.7 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.8)' },
  modalContent: {
    height: '88%',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingTop: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 24,
    marginBottom: 28,
  },
  refineTitle: { fontSize: 28, fontWeight: '700' },
  accentBar: { height: 4, width: 48, marginTop: 8, borderRadius: 2 },
  closeBtn: { padding: 4 },
  modalBody: { paddingHorizontal: 24, paddingBottom: 60 },
  filterSection: { marginBottom: 28 },
  filterSectionLabel: { fontSize: 13, fontWeight: '700', opacity: 0.5, marginBottom: 12 },
  modalInputWrapper: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, paddingHorizontal: 16 },
  modalInput: { flex: 1, paddingVertical: 16, fontSize: 16 },
  priceInputRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  priceFieldCol: { flex: 1 },
  priceFieldLabel: { fontSize: 11, fontWeight: '600', opacity: 0.4, marginBottom: 6 },
  priceInput: { borderRadius: 16, padding: 14, fontSize: 18, fontWeight: '700' },
  priceSeparator: { fontSize: 14, marginTop: 22, opacity: 0.4 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  brandChip: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  brandChipText: { fontSize: 13, fontWeight: '600' },
  yearGridChip: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  yearChipText: { fontSize: 14, fontWeight: '600' },
  resetBtn: { marginTop: 16, paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  resetBtnText: { fontSize: 14, fontWeight: '700' },
});
