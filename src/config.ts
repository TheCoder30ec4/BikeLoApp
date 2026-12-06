// Module-scoped declaration so this file type-checks with or without Node/Expo env types.
// Metro inlines process.env.EXPO_PUBLIC_* at build time.
declare const process: { env: { EXPO_PUBLIC_API_URL?: string } };

// Deliberate deviation from task.md section 2: `||` instead of `??`, so an empty
// EXPO_PUBLIC_API_URL (e.g. `EXPO_PUBLIC_API_URL=` from .env.example) also falls back.
export const API_BASE = (process.env.EXPO_PUBLIC_API_URL || 'https://api.2rueprice.com').replace(/\/+$/, '');

// Brand strings. The spelling "2rueprice" (no "t") is deliberate.
export const APP_NAME = '2rueprice.com';
/** Website hero headline (Bike-Lo/src/components/Hero.tsx; first rotating word). */
export const TAGLINE = 'Your Dream Bike, Deliver to Your Doorstep';
/** Website hero subheading. */
export const TAGLINE_SUB = 'Buy, sell & service pre-owned bikes with trust.';
export const SUPPORT_EMAIL = 'sales@2rueprice.com';
export const SUPPORT_PHONE = '+91 9177877996';
export const STORE_NAME = '2rueprice.com Hub, Kapra (ECIL), Hyderabad';
/** Google Maps place URL from the website's OfficeCard.tsx. Open with Linking.openURL. */
export const STORE_MAPS_URL =
  'https://www.google.com/maps/place/2RUEPRICE.COM/@17.4859886,78.5573884,17z/data=!3m1!4b1!4m6!3m5!1s0x3bcb9baef42820af:0x9f37e7b3be06bf0f!8m2!3d17.4859886!4d78.5599633!16s%2Fg%2F11p1ypr1j1';
export const STORE_COORDS = { lat: 17.4859886, lng: 78.5599633 } as const;
