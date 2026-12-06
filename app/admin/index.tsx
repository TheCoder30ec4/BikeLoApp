import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/src/theme';
import { MaterialIcons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { listBikes } from '@/src/api/bikes';
import { listUsers } from '@/src/api/users';
import { listParts } from '@/src/api/parts';
import { qk } from '@/src/api/queryKeys';

export default function AdminHomeScreen() {
  const { colors } = useTheme();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };
  const router = useRouter();

  const [refreshing, setRefreshing] = useState(false);

  // Stats Queries
  const { data: bikes, isLoading: loadingBikes, refetch: refetchBikes } = useQuery({
    queryKey: qk.bikes,
    queryFn: listBikes
  });

  const { data: users, isLoading: loadingUsers, refetch: refetchUsers } = useQuery({
    queryKey: qk.users,
    queryFn: listUsers
  });

  const { data: parts, isLoading: loadingParts, refetch: refetchParts } = useQuery({
    queryKey: qk.parts,
    queryFn: listParts
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchBikes(), refetchUsers(), refetchParts()]);
    setRefreshing(false);
  };


  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      >
        
        {/* Header Area */}
        <View style={styles.headerRow}>
          <View style={styles.headerTextContainer}>
            <View style={styles.titleRow}>
              <TouchableOpacity onPress={() => router.push('/(tabs)/home')} style={{ marginRight: 8 }}>
                <MaterialIcons name="arrow-back" size={28} color={theme.primary} />
              </TouchableOpacity>
              <MaterialCommunityIcons name="view-dashboard-outline" size={32} color={theme.primary} />
              <Text style={[styles.headerTitle, { color: theme.text }]}>Admin Control</Text>
            </View>
            <Text style={[styles.headerSubtitle, { color: theme.secondary }]}>
              Welcome back, Admin. Manage your platform operations here.
            </Text>
          </View>
          <TouchableOpacity 
            style={[styles.headerAddBtn, { backgroundColor: theme.primary }]}
            onPress={() => router.push('/admin/add-bike')}
          >
            <Feather name="plus-circle" size={16} color="#fff" style={{ marginRight: 6 }} />
            <Text style={styles.headerAddBtnText}>Add New Listing</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Row */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
          {/* Stat 1 */}
          <View style={[styles.statCard, { backgroundColor: theme.surfaceContainerLow, borderColor: 'rgba(255,255,255,0.05)' }]}>
            <View style={styles.statHeader}>
              <Text style={[styles.statTitle, { color: theme.secondary }]}>TOTAL INVENTORY</Text>
              <View style={[styles.statIconBox, { backgroundColor: 'rgba(249, 115, 22, 0.1)' }]}>
                <MaterialCommunityIcons name="motorbike" size={20} color="#F97316" />
              </View>
            </View>
            {loadingBikes ? (
              <ActivityIndicator color={theme.primary} style={styles.statLoader} />
            ) : (
              <Text style={[styles.statValue, { color: theme.text }]}>{bikes?.length || 0}</Text>
            )}
            <View style={styles.statFooterRow}>
              <MaterialCommunityIcons name="trending-up" size={12} color={theme.secondary} />
              <Text style={[styles.statFooter, { color: theme.secondary }]}>Active listings</Text>
            </View>
          </View>

          {/* Stat 2 */}
          <View style={[styles.statCard, { backgroundColor: theme.surfaceContainerLow, borderColor: 'rgba(255,255,255,0.05)' }]}>
            <View style={styles.statHeader}>
              <Text style={[styles.statTitle, { color: theme.secondary }]}>REGISTERED USERS</Text>
              <View style={[styles.statIconBox, { backgroundColor: 'rgba(56, 189, 248, 0.1)' }]}>
                <Feather name="users" size={20} color="#38BDF8" />
              </View>
            </View>
            {loadingUsers ? (
              <ActivityIndicator color={theme.primary} style={styles.statLoader} />
            ) : (
              <Text style={[styles.statValue, { color: theme.text }]}>{users?.length || 0}</Text>
            )}
            <Text style={[styles.statFooter, { color: theme.secondary }]}>Total platform reach</Text>
          </View>

          {/* Stat 3 */}
          <View style={[styles.statCard, { backgroundColor: theme.surfaceContainerLow, borderColor: 'rgba(255,255,255,0.05)' }]}>
            <View style={styles.statHeader}>
              <Text style={[styles.statTitle, { color: theme.secondary }]}>SPARE PARTS</Text>
              <View style={[styles.statIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
                <Feather name="box" size={20} color="#10B981" />
              </View>
            </View>
            {loadingParts ? (
              <ActivityIndicator color={theme.primary} style={styles.statLoader} />
            ) : (
              <Text style={[styles.statValue, { color: theme.text }]}>{parts?.length || 0}</Text>
            )}
            <Text style={[styles.statFooter, { color: theme.secondary }]}>Items in stock</Text>
          </View>
        </ScrollView>

        {/* Main Action Cards */}
        <View style={styles.actionCardsGrid}>
          
          {/* Inventory Management Card */}
          <View style={[styles.actionCard, { backgroundColor: theme.surfaceContainerLow, borderColor: 'rgba(255,255,255,0.05)' }]}>
            <View style={[styles.actionIconBox, { backgroundColor: 'rgba(249, 115, 22, 0.1)' }]}>
              <MaterialCommunityIcons name="motorbike" size={28} color="#F97316" />
            </View>
            <Text style={[styles.actionTitle, { color: theme.text }]}>Inventory Management</Text>
            <Text style={[styles.actionDesc, { color: theme.secondary }]}>
              Review, edit, and update your bike listings. Ensure your stock information is accurate and visuals are high-quality.
            </Text>
            <View style={styles.actionBtnRow}>
              <TouchableOpacity style={[styles.actionBtnOutline, { borderColor: 'rgba(255,255,255,0.1)' }]} onPress={() => router.push('/admin/manage-bikes')}>
                <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Browse Listings</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtnSolidWhite} onPress={() => router.push('/admin/add-bike')}>
                <Text style={styles.actionBtnSolidTextDark}>Add New Bike</Text>
                <MaterialIcons name="chevron-right" size={16} color="#000" />
              </TouchableOpacity>
            </View>
          </View>

          {/* User Administration Card */}
          <View style={[styles.actionCard, { backgroundColor: theme.surfaceContainerLow, borderColor: 'rgba(255,255,255,0.05)' }]}>
            <View style={[styles.actionIconBox, { backgroundColor: 'rgba(56, 189, 248, 0.1)' }]}>
              <Feather name="users" size={28} color="#38BDF8" />
            </View>
            <Text style={[styles.actionTitle, { color: theme.text }]}>User Administration</Text>
            <Text style={[styles.actionDesc, { color: theme.secondary }]}>
              Manage platform users, update roles, and review account statuses. Keep your platform secure and organized.
            </Text>
            <View style={styles.actionBtnRow}>
              <TouchableOpacity 
                style={[styles.actionBtnOutline, { borderColor: 'rgba(255,255,255,0.1)' }]}
                onPress={() => router.push('/admin/manage-users')}
              >
                <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Access User Table</Text>
                <MaterialIcons name="chevron-right" size={16} color={theme.text} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Spare Parts Inventory Card */}
          <View style={[styles.actionCard, { backgroundColor: theme.surfaceContainerLow, borderColor: 'rgba(255,255,255,0.05)' }]}>
            <View style={[styles.actionIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
              <Feather name="box" size={28} color="#10B981" />
            </View>
            <Text style={[styles.actionTitle, { color: theme.text }]}>Spare Parts Inventory</Text>
            <Text style={[styles.actionDesc, { color: theme.secondary }]}>
              Manage your stock of genuine bike spare parts. Add new items, update prices, and ensure compatibility lists are up to date.
            </Text>
            <View style={styles.actionBtnRow}>
              <TouchableOpacity style={[styles.actionBtnOutline, { borderColor: 'rgba(255,255,255,0.1)' }]} onPress={() => router.push('/admin/manage-parts')}>
                <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Manage Inventory</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.actionBtnSolidColor, { backgroundColor: theme.primary }]}
                onPress={() => router.push('/admin/add-part')}
              >
                <Text style={styles.actionBtnSolidTextLight}>Add New Spare Part</Text>
                <MaterialIcons name="chevron-right" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 24, paddingBottom: 100 },
  
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 40,
  },
  headerTextContainer: { flex: 1, minWidth: 240 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  headerTitle: { fontSize: 28, fontWeight: '700' },
  headerSubtitle: { fontSize: 14 },
  
  headerAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  headerAddBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  
  statsScroll: { gap: 16, marginBottom: 40 },
  statCard: {
    width: 240,
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
    marginRight: 16,
  },
  statHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  statTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  statIconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  statValue: { fontSize: 36, fontWeight: '700', marginBottom: 16 },
  statLoader: { height: 44, marginVertical: 12, alignItems: 'flex-start' },
  statFooterRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statFooter: { fontSize: 13 },
  
  actionCardsGrid: { gap: 24 },
  actionCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 32,
  },
  actionIconBox: { width: 64, height: 64, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  actionTitle: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  actionDesc: { fontSize: 14, lineHeight: 22, marginBottom: 32 },
  
  actionBtnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  
  actionBtnOutline: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnOutlineText: { fontSize: 14, fontWeight: '600', marginRight: 4 },
  
  actionBtnSolidWhite: {
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnSolidTextDark: { color: '#000', fontSize: 14, fontWeight: '600', marginRight: 4 },
  
  actionBtnSolidColor: {
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnSolidTextLight: { color: '#fff', fontSize: 14, fontWeight: '600', marginRight: 4 },
});
