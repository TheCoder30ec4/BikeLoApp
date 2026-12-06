import { Redirect, Stack } from 'expo-router';
import React from 'react';
import { useTheme } from '@/src/theme';
import { useAuth } from '@/src/contexts/AuthContext';

const SCREENS: [string, string][] = [
  ['index', 'Admin'],
  ['bikes', 'Bikes'],
  ['bike-form', 'Bike'],
  ['parts', 'Parts'],
  ['part-form', 'Part'],
  ['users', 'Users'],
  ['sell-listings', 'Sell listings'],
  ['insurance', 'Insurance requests'],
];

export default function AdminLayout() {
  const { colors } = useTheme();
  const { status, isAdmin } = useAuth();

  if (status === 'restoring') return null;
  if (!isAdmin) return <Redirect href="/(tabs)/home" />;

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      {SCREENS.map(([name, title]) => (
        <Stack.Screen key={name} name={name} options={{ title }} />
      ))}
    </Stack>
  );
}
