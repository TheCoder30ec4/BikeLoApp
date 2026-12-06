import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';
import { Text } from './Text';

export type ToastKind = 'success' | 'error' | 'info';
interface ToastApi {
  show(message: string, kind?: ToastKind): void;
}

export const TOAST_DURATION_MS = 3500;
const ToastContext = createContext<ToastApi>({ show: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<{ message: string; kind: ToastKind } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((message: string, kind: ToastKind = 'info') => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, kind });
    timer.current = setTimeout(() => setToast(null), TOAST_DURATION_MS);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const api = useMemo(() => ({ show }), [show]);
  const stripe = toast?.kind === 'success' ? colors.success : toast?.kind === 'error' ? colors.danger : colors.muted;

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: space.xl + insets.bottom }}
        >
          <View
            testID="toast"
            accessibilityLiveRegion="polite"
            style={{
              flexDirection: 'row',
              backgroundColor: colors.surface2,
              borderWidth: 1,
              borderColor: colors.line,
              borderRadius: radius.md,
              overflow: 'hidden',
            }}
          >
            <View style={{ width: 4, backgroundColor: stripe }} />
            <Text style={{ flex: 1, padding: space.md }}>{toast.message}</Text>
          </View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
