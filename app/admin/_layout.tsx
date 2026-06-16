import { Stack, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/contexts/AuthContext';

export default function AdminLayout() {
  const colorScheme = useColorScheme();
  const { userRole, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && userRole !== 'admin') {
      router.replace('/(tabs)/rider-home');
    }
  }, [userRole, isLoading]);

  if (isLoading || userRole !== 'admin') {
    return null; // Or a loading spinner
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: Colors[colorScheme ?? 'light'].background,
        },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="dashboard" />
    </Stack>
  );
}
