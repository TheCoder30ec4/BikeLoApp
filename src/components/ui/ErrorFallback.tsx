import React from 'react';
import { View } from 'react-native';
import { space } from '@/src/theme/tokens';
import { parseApiError } from '@/src/api/parseApiError';
import { Button } from './Button';
import { Text } from './Text';

export interface ErrorFallbackProps {
  error: unknown;
  retry(): void;
}

export function ErrorFallback({ error, retry }: ErrorFallbackProps) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.md }}>
      <Text variant="display" displaySize={3} style={{ textAlign: 'center' }}>
        Something went wrong
      </Text>
      <Text color="muted" style={{ textAlign: 'center' }}>
        {parseApiError(error)}
      </Text>
      <Button title="Retry" onPress={retry} testID="error-retry" />
    </View>
  );
}
