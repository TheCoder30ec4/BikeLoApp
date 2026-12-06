# task.md: 2rueprice.com phone app (Expo), same API and same brand as the website, with dark mode

Repo: `/home/buddy/BikeLoApp` (GitHub `TheCoder30ec4/BikeLoApp`). Stack: Expo SDK 54, expo-router 6, React Native 0.81.5, React 19.1, @tanstack/react-query 5, expo-secure-store.

This rebuilds the existing app onto the **production API that the website uses** (`https://api.2rueprice.com`). It applies the website theme in light and dark modes, fixes every bug found in the audit of the current code (section 7), and adds a test suite (section 8). Do the phases in order (section 10). Each phase ends with its tests passing.

> The spelling is **2rueprice** (no "t"): `2rueprice.com`, `api.2rueprice.com`, `sales@2rueprice.com`. This is deliberate, so don't "fix" it.

---

## 1. Goals and scope

1. Every screen talks to the same backend as https://2rueprice.com. No n8n webhook, no `backend.bike-lo.com`, no client-built emails.
2. The visual identity matches the website: colours, type, radius, logo and price format. The app follows the system light/dark setting and offers a manual override (System, Light, Dark).
3. Remove every bug listed in section 7. Each fix carries a test where one is practical.
4. Unit and integration tests run with `npm test`. E2E flows run with Maestro. A manual QA matrix is run against staging before any store build.
5. Out of scope: payments, push notifications, chat, offline write queue.

**Users and roles**
- **Guest:** browses bikes and parts and sees details. Booking, sell and insurance ask for a login.
- **User (role `user`):** everything a guest can do, plus booking or enquiry (lead), sell listing, insurance request, edit profile and delete account.
- **Admin (role `admin`):** bike CRUD with images, part CRUD with images, users admin, a sell listings inbox and an insurance requests inbox.

---

## 2. Environment and base URL

| Env | API base | Use |
|---|---|---|
| production | `https://api.2rueprice.com` | store builds |
| staging | `https://staging-api.2rueprice.com` (`develop` branch auto-deploys; public, so GitHub Actions can reach it) | `preview` EAS profile, QA, CI e2e |
| local | `http://<LAN-IP>:8000` (backend `uv run uvicorn main:app --host 0.0.0.0`) | dev on device |

- Read the base from `process.env.EXPO_PUBLIC_API_URL`. Default to `https://api.2rueprice.com`, and strip any trailing `/`.
  ```ts
  // src/config.ts
  export const API_BASE = (process.env.EXPO_PUBLIC_API_URL ?? 'https://api.2rueprice.com').replace(/\/+$/, '');
  ```
- Each profile in `eas.json` sets the base under `build.<profile>.env.EXPO_PUBLIC_API_URL`: development uses local or staging, preview uses staging, production uses `https://api.2rueprice.com`.
- Add `.env.example` containing `EXPO_PUBLIC_API_URL=`, and add `.env` to `.gitignore`. **`EXPO_PUBLIC_*` values are bundled into the app, so never put secrets in them.** The app needs none: there is no API key, and auth is by user JWT only.
- Production has CORS, but that doesn't matter for native fetch. The API docs (`/docs`, `/openapi.json`) are **disabled in production**. Read the contract from `BikeLo/docs/contracts/openapi.json` in the backend repo instead, or from `/docs` on a local backend.
- The health check is `GET /healthz` and returns 200. It's fine to use it for a "server unreachable" banner.

---

## 3. API contract (what the app must call)

General rules:
- Bike, part and lead ids are **UUID strings**. User ids and sell/insurance row ids are **integers**. Never `parseInt` a bike or part id.
- Every error looks like `{"detail": string}`. Validation errors (422) look like `{"detail": [{"loc": [...], "msg": "...", "type": "..."}]}`.
- Request schemas are **strict**: an unknown key gets a 422. Send only the fields listed here.
- Image URLs in responses are **relative**, for example `/static/bikes/<file>.jpg` or `/static/spare_parts/<file>.jpg`. Display them as `API_BASE + url`, unless the url already matches `/^https?:\/\//`.
- Prices are **whole rupees** (`38000`), not lakhs.
- `/bikes/` and `/spare-parts/` return the **full list** with no pagination. `X-Total-Count` with `limit`/`offset` exists only on the admin lists `/sell-bikes/` and `/sell-listings/`.
- Auth header: `Authorization: Bearer <access_token>`.

### 3.1 Auth
| Method and path | Body | Success | Errors to handle |
|---|---|---|---|
| POST `/auth/signup` | `{name (1-100), email, password (8-72), phone (7-20)}`, nothing else | 201/200, then an OTP email is sent | 409 email exists, 422, 429 |
| POST `/auth/verify-otp` | `{email, "verify-otp": "<4-10 chars>"}` (the field name really is `verify-otp`) | 200 (no tokens) | 400 wrong or expired code, 429 |
| POST `/auth/resend-otp` | `{email}` | **202** | 429 (3/min, 10/hour) |
| POST `/auth/login` | `{email, password}` | `{access_token, refresh_token, token_type}` | 401 bad creds; **403 `"User not verified"`** → call resend-otp, then go to Verify OTP; **403 `"Account is inactive"`** → show "Account is inactive. Contact sales@2rueprice.com"; 429 |
| POST `/auth/refresh` | `{refresh_token}` | new `{access_token, refresh_token}`. **The refresh token rotates: the old one is now invalid.** | 401/403 → forced logout |
| POST `/auth/logout` | `{refresh_token}` | 204 | ignore failures |
| POST `/auth/forgot-password` | `{email}` | 200 (always, whether or not the email exists) | 429 |
| POST `/auth/reset-password` | `{email, "verify-otp", new_password (8-72)}` | 200 | 400, 422, 429 |
| GET `/auth/me` | none | user | 401 |

Lifetimes: the access token lasts **60 min** and the refresh token **7 days**. Rate limits on auth routes are between 3 and 20 per minute depending on the route.

### 3.2 Profile (self)
| Method and path | Body | Notes |
|---|---|---|
| GET `/users/me` | none | `{id:int, name, email, phone, role:'user'|'admin', status:'active'|'inactive', is_verified, created_at}`. **Use this one shape everywhere.** |
| PATCH `/users/me` | `{name?, phone?}` | |
| DELETE `/users/me` | none | 200. Returns 409 if the caller is the last admin. Required by the App Store and Play for apps that have signup. |

### 3.3 Bikes
| Method and path | Who | Body | Notes |
|---|---|---|---|
| GET `/bikes/` | public | none | array of bikes |
| GET `/bikes/{uuid}` | public | none | 404 if deleted |
| POST `/bikes/` | admin | **multipart**: `make, model_name, description, year, km_driven, ownership, price, insurance, is_new, ads` (booleans as the strings `'true'`/`'false'`), `image_1`…`image_6` | max 6 images; 413 too large, 415 bad type (magic bytes checked) |
| PUT `/bikes/{uuid}` | admin | **JSON, strict**: `{make, model_name, year, km_driven, ownership, price, insurance, is_new, description, is_ad}` | **no `images` key**. Note `ads` on create and `is_ad` on update. |
| DELETE `/bikes/{uuid}` | admin | none | 204 |
| POST `/bikes/{uuid}/images` | admin | multipart `image_1..n` | the total may not exceed 6 |
| DELETE `/bikes/{uuid}/images/{image_id}` | admin | none | the server refuses to delete the last image |

Bike shape: `{id:uuid, make, model_name, description|null, year, km_driven, ownership, price, insurance, is_new, is_ad, images:[{id, url}], ...}`. Check `openapi.json` for the exact fields.

### 3.4 Spare parts
| Method and path | Who | Body | Notes |
|---|---|---|---|
| GET `/spare-parts/` | public | none | array |
| GET `/spare-parts/{uuid}` | public | none | |
| POST `/spare-parts/` | admin | multipart: `name, brand, compatible_models, price, condition, description, is_available`, `image_1..5` | max 5 images |
| PUT `/spare-parts/{uuid}` | admin | multipart, same fields; image_N **replaces the set**. Check `Backend/controllers/spare_part_controller.py` before building the UI. | there is **no** per-image delete endpoint for parts |
| DELETE `/spare-parts/{uuid}` | admin | none | 204 |

`brand`, `compatible_models`, `condition` and `description` are **nullable**. Guard every `.toLowerCase()`.

### 3.5 Leads (book a bike, enquire about a part)
`POST /leads/capture`. **Auth is required.** Body: `{bike_id: uuid}` **or** `{part_id: uuid}` (exactly one), plus `name (1-100), phone (7-20), message? (<=1000)`.
- Returns **202** at once (the server sends the emails in the background), so show a success toast on 202.
- 404 means the bike or part is gone. 422 means validation failed. **429 means the limit of 5 per minute was hit.**
- Do **not** send email, subject or HTML. The server decides who receives what.
- Prefill name and phone from `/users/me`, and let the user edit them.

### 3.6 Sell your bike
`POST /sell-listings/`, auth, JSON:
`{model (1-200), year (int 1900-2100), no_of_owners (int >=1), insurance_available: bool, finance_hypothecation: bool, original_rc_available: bool}`.
Success sends confirmation emails. The limit is 5 per minute.
Admin list: `GET /sell-listings/?limit&offset`, which returns the `X-Total-Count` header.

### 3.7 Insurance request
`POST /sell-bikes/`, auth, **multipart**:
- `vehicle_type`: `'new'` or `'existing'`
- `new`: `brand, model, year, ex_showroom`, plus a file `invoice`
- `existing`: `registration_no` (trim and uppercase it), `brand, model, year`, plus a file `rc_card`
- Files may be PDF, JPG or PNG, **up to 10 MB**. Use `expo-document-picker` for PDFs and `expo-image-picker` for photos.
- Errors: 400, 413 (too large), 415 (wrong type), 422, 429.

Admin endpoints:
- `GET /sell-bikes/?limit&offset` returns `X-Total-Count`.
- `GET /sell-bikes/{id}/documents/{invoice|rc_card}` needs the Bearer header. Download it with `FileSystem.downloadAsync(url, dest, {headers})`, then open it. A plain `<Image uri>` won't work, because it can't send the Authorization header.

### 3.8 Users admin
| Method and path | Body |
|---|---|
| GET `/users` | none |
| POST `/users` | create a user (see openapi) |
| PATCH `/users/{id}` | `{name?, phone?, role?, status?}` only. **Never** send `email` or `password`, because they cause a 422. |
| DELETE `/users/{id}` | none. This also deletes that user's sell submissions, so say so in the confirm dialog. 409 means the target is the last admin or yourself. |

There is **no `PUT /users/{id}`**.

### 3.9 Rate limits (show a friendly message on 429)
- Bikes and parts reads: 120 per minute.
- Auth routes: 3 to 20 per minute.
- resend-otp: 3 per minute and 10 per hour.
- Leads, sell and insurance: 5 per minute.

Read the `Retry-After` header if present. Otherwise say "Too many requests. Please wait a minute and try again."

---

## 4. API client spec (`src/api/client.ts`, rewrite)

1. `API_BASE` comes from section 2.
2. `request<T>(method, path, {json?, form?: () => FormData, auth = true, timeoutMs = 20000})`:
   - Use an `AbortController` timeout. If it fires, throw `ApiError(0, 'Network timeout')`.
   - Set the JSON `Content-Type` only when the request has a JSON body. **Never** set `Content-Type` for FormData.
   - Pass `form` as a **factory**, so the FormData can be rebuilt for a retry after a refresh. On React Native a FormData body can't be resent.
   - On success, read the body as text first: an empty body or a 204 returns `undefined`, otherwise `JSON.parse`.
   - On failure, throw `ApiError {status, detail: string, retryAfter?: number, raw}`. Never throw a raw `Response`.
3. `parseApiError(e): string` returns the first of these that exists:
   - a string `detail`;
   - the first `detail[].msg`;
   - a status map: 401 "Please log in again", 403 → the detail, 404 "Not found", 413 "File too large (max 10 MB)", 415 "Unsupported file type", 429 the rate-limit message, 5xx "Server error, try again";
   - the network message.
4. **Refresh single-flight.** On a 401 from any route that is not under `/auth/(login|signup|refresh|logout|resend-otp|verify-otp|forgot-password|reset-password)`:
   - Await one shared `refreshPromise`, so all concurrent 401s wait on the same refresh call.
   - Store both new tokens, then retry the original request **once**.
   - If the refresh fails, clear the tokens and emit `onSessionExpired`. AuthContext then routes to `/login` with a "Session expired" toast.
5. Tokens live in **expo-secure-store** only, written by one `setTokens`/`clearTokens` pair inside try/catch. Never use AsyncStorage for tokens.
6. Wrappers: `api.get`, `post`, `put`, `patch`, `delete`, `postForm`, `putForm`.
7. Images: `imageUrl(u) = /^https?:\/\//.test(u) ? u : API_BASE + u`. Render them with **expo-image** (cache plus placeholder), never RN `Image`.
8. Uploads: each file is `{uri, name: asset.fileName ?? 'photo.jpg', type: asset.mimeType ?? 'image/jpeg'}`.
   - Take the mime type from the picked asset. Don't hardcode jpeg: the server checks magic bytes.
   - Treat every non-http URI as local, including Android `content://` URIs.
9. React Query defaults:
   - `retry: (n, e) => (e instanceof ApiError && (e.status === 0 || e.status >= 500)) && n < 2`
   - `staleTime: 60_000`
   - `refetchOnWindowFocus: false`. Use AppState focus manager instead.

Modules, one per resource: `auth.ts`, `me.ts`, `bikes.ts`, `parts.ts`, `leads.ts`, `sellListings.ts`, `insurance.ts`, `users.ts`. Keep the types in `src/api/types.ts`, generated by hand from `openapi.json`. Bike and part ids are `string`; nullable fields are `string | null`.

---

## 5. Screens and the endpoints each uses

| Screen (expo-router) | Endpoints | Must have |
|---|---|---|
| `(auth)/login` | POST /auth/login, then GET /users/me | 403 handling per section 3.1, 429, a show/hide password toggle, links to signup and forgot |
| `(auth)/signup` | POST /auth/signup | client checks: name, email format, password 8-72, phone 7-20. On success go to verify-otp with the email |
| `(auth)/verify-otp` | /auth/verify-otp, /auth/resend-otp | numeric keyboard, `maxLength 10`, a "Resend code" button with a **60 s cooldown**, success goes to login with a toast |
| `(auth)/forgot-password`, `reset-password` | /auth/forgot-password, /auth/reset-password | wrap in a ScrollView, password 8-72 |
| `(tabs)/home` | GET /bikes/ | hero carousel of `is_ad` bikes (falls back to local brand art), popular bikes, a services row (Buy, Sell, Insurance, Spare parts), store card |
| `(tabs)/buy` | GET /bikes/ | **FlatList**; search and filters (brand chips built from the data with `trim()`ed, case-folded makes; price in rupees; year; km; ownership); sort by price, year or newest; empty state; pull-to-refresh using `isRefetching` |
| `bike/[id]` | GET /bikes/{id}, GET /users/me, POST /leads/capture | image pager with `contentFit="contain"` (the whole bike visible, no crop), price `₹ 38,000/-`, spec grid, description under the images, **Book** opens a sheet prefilled from the profile and shows a toast on 202. Guests are sent to login and then back. **Admin:** Edit and Delete buttons |
| `(tabs)/parts` and `part/[id]` | /spare-parts/, /spare-parts/{id}, /leads/capture (part_id) | same patterns as bikes, with an **Enquire** button |
| `(tabs)/sell` | POST /sell-listings/ | real submit (Yes/No converted to booleans, int parsing), `keyboardShouldPersistTaps="handled"` |
| `(tabs)/insurance` | POST /sell-bikes/ | a New/Existing switch that changes the fields, a document picker (pdf, jpg, png, ≤10 MB checked on the client), a progress state, a success screen |
| `(tabs)/profile` | GET/PATCH/DELETE /users/me, POST /auth/logout | edit name and phone; theme picker (System, Light, Dark); Sign out (with confirm; calls logout, then `queryClient.clear()`, then clears tokens); **Delete account** (with confirm) |
| `admin/index` | counts from lists | cards: Bikes, Parts, Users, Sell listings, Insurance requests |
| `admin/bikes` and `admin/bike-form` | bikes CRUD, image POST/DELETE | image manager: thumbnails with ✕ (blocked on the last image), "+ Add" up to 6, `allowsMultipleSelection` with `selectionLimit = 6 - count`, **no forced crop** (`allowsEditing: false`), quality 0.7 |
| `admin/parts` and `admin/part-form` | parts CRUD | max 5 images; follow the PUT replace semantics |
| `admin/users` | /users, PATCH, DELETE | change role and status; show 409 errors |
| `admin/sell-listings`, `admin/insurance` | paged lists and the document download | paging with `limit=20`, total from `X-Total-Count` |

**Navigation guard:** while AuthContext is restoring the session, show the splash. Don't redirect early.
- The `(tabs)` group, `bike/[id]` and `part/[id]` are open to guests.
- `admin/*` requires `role === 'admin'`.
- Booking, sell, insurance and profile need a login, and return the user to where they were afterwards.

**Brand strings:**
- App name **2rueprice.com**; tagline as on the website hero.
- Support email `sales@2rueprice.com`; phone `+91 9177877996`.
- Store: "2rueprice.com Hub, Kapra (ECIL), Hyderabad". The map link is the Google Maps place URL from the website's `OfficeCard.tsx`, with coordinates `17.4859886,78.5599633`. Open it with `Linking.openURL`.

---

## 6. Theme: same as the website, plus dark mode

Source of truth: `BikeLo/Bike-Lo/src/index.css` and `BikeLo/Bike-Lo/src/assets/brand/*`.

### 6.1 Tokens (`src/theme/tokens.ts`)
```ts
export const palette = {
  light: {
    bg:          '#FFFFFF', // --surface
    surface:     '#FFFFFF',
    surface2:    '#FAFAF8', // --surface-2 (cards, inputs, chips)
    text:        '#0B0B0C', // --brand-ink
    textStrong:  '#1C1C1E', // --brand-charcoal
    muted:       '#5C5C5F', // --ink-muted (6.66:1 on white)
    line:        '#E4E4E0', // --line
    primary:     '#E10600', // --brand-red, buttons and links (4.97:1 white-on-red)
    primaryText: '#FFFFFF',
    accentText:  '#E10600', // red text on bg
    danger:      '#9E0000', // --brand-red-deep (destructive)
    success:     '#1E7B34',
    overlay:     'rgba(11,11,12,0.5)',
  },
  dark: {
    bg:          '#0E0E10',
    surface:     '#141416',
    surface2:    '#1A1A1D', // raised surfaces get LIGHTER in dark mode
    text:        '#F5F5F3', // 17.67:1 on bg
    textStrong:  '#FFFFFF',
    muted:       '#A6A6AB', // 7.96:1 on bg, 7.16:1 on surface2
    line:        '#2E2E33',
    primary:     '#E10600', // same button red; white text 4.97:1
    primaryText: '#FFFFFF',
    accentText:  '#FF4D42', // red TEXT on dark bg (5.87:1 on bg, 5.29:1 on surface2); never #E10600 text on dark
    danger:      '#FF6B61',
    success:     '#4CC26A',
    overlay:     'rgba(0,0,0,0.6)',
  },
} as const;

export const radius = { sm: 4, md: 6 /* 0.375rem */, lg: 10, pill: 999 };
export const space  = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
```
- Shadows, light mode only: `sm` is offset 0/1, blur 3, opacity 0.10; `lg` is offset 0/4, blur 6, opacity 0.12; `2xl` is offset 0/12, blur 24, opacity 0.25. Set `elevation` 1/3/8 on Android.
- In dark mode use **no shadows**. Show elevation with `surface2` plus a 1 px `line` border instead.
- Every text and background pair must reach **≥ 4.5:1**. The values above are already checked. If you add a colour, check it with a contrast checker.

### 6.2 Typography
- **Display:** Barlow Condensed 800 or 900 *italic*, uppercase, for headings, prices and the hero. Load it with `@expo-google-fonts/barlow-condensed`.
- **Body:** Figtree 400, 600 and 700. Load it with `@expo-google-fonts/figtree`.
- Remove Inter and Space Grotesk.
- Scale: display 32/28/24, title 20, body 16, small 14, caption 12. Respect the system font scale: don't set `allowFontScaling={false}`. Cap it at 1.3 where layouts break.

### 6.3 Logos and icons
- Convert `logo-full.svg`, `logo-horizontal.svg`, `mark-2t.svg` and `wordmark.svg` from the website repo with `react-native-svg` plus `react-native-svg-transformer`, or export them as PNG @1x/@2x/@3x.
- Make a **light-on-dark variant** for dark mode, with the ink parts turned white. Don't place the dark logo on a dark background.
- Use only the brand marks. Don't use any third-party bike brand logos or reference photos that aren't licensed.
- App icon and adaptive icon: built from `mark-2t`; the adaptive background is `#E10600` or `#0B0B0C`.
- Splash: light `#FFFFFF`, dark `#0E0E10`, with the matching logo variant.

### 6.4 Mechanics
- Set `app.json` → `userInterfaceStyle: "automatic"` and install `expo-system-ui`.
- Write a `ThemeProvider` that combines `useColorScheme()` with the user's choice (`system` | `light` | `dark`), saved in AsyncStorage (not secret). Expose it through `useTheme()`, which returns `{colors, scheme, setMode}`.
- Pass a matching React Navigation theme (`colors.background`, `card`, `text`, `border`, `primary`) to the root `<ThemeProvider>`, so that headers and tab bars follow the theme.
- `StatusBar style` is `'dark'` in light mode and `'light'` in dark mode.
- **No hex literals in screens or components.** Add a lint rule, or a test that greps `app/` and `src/components/` for `#[0-9a-fA-F]{3,8}` and `rgba(`.
- Price helper, which must match the website exactly:
  ```ts
  export const formatPrice = (rupees: number) => `₹ ${Math.round(rupees).toLocaleString('en-IN')}/-`;
  // 38000 -> "₹ 38,000/-", 105000 -> "₹ 1,05,000/-"
  ```
  Hermes needs `Intl` with en-IN. SDK 54 Hermes has it; add a test.
- Photos use `contentFit="contain"` on a `surface2` background. **Never crop a bike photo.**

---

## 7. Bugs in the current code: fix all of these
Line numbers refer to the current `main` of BikeLoApp (commit `da07a94`). Tick each item in the PR that fixes it.

### 7.1 Base URL and dead integrations
- [ ] `api/client.ts:3`: the API URL is hardcoded to `https://backend.bike-lo.com`, the old backend, which is decommissioned. Read it from the env instead (section 2).
- [ ] `api/leadCapture.ts`: posts a client-built HTML email to a private n8n webhook. It sends a user-chosen recipient and unescaped HTML. **Delete the file** and use `POST /leads/capture`.
- [ ] `eas.json`: has no per-profile `env`. Add it.
- [ ] The repo has no `.env.example`, and `.env` isn't in `.gitignore`.
- [ ] Hot-linked Unsplash images are used as fallbacks in login, signup, dashboard, rider-home, `bike/[id]`, `part/[id]`, BikeCard, PartCard and manage-*. Replace them with bundled brand assets.
- [ ] Delete `.stitch/` (it contains local macOS paths) and the `@google/stitch-sdk` dependency.

### 7.2 Auth
- [ ] `app/signup.tsx:66-73`: sends `role` and `status`, which gives a 422. Send only `{name, email, password, phone}`.
- [ ] Resend OTP is missing (no API function, no button).
- [ ] `app/login.tsx:42-50`: every error shows as "Authentication failed". Add handling for 403 not-verified (resend, then verify-otp), 403 inactive, and 429.
- [ ] Every auth screen's `onError` handles a raw thrown `Response`. A network TypeError crashes `err.json()`, and a string `detail` is ignored. Use `ApiError` with `parseApiError`.
- [ ] `contexts/AuthContext.tsx:55-60`: sign-out never calls `/auth/logout`, so the refresh token stays valid for 7 days.
- [ ] `api/client.ts:55-81`: concurrent 401s each call refresh. The token rotates, so the session dies. Make the refresh single-flight.
- [ ] `api/client.ts:74-81`: when the refresh fails, the user is stuck on a broken screen. Force a logout and route to login.
- [ ] `api/client.ts:55`: a retry reuses a FormData body, which can't be resent on RN. Use a factory.
- [ ] `AuthContext.tsx:25-40`: any failure of `/auth/me` at boot, including going offline or a 5xx, wipes the tokens. Clear them only after the refresh itself fails.
- [ ] `AuthContext.tsx:46-52`: when `/auth/me` fails, signIn still logs the user in as role "user". Treat that as a failed login.
- [ ] Token writes happen in two places, and SecureStore errors are not caught.
- [ ] `jwt-decode` is unused. Use it to refresh before expiry, or remove it.
- [ ] `profile.tsx:114`: sign-out has no confirm and doesn't clear the react-query cache, so the next user sees the previous profile.
- [ ] There is no Delete account feature (a store requirement) and no profile edit.
- [ ] There's no client-side validation for password length (8-72), phone length (7-20) or OTP length (4-10). `verify-otp`, `forgot-password` and `reset-password` have no ScrollView, so small phones overflow.

### 7.3 Bikes and parts
- [ ] `api/bikes.ts`, `api/parts.ts` and leads type `id: number`. Ids are **uuid strings**.
- [ ] `parseInt(id)` appears in `bike/[id].tsx:34,38`, `part/[id].tsx:35,40` and the edit screens. A uuid becomes NaN or a prefix, which gives a 422 or a wrong match. Remove every one.
- [ ] `manage-bikes.tsx:43,123` and `manage-parts.tsx`: delete handlers type the id as number.
- [ ] `rider-home.tsx:122,147`: the slide link checks `item.id > 0`. That is false for uuids, so every ad opens /buy.
- [ ] `api/bikes.ts:4-32`: `resolveImageUrl` guesses at keys, and its `startsWith('http')` check matches `httpfoo`. Simplify it per section 4.7.
- [ ] `api/bikes.ts:121` and `BikeForm.tsx:109-120`: the edit PUT sends the whole form, including `images`, which gives a 422, and newly picked photos are silently dropped. Whitelist the fields and use the image endpoints.
- [ ] The bike image add and delete endpoints aren't wired up. BikeForm shows images as a comma-joined URL string, so a URI containing a comma breaks it.
- [ ] `PartForm.tsx:110-136`: deleting an image only changes the local form state, because parts have no per-image delete. Follow the PUT replace semantics.
- [ ] `parts.tsx:41-44`: calls `part.brand.toLowerCase()` on a nullable field, which **crashes the Parts tab**.
- [ ] Nullable fields (`description`, `brand`, `compatible_models`, `condition`) are typed as non-null.
- [ ] Prices are formatted with the device locale (`₹38000`). Use `formatPrice` everywhere: BikeCard:66, PartCard:43, `bike/[id]`:200, `part/[id]`:176, manage-bikes:112, manage-parts:113.
- [ ] The buy filter's price is in decimal lakhs, while prices are shown in rupees. Switch the filter to rupees.
- [ ] Buy, parts and manage-* use `ScrollView.map`. Use FlatList, and add empty states.
- [ ] rider-home's query has no loading or error state. The ad carousel's `setInterval` cleanup isn't ensured, and there's no `onScrollToIndexFailed`.
- [ ] `api/bikes.ts:90-115` and `parts.ts`: images are uploaded as `image/jpeg` with fixed names. Derive them from the asset (the server checks magic bytes and returns 415).
- [ ] ImagePicker uses quality 0.2 and a forced 4:3 crop, picking one image per press. Use quality 0.7, no crop, and multi-select.
- [ ] 413 and 415 errors are never shown.
- [ ] `add-bike.tsx:34-45`: dumps `JSON.stringify(errData)` to the admin. `edit-*` hides the detail behind generic text.
- [ ] `parts.ts:68-93`: the truthy `if (data.x)` checks mean a field can't be cleared. Use `!== undefined`.
- [ ] RN `Image` is used for remote photos. Use `expo-image`, which is already installed.

### 7.4 Leads, sell and insurance
- [ ] `bike/[id].tsx:47-65` and `part/[id].tsx:50-68`: booking goes to n8n. Use `/leads/capture` and handle 202, 404 and 429.
- [ ] `bike/[id].tsx:48`: `if (!bike || !userProfile) return;` is a silent no-op while the profile loads. Disable the button and show a state.
- [ ] `sell.tsx:53-59`: **nothing is sent**, it only shows a success alert. Implement `POST /sell-listings/`.
- [ ] `sell.tsx:45-49`: year and owners are free-text with no validation.
- [ ] `insurance.tsx:50-56`: **nothing is sent**, and there's no document picker. Implement `POST /sell-bikes/` with the file.
- [ ] Map insurance `vehicle_type` from `'New Vehicle'`/`'Used Vehicle'` to `'new'`/`'existing'`. Trim and uppercase the registration number.
- [ ] There are no admin screens for sell listings or insurance requests (including the authenticated document download).

### 7.5 Users admin
- [ ] `api/users.ts:38-41`: uses `PUT /users/{id}`, which doesn't exist. Use **PATCH**, and add `patch` to the client.
- [ ] `UserForm.tsx:56-68`: sends `email` and `password` on edit, which gives a 422. Send only name, phone, role and status.
- [ ] `manage-users.tsx:46,59`: `error?.detail` is always undefined, so 409 errors such as last admin or self-demote are never shown.
- [ ] `manage-users.tsx:92`: a hardcoded `#141414` card makes the screen unreadable in light mode.
- [ ] The delete confirm doesn't mention that the user's submissions are removed too.

### 7.6 Errors and network
- [ ] All wrappers `throw res`. There is no 429 handling anywhere in the app (grepping for "429" finds nothing).
- [ ] There's no timeout or AbortController, so a hung request spins forever.
- [ ] `res.json()` on a 204 or an empty body throws a SyntaxError (logout, delete).
- [ ] `new QueryClient()` uses the defaults, which retry 401, 403 and 422 three times.
- [ ] There's no global ErrorBoundary. Export `ErrorBoundary` from `app/_layout.tsx`.

### 7.7 Theme and layout
- [ ] `constants/theme.ts`: uses the old BikeLo red palette. `error` is missing, so `theme.error` is undefined in manage-bikes:90, manage-parts:91 and manage-users:185. Dark `surfaceContainerHigh` is darker than `surface`, which inverts elevation. Replace the whole file with the section 6 tokens.
- [ ] Hardcoded colours appear in `admin/index` (6), `dashboard` (4), `rider-home` (4), `manage-*`, the cards, SearchBar and EditorialHero, `LoadingOverlay` (`tint="dark"`), and the `#8B0010` gradients in sell and insurance.
- [ ] `login.tsx:82-84`: always shows `logo-dark.png`. Pick the logo by scheme.
- [ ] The root navigation theme uses React Navigation's defaults, not the brand palette.
- [ ] `_layout.tsx:43-63` and `LoadingContext.tsx`: a **fake 1.5 s full-screen spinner runs on every navigation** and blocks taps. Delete it.
- [ ] `app/index.tsx` redirects to /login before the auth state is known, so the screen flashes. Gate on restore.
- [ ] `KeyboardAvoidingView behavior='height'` doesn't work with Android edge-to-edge. Tabs and auth screens ignore safe-area insets, so the status bar overlaps content.
- [ ] `parts.tsx:50`: `refreshing={isLoading}` should be `isRefetching`. Buy has no pull-to-refresh.

### 7.8 Dead code, config and store hygiene
- [ ] Delete `test_api.ts`, `update_safe_area.py`, `scripts/reset-project.js` and the template components (hello-wave, parallax-scroll-view, external-link, ui/collapsible, themed-text, themed-view, use-theme-color). Also delete `(tabs)/explore.tsx`, `(tabs)/index.tsx`, `app/modal.tsx` and its Stack.Screen, and `(tabs)/admin.tsx`.
- [ ] Prune unused dependencies: `@google/stitch-sdk`, `expo-web-browser`, `expo-symbols` if unused, `jwt-decode` if unused, `@react-navigation/elements` if unused.
- [ ] `app.json` permissions: drop `READ_EXTERNAL_STORAGE` and `READ_MEDIA_IMAGES` (the Play photo policy flags them, and the system photo picker needs neither), and drop `INTERNET` (it's added automatically). Keep `CAMERA` only if the camera is offered.
- [ ] `app.json` iOS: remove `NSPhotoLibraryAddUsageDescription`, because the app never saves photos. Reword the usage strings for 2rueprice.com.
- [ ] Splash: the light background is `#121414`, so use `#FFFFFF`. The adaptive icon background is the Expo template blue `#E6F4FE`.
- [ ] `web.output: static` together with SecureStore breaks auth on the web. Remove the web target.
- [ ] Branding: change `name` and `slug` from "BikeloApp", the `bikeloapp` scheme, the "Bike-lo" text in signup:101 and dashboard:61, the "Happiness Homedelivered" tagline, the package.json name, and every logo and icon.
  - **Keep `android.package` and `ios.bundleIdentifier` = `com.bikeLo.app`** unless the owner decides otherwise: the Play Console listing already exists, and changing the id creates a new app. Get an explicit decision before changing it.
- [ ] The README is still the create-expo-app text. Document the setup, env, scripts and test commands.
- [ ] `.vscode/` and `.expo-shared/` are committed. Remove them and ignore them.

---

## 8. Testing (required)

### 8.1 Tooling
```bash
npx expo install jest-expo jest @testing-library/react-native @types/jest
npm i -D msw@2 @testing-library/jest-native
```
`package.json` scripts:
```json
"test": "jest",
"test:watch": "jest --watch",
"typecheck": "tsc --noEmit",
"lint": "expo lint",
"e2e": "maestro test .maestro"
```
In `jest.config.js`, use `preset: 'jest-expo'`, `setupFilesAfterEnv: ['./jest.setup.ts']` (MSW server plus mocks for expo-secure-store and expo-router), and coverage thresholds of **lines ≥ 70% for `src/api/**` and `src/lib/**`**.

### 8.2 Unit tests (must exist)
| File | Cases |
|---|---|
| `lib/formatPrice.test.ts` | 38000 → `₹ 38,000/-`; 105000 → `₹ 1,05,000/-`; 0; 49494946 → `₹ 4,94,94,946/-`; rounding |
| `lib/imageUrl.test.ts` | relative path, absolute https, `httpfoo` treated as relative, trailing slash on the base |
| `api/parseApiError.test.ts` | string detail, array detail, 413, 415, 429 with and without Retry-After, network TypeError, timeout |
| `api/client.test.ts` | 204 and empty body give undefined; JSON body sets Content-Type and FormData doesn't; timeout aborts; **3 parallel 401s cause exactly 1 refresh call**, then all 3 retry; refresh failure clears tokens and emits sessionExpired; the FormData factory is called again on retry; auth routes never trigger a refresh |
| `api/bikes.test.ts` | the update body contains only whitelisted keys (no `images`); ids are passed as strings and url-encoded; create sends booleans as `'true'`/`'false'` and the mime type from the asset |
| `api/users.test.ts` | update uses PATCH and strips email and password |
| `lib/filters.test.ts` | brand chips are de-duplicated (`"YAMAHA "` and `"Yamaha"` become one chip); null brand is safe; price range in rupees; sort order |
| `theme/contrast.test.ts` | every text and background pair in both palettes is ≥ 4.5:1 (compute WCAG luminance in the test) |
| `theme/noHex.test.ts` | no hex or rgba literals in `app/**` or `src/components/**` |

### 8.3 Component and integration tests (RNTL plus MSW)
- **Login:**
  - 200 → stores the tokens and routes to home;
  - 401 → shows the message;
  - 403 "User not verified" → resend-otp is called and the screen routes to verify-otp;
  - 403 inactive → shows the message;
  - 429 → shows the message.
- **Signup:** the request body has exactly the four keys, and client validation blocks bad input.
- **Verify OTP:** the resend button is disabled for 60 s after a send.
- **Buy:** the list renders `formatPrice` output; filters reduce the list; an empty state shows; a **part with a null brand doesn't crash Parts**.
- **Bike detail:**
  - a guest tapping Book is sent to login;
  - a user's Book sheet is prefilled from `/users/me`, and a 202 shows a toast;
  - 429 shows a message;
  - an admin sees Edit and Delete, and a user doesn't.
- **Sell:** submit sends the right JSON types (booleans and ints).
- **Insurance:** "existing" sends `rc_card` plus `registration_no` (uppercased); "new" sends `invoice` plus `ex_showroom`; a file over 10 MB is blocked on the client.
- **Admin bike form:** deleting an image calls DELETE `.../images/{image_id}`; the last image can't be deleted; adding is capped at 6 in total.
- **Profile:** sign-out calls `/auth/logout`, clears the query cache and the tokens; Delete account confirms, then DELETE `/users/me`, then signs out.
- **Theme:** with `useColorScheme` mocked to `dark`, the screens use the dark tokens, and the manual override wins over the system setting.

### 8.4 E2E (Maestro, `.maestro/*.yaml`), run against **staging**
1. `guest_browse.yaml`: launch, see a bike list with prices formatted `₹ … /-`, open a bike, check that the image is visible, go back.
2. `signup_verify.yaml`: sign up with a throwaway address and stop at the OTP screen. Check that the Resend cooldown text is shown.
3. `login_book.yaml`: log in as the QA user, book a bike, see the success toast.
4. `sell_submit.yaml` and `insurance_submit.yaml`: submit both. The insurance flow attaches a fixture PDF.
5. `admin_edit_bike.yaml`: log in as the QA admin, edit the price, add an image, delete an image, then restore the original.
6. `dark_mode.yaml`: switch the theme to Dark in Profile and take screenshots of home, buy, detail and login.

QA credentials come from the owner and go into the Maestro env (`-e`), **never into the repo**.

### 8.5 Manual QA matrix (before each store build)
- Devices: Android 10 (small screen, 5.5"), Android 14 (edge-to-edge), iPhone SE, and a recent iPhone.
- Run each in light mode, in dark mode, and with font scale 1.3.
- Network: Wi-Fi; 3G throttled; airplane mode partway through a request (expect a timeout message, not a spinner forever).
- Session: wait more than 60 min, or edit the token, then act. You should be refreshed silently. Revoke the refresh token by logging out on another device: the app should route to login with "Session expired".
- Production smoke (read-only): the list and detail screens load from `https://api.2rueprice.com`, and the images load.

### 8.6 CI (`.github/workflows/app-ci.yml`)
- On push and PR: `npm ci`, then `npm run typecheck`, `npm run lint`, `npm test -- --coverage`, and `npx expo-doctor`.
- **API smoke job** (fast, no emulator): log in with `QA_USER_*` and `QA_ADMIN_*` against `STAGING_API_URL`, call `/healthz`, `/bikes/`, `/users/me`, and assert the response shapes the app relies on (uuid ids, relative image urls).
- **E2E job** on `ubuntu-latest`: build a debug APK with `EXPO_PUBLIC_API_URL=${{ secrets.STAGING_API_URL }}`, boot an emulator with `reactivecircus/android-emulator-runner@v2` (API 34, x86_64, KVM enabled), install Maestro and run `maestro test .maestro -e QA_USER_EMAIL=... -e QA_USER_PASSWORD=... -e QA_ADMIN_EMAIL=... -e QA_ADMIN_PASSWORD=...` from secrets. Upload screenshots and the Maestro report as artifacts. Run it on PRs to `main` and on manual dispatch, not on every push.
- Secrets used: `STAGING_API_URL`, `QA_USER_EMAIL`, `QA_USER_PASSWORD`, `QA_ADMIN_EMAIL`, `QA_ADMIN_PASSWORD`. Never print them in logs. Flows that create data (sell, insurance, admin edit) must clean up or restore what they changed.

---

## 9. Build and release
- EAS profiles: `development` (dev client, staging API), `preview` (internal APK or TestFlight, staging API), `production` (store, prod API).
- `eas build -p android --profile production`, then upload to the existing Play listing for `com.bikeLo.app`. Bump `version` and `android.versionCode` / `ios.buildNumber` each release.
- Never commit keystores, `google-services.json` or EAS secrets. Use `eas credentials` and `eas secret`.

---

## 10. Phases (each one is a PR, with its tests passing)
1. **Foundation:** env config, the new `client.ts` (ApiError, single-flight refresh, timeout, patch, 204 handling), types (uuid, nullable), the React Query config, ErrorBoundary, removal of the fake loader, the jest setup, and the tests in 8.2 for the client and libs.
2. **Theme:** tokens, fonts, logos, the ThemeProvider with its override, the navigation theme, splash and icons, the contrast and no-hex tests, and removal of the hardcoded colours.
3. **Auth:** all auth screens per section 3.1, logout, the session-expired flow, profile edit and delete, and the auth integration tests.
4. **Catalog:** home, buy, parts and the detail screens, `formatPrice`, expo-image with `contain`, filters and sort, FlatList, and the book/enquire flows through `/leads/capture`.
5. **Sell and Insurance:** real submits and the document picker.
6. **Admin:** bike and part CRUD with the image manager, users with PATCH, and the sell and insurance inboxes with the authenticated document download.
7. **Cleanup and branding:** dead files, dependencies, permissions, app.json and README.
8. **QA:** the Maestro flows on staging, the manual matrix, then a preview build for the owner.

## 11. Definition of done
- `npm run typecheck && npm run lint && npm test` pass, and the coverage thresholds are met.
- Every checkbox in section 7 is ticked, or carries a one-line reason it's not applicable.
- The Maestro flows in 8.4 pass against staging, and screenshots of light and dark mode are attached to the final PR.
- No call goes to any host other than `EXPO_PUBLIC_API_URL`. Check with `grep -rn "https://" app src` (allowed: Google Maps, `mailto:`, `tel:`).
- No secrets, tokens, keystores or QA passwords are in git.
- The app shows prices exactly like the website (`₹ 38,000/-`), and every bike photo shows the whole bike, uncropped.
