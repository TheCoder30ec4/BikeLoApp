import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, useColorScheme } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Typography, Colors } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { resolveImageUrl } from '@/api/bikes';

export interface BikeCardProps {
  bike: any;
  onPress: () => void;
  statusBadge?: { text: string; color: string; textColor: string } | null;
}

export function BikeCard({ bike, onPress, statusBadge }: BikeCardProps) {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.surfaceContainerLow, borderColor: theme.outlineVariant }]}
      onPress={onPress}
      activeOpacity={0.88}
    >
      <View style={styles.cardImageContainer}>
        <Image
          source={{
            uri: resolveImageUrl(bike.images?.[0]) ||
              'https://images.unsplash.com/photo-1558981403-c5f91cbba527?auto=format&fit=crop&w=800&q=80'
          }}
          style={styles.cardImage}
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.5)']}
          style={styles.imageOverlay}
        />
        {statusBadge && (
          <View style={[styles.cardBadge, { backgroundColor: statusBadge.color }]}>
            <Text style={[styles.cardBadgeText, { color: statusBadge.textColor }]}>
              {statusBadge.text}
            </Text>
          </View>
        )}
        {bike.is_new && (
          <View style={[styles.newPill, { backgroundColor: theme.primary }]}>
            <MaterialIcons name="fiber-new" size={12} color="#fff" />
          </View>
        )}
      </View>

      <View style={styles.cardBody}>
        <View style={styles.cardRow}>
          <View style={styles.titleBlock}>
            <Text style={[styles.cardBrand, { color: theme.secondary }]}>
              {bike.make}
            </Text>
            <Text
              style={[styles.cardTitle, { color: theme.text, fontFamily: Typography.headline }]}
              numberOfLines={1}
            >
              {bike.model_name}
            </Text>
          </View>
          <View style={styles.priceBlock}>
            <Text style={[styles.priceLabel, { color: theme.secondary }]}>Price</Text>
            <Text style={[styles.cardPrice, { color: theme.primary, fontFamily: Typography.headline }]}>
              ₹{bike.price?.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        <View style={[styles.specsRow, { borderTopColor: theme.outlineVariant }]}>
          <View style={styles.spec}>
            <Text style={[styles.specLabel, { color: theme.secondary }]}>Year</Text>
            <Text style={[styles.specValue, { color: theme.text }]}>{bike.year}</Text>
          </View>
          <View style={[styles.specDivider, { backgroundColor: theme.outlineVariant }]} />
          <View style={styles.spec}>
            <Text style={[styles.specLabel, { color: theme.secondary }]}>Odometer</Text>
            <Text style={[styles.specValue, { color: theme.text }]}>{bike.km_driven.toLocaleString()} km</Text>
          </View>
          <View style={[styles.specDivider, { backgroundColor: theme.outlineVariant }]} />
          <View style={styles.spec}>
            <Text style={[styles.specLabel, { color: theme.secondary }]}>Owner</Text>
            <Text style={[styles.specValue, { color: theme.text }]}>{bike.ownership === 1 ? '1st' : bike.ownership === 2 ? '2nd' : bike.ownership === 3 ? '3rd' : `${bike.ownership}th`}</Text>
          </View>
        </View>

        <LinearGradient
          colors={[theme.primary, '#8B0010']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.viewSpecsBtn}
        >
          <Text style={[styles.viewSpecsText, { fontFamily: Typography.headline }]}>View details</Text>
          <MaterialIcons name="arrow-forward" size={16} color="#fff" />
        </LinearGradient>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, overflow: 'hidden', borderWidth: 1 },
  cardImageContainer: { height: 220, position: 'relative' },
  cardImage: { width: '100%', height: '100%', backgroundColor: '#111' },
  imageOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 80 },
  cardBadge: {
    position: 'absolute', top: 14, left: 14,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10,
  },
  cardBadgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  newPill: {
    position: 'absolute', top: 14, right: 14,
    width: 28, height: 28, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  cardBody: { padding: 18 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14 },
  titleBlock: { flex: 1, paddingRight: 8 },
  cardBrand: { fontSize: 11, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 3, opacity: 0.7 },
  cardTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  priceBlock: { alignItems: 'flex-end' },
  priceLabel: { fontSize: 10, fontWeight: '600', marginBottom: 2, opacity: 0.6 },
  cardPrice: { fontSize: 22, fontWeight: '700' },
  specsRow: { flexDirection: 'row', paddingVertical: 14, borderTopWidth: 1, marginBottom: 14 },
  spec: { flex: 1, alignItems: 'center' },
  specDivider: { width: 1, height: '80%', alignSelf: 'center' },
  specLabel: { fontSize: 10, fontWeight: '600', marginBottom: 4, opacity: 0.55, textTransform: 'uppercase', letterSpacing: 0.5 },
  specValue: { fontSize: 13, fontWeight: '700' },
  viewSpecsBtn: { flexDirection: 'row', paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 8 },
  viewSpecsText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
