import { Redirect, Stack } from 'expo-router';
import React from 'react';
import { useTheme } from '@/src/theme';
import { useAuth } from '@/src/contexts/AuthContext';

export default function AdminLayout() {
  const { colors } = useTheme();
  const { status, isAdmin } = useAuth();

  if (status === 'restoring') return null;
  if (!isAdmin) return <Redirect href="/(tabs)/home" />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="dashboard" />
    </Stack>
  );
}
