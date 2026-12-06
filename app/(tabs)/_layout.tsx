import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { HapticTab } from '@/components/haptic-tab';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/theme';
import { fonts } from '@/src/theme/tokens';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; title: string; icon: IconName; guarded?: boolean }[] = [
  { name: 'home', title: 'Home', icon: 'home-outline' },
  { name: 'buy', title: 'Buy', icon: 'bicycle-outline' },
  { name: 'parts', title: 'Parts', icon: 'construct-outline' },
  { name: 'sell', title: 'Sell', icon: 'add-circle-outline', guarded: true },
  { name: 'insurance', title: 'Insurance', icon: 'shield-checkmark-outline', guarded: true },
  { name: 'profile', title: 'Profile', icon: 'person-outline' },
];

export default function TabLayout() {
  const { colors } = useTheme();
  const { requireAuth } = useAuth();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: colors.accentText,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.bodySemiBold, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarButtonTestID: `tab-${t.name}`,
            tabBarIcon: ({ color, size }) => <Ionicons name={t.icon} size={size} color={color} />,
          }}
          listeners={
            t.guarded
              ? { tabPress: (e) => { if (!requireAuth(`/(tabs)/${t.name}`)) e.preventDefault(); } }
              : undefined
          }
        />
      ))}
    </Tabs>
  );
}
