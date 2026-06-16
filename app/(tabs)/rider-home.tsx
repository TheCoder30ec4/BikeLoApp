import { SafeAreaView } from 'react-native-safe-area-context';

import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  useColorScheme,
  FlatList,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { bikesApi, resolveImageUrl, Bike } from '@/api/bikes';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const FALLBACK_SLIDES = [
  { uri: 'https://images.unsplash.com/photo-1558981403-c5f91cbba527?auto=format&fit=crop&w=1200&q=80', badge: 'Now live: Summer series', title: 'Engineered for', highlight: 'The edge.', description: 'The ultimate destination for precision machines and high-performance components.', id: -1 },
  { uri: 'https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=1200&q=80', badge: 'Premium collection', title: 'Built for', highlight: 'The road.', description: 'Browse our curated collection of motorcycles, scooters and bicycles — all verified, all ready to ride.', id: -2 },
];

export default function RiderHomeScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();
  const flatListRef = useRef<FlatList>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const slideInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: bikes } = useQuery({
    queryKey: ['bikes'],
    queryFn: bikesApi.list,
    staleTime: 1000 * 60 * 5,
  });

  const adSlides = bikes
    ? bikes
        .filter(b => b.is_ad && b.images?.length > 0)
        .map(b => ({
          id: b.id,
          uri: resolveImageUrl(b.images[0]) ?? '',
          badge: 'Featured listing',
          title: b.make,
          highlight: b.model_name,
          description: b.description || '',
        }))
        .filter(s => s.uri)
    : [];

  const slides = adSlides.length > 0 ? adSlides : FALLBACK_SLIDES;

  const services = [
    {
      id: 1,
      title: 'Buy bikes',
      icon: 'motorcycle',
      desc: 'Motorcycles, scooters & cycles — all verified.',
      actionText: 'Browse inventory',
      route: '/(tabs)/buy',
      image: 'https://images.unsplash.com/photo-1547549082-6bc09f2049ae?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 2,
      title: 'Sell vehicle',
      icon: 'payments',
      desc: 'Sell your bike, scooter or any vehicle.',
      actionText: 'List now',
      route: '/(tabs)/sell',
      image: 'https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 3,
      title: 'Parts & Accessories',
      icon: 'settings-suggest',
      desc: 'Genuine spare parts for all vehicles.',
      actionText: 'Browse parts',
      route: '/(tabs)/parts',
      image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 4,
      title: 'Insurance',
      icon: 'verified-user',
      desc: 'Cover all your 2 & 4 wheelers.',
      actionText: 'Get quote',
      route: '/(tabs)/insurance',
      image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=600&q=80',
    },
  ];

  useEffect(() => {
    if (slides.length <= 1) return;
    slideInterval.current = setInterval(() => {
      setActiveSlide(prev => {
        const next = (prev + 1) % slides.length;
        flatListRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, 3500);
    return () => {
      if (slideInterval.current) clearInterval(slideInterval.current);
    };
  }, [slides.length]);

  const onScrollEnd = (e: any) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveSlide(index);
  };

  const renderSlide = ({ item }: { item: typeof slides[0] }) => (
    <TouchableOpacity
      activeOpacity={0.95}
      style={styles.slide}
      onPress={() => item.id > 0 ? router.push(`/bike/${item.id}` as any) : router.push('/(tabs)/buy')}
    >
      <Image source={{ uri: item.uri }} style={styles.slideImage} resizeMode="cover" />
      <LinearGradient
        colors={['rgba(18,20,20,0)', 'rgba(18,20,20,0.55)', '#121414']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.heroContent}>
        <View style={[styles.heroBadge, { backgroundColor: theme.primary + '22', borderColor: theme.primary + '55', borderWidth: 1 }]}>
          <View style={[styles.heroBadgeDot, { backgroundColor: theme.primary }]} />
          <Text style={[styles.heroBadgeText, { color: theme.primary }]}>{item.badge}</Text>
        </View>
        <Text style={[styles.heroTitle, { fontFamily: Typography.headline }]}>{item.title}</Text>
        <Text style={[styles.heroTitleHighlight, { color: theme.primary, fontFamily: Typography.headline }]}>{item.highlight}</Text>
        {item.description ? (
          <Text style={[styles.heroDesc, { color: theme.secondary }]} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
        <LinearGradient
          colors={[theme.primary, '#8B0010']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={styles.heroBtn}
        >
          <Text style={[styles.heroBtnText, { fontFamily: Typography.headline }]}>
            {item.id > 0 ? 'View listing' : 'Explore garage'}
          </Text>
          <MaterialIcons name="arrow-forward" size={14} color="#fff" />
        </LinearGradient>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} bounces={false}>

        {/* Hero Slider */}
        <View style={styles.heroSection}>
          <FlatList
            ref={flatListRef}
            data={slides}
            renderItem={renderSlide}
            keyExtractor={(_, i) => String(i)}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScrollEnd}
            scrollEventThrottle={16}
            getItemLayout={(_, index) => ({ length: SCREEN_WIDTH, offset: SCREEN_WIDTH * index, index })}
          />

          {/* Dot indicators */}
          <View style={styles.dotsRow}>
            {slides.map((_, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => {
                  flatListRef.current?.scrollToIndex({ index: i, animated: true });
                  setActiveSlide(i);
                }}
              >
                <View style={[
                  styles.dot,
                  { backgroundColor: i === activeSlide ? theme.primary : 'rgba(255,255,255,0.3)' },
                  i === activeSlide && styles.dotActive,
                ]} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Core Services */}
        <View style={styles.servicesSection}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={[styles.sectionTitle, { color: '#fff', fontFamily: Typography.headline }]}>Core services</Text>
              <Text style={[styles.sectionSubtitle, { color: theme.secondary }]}>What can we help with?</Text>
            </View>
          </View>

          <View style={styles.servicesGrid}>
            {services.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.serviceCard, { backgroundColor: theme.surfaceContainerLow }]}
                onPress={() => router.push(item.route as any)}
              >
                <Image source={{ uri: item.image }} style={styles.serviceImg} />
                <LinearGradient
                  colors={['transparent', 'rgba(26,28,28,0.7)', '#1A1C1C']}
                  style={styles.serviceGradient}
                >
                  <MaterialIcons name={item.icon as any} size={28} color={theme.tertiary} style={{ marginBottom: 16 }} />
                  <Text style={[styles.serviceTitle, { fontFamily: Typography.headline }]}>{item.title}</Text>
                  <Text style={[styles.serviceDesc, { color: theme.secondary }]}>{item.desc}</Text>
                  <View style={styles.serviceAction}>
                    <Text style={styles.serviceActionText}>{item.actionText}</Text>
                    <MaterialIcons name="arrow-forward" size={14} color={theme.primary} />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 100 },

  heroSection: { width: '100%', height: 600, position: 'relative' },
  slide: { width: SCREEN_WIDTH, height: 600, position: 'relative', justifyContent: 'flex-end' },
  slideImage: { position: 'absolute', width: '100%', height: '100%' },
  heroContent: { padding: 24, paddingBottom: 64 },
  heroBadge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 16, borderRadius: 16 },
  heroBadgeDot: { width: 6, height: 6, borderRadius: 3 },
  heroBadgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  heroTitle: { fontSize: 48, fontWeight: '700', color: '#fff', letterSpacing: -1, lineHeight: 52 },
  heroTitleHighlight: { fontSize: 48, fontWeight: '700', letterSpacing: -1, lineHeight: 52, marginBottom: 20 },
  heroDesc: { fontSize: 15, marginBottom: 28, lineHeight: 22, fontWeight: '400', maxWidth: '85%', opacity: 0.8 },
  heroBtn: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 28, paddingVertical: 16, borderRadius: 16 },
  heroBtnText: { color: '#fff', fontWeight: '700', letterSpacing: 0.5, fontSize: 14 },

  dotsRow: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotActive: { width: 20, borderRadius: 3 },

  servicesSection: { padding: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 28 },
  sectionTitle: { fontSize: 26, fontWeight: '700', color: '#fff', marginBottom: 4 },
  sectionSubtitle: { fontSize: 12, letterSpacing: 1, opacity: 0.6 },
  servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 24 },
  serviceCard: { width: '48%', height: 260, borderRadius: 20, overflow: 'hidden', position: 'relative' },
  serviceImg: { width: '100%', height: '100%', opacity: 0.5 },
  serviceGradient: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, padding: 20, justifyContent: 'flex-end' },
  serviceTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 4, letterSpacing: -0.2 },
  serviceDesc: { fontSize: 12, marginBottom: 12, lineHeight: 18, opacity: 0.76 },
  serviceAction: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  serviceActionText: { color: '#fff', fontSize: 12, fontWeight: '600', letterSpacing: 0.5 },
});
