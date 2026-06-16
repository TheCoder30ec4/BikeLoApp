import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, useColorScheme, ActivityIndicator, ScrollView,
} from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { usersApi } from '@/api/users';

const INFO_ROWS = [
  { key: 'email', label: 'Email address', icon: 'email' as const },
  { key: 'phone', label: 'Phone number', icon: 'phone' as const },
  { key: 'status', label: 'Account status', icon: 'verified' as const },
];

export default function ProfileScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const { userRole, signOut } = useAuth();

  const { data: userProfile, isLoading, isError, refetch } = useQuery({
    queryKey: ['userProfile'],
    queryFn: usersApi.me,
  });

  const initials = userProfile?.name
    ? userProfile.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'R';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Avatar */}
      <LinearGradient
        colors={[theme.primary + '18', theme.surface]}
        style={styles.heroGradient}
      >
        <View style={[styles.avatarRing, { borderColor: theme.primary + '50' }]}>
          <LinearGradient colors={[theme.primary, '#8B0010']} style={styles.avatarCircle}>
            <Text style={[styles.avatarInitials, { fontFamily: Typography.headline }]}>{initials}</Text>
          </LinearGradient>
        </View>

        <Text style={[styles.name, { color: theme.text, fontFamily: Typography.headline }]}>
          {userProfile?.name || 'Rider profile'}
        </Text>

        <View style={styles.badgeRow}>
          <View style={[styles.roleBadge, { backgroundColor: theme.surfaceContainerLow }]}>
            <MaterialIcons name="shield" size={12} color={theme.secondary} />
            <Text style={[styles.roleLabel, { color: theme.secondary }]}>
              {userProfile?.role || userRole || 'User'}
            </Text>
          </View>
          {userProfile?.is_verified && (
            <View style={[styles.verifiedBadge, { backgroundColor: '#22c55e18', borderColor: '#22c55e40' }]}>
              <MaterialIcons name="verified" size={12} color="#22c55e" />
              <Text style={[styles.verifiedLabel, { color: '#22c55e' }]}>Verified</Text>
            </View>
          )}
        </View>
      </LinearGradient>

      {/* Info Cards */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.secondary }]}>Account info</Text>

        {isLoading ? (
          <View style={styles.centerRow}>
            <ActivityIndicator color={theme.primary} />
          </View>
        ) : isError ? (
          <View style={styles.centerRow}>
            <Text style={[styles.errorText, { color: theme.secondary }]}>Could not load profile.</Text>
            <TouchableOpacity onPress={() => refetch()} style={{ marginTop: 8 }}>
              <Text style={{ color: theme.primary, fontWeight: '700' }}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.infoCard, { backgroundColor: theme.surfaceContainerLow }]}>
            {INFO_ROWS.map((row, i) => {
              const value = (userProfile as any)?.[row.key] || 'N/A';
              return (
                <View key={row.key}>
                  <View style={styles.infoRow}>
                    <View style={[styles.infoIconWrap, { backgroundColor: theme.surfaceContainerHigh }]}>
                      <MaterialIcons name={row.icon} size={16} color={theme.secondary} />
                    </View>
                    <View style={styles.infoText}>
                      <Text style={[styles.infoLabel, { color: theme.secondary }]}>{row.label}</Text>
                      <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={1}>
                        {row.key === 'status' ? value.charAt(0).toUpperCase() + value.slice(1) : value}
                      </Text>
                    </View>
                    <MaterialIcons name="chevron-right" size={18} color={theme.secondary} style={{ opacity: 0.4 }} />
                  </View>
                  {i < INFO_ROWS.length - 1 && (
                    <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />
                  )}
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Sign out */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.signOutWrapper} onPress={signOut} activeOpacity={0.85}>
          <LinearGradient
            colors={[theme.primary, '#8B0010']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.signOutBtn}
          >
            <MaterialIcons name="logout" size={18} color="#fff" />
            <Text style={[styles.signOutText, { fontFamily: Typography.headline }]}>Sign out</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 100 },

  heroGradient: { alignItems: 'center', paddingTop: 40, paddingBottom: 32, paddingHorizontal: 24 },
  avatarRing: { borderWidth: 2, borderRadius: 52, padding: 4, marginBottom: 20 },
  avatarCircle: { width: 88, height: 88, borderRadius: 44, justifyContent: 'center', alignItems: 'center' },
  avatarInitials: { color: '#fff', fontSize: 32, fontWeight: '700' },
  name: { fontSize: 26, fontWeight: '700', letterSpacing: -0.5, marginBottom: 12 },
  badgeRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  roleBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10,
  },
  roleLabel: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  verifiedBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1,
  },
  verifiedLabel: { fontSize: 12, fontWeight: '700' },

  section: { paddingHorizontal: 20, paddingTop: 8, marginBottom: 8 },
  sectionTitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 12 },

  infoCard: { borderRadius: 20, overflow: 'hidden' },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 14 },
  infoIconWrap: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  infoText: { flex: 1 },
  infoLabel: { fontSize: 11, fontWeight: '600', marginBottom: 2 },
  infoValue: { fontSize: 15, fontWeight: '600' },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 66 },

  centerRow: { padding: 24, alignItems: 'center' },
  errorText: { fontSize: 14 },

  signOutWrapper: { borderRadius: 16, overflow: 'hidden' },
  signOutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, gap: 10 },
  signOutText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
