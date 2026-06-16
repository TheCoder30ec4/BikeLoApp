import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  useColorScheme,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { partsApi, SparePart } from '@/api/parts';
import { resolveImageUrl } from '@/api/bikes';
import { usersApi } from '@/api/users';
import { sendLeadCapture } from '@/api/leadCapture';
import { Colors, Typography } from '@/constants/theme';
import { MaterialIcons, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

export default function PartDetailsScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const queryClient = useQueryClient();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: part, isLoading, isError, refetch } = useQuery({
    queryKey: ['spare-part', id],
    queryFn: () => partsApi.get(parseInt(id as string)),
    enabled: !!id,
    staleTime: 1000 * 60 * 5,
    initialData: () => {
      const parts = queryClient.getQueryData<SparePart[]>(['spare-parts']);
      return parts?.find((p) => p.id === parseInt(id as string));
    },
  });

  const { data: userProfile } = useQuery({
    queryKey: ['userProfile'],
    queryFn: usersApi.me,
  });

  const handleAcquire = async () => {
    if (!part || !userProfile) return;
    setIsSubmitting(true);
    try {
      await sendLeadCapture(
        { name: userProfile.name, email: userProfile.email, phone: userProfile.phone },
        { id: part.id, name: part.name, brand: part.brand, price: part.price },
        'part',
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

  if (!part && isLoading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.surface }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={{ color: theme.secondary, marginTop: 12, fontWeight: '700', letterSpacing: 1 }}>Calibrating component data...</Text>
      </View>
    );
  }

  if (!part && isError) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.surface }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <Ionicons name="alert-circle-outline" size={48} color={theme.primary} />
        <Text style={[styles.errorText, { color: theme.text, fontFamily: Typography.headline }]}>Unable to load component.</Text>
        <TouchableOpacity style={[styles.retryBtn, { backgroundColor: theme.primary }]} onPress={() => refetch()}>
          <Text style={{ color: '#fff', fontWeight: '700', letterSpacing: 1 }}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Handle case where part images might be objects or strings
  const partImages = part?.images || [];
  const currentImage = resolveImageUrl(partImages[activeIndex]) || 'https://images.unsplash.com/photo-1485291571150-772bcfc10da5?q=80&w=600&auto=format&fit=crop';

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* Editorial Header */}
      <SafeAreaView edges={['top']} style={styles.showroomHeader}>
        <TouchableOpacity style={styles.backBtnWrapper} onPress={() => router.back()}>
          <View style={[styles.backCircle, { backgroundColor: theme.surfaceContainerLow }]}>
            <MaterialIcons name="chevron-left" size={24} color={theme.text} />
          </View>
          <Text style={[styles.headerShowroomText, { color: theme.secondary }]}>Hardware / Catalog</Text>
        </TouchableOpacity>
      </SafeAreaView>

      <ScrollView bounces={false} style={{ flex: 1 }}>
        {/* Spotlight Stage */}
        <View style={[styles.spotlightStage, { backgroundColor: theme.surface }]}>
          {/* Main Image Stage */}
          <View style={styles.mainCardContainer}>
            <Image key={`main-img-${activeIndex}`} source={{ uri: currentImage }} style={styles.mainCardImage} resizeMode="contain" />
            <LinearGradient
              colors={['transparent', 'rgba(26,28,28,0.4)']}
              style={StyleSheet.absoluteFill}
            />
            
            {/* Tech Status Overlay */}
            <View style={[styles.availabilityBadge, { backgroundColor: part?.is_available ? theme.primary : theme.secondary }]}>
              <Text style={[styles.badgeText, { fontFamily: Typography.headline }]}>
                {part?.is_available ? 'IN STOCK' : 'OUT OF STOCK'}
              </Text>
            </View>
          </View>

          {/* Thumbnail Gallery */}
          {partImages.length > 1 && (
            <View style={styles.thumbGalleryContainer}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 24 }}>
                {partImages.map((img: any, idx: number) => {
                  const resolvedUri = resolveImageUrl(img);
                  if (!resolvedUri) return null;
                  const isActive = idx === activeIndex;
                  return (
                    <TouchableOpacity 
                      key={idx} 
                      onPress={() => setActiveIndex(idx)}
                      activeOpacity={0.7}
                      style={[
                        styles.thumbItem, 
                        { backgroundColor: theme.surfaceContainerLow },
                        isActive && { borderWidth: 2, borderColor: theme.primary },
                        { opacity: isActive ? 1 : 0.4 }
                      ]}
                    >
                      <Image 
                        source={{ uri: resolvedUri }} 
                        style={styles.thumbImage} 
                        resizeMode="cover" 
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
            <Text style={[styles.brandText, { color: theme.primary, fontFamily: Typography.headline }]}>{part?.brand}</Text>
            <View style={styles.nameHeader}>
              <Text style={[styles.nameText, { color: theme.text, fontFamily: Typography.headline }]}>{part?.name}</Text>
              <View style={[styles.conditionChip, { backgroundColor: theme.surfaceContainerHigh }]}>
                <Text style={[styles.conditionText, { color: theme.secondary }]}>{part?.condition?.toUpperCase()}</Text>
              </View>
            </View>
          </View>

          <View style={styles.priceRow}>
            <Text style={[styles.priceTag, { color: theme.text, fontFamily: Typography.headline }]}>₹{part?.price?.toLocaleString()}</Text>
            <Text style={[styles.categoryText, { color: theme.secondary }]}>[ SPARE PART ]</Text>
          </View>

          {/* Primary Specs Grid */}
          <Text style={[styles.sectionTitle, { color: theme.text, fontFamily: Typography.headline }]}>Component architecture</Text>
          <View style={styles.specsGrid}>
            <View style={[styles.specCard, { backgroundColor: theme.surfaceContainerHigh }]}>
              <MaterialCommunityIcons name="wrench" size={18} color={theme.primary} />
              <View style={styles.specLabelGroup}>
                <Text style={[styles.specCardValue, { color: theme.text }]} numberOfLines={1}>{part?.compatible_models}</Text>
                <Text style={[styles.specCardLabel, { color: theme.secondary }]}>Compatibility protocols</Text>
              </View>
            </View>
            <View style={[styles.specCard, { backgroundColor: theme.surfaceContainerHigh }]}>
              <Ionicons name="shield-checkmark" size={18} color={theme.primary} />
              <View style={styles.specLabelGroup}>
                <Text style={[styles.specCardValue, { color: theme.text }]}>{part?.condition}</Text>
                <Text style={[styles.specCardLabel, { color: theme.secondary }]}>Mechanical state</Text>
              </View>
            </View>
          </View>

          {/* Description */}
          <Text style={[styles.sectionTitle, { color: theme.text, fontFamily: Typography.headline, marginTop: 40 }]}>Technical manual / Logs</Text>
          <View style={[styles.descriptionBox, { borderLeftColor: theme.primary }]}>
            <Text style={[styles.descriptionText, { color: theme.text }]}>
              {part?.description || 'No additional technical documentation provided for this component.'}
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
                  Acquire hardware
                </Text>
                <MaterialIcons name="trending-flat" size={24} color="#fff" />
              </>
            )}
          </TouchableOpacity>
        </LinearGradient>

        <TouchableOpacity
          style={[styles.secondaryActionBtn, { backgroundColor: theme.surfaceContainerLow }]}
          onPress={() => router.push('/(tabs)/profile')}
        >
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
  headerShowroomText: { fontSize: 10, fontWeight: '900', letterSpacing: 3, textTransform: 'uppercase' },
  spotlightStage: { paddingTop: 20, paddingBottom: 40, alignItems: 'center' },
  mainCardContainer: { width: '100%', aspectRatio: 1.2, overflow: 'hidden', backgroundColor: 'transparent', position: 'relative' },
  mainCardImage: { width: '100%', height: '100%' },
  availabilityBadge: { position: 'absolute', top: 20, left: 20, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  thumbGalleryContainer: { marginTop: 12, width: '100%' },
  thumbItem: { width: 80, height: 60, borderRadius: 12, overflow: 'hidden' },
  thumbImage: { width: '100%', height: '100%' },
  body: { padding: 24, minHeight: 600, borderTopLeftRadius: 32, borderTopRightRadius: 32 },
  titleInfo: { marginBottom: 24 },
  brandText: { fontSize: 12, fontWeight: '900', letterSpacing: 4, textTransform: 'uppercase', marginBottom: 8 },
  nameHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nameText: { fontSize: 32, fontWeight: '900', letterSpacing: -1, flex: 1 },
  conditionChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  conditionText: { fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 40 },
  priceTag: { fontSize: 38, fontWeight: '900', letterSpacing: -1.5 },
  categoryText: { fontSize: 10, fontWeight: '900', letterSpacing: 1, opacity: 0.5 },
  sectionTitle: { fontSize: 11, fontWeight: '900', marginBottom: 20, letterSpacing: 3, textTransform: 'uppercase', opacity: 0.5 },
  specsGrid: { flexDirection: 'column', gap: 12 },
  specCard: { flexDirection: 'row', alignItems: 'center', padding: 20, borderRadius: 16, gap: 16 },
  specLabelGroup: { flex: 1 },
  specCardValue: { fontSize: 16, fontWeight: '900', marginBottom: 2, letterSpacing: -0.5 },
  specCardLabel: { fontSize: 9, fontWeight: '900', letterSpacing: 1, opacity: 0.6 },
  descriptionBox: { paddingLeft: 20, borderLeftWidth: 3, marginTop: 4 },
  descriptionText: { fontSize: 15, lineHeight: 26, fontWeight: '500', opacity: 0.7 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingVertical: 24, flexDirection: 'row', gap: 10, alignItems: 'center', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)' },
  primaryActionBtnWrapper: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  primaryActionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, gap: 12 },
  primaryActionText: { fontSize: 14, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase' },
  secondaryActionBtn: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  errorText: { fontSize: 24, fontWeight: '900', marginTop: 16, textAlign: 'center' },
  retryBtn: { marginTop: 24, paddingHorizontal: 32, paddingVertical: 16, borderRadius: 16 },
});
