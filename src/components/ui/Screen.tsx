import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, type RefreshControlProps, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '@/src/theme';
import { space } from '@/src/theme/tokens';

export interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  padded?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  keyboardShouldPersistTaps?: 'handled';
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

// ponycave: Android runs edge-to-edge with adjustResize, so the window already shrinks for
// the keyboard and the insets report it. A KeyboardAvoidingView on top would double-shift.
// So padding behavior on iOS only, none on Android.
export function Screen({
  children,
  scroll,
  edges = ['top'],
  padded,
  refreshControl,
  keyboardShouldPersistTaps = 'handled',
  testID,
  style,
}: ScreenProps) {
  const { colors } = useTheme();
  const pad = padded ? { padding: space.lg } : null;
  return (
    <SafeAreaView edges={edges} testID={testID} style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps={keyboardShouldPersistTaps}
            refreshControl={refreshControl}
            contentContainerStyle={[{ flexGrow: 1 }, pad]}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, pad]}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
