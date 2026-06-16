import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  useColorScheme,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { bikesApi, resolveImageUrl, Bike } from '@/api/bikes';
import { usersApi } from '@/api/users';
import { sendLeadCapture } from '@/api/leadCapture';
import { Colors, Typography } from '@/constants/theme';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

export default function BikeDetailsScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const queryClient = useQueryClient();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: bike, isLoading, isError, refetch } = useQuery({
    queryKey: ['bike', id],
    queryFn: () => bikesApi.get(parseInt(id as string)),
    enabled: !!id,
    initialData: () => {
      const bikes = queryClient.getQueryData<Bike[]>(['bikes']);
      return bikes?.find((b) => b.id === parseInt(id as string));
    },
  });

  const { data: userProfile } = useQuery({
    queryKey: ['userProfile'],
    queryFn: usersApi.me,
  });

  const handleAcquire = async () => {
    if (!bike || !userProfile) return;
    setIsSubmitting(true);
    try {
      await sendLeadCapture(
        { name: userProfile.name, email: userProfile.email, phone: userProfile.phone },
        { id: bike.id, name: bike.model_name, brand: bike.make, price: bike.price, year: bike.year },
        'bike',
      );
      Alert.alert(
        'Request sent!',
        'Our team will contact you shortly. Check your email for confirmation.',
        [{ text: 'Got it' }],
      );
    } catch {
      Alert.alert('Error', 'Could not send your request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!bike && isLoading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.surface }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={{ color: theme.secondary, marginTop: 12, fontWeight: '700', letterSpacing: 1 }}>Calibrating specs...</Text>
      </View>
    );
  }

  if (!bike && isError) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.surface }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <Ionicons name="alert-circle-outline" size={48} color={theme.primary} />
        <Text style={[styles.errorText, { color: theme.text, fontFamily: Typography.headline }]}>Unable to load bike.</Text>
        <TouchableOpacity style={[styles.retryBtn, { backgroundColor: theme.primary }]} onPress={() => refetch()}>
          <Text style={{ color: '#fff', fontWeight: '700', letterSpacing: 1 }}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Prefetch all images as soon as bike data is available so switching is instant
  useEffect(() => {
    if (!bike?.images?.length) return;
    bike.images.forEach((img: any) => {
      const uri = resolveImageUrl(img);
      if (uri) Image.prefetch(uri);
    });
  }, [bike?.images]);

  const allImages: string[] = (bike?.images ?? [])
    .map((img: any) => resolveImageUrl(img))
    .filter(Boolean) as string[];

  const fallback = 'https://images.unsplash.com/photo-1558981403-c5f91cbba527?auto=format&fit=crop&w=800&q=80';
  const currentImage = allImages[activeIndex] ?? fallback;

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* Showroom Header */}
      <SafeAreaView edges={['top']} style={styles.showroomHeader}>
        <TouchableOpacity style={styles.backBtnWrapper} onPress={() => router.back()}>
          <View style={[styles.backCircle, { backgroundColor: theme.surfaceContainerLow }]}>
            <MaterialIcons name="chevron-left" size={24} color={theme.text} />
          </View>
          <Text style={[styles.headerShowroomText, { color: theme.secondary }]}>Registry / Marketplace</Text>
        </TouchableOpacity>
      </SafeAreaView>

      <ScrollView bounces={false} style={{ flex: 1 }}>
        {/* Spotlight Stage */}
        <View style={[styles.spotlightStage, { backgroundColor: theme.surface }]}>
          {/* Main Image Stage */}
          <View style={styles.mainCardContainer}>
            <Image
              source={{ uri: currentImage }}
              style={styles.mainCardImage}
              contentFit="cover"
              transition={250}
              cachePolicy="memory-disk"
            />
            <LinearGradient
              colors={['transparent', 'rgba(26,28,28,0.8)']}
              style={StyleSheet.absoluteFill}
            />

            {/* Image counter */}
            {allImages.length > 1 && (
              <View style={[styles.imageCounter, { backgroundColor: 'rgba(0,0,0,0.55)' }]}>
                <Text style={styles.imageCounterText}>{activeIndex + 1} / {allImages.length}</Text>
              </View>
            )}

            {/* Owner badge */}
            <View style={[styles.ownerBadgeOverlay, { backgroundColor: theme.primary }]}>
              <Text style={[styles.ownerBadgeText, { fontFamily: Typography.headline }]}>
                {bike?.ownership === 1 ? '1st' : bike?.ownership === 2 ? '2nd' : '3rd+'} Owner
              </Text>
            </View>
          </View>

          {/* Thumbnail Gallery */}
          {allImages.length > 1 && (
            <View style={styles.thumbGalleryContainer}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
              >
                {allImages.map((uri, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <TouchableOpacity
                      key={uri}
                      onPress={() => setActiveIndex(idx)}
                      activeOpacity={0.8}
                      style={[
                        styles.thumbItem,
                        { borderColor: isActive ? theme.primary : 'transparent' },
                      ]}
                    >
                      <Image
                        source={{ uri }}
                        style={[styles.thumbImage, { opacity: isActive ? 1 : 0.45 }]}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                      />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Content Body */}
        <View style={[styles.body, { backgroundColor: theme.surfaceContainerLow }]}>
          <View style={styles.titleInfo}>
            <Text style={[styles.brandTextShowroom, { color: theme.primary, fontFamily: Typography.headline }]}>{bike?.make}</Text>
            <View style={styles.modelHeader}>
              <Text style={[styles.modelTextShowroom, { color: theme.text, fontFamily: Typography.headline }]}>{bike?.model_name}</Text>
              <View style={[styles.conditionChip, { backgroundColor: theme.surfaceContainerHigh }]}>
                <Text style={[styles.conditionText, { color: theme.secondary }]}>{bike?.is_new ? 'Brand new' : 'Pre-owned'}</Text>
              </View>
            </View>
          </View>

          <View style={styles.priceRow}>
            <Text style={[styles.priceTag, { color: theme.text, fontFamily: Typography.headline }]}>₹{bike?.price?.toLocaleString()}</Text>
            <Text style={[styles.yearText, { color: theme.secondary }]}>[ Production: {bike?.year} ]</Text>
          </View>

          {/* Primary Specs Grid */}
          <Text style={[styles.sectionTitle, { color: theme.text, fontFamily: Typography.headline }]}>Technical architecture</Text>
          <View style={styles.specsGrid}>
            <View style={[styles.specCard, { backgroundColor: theme.surfaceContainerHigh }]}>
              <Ionicons name="speedometer" size={18} color={theme.primary} />
              <View style={styles.specLabelGroup}>
                <Text style={[styles.specCardValue, { color: theme.text }]}>{bike?.km_driven?.toLocaleString()} km</Text>
                <Text style={[styles.specCardLabel, { color: theme.secondary }]}>Distance traversed</Text>
              </View>
            </View>
            <View style={[styles.specCard, { backgroundColor: theme.surfaceContainerHigh }]}>
              <Ionicons name="shield" size={18} color={theme.primary} />
              <View style={styles.specLabelGroup}>
                <Text style={[styles.specCardValue, { color: theme.text }]}>{bike?.insurance ? 'Covered' : 'Expired'}</Text>
                <Text style={[styles.specCardLabel, { color: theme.secondary }]}>Protection status</Text>
              </View>
            </View>
          </View>

          {/* Machine Description */}
          <Text style={[styles.sectionTitle, { color: theme.text, fontFamily: Typography.headline, marginTop: 40 }]}>Owner logs</Text>
          <View style={[styles.descriptionBox, { borderLeftColor: theme.primary }]}>
            <Text style={[styles.descriptionText, { color: theme.text }]}>
              {bike?.description || 'No operational debrief provided by the seller.'}
            </Text>
          </View>

          <View style={{ height: 120 }} />
        </View>
      </ScrollView>

      {/* Sticky Action Footer */}
      <View style={[styles.footer, { backgroundColor: theme.surface }]}>
        <LinearGradient
          colors={isSubmitting ? ['#888', '#555'] : [theme.primary, '#4B0007']}
          style={styles.primaryActionBtnWrapper}
        >
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={handleAcquire}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={[styles.primaryActionText, { color: '#fff', fontFamily: Typography.headline }]}>
                  Initiate acquisition
                </Text>
                <MaterialIcons name="trending-flat" size={24} color="#fff" />
              </>
            )}
          </TouchableOpacity>
        </LinearGradient>

        <TouchableOpacity style={[styles.secondaryActionBtn, { backgroundColor: theme.surfaceContainerLow }]}>
          <Ionicons name="chatbubble-ellipses" size={20} color={theme.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  showroomHeader: { paddingHorizontal: 24, paddingVertical: 12, zIndex: 100 },
  backBtnWrapper: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  backCircle: { width: 44, height: 44, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  headerShowroomText: { fontSize: 10, fontWeight: '900', letterSpacing: 3 },
  spotlightStage: { paddingTop: 20, paddingBottom: 40, alignItems: 'center' },
  mainCardContainer: { width: '100%', aspectRatio: 1.5, overflow: 'hidden', backgroundColor: '#1e2020' },
  mainCardImage: { width: '100%', height: '100%' },
  ownerBadgeOverlay: { position: 'absolute', top: 20, left: 20, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  ownerBadgeText: { color: '#fff', fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  thumbGalleryContainer: { marginTop: 12, width: '100%' },
  thumbItem: { width: 80, height: 60, borderRadius: 10, overflow: 'hidden', borderWidth: 2 },
  thumbImage: { width: '100%', height: '100%' },
  imageCounter: {
    position: 'absolute', bottom: 14, right: 14,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10,
  },
  imageCounterText: { color: '#fff', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  body: { padding: 24, minHeight: 600 },
  titleInfo: { marginBottom: 24 },
  brandTextShowroom: { fontSize: 12, fontWeight: '900', letterSpacing: 4, textTransform: 'uppercase', marginBottom: 8 },
  modelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modelTextShowroom: { fontSize: 36, fontWeight: '900', letterSpacing: -1.5, flex: 1 },
  conditionChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  conditionText: { fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 40 },
  priceTag: { fontSize: 42, fontWeight: '900', letterSpacing: -2 },
  yearText: { fontSize: 10, fontWeight: '900', letterSpacing: 1, opacity: 0.5 },
  sectionTitle: { fontSize: 11, fontWeight: '900', marginBottom: 20, letterSpacing: 3, textTransform: 'uppercase', opacity: 0.5 },
  specsGrid: { flexDirection: 'column', gap: 2 },
  specCard: { flexDirection: 'row', alignItems: 'center', padding: 24, borderRadius: 16, gap: 20 },
  specLabelGroup: { flex: 1 },
  specCardValue: { fontSize: 18, fontWeight: '900', marginBottom: 2, letterSpacing: -0.5 },
  specCardLabel: { fontSize: 9, fontWeight: '900', letterSpacing: 1, opacity: 0.6 },
  descriptionBox: { paddingLeft: 20, borderLeftWidth: 3, marginTop: 4 },
  descriptionText: { fontSize: 15, lineHeight: 26, fontWeight: '500', opacity: 0.7 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingVertical: 20, flexDirection: 'row', gap: 10, alignItems: 'center' },
  primaryActionBtnWrapper: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  primaryActionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 20, gap: 12 },
  primaryActionText: { fontSize: 13, fontWeight: '900', letterSpacing: 3 },
  secondaryActionBtn: { width: 64, height: 64, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  errorText: { fontSize: 24, fontWeight: '900', marginTop: 16, textAlign: 'center', letterSpacing: -1 },
  retryBtn: { marginTop: 24, paddingHorizontal: 32, paddingVertical: 16, borderRadius: 16 },
});
