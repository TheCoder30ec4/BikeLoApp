import React from 'react';
import { View } from 'react-native';
import { Logo } from '@/src/components/brand/Logo';
import { Screen, Text } from '@/src/components/ui';
import { space } from '@/src/theme/tokens';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthScreen({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <Screen scroll padded edges={['top', 'bottom']}>
      <View style={{ gap: space.lg, paddingVertical: space.lg }}>
        <View style={{ alignItems: 'center', marginBottom: space.md }}>
          <Logo variant="full" height={96} />
        </View>
        <Text variant="display" displaySize={2}>
          {title}
        </Text>
        {subtitle ? <Text color="muted">{subtitle}</Text> : null}
        {children}
      </View>
    </Screen>
  );
}

export function FormError({ message, testID }: { message: string | null; testID: string }) {
  if (!message) return null;
  return (
    <Text testID={testID} color="accentText" accessibilityLiveRegion="polite">
      {message}
    </Text>
  );
}
