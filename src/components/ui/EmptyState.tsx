import React from 'react';
import { View } from 'react-native';
import { space } from '@/src/theme/tokens';
import { Button } from './Button';
import { Text } from './Text';

export interface EmptyStateProps {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?(): void;
  testID?: string;
}

export function EmptyState({ title, message, actionLabel, onAction, testID = 'empty-state' }: EmptyStateProps) {
  return (
    <View testID={testID} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.md }}>
      <Text variant="display" displaySize={3} style={{ textAlign: 'center' }}>
        {title}
      </Text>
      {message ? (
        <Text color="muted" style={{ textAlign: 'center' }}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} variant="secondary" /> : null}
    </View>
  );
}
