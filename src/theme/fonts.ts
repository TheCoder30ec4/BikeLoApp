import { useFonts } from 'expo-font';
import { BarlowCondensed_800ExtraBold_Italic, BarlowCondensed_900Black_Italic } from '@expo-google-fonts/barlow-condensed';
import { Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold } from '@expo-google-fonts/figtree';

/** True once the five faces are loaded, or if loading failed (fall back to system fonts). */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    BarlowCondensed_800ExtraBold_Italic,
    BarlowCondensed_900Black_Italic,
    Figtree_400Regular,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });
  return loaded || error != null;
}
