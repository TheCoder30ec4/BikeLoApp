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
app/admin/**                    rebuilt in milestone B: see section 13 (legacy dashboard/add-*/edit-*/manage-* are deleted)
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

## 13. Milestone B admin (binding for B2-B6)
All imports `@/src/...`. Only `src/api` functions are called (no fetch, no legacy `api/`). Admin screens use `Screen/Text/Button/TextField/EmptyState/ErrorFallback/useToast` from `@/src/components/ui`, `useTheme` colours (no hex), `RemoteImage` + `imageUrl` for remote images, `formatPrice`/`PriceText` for prices, errors via `parseApiError(e)` shown in a toast (never JSON dumps). 409 text is shown verbatim from the server `detail`.

### 13.1 Routes (app/admin/)
| File | Params | Content |
|---|---|---|
| `_layout.tsx` | | existing guard (`!isAdmin` -> `/(tabs)/home`). Stack screens: `index bikes bike-form parts part-form users sell-listings insurance` (remove `dashboard`). B-owner of _layout/index: admin-ops |
| `index.tsx` | | testID `admin-home`; 5 cards `admin-card-bikes|parts|users|sell-listings|insurance` each with title + count (`admin-count-<name>`). Counts: `listBikes`/`listParts`/`listUsers` -> `.length` (qk.bikes/parts/users); sell listings and insurance -> `listSellListings({limit:1}).total` / `listInsuranceRequests({limit:1}).total` (qk.sellListings({limit:1}) / qk.insurance({limit:1})). A failed count shows "-" (not a crash). Card press -> `router.push('/admin/<name>')` |
| `bikes.tsx` | | list + `admin-bike-add` button -> `/admin/bike-form`; row press -> `/admin/bike-form?id=<id>`; row also has delete (confirm Alert -> `deleteBike`) |
| `bike-form.tsx` | `?id=` (absent = create) | section 13.3 |
| `parts.tsx`, `part-form.tsx` | `?id=` | same pattern; add button `admin-part-add` |
| `users.tsx` | | section 13.3 |
| `sell-listings.tsx`, `insurance.tsx` | | read-only paged inboxes |

Delete these legacy files (owner in brackets): `dashboard.tsx` `add-bike.tsx` `add-part.tsx` `edit-bike/[id].tsx` `edit-part/[id].tsx` `manage-bikes.tsx` `manage-parts.tsx` `manage-users.tsx` `components/BikeForm.tsx` `components/PartForm.tsx` `components/UserForm.tsx` (cleanup agent, after the new screens exist; remove their `LEGACY_PENDING` entries).
Detail Edit links (`admin-edit` in `src/components/catalog/detail/AdminActions`, bike and part detail): `router.push('/admin/bike-form?id=' + id)` and `router.push('/admin/part-form?id=' + id)` (encodeURIComponent not needed for uuid). `__tests__/catalog/detail/detail.test.tsx` currently asserts `/admin/edit-bike/${ID}`; it must be updated to the new URL by whoever changes AdminActions (request to orchestrator: catalog owner or cleanup agent).
Bike/part detail `admin-delete` keeps its current behaviour (`deleteBike`/`deletePart`, then invalidate per 13.5, `router.back()`).

### 13.2 Component ownership (built in parallel, no cross-imports)
| Dir | Owner | Content |
|---|---|---|
| `src/components/admin/bikes/**` + `app/admin/{bikes,bike-form}.tsx` | admin-bikes | BikeList rows, BikeForm, BikeImageManager, its own `pickImages` helper |
| `src/components/admin/parts/**` + `app/admin/{parts,part-form}.tsx` | admin-parts | PartList rows, PartForm, its own `pickImages` helper |
| `src/components/admin/shared/**`, `src/components/admin/users/**` + `app/admin/{_layout,index,users,sell-listings,insurance}.tsx` | admin-ops | PagedList, UserRow/UserForm sheet, SellListingRow, InsuranceRow, `openDocument` |
Rules: bikes and parts lists use a plain RN `FlatList` (+ `EmptyState`, `ErrorFallback`, pull-to-refresh) and MUST NOT import `admin/shared`. The image-picker helper is NOT shared: admin-bikes and admin-parts each write their own `pickImages(max, current)` in their own dir (about 15 lines). Both may import `src/components/forms/validators` (`parseIntIn`, `parseNonNegNumber`, `requiredText`) and `src/components/ui`; neither may import `forms/FilePickerField` (documents only; images use the rules below).
`PagedList<T>` (admin/shared, used only by sell-listings and insurance): props `{ queryKeyFor(p: ListParams): readonly unknown[]; fetchPage(p: ListParams): Promise<Paged<T>>; renderItem; testID; pageSize = 20 }`. Uses `useInfiniteQuery` (key = `queryKeyFor({limit:20})` base) with `offset = pages*20`; `hasNext = loaded < total` where `total` is `Paged.total` (from `X-Total-Count`; the api falls back to `items.length`). Footer text "Showing N of TOTAL". `onEndReached` loads the next page. Each page's key uses `qk.sellListings({limit:20,offset})` / `qk.insurance({...})`.

### 13.3 Forms
**Bike form** (`bike-form-<field>`: `make model-name year km-driven ownership price description insurance is-new is-ad`; submit `bike-form-submit`; error text `bike-form-error`). Edit mode loads `getBike(id)` (qk.bike(id)); loading -> `screen-loading`, 404 -> EmptyState "This bike is no longer available".
Validation (client, inline errors, block submit): make 1-100 chars trimmed; model_name 1-100; year int 1900-2100 (`parseIntIn`); km_driven int >= 0; ownership int >= 1; price number >= 0 (whole rupees; `parseIntIn(.., 0)`); description optional (create: empty -> omit; edit: empty -> send `null` if the bike had a description, else omit); insurance / is_new / is_ad are switches (create `is_ad` maps to `ads`). Create requires 1..`MAX_BIKE_IMAGES` images (error "Add at least one photo").
- Create: `createBike({make, model_name, description?, year, km_driven, ownership, price, insurance, is_new, ads, images})` where `images: UploadFile[]` come from the picker. Success: toast "Bike added", invalidate, `router.back()`.
- Edit: `updateBike(id, body)` JSON; body built ONLY from `BIKE_UPDATE_KEYS` (send changed or all keys, never `images`/`id`/`image_count`); Success: toast "Bike updated", invalidate, `router.back()`.
- Image manager (edit mode only, above the fields): thumbnails of `bike.images` via `RemoteImage` (`bike-image-<index>`); each has delete `bike-image-delete-<index>`: when `images.length === 1` the button is disabled/hidden and tapping explains "A bike needs at least one photo"; else confirm -> `deleteBikeImage(id, image.id)` (id is a number; response is the updated Bike -> `setQueryData(qk.bike(id), bike)`). `bike-image-add` (hidden at 6) -> `pickImages(MAX_BIKE_IMAGES, current)` -> `addBikeImages(id, files)` -> updated Bike into cache. Count label `bike-image-count` "3/6". In create mode the same thumbnails (local uris, `bike-image-<index>`, remove `bike-image-delete-<index>` locally) and `bike-image-add` operate on local state, cap 6, min 1 at submit.

**Part form** (`part-form-<field>`: `name brand compatible-models price condition description is-available`; submit `part-form-submit`; image controls `part-image-<index>`, `part-image-delete-<index>` (local only, before submit), `part-image-add`; error `part-form-error`). Validation: name 1-200; price number >= 0; optional brand/compatible_models/condition/description (any length OK); at most `MAX_PART_IMAGES` (5) new images.
- Create: `createPart({name, brand?, compatible_models?, price, condition?, description?, is_available, images?})`; empty optional strings are omitted.
- Edit: `updatePart(id, input)`: send only keys `!== undefined`. A nullable field the admin clears MUST be sent as `''` (multipart cannot send null), never omitted; an untouched field may be omitted or resent. No images picked -> `images` omitted (existing set kept). Picked images -> `images` set -> they REPLACE the whole set. UI text under the picker in edit mode, shown always: "Choosing new photos replaces all current photos." Existing photos are shown read-only (`RemoteImage`, `part-image-<index>`; no delete). Pressing `part-image-add` in edit mode shows the thumbnails of the new set; `part-image-delete-<index>` removes a pending new pick only.

**Users** (`users.tsx`, `admin-users-list`, FlatList of `listUsers()` / qk.users): row `user-row-<index>` shows name, email, phone, role badge, status badge. Actions per row: `user-role-<index>` (toggles/choose user|admin via `updateUser(id,{role})`), `user-status-toggle-<index>` (label "Revoke access" when `status==='active'` -> `updateUser(id,{status:'inactive'})`; "Restore access" when inactive -> `'active'`), `user-delete-<index>` (confirm Alert text: "Delete NAME? Their submissions (sell listings and insurance requests) are deleted too. This cannot be undone." -> `deleteUser(id)`), `user-edit-<index>` (sheet `user-form` with `user-form-name`, `user-form-phone`, `user-form-submit`; PATCH sends only name/phone, validated 1-100 / 7-20). Add: `user-add` opens sheet with `user-form-name|email|password|phone|role|status`, `user-form-submit`; `createUser({name,email,password,phone,role,status})` (name 1-100, email regex, password 8-72, phone 7-20). `updateUser` body only name/phone/role/status. A 409 (last admin, self-demote, duplicate email) shows the server `detail` in a toast, row state unchanged (no optimistic update). The current admin's own row hides delete.

**Inboxes**: `sell-listings.tsx`: `PagedList` over `listSellListings`, container `sell-listings-list`, row `sell-listing-row-<index>` showing model, year, owners, three booleans as Yes/No, user_id, created_at. `insurance.tsx`: `PagedList` over `listInsuranceRequests`, container `insurance-list`, row `insurance-row-<index>` showing brand model year, vehicle_type, registration_no / ex_showroom (`formatPrice`), user_id, created_at; button `insurance-doc-<index>` shown when the row has `invoice_url` (kind `invoice`) or `rc_card_url` (kind `rc_card`): press -> `downloadDocument(row.id, kind)` (returns local uri) -> `openDocument(uri, kind)`. Package check: `expo-sharing` is NOT in package.json (only `expo-linking`, `expo-document-picker`, `expo-image-picker`; `expo-file-system` is imported by `src/api/insurance.ts` but not declared). Contract: `openDocument` (admin/shared) uses `expo-sharing` `shareAsync(uri, {mimeType: pdf|image, dialogTitle})` after `isAvailableAsync()`, falling back to `Linking.openURL(uri)`; the orchestrator must add `expo-sharing` (`npx expo install expo-sharing`, plus declare `expo-file-system`) before B-ops starts. Download errors: 401 -> toast "Session expired..." via parseApiError text, 404 -> "Document not found". Show `insurance-doc-loading-<index>` spinner while downloading.

### 13.4 Image picker rules (bikes and parts; each owner implements)
`ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.7, allowsMultipleSelection: true, selectionLimit: max - current })` (selectionLimit >= 1; if `max - current <= 0` do not open). Permission denied -> toast "Photo access is needed to add pictures". Map each asset to `UploadFile`: `{ uri: a.uri, name: a.fileName ?? a.uri.split('/').pop() ?? 'image.jpg', type: a.mimeType ?? (ext png ? 'image/png' : 'image/jpeg') }` (never a fixed `image/jpeg`/name). Client rejects non-JPEG/PNG (toast "Only JPG or PNG images are allowed") and `fileSize > 5 MB` ("Image too large (max 5 MB)"). Server 413 -> "Image too large (max 5 MB)"; 415 -> "Only JPG or PNG images are allowed" (override over parseApiError for these statuses, check `e instanceof ApiError && e.status === 413`). Tests mock `expo-image-picker` (`launchImageLibraryAsync`, `requestMediaLibraryPermissionsAsync`).

### 13.5 React Query keys and invalidation (existing `qk` only)
| Mutation | Effect |
|---|---|
| `createBike`, `deleteBike` | invalidate `qk.bikes`; delete also `removeQueries(qk.bike(id))` |
| `updateBike` | `setQueryData(qk.bike(id), bike)`; invalidate `qk.bikes` |
| `addBikeImages`, `deleteBikeImage` | `setQueryData(qk.bike(id), returnedBike)`; invalidate `qk.bikes` |
| `createPart`, `deletePart` | invalidate `qk.parts`; delete also removeQueries `qk.part(id)` |
| `updatePart` | `setQueryData(qk.part(id), part)`; invalidate `qk.parts` |
| `createUser`, `updateUser`, `deleteUser` | invalidate `qk.users` (delete also invalidate prefix `['sellListings']` and `['insurance']`) |
| `createSellListing` (sell tab) | invalidate prefix `['sellListings']` |
| `createInsuranceRequest` (insurance tab) | invalidate prefix `['insurance']` |
`qk.sellListings(p)`/`qk.insurance(p)` are parametrised; prefix invalidation uses the literal key `['sellListings']` / `['insurance']` (partial match). No missing keys; the admin-home counts reuse `qk.sellListings({limit:1})` / `qk.insurance({limit:1})`. Invalidation never calls `queryClient.clear()`.

### 13.6 testIDs
| Area | testIDs |
|---|---|
| Admin home | `admin-home` `admin-card-bikes` `admin-card-parts` `admin-card-users` `admin-card-sell-listings` `admin-card-insurance` `admin-count-<name>` |
| Bikes | `admin-bikes-list` `admin-bike-row-<index>` `admin-bike-add` `admin-bike-delete-<index>` `bike-form-make|model-name|year|km-driven|ownership|price|description|insurance|is-new|is-ad` `bike-form-submit` `bike-form-error` `bike-image-<index>` `bike-image-delete-<index>` `bike-image-add` `bike-image-count` |
| Parts | `admin-parts-list` `admin-part-row-<index>` `admin-part-add` `admin-part-delete-<index>` `part-form-name|brand|compatible-models|price|condition|description|is-available` `part-form-submit` `part-form-error` `part-image-<index>` `part-image-delete-<index>` `part-image-add` |
| Users | `admin-users-list` `user-row-<index>` `user-role-<index>` `user-status-toggle-<index>` `user-delete-<index>` `user-edit-<index>` `user-add` `user-form` `user-form-name|email|password|phone|role|status|submit` |
| Inboxes | `sell-listings-list` `sell-listing-row-<index>` `insurance-list` `insurance-row-<index>` `insurance-doc-<index>` `insurance-doc-loading-<index>` |
| Sell tab (existing, `app/(tabs)/sell.tsx`) | `sell-login` `sell-success` `sell-model` `sell-year` `sell-owners` `sell-insurance` `sell-finance` `sell-rc` (YesNoField: suffix `-yes` / `-no`, e.g. `sell-insurance-yes`) `sell-submit` |
| Insurance tab (existing, `app/(tabs)/insurance.tsx`) | `insurance-login` `insurance-success` `insurance-type-new` `insurance-type-existing` `insurance-registration` `insurance-brand` `insurance-model` `insurance-year` `insurance-ex-showroom` `insurance-submit`; FilePickerField: `insurance-pick-pdf` `insurance-pick-photo` `insurance-file-name` |
Existing detail/profile IDs (section 10) are unchanged: `admin-edit`, `admin-delete`, `profile-admin`. Bike/part Edit buttons keep testID `admin-edit`.

Maestro (B6) flows: `sell_submit` (login-* -> tab-sell -> sell-model/year/owners -> sell-insurance-yes, sell-finance-no, sell-rc-yes -> sell-submit -> sell-success visible); `insurance_submit` (login -> tab-insurance -> insurance-type-existing -> insurance-registration/brand/model/year -> insurance-pick-pdf (fixture) -> insurance-submit -> insurance-success); `admin_edit_bike` (login as admin -> tab-profile -> profile-admin -> admin-card-bikes -> admin-bike-row-0 -> bike-form-price edit -> bike-image-add -> bike-image-delete-<last> -> bike-form-submit -> toast; then restore the original price).

### 13.7 Tests
RNTL v14: `await render(...)`, `await fireEvent.press/changeText(...)`, `await screen.findBy...`; MSW (`msw/node`) for HTTP; `jest.mock('expo-image-picker')`, `expo-sharing`, `expo-router` (`router.push/back`, `useLocalSearchParams`), `Alert.alert` (invoke the destructive button's `onPress`). Dirs: `__tests__/admin/bikes/`, `__tests__/admin/parts/`, `__tests__/admin/ops/` (users, sell-listings, insurance, home). Query client: `src/contexts/testUtils.tsx#renderWithProviders(ui, mode)` wraps the singleton `queryClient` from `src/api/queryClient` (do not edit that file); so `beforeEach/afterEach` call `queryClient.clear()` and set `queryClient.setDefaultOptions({ queries: { retry: false, gcTime: Infinity } })` (or build a local `new QueryClient({defaultOptions:{queries:{retry:false,gcTime:Infinity},mutations:{retry:false}}})` and a local wrapper copied from testUtils with that client; a fresh client per test is the rule, `client.clear()` in `afterEach`). Admin identity: render the screen under an `AuthContext` stub exactly as `__tests__/catalog/detail/detail.test.tsx` does (`jest.mock('@/src/contexts/AuthContext', () => ({ useAuth: jest.fn() }))` then `jest.mocked(useAuth).mockReturnValue({ status:'authed', user:{id:1,name:'Asha',role:'admin'}, isAdmin:true, ... })`; mocking `useAuth` makes `AuthProvider` in testUtils irrelevant for the screen under test), or seed tokens + MSW `GET /users/me` returning `role:'admin'`. Cover per 8.3: bike form (delete image calls `DELETE /bikes/{id}/images/{image_id}`, last image cannot be deleted, add capped at 6 via `selectionLimit` = 6 - count, edit PUT body has only `BIKE_UPDATE_KEYS`, create multipart has `image_1..`), part form (PUT without images omits `image_N`; cleared field sent as empty string; 5 cap), users (PATCH body only name/phone/role/status; 409 shows server detail; delete confirm mentions submissions; labels "Revoke access"/"Restore access"), insurance inbox (paging with `limit=20`, total from `X-Total-Count`, doc button calls download then share). MSW URLs are built from `API_BASE`.
