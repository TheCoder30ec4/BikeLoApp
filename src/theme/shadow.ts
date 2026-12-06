import type { ViewStyle } from 'react-native';
import { shadows, type Scheme, type ShadowLevel } from './tokens';

export function shadow(level: ShadowLevel, scheme: Scheme): ViewStyle {
  return scheme === 'dark' ? {} : { ...shadows[level] };
}
