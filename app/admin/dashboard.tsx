import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useTheme, fonts } from '@/src/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AdminDashboardScreen() {
  const { colors } = useTheme();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };
  const router = useRouter();

  const recentRequests = [
    {
      id: 1,
      title: '2022 Custom Bobber',
      subtitle: 'VIN: BK-9201-XQ',
      status: 'Awaiting QC',
      statusColor: '#ea580c',
      statusBg: 'rgba(234, 88, 12, 0.1)',
    },
    {
      id: 2,
      title: 'Öhlins Racing Suspension Kit',
      subtitle: 'SKU: PRT-551-ZZ',
      status: 'Verify Doc',
      statusColor: '#1d4ed8',
      statusBg: 'rgba(29, 78, 216, 0.1)',
    },
    {
      id: 3,
      title: '1974 Ducati 750 Super Sport',
      subtitle: 'VIN: BK-0012-VM',
      status: 'Priority',
      statusColor: theme.primary,
      statusBg: 'rgba(255, 180, 171, 0.1)',
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.surface }}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.surface }]}>
          <View style={styles.headerRow}>
            <TouchableOpacity style={styles.menuBtn} onPress={() => router.back()}>
              <MaterialIcons name="arrow-back" size={24} color={theme.secondary} />
            </TouchableOpacity>
            <Text style={[styles.brandTitle, { color: theme.primary, fontFamily: fonts.display }]}>Bike-lo</Text>
          </View>
          <View style={styles.headerRow}>
            <View style={[styles.profileImg, { borderColor: theme.primary, backgroundColor: theme.surfaceContainerLow, alignItems: 'center', justifyContent: 'center' }]}>
              <MaterialIcons name="person" size={22} color={theme.secondary} />
            </View>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Welcome Header */}
        <View style={styles.welcomeSection}>
          <Text style={[styles.welcomeTitle, { color: theme.text, fontFamily: fonts.display }]}>Command center</Text>
          <Text style={[styles.welcomeDesc, { color: theme.secondary }]}>Monitoring platform performance and inventory velocity.</Text>
        </View>

        {/* Data Grid: Bento Style */}
        <View style={styles.dataGrid}>
          <View style={[styles.dataCard, { backgroundColor: theme.surfaceContainerLow }]}>
            <View style={styles.dataCardHeader}>
              <MaterialIcons name="group" size={24} color={theme.tertiary} />
              <Text style={[styles.dataCardTrend, { color: theme.tertiary }]}>+14%</Text>
            </View>
            <Text style={[styles.dataCardLabel, { color: theme.secondary }]}>Total users</Text>
            <Text style={[styles.dataCardValue, { color: theme.text, fontFamily: fonts.display }]}>12,842</Text>
          </View>
          
          <View style={[styles.dataCard, { backgroundColor: theme.surfaceContainerLow }]}>
            <View style={styles.dataCardHeader}>
              <MaterialIcons name="motorcycle" size={24} color={theme.primary} />
              <Text style={[styles.dataCardTrend, { color: theme.primary }]}>Active</Text>
            </View>
            <Text style={[styles.dataCardLabel, { color: theme.secondary }]}>Bikes listed</Text>
            <Text style={[styles.dataCardValue, { color: theme.text, fontFamily: fonts.display }]}>3,491</Text>
          </View>

          <View style={[styles.dataCardSecondary, { backgroundColor: theme.primaryContainer }]}>
            <LinearGradient
              colors={[theme.primary, '#8B0010']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={styles.pendingGradient}
            >
              <MaterialIcons name="pending-actions" size={120} color="rgba(255,255,255,0.06)" style={styles.bgIcon} />
              <View style={styles.pendingHeader}>
                <MaterialIcons name="notification-important" size={24} color="#fff" />
                <Text style={styles.pendingBadge}>Urgent</Text>
              </View>
              <Text style={[styles.dataCardValueLarge, { color: '#fff', fontFamily: fonts.display }]}>42</Text>
              <Text style={[styles.dataCardLabel, { color: 'rgba(255,255,255,0.8)' }]}>Pending requests</Text>
            </LinearGradient>
          </View>
        </View>

        {/* Quick Actions Panel */}
        <View style={styles.actionsPanel}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text, fontFamily: fonts.display }]}>Operational actions</Text>
          </View>
          
          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: theme.surfaceContainerLow }]}
            onPress={() => router.push('/admin/add-bike')}
          >
            <View style={styles.actionBtnLeft}>
              <View style={[styles.actionIconPill, { backgroundColor: 'rgba(255, 45, 85, 0.1)' }]}>
                <MaterialIcons name="add-circle-outline" size={24} color={theme.primary} />
              </View>
              <View>
                <Text style={[styles.actionBtnTitle, { color: theme.text }]}>Add new bike</Text>
                <Text style={[styles.actionBtnSub, { color: theme.secondary }]}>List a manual inventory item</Text>
              </View>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={theme.secondary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: theme.surfaceContainerLow }]}
            onPress={() => router.push('/admin/manage-bikes')}
          >
            <View style={styles.actionBtnLeft}>
              <View style={[styles.actionIconPill, { backgroundColor: 'rgba(0, 122, 255, 0.1)' }]}>
                <MaterialIcons name="inventory" size={24} color="#007AFF" />
              </View>
              <View>
                <Text style={[styles.actionBtnTitle, { color: theme.text }]}>Manage inventory</Text>
                <Text style={[styles.actionBtnSub, { color: theme.secondary }]}>Edit or remove existing listings</Text>
              </View>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={theme.secondary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: theme.surfaceContainerLow }]}
            onPress={() => router.push('/admin/add-part')}
          >
            <View style={styles.actionBtnLeft}>
              <View style={[styles.actionIconPill, { backgroundColor: 'rgba(52, 199, 89, 0.1)' }]}>
                <MaterialIcons name="add-box" size={24} color="#34C759" />
              </View>
              <View>
                <Text style={[styles.actionBtnTitle, { color: theme.text }]}>Add new part</Text>
                <Text style={[styles.actionBtnSub, { color: theme.secondary }]}>Add hardware to the catalog</Text>
              </View>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={theme.secondary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: theme.surfaceContainerLow }]}
            onPress={() => router.push('/admin/manage-parts')}
          >
            <View style={styles.actionBtnLeft}>
              <View style={[styles.actionIconPill, { backgroundColor: 'rgba(88, 86, 214, 0.1)' }]}>
                <MaterialIcons name="build" size={24} color="#5856D6" />
              </View>
              <View>
                <Text style={[styles.actionBtnTitle, { color: theme.text }]}>Spare parts catalog</Text>
                <Text style={[styles.actionBtnSub, { color: theme.secondary }]}>Manage hardware components</Text>
              </View>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={theme.secondary} />
          </TouchableOpacity>
        </View>

        {/* Recent Requests Section */}
        <View style={styles.requestsSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: theme.text, fontFamily: fonts.display }]}>Recent sell requests</Text>
            <TouchableOpacity>
              <Text style={[styles.viewAllText, { color: theme.primary }]}>View all</Text>
            </TouchableOpacity>
          </View>

          {recentRequests.map((item) => (
            <View key={item.id} style={[styles.requestItem, { backgroundColor: theme.surfaceContainerLow }]}>
              <View style={[styles.requestImg, { backgroundColor: theme.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center' }]}>
                <MaterialIcons name="two-wheeler" size={28} color={theme.secondary} />
              </View>
              <View style={styles.requestInfo}>
                <Text style={[styles.requestTitle, { color: theme.text }]} numberOfLines={1}>{item.title}</Text>
                <Text style={[styles.requestSub, { color: theme.secondary }]}>{item.subtitle}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: item.statusBg }]}>
                <Text style={[styles.statusText, { color: item.statusColor }]}>{item.status}</Text>
              </View>
              <TouchableOpacity style={styles.approveBtn}>
                <MaterialIcons name="chevron-right" size={22} color={theme.secondary} />
              </TouchableOpacity>
            </View>
          ))}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  menuBtn: { padding: 4 },
  brandTitle: { fontSize: 24, fontWeight: '700', letterSpacing: -1 },
  profileImg: { width: 36, height: 36, borderRadius: 18, borderWidth: 0.5 },
  scrollContent: { padding: 24, paddingBottom: 100 },
  welcomeSection: { marginBottom: 32 },
  welcomeTitle: { fontSize: 40, fontWeight: '700', letterSpacing: -1.5, marginBottom: 8 },
  welcomeDesc: { fontSize: 15, opacity: 0.76 },
  dataGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 40 },
  dataCard: { flex: 1, minWidth: 150, padding: 20, borderRadius: 20 },
  dataCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  dataCardLabel: { fontSize: 13, opacity: 0.6, marginBottom: 4 },
  dataCardValue: { fontSize: 28, fontWeight: '700', letterSpacing: -1 },
  dataCardTrend: { fontSize: 12, fontWeight: '700' },
  dataCardSecondary: { width: '100%', borderRadius: 24, overflow: 'hidden' },
  pendingGradient: { padding: 24, position: 'relative' },
  pendingHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  pendingBadge: { backgroundColor: 'rgba(255,255,255,0.2)', color: '#fff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, fontSize: 11, fontWeight: '700' },
  dataCardValueLarge: { fontSize: 48, fontWeight: '700', color: '#fff', marginBottom: 4 },
  bgIcon: { position: 'absolute', right: -20, bottom: -20 },
  actionsPanel: { marginBottom: 40 },
  sectionHeader: { marginBottom: 20 },
  sectionTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.5 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  viewAllText: { fontSize: 14, fontWeight: '600' },
  actionBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderRadius: 16, marginBottom: 12 },
  actionBtnLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  actionIconPill: { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  actionBtnTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  actionBtnSub: { fontSize: 13, opacity: 0.6 },
  requestsSection: { marginBottom: 24 },
  requestItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16, marginBottom: 12 },
  requestImg: { width: 56, height: 56, borderRadius: 12, marginRight: 16 },
  requestInfo: { flex: 1 },
  requestTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  requestSub: { fontSize: 11, opacity: 0.6 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, marginRight: 12 },
  statusText: { fontSize: 11, fontWeight: '700' },
  approveBtn: { padding: 4 },
});
