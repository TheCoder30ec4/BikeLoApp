import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';
import { Text } from './Text';

export interface SheetProps {
  visible: boolean;
  onClose(): void;
  title?: string;
  children: React.ReactNode;
  testID?: string;
}

// ponycave: same keyboard rule as Screen. Padding on iOS only; Android edge-to-edge resizes the window.
export function Sheet({ visible, onClose, title, children, testID }: SheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable
          testID={testID ? `${testID}-overlay` : undefined}
          accessibilityLabel="Close"
          accessibilityRole="button"
          onPress={onClose}
          style={{ flex: 1, backgroundColor: colors.overlay }}
        />
        <View
          testID={testID}
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            borderTopWidth: 1,
            borderColor: colors.line,
            padding: space.lg,
            paddingBottom: space.lg + insets.bottom,
          }}
        >
          {title ? (
            <Text variant="display" displaySize={3} accessibilityRole="header" style={{ marginBottom: space.md }}>
              {title}
            </Text>
          ) : null}
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
