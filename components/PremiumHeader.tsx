import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { BlurView } from 'expo-blur';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

export const PremiumHeader = () => {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'dark'];
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userRole, userName } = useAuth();

  const initial = userName
    ? userName.trim()[0].toUpperCase()
    : userRole === 'admin' ? 'A' : 'U';

  return (
    <View style={[styles.container, { paddingTop: insets.top, borderBottomColor: theme.outlineVariant }]}>
      <BlurView
        intensity={colorScheme === 'dark' ? 60 : 80}
        tint={colorScheme === 'dark' ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>
        <View style={styles.left}>
          <Image
            source={
              colorScheme === 'dark'
                ? require('@/assets/images/logo-dark-banner.png')
                : require('@/assets/images/logo-light-banner.png')
            }
            style={styles.logo}
            resizeMode="contain"
          />
          {userRole === 'admin' && (
            <View style={[styles.adminBadge, { backgroundColor: theme.primary + '20', borderColor: theme.primary + '40' }]}>
              <Text style={[styles.adminText, { color: theme.primary }]}>ADMIN</Text>
            </View>
          )}
        </View>
        <TouchableOpacity
          style={[styles.profileBtn, { borderColor: theme.primary }]}
          onPress={() => router.push('/profile')}
          activeOpacity={0.75}
        >
          <View style={[styles.avatarCircle, { backgroundColor: theme.primary }]}>
            <Text style={styles.avatarInitial}>{initial}</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
    zIndex: 1000,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  content: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 12,
    paddingRight: 20,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logo: {
    height: 46,
    width: 140,
  },
  adminBadge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  adminText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  profileBtn: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 2,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
});
