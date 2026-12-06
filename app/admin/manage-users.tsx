import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
  Dimensions,
} from 'react-native';
import { useTheme } from '@/src/theme';
import { Feather, Ionicons, FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listUsers, createUser, updateUser, deleteUser } from '@/src/api/users';
import { qk } from '@/src/api/queryKeys';
import { parseApiError } from '@/src/api/parseApiError';
import type { AdminUserCreateBody, AdminUserUpdateBody, User } from '@/src/api/types';
import { SafeAreaView } from 'react-native-safe-area-context';
import UserForm from '@/components/UserForm';

export default function ManageUsersScreen() {
  const { colors } = useTheme();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const { data: users, isLoading, isError, refetch } = useQuery({
    queryKey: qk.users,
    queryFn: listUsers,
  });

  const createMutation = useMutation({
    mutationFn: (data: AdminUserCreateBody) => createUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.users });
      setShowForm(false);
      Alert.alert('Success', 'New personnel record successfully finalized.');
    },
    onError: (error) => {
      Alert.alert('Provisioning Failed', parseApiError(error));
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: AdminUserUpdateBody }) => updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.users });
      setShowForm(false);
      setEditingUser(null);
      Alert.alert('Success', 'Personnel record updated successfully.');
    },
    onError: (error) => {
      Alert.alert('Update Failed', parseApiError(error));
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.users });
      Alert.alert('Access Revoked', 'Personnel access has been cleared from the system.');
    },
    onError: (error) => Alert.alert('Revoke Failed', parseApiError(error)),
  });

  const handleRevoke = (id: number, name: string) => {
    Alert.alert(
      'Revoke Access',
      `Delete ${name}? Their sell and insurance submissions will also be removed. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Revoke Access', style: 'destructive', onPress: () => deleteMutation.mutate(id) }
      ]
    );
  };

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    return users.filter(u => 
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.phone.includes(searchQuery)
    );
  }, [users, searchQuery]);

  const renderUserCard = (user: User) => (
    <View key={user.id} style={[styles.userCard, { backgroundColor: colors.surface2, borderColor: colors.line, borderWidth: 1 }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.avatarBox, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
          <FontAwesome name="user-o" size={24} color={theme.secondary} />
        </View>
        <View style={styles.nameSection}>
           <View style={styles.nameRow}>
              <Text style={[styles.userName, { color: theme.text }]} numberOfLines={1}>{user.name}</Text>
              <View style={[styles.roleBadge, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
                <Text style={styles.roleText}>{user.role.toUpperCase()}</Text>
              </View>
           </View>
           <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: user.status === 'active' ? '#10B981' : '#EF4444' }]} />
              <Text style={[styles.statusText, { color: theme.secondary }]}>{user.status.charAt(0).toUpperCase() + user.status.slice(1)}</Text>
           </View>
        </View>
      </View>

      <View style={styles.contactSection}>
        <View style={styles.contactItem}>
          <Feather name="mail" size={14} color={theme.secondary} style={{ marginRight: 8 }} />
          <Text style={[styles.contactText, { color: theme.secondary }]} numberOfLines={1}>{user.email}</Text>
        </View>
        <View style={styles.contactItem}>
          <Feather name="phone" size={14} color={theme.secondary} style={{ marginRight: 8 }} />
          <Text style={[styles.contactText, { color: theme.secondary }]}>{user.phone}</Text>
        </View>
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity 
          style={[styles.actionBtn, { backgroundColor: 'rgba(255,255,255,0.05)' }]}
          onPress={() => { setEditingUser(user); setShowForm(true); }}
        >
          <Feather name="edit-3" size={16} color={theme.text} style={{ marginRight: 6 }} />
          <Text style={[styles.actionBtnText, { color: theme.text }]}>Edit Profile</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.revokeBtn}
          onPress={() => handleRevoke(user.id, user.name)}
        >
          <Feather name="trash-2" size={16} color="#EF4444" style={{ marginRight: 6 }} />
          <Text style={styles.revokeBtnText}>Revoke Access</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.pageHeader}>
        <View style={styles.headerInfo}>
          <View style={styles.titleRow}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
               <Ionicons name="chevron-back" size={20} color={theme.secondary} />
            </TouchableOpacity>
            <Text style={[styles.pageTitle, { color: theme.text }]}>User Control Center</Text>
          </View>
          <Text style={[styles.pageSubtitle, { color: theme.secondary }]}>Manage platform access, roles, and administrative statuses.</Text>
        </View>

        <TouchableOpacity 
          style={[styles.provisionBtn, { backgroundColor: theme.primary }]}
          onPress={() => { setEditingUser(null); setShowForm(true); }}
        >
          <Feather name="user-plus" size={18} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.provisionBtnText}>Provision New User</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.toolbar}>
        <View style={[styles.searchBox, { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.05)' }]}>
          <Feather name="search" size={18} color={theme.secondary} style={{ marginRight: 12 }} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search by name, email or phone..."
            placeholderTextColor={theme.secondary + '60'}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <View style={[styles.countBadge, { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.05)' }]}>
          <FontAwesome name="filter" size={14} color={theme.primary} style={{ marginRight: 8 }} />
          <Text style={[styles.countText, { color: theme.text }]}>Showing {filteredUsers.length} of {users?.length || 0} users</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 100 }} />
        ) : isError ? (
          <View style={styles.errorBox}>
            <Text style={{ color: theme.error }}>Failed to initialize personnel data link.</Text>
            <TouchableOpacity onPress={() => refetch()} style={{ marginTop: 12 }}>
               <Text style={{ color: theme.primary }}>Retry Connection</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredUsers.map(renderUserCard)}
          </View>
        )}
      </ScrollView>

      <Modal visible={showForm} transparent animationType="slide">
        <View style={styles.modalOverlay}>
           <UserForm 
             initialData={editingUser}
             isEdit={!!editingUser}
             isLoading={createMutation.isPending || updateMutation.isPending}
             onCancel={() => { setShowForm(false); setEditingUser(null); }}
             onSubmit={(data) => {
               if (editingUser) {
                 updateMutation.mutate({ id: editingUser.id, data: data as AdminUserUpdateBody });
               } else {
                 createMutation.mutate(data as AdminUserCreateBody);
               }
             }}
           />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const { width } = Dimensions.get('window');
const isDesktop = width > 800;

const styles = StyleSheet.create({
  container: { flex: 1 },
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
    flexWrap: 'wrap',
    gap: 16,
  },
  headerInfo: { flex: 1, minWidth: 300 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  backBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pageTitle: { fontSize: 32, fontWeight: '800', letterSpacing: -1 },
  pageSubtitle: { fontSize: 15, fontWeight: '500' },
  provisionBtn: {
    height: 48,
    paddingHorizontal: 20,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  provisionBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  toolbar: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    marginBottom: 24,
    flexWrap: 'wrap',
  },
  searchBox: {
    flex: 1,
    minWidth: 280,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  searchInput: { flex: 1, fontSize: 15 },
  countBadge: {
    height: 52,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  countText: { fontSize: 14, fontWeight: '600' },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 60 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
  },
  userCard: {
    width: isDesktop ? (width - 88) / 3 : (width - 48),
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
  },
  cardHeader: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  avatarBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameSection: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  userName: { fontSize: 18, fontWeight: '700', flexShrink: 1 },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  roleText: { fontSize: 10, fontWeight: '800', color: '#fff', opacity: 0.8 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontWeight: '600' },
  contactSection: {
    gap: 12,
    marginBottom: 24,
  },
  contactItem: { flexDirection: 'row', alignItems: 'center' },
  contactText: { fontSize: 14 },
  cardActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: { fontSize: 13, fontWeight: '600' },
  revokeBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
  },
  revokeBtnText: { color: '#EF4444', fontSize: 13, fontWeight: '600' },
  errorBox: { alignItems: 'center', marginTop: 60 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
});
