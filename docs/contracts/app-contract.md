# App contract (binding) — 2rueprice.com app, Milestone A

Every agent builds against this file. Spec: `task.md` (sections 2-8). Backend contract: `docs/contracts/openapi.json` (copy of backend `origin/main`); where `task.md` and openapi disagree, **openapi wins** (see the end of this file).
Owned contract code: `src/api/types.ts`, `src/config.ts`, `src/theme/tokens.ts`. Import everything as `@/src/...`.

## 1. Layout

```
src/
  config.ts                API_BASE + brand constants (APP_NAME, TAGLINE, TAGLINE_SUB, SUPPORT_EMAIL, SUPPORT_PHONE,
                           STORE_NAME, STORE_MAPS_URL, STORE_COORDS)
  api/        types.ts client.ts parseApiError.ts queryClient.ts queryKeys.ts
              auth.ts me.ts bikes.ts parts.ts leads.ts sellListings.ts insurance.ts users.ts
  lib/        formatPrice.ts imageUrl.ts filters.ts
  theme/      tokens.ts ThemeProvider.tsx fonts.ts text.ts shadow.ts navTheme.ts index.ts
  components/
    ui/       Text Screen Button TextField Sheet Toast PriceText RemoteImage EmptyState ErrorFallback (+ index.ts)
    brand/    Logo.tsx (+ assets)
    catalog/browse/   BikeCard, PartCard, FilterBar, BrandChips, SortPicker, HeroCarousel, ServicesRow, StoreCard ...
    catalog/detail/   ImagePager, SpecGrid, LeadSheet, AdminActions ...
  contexts/   AuthContext.tsx
__tests__/auth/            RNTL+MSW integration: login, signup, verify-otp, profile
__tests__/catalog/browse/  buy, parts (null brand), home
__tests__/catalog/detail/  bike detail, part detail (book/enquire)
```
Unit tests sit next to their source as `*.test.ts(x)` (e.g. `src/lib/formatPrice.test.ts`, `src/api/client.test.ts`, `src/theme/contrast.test.ts`, `src/theme/noHex.test.ts`). Legacy dirs (`api/`, `components/`, `contexts/`, `constants/`, `hooks/` at repo root) are not imported by new code.

## 2. src/api

### client.ts
```ts
export class ApiError extends Error {
  constructor(status: number, detail: string, opts?: { retryAfter?: number; raw?: unknown });
  status: number;        // 0 = network error / timeout
  detail: string;        // string detail, or first detail[].msg, or a status message
  retryAfter?: number;   // seconds, from Retry-After
  raw?: unknown;         // parsed error body (or the thrown network error)
}
export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export interface RequestOptions {
  json?: unknown;                 // sets Content-Type: application/json
  form?: () => FormData;          // factory, rebuilt on retry; never set Content-Type
  auth?: boolean;                 // default true: adds Bearer if a token exists
  timeoutMs?: number;             // default 20000 -> ApiError(0, 'Network timeout')
  query?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal;
}
export function request<T>(method: Method, path: string, opts?: RequestOptions): Promise<T>; // 204/empty -> undefined
export function requestWithTotal<T>(path: string, opts?: RequestOptions): Promise<Paged<T>>;  // GET; total = X-Total-Count (fallback items.length)
export const api: {
  get<T>(path: string, opts?: Omit<RequestOptions, 'json' | 'form'>): Promise<T>;
  post<T>(path: string, json?: unknown, opts?: RequestOptions): Promise<T>;
  put<T>(path: string, json?: unknown, opts?: RequestOptions): Promise<T>;
  patch<T>(path: string, json?: unknown, opts?: RequestOptions): Promise<T>;
  delete<T = void>(path: string, opts?: RequestOptions): Promise<T>;
  postForm<T>(path: string, form: () => FormData, opts?: RequestOptions): Promise<T>;
  putForm<T>(path: string, form: () => FormData, opts?: RequestOptions): Promise<T>;
};
export interface Tokens { access_token: string; refresh_token: string }
export function getTokens(): Promise<Tokens | null>;     // expo-secure-store only, never throws
export function setTokens(t: Tokens): Promise<void>;     // the ONLY token writer; try/catch inside
export function clearTokens(): Promise<void>;
export function onSessionExpired(cb: () => void): () => void; // returns unsubscribe
export function appendFile(fd: FormData, field: string, f: UploadFile): void; // RN {uri,name,type} part
```
Behaviour (task.md 4): single-flight refresh on 401 for any path not under `/auth/(login|signup|refresh|logout|resend-otp|verify-otp|forgot-password|reset-password)`; store both rotated tokens; retry once; on refresh failure `clearTokens()` then emit session-expired. Body read as text; empty or 204 -> `undefined`. Never throw a raw `Response`. Paths are passed with their trailing slash exactly as in §2 module list.

### parseApiError.ts
```ts
export const RATE_LIMIT_MESSAGE = 'Too many requests. Please wait a minute and try again.';
export function parseApiError(e: unknown): string;
```
Order: string `detail`; first `detail[].msg`; status map (401 "Please log in again", 403 -> detail, 404 "Not found", 413 "File too large", 415 "Unsupported file type", 429 -> `Too many requests. Please wait N seconds and try again.` when retryAfter else RATE_LIMIT_MESSAGE, 5xx "Server error, try again"); status 0 -> its message ("Network timeout" / "Network error, check your connection"); else "Something went wrong". 413 text: images are max 5 MB, documents max 10 MB, so callers may override (see §9).

### queryClient.ts
```ts
export const queryClient: QueryClient; // retry: (n,e) => e instanceof ApiError && (e.status===0||e.status>=500) && n<2;
                                       // staleTime 60_000; refetchOnWindowFocus false; mutations retry false
export function setupFocusManager(): () => void; // AppState 'active' -> focusManager.setFocused; returns cleanup
```

### queryKeys.ts
```ts
export const qk = {
  me: ['me'] as const,
  bikes: ['bikes'] as const,              bike: (id: string) => ['bike', id] as const,
  parts: ['parts'] as const,              part: (id: string) => ['part', id] as const,
  users: ['users'] as const,
  sellListings: (p: ListParams) => ['sellListings', p] as const,
  insurance: (p: ListParams) => ['insurance', p] as const,
};
```
Invalidate: bike mutations -> `bikes` + `bike(id)`; part mutations -> `parts` + `part(id)`; me mutations -> `me`; user admin -> `users`. Sign-out -> `queryClient.clear()`.

### Modules (each function is a thin call; ids are url-encoded with `encodeURIComponent`)
| Module | Function | HTTP |
|---|---|---|
| auth.ts | `signup(b: SignupBody): Promise<SignupResponse>` | POST /auth/signup (auth:false), 201 |
| | `login(b: LoginBody): Promise<TokenResponse>` | POST /auth/login (auth:false) |
| | `verifyOtp(email: string, code: string): Promise<Message>` | POST /auth/verify-otp `{email,'verify-otp':code}` |
| | `resendOtp(email: string): Promise<Message>` | POST /auth/resend-otp, 202 |
| | `forgotPassword(email: string): Promise<Message>` | POST /auth/forgot-password |
| | `resetPassword(b: ResetPasswordBody): Promise<Message>` | POST /auth/reset-password |
| | `logout(refreshToken: string): Promise<void>` | POST /auth/logout, 204; callers ignore failures |
| | (refresh lives inside client.ts) | POST /auth/refresh |
| me.ts | `getMe(): Promise<Me>` | GET /users/me |
| | `updateMe(b: UpdateMeBody): Promise<Me>` | PATCH /users/me (only name/phone, only defined keys) |
| | `deleteMe(): Promise<Message>` | DELETE /users/me (409 last admin) |
| bikes.ts | `listBikes(): Promise<Bike[]>` | GET /bikes/ (auth:false) |
| | `getBike(id: string): Promise<Bike>` | GET /bikes/{id} (auth:false) |
| | `createBike(i: BikeCreateInput): Promise<Bike>` | POST /bikes/ multipart, booleans 'true'/'false', image_1..6 |
| | `updateBike(id: string, b: BikeUpdateBody): Promise<Bike>` | PUT /bikes/{id} JSON, keys whitelisted by `BIKE_UPDATE_KEYS`, undefined dropped |
| | `deleteBike(id: string): Promise<void>` | DELETE /bikes/{id}, 204 |
| | `addBikeImages(id: string, files: UploadFile[]): Promise<Bike>` | POST /bikes/{id}/images image_1..n (total <= 6) |
| | `deleteBikeImage(id: string, imageId: number): Promise<Bike>` | DELETE /bikes/{id}/images/{imageId} (server refuses last) |
| parts.ts | `listParts(): Promise<SparePart[]>` | GET /spare-parts/ (auth:false) |
| | `getPart(id: string): Promise<SparePart>` | GET /spare-parts/{id} (auth:false) |
| | `createPart(i: PartInput): Promise<SparePart>` | POST /spare-parts/ multipart, image_1..5 |
| | `updatePart(id: string, i: PartUpdateInput): Promise<SparePart>` | PUT /spare-parts/{id} multipart; only `!== undefined` keys; images replace the set |
| | `deletePart(id: string): Promise<void>` | DELETE /spare-parts/{id}, 204 |
| leads.ts | `captureLead(b: LeadBody): Promise<Message>` | POST /leads/capture, 202 |
| sellListings.ts | `createSellListing(b: SellListingBody): Promise<SellListing>` | POST /sell-listings/ |
| | `listSellListings(p?: ListParams): Promise<Paged<SellListing>>` | GET /sell-listings/?limit&offset + X-Total-Count |
| insurance.ts | `createInsuranceRequest(i: InsuranceInput): Promise<InsuranceRequest>` | POST /sell-bikes/ multipart; registration_no trimmed+uppercased |
| | `listInsuranceRequests(p?: ListParams): Promise<Paged<InsuranceRequest>>` | GET /sell-bikes/?limit&offset + X-Total-Count |
| | `documentUrl(id: number, kind: DocumentKind): string` | `${API_BASE}/sell-bikes/{id}/documents/{kind}` |
| | `downloadDocument(id: number, kind: DocumentKind): Promise<string>` | FileSystem download with Bearer header; returns local file uri |
| users.ts | `listUsers(): Promise<User[]>` | GET /users |
| | `createUser(b: AdminUserCreateBody): Promise<User>` | POST /users (200) |
| | `updateUser(id: number, b: AdminUserUpdateBody): Promise<User>` | PATCH /users/{id}; strips everything but name/phone/role/status |
| | `deleteUser(id: number): Promise<Message>` | DELETE /users/{id} (409 last admin / self) |

Export constants from types.ts: `BIKE_UPDATE_KEYS`, `MAX_BIKE_IMAGES` (6), `MAX_PART_IMAGES` (5), `MAX_DOCUMENT_BYTES` (10 MB). Admin page size: `limit=20`.

## 3. src/lib
```ts
// formatPrice.ts
export const formatPrice = (rupees: number) => `₹ ${Math.round(rupees).toLocaleString('en-IN')}/-`; // 38000 -> "₹ 38,000/-"
// imageUrl.ts
export function imageUrl(u: string): string; // /^https?:\/\//.test(u) ? u : API_BASE + (u.startsWith('/') ? u : '/' + u)
export function firstImageUrl(images: { url: string }[] | undefined): string | null;
// filters.ts
export type SortKey = 'newest' | 'price_asc' | 'price_desc' | 'year_desc' | 'year_asc';
export interface BikeFilters {
  q?: string; brands?: string[];              // brand keys = trimmed lowercase make
  minPrice?: number; maxPrice?: number;       // rupees
  minYear?: number; maxYear?: number; maxKm?: number; ownership?: number; // ownership: exact owners count; 3 = 3+
}
export interface PartFilters { q?: string; brands?: string[]; minPrice?: number; maxPrice?: number; availableOnly?: boolean }
export interface BrandChip { key: string; label: string; count: number } // key = trim().toLowerCase(); label = first-seen trimmed spelling
export function brandKey(s: string | null | undefined): string;            // '' for null
export function brandChips(items: ({ make: string } | { brand: string | null })[]): BrandChip[]; // de-duped, sorted by label, null/empty skipped
export function filterBikes(bikes: Bike[], f: BikeFilters): Bike[];   // q matches make+model_name, case-folded
export function filterParts(parts: SparePart[], f: PartFilters): SparePart[]; // null-safe on brand/compatible_models/condition/description
export function sortBikes(bikes: Bike[], s: SortKey): Bike[];         // newest = created_at desc; returns a new array
export function sortParts(parts: SparePart[], s: SortKey): SparePart[]; // year_* fall back to newest
```

## 4. src/theme
```ts
// tokens.ts (owned here): palette.{light,dark}, Scheme, ColorName, Colors, radius, space, shadows, SHADOW_COLOR,
//   fonts.{display,displayBlack,body,bodySemiBold,bodyBold}, typeScale, MAX_FONT_SCALE
export type ThemeMode = 'system' | 'light' | 'dark';
export function ThemeProvider(p: { children: React.ReactNode; initialMode?: ThemeMode }): JSX.Element; // mode persisted in AsyncStorage key 'theme-mode'
export function useTheme(): { colors: Colors; scheme: Scheme; mode: ThemeMode; setMode(m: ThemeMode): void };
export function navTheme(scheme: Scheme): Theme;  // @react-navigation/native Theme: background=bg, card=surface, text, border=line, primary, notification=primary; fonts from tokens
export function useAppFonts(): boolean;           // fonts.ts: loads the 5 @expo-google-fonts faces; true when ready (or on error)
export const textStyles: Record<'display1'|'display2'|'display3'|'title'|'body'|'small'|'caption', TextStyle>; // text.ts; display* = fonts.display, uppercase
export function shadow(level: ShadowLevel, scheme: Scheme): ViewStyle; // light -> shadows[level]; dark -> {} (use surface2 + 1px line border)
```
`src/theme/index.ts` re-exports all of the above. StatusBar: `'dark'` in light, `'light'` in dark.

## 5. src/components/brand
```ts
export interface LogoProps { variant: 'full' | 'horizontal' | 'mark' | 'wordmark'; height?: number; testID?: string }
export function Logo(p: LogoProps): JSX.Element; // picks the light-on-dark asset when scheme === 'dark'; width from aspect ratio
```

## 6. src/components/ui (all themed via useTheme; all accept `testID` and `style`)
```ts
Text: TextProps & { variant?: 'display'|'title'|'body'|'small'|'caption' /* default body */; displaySize?: 1|2|3;
        color?: ColorName /* default 'text'; display uses 'textStrong' */; weight?: 'regular'|'semibold'|'bold' }
Screen: { children; scroll?: boolean; edges?: Edge[] /* safe-area, default ['top'] */; padded?: boolean;
          refreshControl?: ReactElement; keyboardShouldPersistTaps?: 'handled' } // KeyboardAvoidingView padding on iOS only
Button: { title: string; onPress(): void; variant?: 'primary'|'secondary'|'ghost'|'danger'; loading?: boolean;
          disabled?: boolean; icon?: ReactNode; fullWidth?: boolean; testID?: string } // min height 48, accessibilityRole button
TextField: TextInputProps & { label: string; error?: string | null; hint?: string; secureToggle?: boolean /* show/hide */;
          testID?: string }  // testID goes on the TextInput; toggle gets `${testID}-toggle`
Sheet: { visible: boolean; onClose(): void; title?: string; children; testID?: string } // bottom sheet Modal, overlay token, keyboard-aware
ToastProvider: { children }; useToast(): { show(message: string, kind?: 'success'|'error'|'info'): void } // toast testID 'toast'
PriceText: TextProps & { rupees: number; size?: 'sm'|'md'|'lg' } // formatPrice, display font, accentText
RemoteImage: { uri: string | null | undefined /* relative or absolute, via imageUrl */; style?; contentFit?: 'contain' /* default, never cover for bikes */;
          testID?: string; accessibilityLabel?: string } // expo-image, surface2 bg, cachePolicy disk, brand placeholder when uri empty
EmptyState: { title: string; message?: string; actionLabel?: string; onAction?(): void; testID?: string }
ErrorFallback: { error: unknown; retry(): void } // shows parseApiError(error) + Retry button (testID 'error-retry')
```

## 7. src/contexts/AuthContext
```ts
export type AuthStatus = 'restoring' | 'guest' | 'authed';
export function AuthProvider(p: { children: React.ReactNode }): JSX.Element;
export function useAuth(): {
  status: AuthStatus; user: Me | null; isAdmin: boolean;
  signIn(email: string, password: string): Promise<Me>;     // login -> setTokens -> getMe; getMe failure = failed login (clearTokens, rethrow)
  signOut(opts?: { confirm?: boolean }): Promise<boolean>;  // confirm -> Alert; then auth.logout (ignore errors) -> queryClient.clear() -> clearTokens; false if cancelled
  refreshUser(): Promise<void>;                             // refetch /users/me into state + qk.me
  requireAuth(returnTo: string): boolean;                   // guest -> router.push(`/login?returnTo=${encodeURIComponent(returnTo)}`), returns false
};
```
Rules (task.md 7.2): boot = `restoring`; tokens present -> `getMe()`; a network/5xx failure keeps tokens and stays `authed` with the cached user if any (else `guest` without wiping tokens); tokens are cleared only when the refresh itself fails (client emits session-expired). `onSessionExpired` -> clear user, `queryClient.clear()`, `router.replace('/login')`, toast "Session expired. Please log in again.". Login 403 "User not verified" -> `resendOtp` then `/verify-otp?email=`; 403 "Account is inactive" -> "Account is inactive. Contact sales@2rueprice.com".

## 8. Routes (expo-router)
```
app/_layout.tsx                 providers (QueryClient, Theme, Toast, Auth), navTheme, ErrorBoundary export, splash while restoring
app/index.tsx                   <Redirect href="/home"/> once status !== 'restoring'
app/(auth)/_layout.tsx          Stack, headerless
app/(auth)/login.tsx            ?returnTo=   -> after login router.replace(returnTo ?? '/home')
app/(auth)/signup.tsx           -> /verify-otp?email=
app/(auth)/verify-otp.tsx       ?email=      -> /login + toast
app/(auth)/forgot-password.tsx  -> /reset-password?email=
app/(auth)/reset-password.tsx   ?email=      -> /login + toast
app/(tabs)/_layout.tsx          tabs: home, buy, parts, sell, insurance, profile
app/(tabs)/{home,buy,parts,sell,insurance,profile}.tsx
app/bike/[id].tsx               id: string (uuid, never parseInt)
app/part/[id].tsx
app/admin/** (legacy, paths unchanged; rewired to src/api only):
  _layout.tsx index.tsx dashboard.tsx add-bike.tsx add-part.tsx edit-bike/[id].tsx edit-part/[id].tsx
  manage-bikes.tsx manage-parts.tsx manage-users.tsx
```
Removed in this milestone: `app/{login,signup,verify-otp,forgot-password,reset-password}.tsx` (moved into `(auth)`, URLs unchanged), `app/modal.tsx`, `(tabs)/{index,explore,admin,rider-home}.tsx` (rider-home becomes `home`).

**Guard rules:** while `status === 'restoring'` keep the splash and do not redirect. `(tabs)`, `bike/[id]`, `part/[id]` are open to guests. `admin/*`: `admin/_layout` redirects non-admins to `/home`. Book/Enquire, sell submit, insurance submit and the profile tab call `requireAuth(currentPath)` and return there after login. Profile tab for a guest shows a "Log in" prompt (testID `profile-login`) instead of redirecting on tab focus. An authed user opening `(auth)` screens is replaced to `/home`.

## 9. Behaviour notes for screens
- Book/Enquire button disabled until `getMe()` resolved (prefill name+phone, editable). 202 -> toast "Request sent. We'll call you shortly." 404 -> "This bike is no longer available". 429 -> parseApiError.
- Prices via `formatPrice`/`PriceText` only. Images via `RemoteImage` only.
- 413 for bike/part images: "Image too large (max 5 MB)"; for insurance documents: "File too large (max 10 MB)".

## 10. testIDs (RNTL `getByTestId` and Maestro `id:`)
Scheme: `<screen>-<element>`, list items `<kind>-card-<index>`, kebab-case.
| Area | testIDs |
|---|---|
| Tabs | `tab-home` `tab-buy` `tab-parts` `tab-sell` `tab-insurance` `tab-profile` (tabBarButtonTestID) |
| Login | `login-email` `login-password` `login-password-toggle` `login-submit` `login-error` `login-to-signup` `login-to-forgot` |
| Signup | `signup-name` `signup-email` `signup-password` `signup-phone` `signup-submit` `signup-error` `signup-to-login` |
| Verify OTP | `otp-input` `otp-submit` `otp-resend` `otp-resend-cooldown` (text "Resend code in Ns", shown while cooling down) `otp-error` |
| Forgot/Reset | `forgot-email` `forgot-submit` `reset-otp` `reset-password` `reset-submit` |
| Home | `home-screen` `home-hero` `home-hero-slide-<index>` `home-popular` `home-service-buy` `home-service-sell` `home-service-insurance` `home-service-parts` `home-store-card` `home-store-map` |
| Buy | `buy-screen` `buy-search` `bike-list` `bike-card-<index>` `bike-price` (inside each card) `brand-chip-<key>` `buy-sort` `buy-filter-button` `filter-min-price` `filter-max-price` `filter-apply` `filter-reset` `buy-empty` |
| Parts | `parts-screen` `parts-search` `part-list` `part-card-<index>` `part-price` `parts-empty` |
| Bike detail | `bike-detail` `bike-detail-image` (pager) `bike-detail-image-<index>` `bike-detail-title` `bike-detail-price` `bike-detail-specs` `bike-detail-description` `book-button` `admin-edit` `admin-delete` |
| Part detail | `part-detail` `part-detail-image` `part-detail-title` `part-detail-price` `enquire-button` `admin-edit` `admin-delete` |
| Lead sheet | `lead-sheet` `lead-name` `lead-phone` `lead-message` `lead-submit` `lead-cancel` |
| Toast | `toast` (text is the message) |
| Profile | `profile-screen` `profile-login` `profile-name` `profile-phone` `profile-save` `profile-theme-system` `profile-theme-light` `profile-theme-dark` `profile-signout` `profile-delete` `profile-admin` |
| Generic | `screen-loading` `error-retry` `empty-state` |

Maestro flows (`.maestro/`): `guest_browse` (tab-buy -> bike-list -> bike-card-0 contains `₹ .../-` in bike-price -> tap -> bike-detail-image visible -> back); `signup_verify` (signup-* -> signup-submit -> otp-input visible, otp-resend-cooldown visible); `login_book` (login-* -> tab-buy -> bike-card-0 -> book-button -> lead-sheet prefilled -> lead-submit -> toast); `dark_mode` (tab-profile -> profile-theme-dark -> screenshots of tab-home, tab-buy, bike-card-0 detail, login).

## 11. Theming rules
- No hex or `rgba(` literals in `app/**` or `src/components/**`: colours come from `useTheme().colors` / tokens. `src/theme/noHex.test.ts` greps those trees; it has a `LEGACY_PENDING` allowlist for legacy admin/sell/insurance files not yet restyled — entries may only be removed, never added for new code.
- Remote images: `expo-image` only (via `RemoteImage`), never RN `Image`. `contentFit="contain"` on `surface2`; never crop a bike photo.
- Dark mode: no shadows; elevation = `surface2` + 1 px `line` border. Red text on dark uses `accentText`, never `primary`.
- Fonts: display (Barlow Condensed italic, uppercase) for headings/prices/hero; Figtree for body. Do not set `allowFontScaling={false}`; cap `maxFontSizeMultiplier` at 1.3 where layouts break.
- Brand strings only from `src/config.ts`. Only hosts allowed in `app/` `src/`: `API_BASE`, Google Maps, `mailto:`, `tel:`.

## 12. task.md vs openapi discrepancies (openapi followed)
1. `/users/me` (UserResponseDTO) has **no `created_at`**; `Me.created_at` is optional.
2. `GET /auth/me` returns `AuthMe` without `is_verified`; the app uses `/users/me` only.
3. Bike/part images: max **5 MB** each (JPEG/PNG only); 10 MB applies to insurance documents only.
4. `POST /bikes/`, `/spare-parts/`, `/sell-listings/`, `/sell-bikes/`, `/users` return **200** (not 201); signup returns 201. Treat any 2xx as success.
5. `PATCH /users/me` and `PATCH /users/{id}` reject `null` and an empty body (at least one field).
6. `PUT /bikes/{id}` is partial (all keys optional), null rejected except `description`.
7. `SparePart.updated_at` is non-null; `Bike.updated_at` is nullable. Both have `image_count`.
8. Part PUT: omitted images keep the set; any `image_N` replaces the set. Multipart cannot null a field.
9. Bike create `model_name` is the only required field server-side; the app still requires the form fields.
10. Admin list `limit` max is 100 (default 50).
