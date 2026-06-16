import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, useColorScheme } from 'react-native';
import { Typography, Colors } from '@/constants/theme';
import { resolveImageUrl } from '@/api/bikes';
import { SparePart } from '@/api/parts';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export interface PartCardProps {
  part: SparePart;
  onPress: () => void;
}

export function PartCard({ part, onPress }: PartCardProps) {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];

  const imageUrl = resolveImageUrl(part.images?.[0]) || 'https://images.unsplash.com/photo-1485291571150-772bcfc10da5?q=80&w=600&auto=format&fit=crop';

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[styles.card, { backgroundColor: theme.surfaceContainerLow, borderColor: theme.outlineVariant }]}
    >
      <View style={styles.cardHeader}>
        <Image
          source={{ uri: imageUrl }}
          style={styles.cardImage}
          resizeMode="cover"
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.85)']}
          style={styles.cardOverlay}
        >
          <View style={styles.brandContainer}>
            <Text style={styles.brandName}>{part.brand}</Text>
            <Text style={[styles.partName, { fontFamily: Typography.headline }]}>{part.name}</Text>
          </View>
          <View style={styles.valuationContainer}>
            <Text style={styles.valuationLabel}>Price</Text>
            <Text style={[styles.valuationPrice, { fontFamily: Typography.headline }]}>
              ₹{part.price.toLocaleString()}
            </Text>
          </View>
        </LinearGradient>

        {part.is_available ? (
          <View style={[styles.stockBadge, { backgroundColor: 'rgba(34,197,94,0.9)' }]}>
            <View style={styles.stockDot} />
            <Text style={styles.stockText}>In stock</Text>
          </View>
        ) : (
          <View style={[styles.stockBadge, { backgroundColor: 'rgba(100,100,100,0.9)' }]}>
            <Text style={styles.stockText}>Out of stock</Text>
          </View>
        )}
      </View>

      <View style={styles.cardInfo}>
        <View style={styles.infoRow}>
          <View style={[styles.infoItem, { backgroundColor: theme.surfaceContainerHigh }]}>
            <View style={styles.infoLabelRow}>
              <MaterialCommunityIcons name="wrench" size={13} color={theme.tertiary} />
              <Text style={[styles.infoLabel, { color: theme.secondary }]}>Compatible</Text>
            </View>
            <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={1}>
              {part.compatible_models}
            </Text>
          </View>

          <View style={[styles.infoItem, { backgroundColor: theme.surfaceContainerHigh }]}>
            <View style={styles.infoLabelRow}>
              <MaterialIcons name="category" size={13} color={theme.tertiary} />
              <Text style={[styles.infoLabel, { color: theme.secondary }]}>Category</Text>
            </View>
            <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={1}>
              {(part as any).category || 'OEM Part'}
            </Text>
          </View>
        </View>

        <LinearGradient
          colors={[theme.primary, '#8B0010']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.acquireBtn}
        >
          <Ionicons name="cart-outline" size={18} color="#fff" />
          <Text style={[styles.acquireBtnText, { fontFamily: Typography.headline }]}>Acquire hardware</Text>
          <MaterialIcons name="arrow-forward" size={16} color="#fff" />
        </LinearGradient>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, overflow: 'hidden', borderWidth: 1 },
  cardHeader: { height: 240, position: 'relative', backgroundColor: '#000' },
  cardImage: { width: '100%', height: '100%', opacity: 0.85 },
  cardOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    padding: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
  },
  brandContainer: { flex: 1, paddingRight: 16 },
  brandName: { color: 'rgba(255,255,255,0.55)', fontSize: 10, fontWeight: '800', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 4 },
  partName: { color: '#fff', fontSize: 20, fontWeight: '700', lineHeight: 24 },
  valuationContainer: { alignItems: 'flex-end' },
  valuationLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10, fontWeight: '600', marginBottom: 4 },
  valuationPrice: { color: '#fff', fontSize: 18, fontWeight: '700' },
  stockBadge: {
    position: 'absolute', top: 14, left: 14,
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10,
  },
  stockDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  stockText: { color: '#fff', fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  cardInfo: { padding: 18 },
  infoRow: { flexDirection: 'row', marginBottom: 16, gap: 12 },
  infoItem: { flex: 1, padding: 12, borderRadius: 14 },
  infoLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 5 },
  infoLabel: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  infoValue: { fontSize: 13, fontWeight: '700' },
  acquireBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 15, borderRadius: 14, gap: 8,
  },
  acquireBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
