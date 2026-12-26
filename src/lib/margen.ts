import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

let web: { top: number; bottom: number } | null = null;

/** Márgenes seguros. Expo Router los da a cero en la web, así que ahí se leen de CSS env(). */
export function useMargen() {
  const nativo = useSafeAreaInsets();
  if (Platform.OS !== 'web') return nativo;
  if (!web) {
    const sonda = document.createElement('div');
    sonda.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
    document.body.appendChild(sonda);
    const css = getComputedStyle(sonda);
    web = { top: parseFloat(css.paddingTop) || 0, bottom: parseFloat(css.paddingBottom) || 0 };
    sonda.remove();
  }
  return web;
}
