import { Tabs } from 'expo-router';
import React from 'react';

import { HapticTab } from '@/components/haptic-tab';
import { Colors, Typography } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';

import { PremiumHeader } from '@/components/PremiumHeader';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { userRole } = useAuth();
  const theme = Colors[colorScheme ?? 'dark'];

  return (
    <>
      <PremiumHeader />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: theme.primary,
          tabBarInactiveTintColor: theme.secondary,
          headerShown: false,
          tabBarButton: HapticTab,
          tabBarLabelStyle: {
            fontFamily: Typography.label,
            fontSize: 10,
            fontWeight: '600',
            marginTop: -2,
            marginBottom: 6,
          },
          tabBarStyle: {
            backgroundColor: theme.surface,
            borderTopWidth: 0,
            height: 64,
            elevation: 0,
            shadowOpacity: 0,
            paddingTop: 8,
          },
        }}>
      <Tabs.Screen
        name="rider-home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <MaterialIcons size={22} name="motorcycle" color={color} />,
        }}
      />
      <Tabs.Screen
        name="buy"
        options={{
          title: 'Buy',
          tabBarIcon: ({ color }) => <MaterialIcons size={22} name="storefront" color={color} />,
        }}
      />
      <Tabs.Screen
        name="parts"
        options={{
          title: 'Parts',
          tabBarIcon: ({ color }) => <MaterialIcons size={22} name="build" color={color} />,
        }}
      />
      <Tabs.Screen
        name="sell"
        options={{
          title: 'Sell',
          tabBarIcon: ({ color }) => <MaterialIcons size={22} name="add-circle-outline" color={color} />,
        }}
      />
      <Tabs.Screen
        name="insurance"
        options={{
          title: 'Insurance',
          tabBarIcon: ({ color }) => <MaterialIcons size={22} name="verified-user" color={color} />,
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Admin',
          href: userRole === 'admin' ? '/admin' : null,
          tabBarIcon: ({ color }) => <MaterialIcons size={22} name="dashboard" color={color} />,
        }}
      />
    </Tabs>
    </>
  );
}
