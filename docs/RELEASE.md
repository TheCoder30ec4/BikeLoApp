# Releasing 2rueprice.com to Google Play

Package: `com.bikeLo.app` (permanent: it cannot change after the first upload). EAS project: `varun30ec4/BikeloApp`.

## Builds at a glance

| What | How | Points at |
|---|---|---|
| Sideload APK | Actions → **build-apk** → Run workflow (`production` or `staging`) | chosen API |
| Store AAB | `npx eas-cli build -p android --profile production` | `https://api.2rueprice.com` |
| Upload to Play | `npx eas-cli submit -p android --profile production` (after the first manual upload) | internal track, draft |

`versionCode` is managed by EAS (`appVersionSource: remote`, `autoIncrement: true`). Bump `expo.version` in `app.json` for each user-visible release (1.0.0 → 1.0.1).

## One-time setup

### 1. Play developer account
1. Go to <https://play.google.com/console/signup>, sign in with the Google account that will own the app.
2. Choose **Organization** (needs a D-U-N-S number; no testing gate) or **Personal**.
3. Pay the US$25 one-time fee, complete identity verification (ID, address, phone) and verify the contact email. Verification can take a few days.
4. **Personal accounts created after 13 Nov 2023:** before production you must run a **closed test with at least 12 testers opted in for 14 consecutive days**, then apply for production access from the Dashboard. Plan this first.

### 2. Expo / EAS
1. On this machine: `npx eas-cli login` (Expo account `varun30ec4`).
2. For CI: expo.dev → Account settings → Access tokens → create one, then `gh secret set EXPO_TOKEN -R TheCoder30ec4/BikeLoApp`.

### 3. Web pages Play requires
- **Privacy policy URL** (the app collects name, email, phone, bike details and insurance documents).
- **Account deletion URL**: a page explaining how to delete the account and data (in the app: Profile → Delete account; also an email route via `sales@2rueprice.com`).

## First release

### 4. Build the AAB
```
npx eas-cli build -p android --profile production
```
First time only, EAS asks to generate an Android keystore: answer **yes**. EAS stores this **upload key**; Google holds the app signing key (Play App Signing). Download the `.aab` from the build page when it finishes.

### 5. Create the app in Play Console
1. Play Console → **Create app**. App name `2rueprice.com`, default language English (India), type **App**, **Free**, accept the declarations.
2. **Dashboard → Set up your app**, complete every task:
   - **App access:** "All or some functionality is restricted" → add a production demo user (email + password) so reviewers can log in.
   - **Ads:** "No, my app does not contain ads" (the in-app "ad" bikes are your own listings, not an ad SDK).
   - **Content rating:** fill the IARC questionnaire (marketplace / no violence etc.).
   - **Target audience:** 18 and over.
   - **News app:** No. **Government app:** No.
   - **Financial features:** declare it if asked (the app collects bike insurance requests; it does not sell insurance or process payments).
   - **Data safety:** collected = Name, Email, Phone, Photos (bike photos), Files and docs (RC card / invoice), App interactions (bookings). Purpose: app functionality and account management. Encrypted in transit: yes. Users can request deletion: yes (link the deletion URL). Not shared with third parties.
   - **Privacy policy:** paste the URL.
   - **Account deletion:** paste the URL.
3. **Main store listing:**
   - Short description (≤ 80 chars), full description (≤ 4000).
   - App icon 512×512 PNG (`assets/images/icon.png` source, export at 512).
   - Feature graphic 1024×500 PNG.
   - At least 2 phone screenshots (Home, Buy, bike detail, Sell, Insurance work well).
   - Category: **Auto & Vehicles**. Contact email and website `https://2rueprice.com`.

### 6. Internal test (first upload is manual)
1. **Testing → Internal testing → Create new release**, upload the `.aab`, release name e.g. `1.0.0 (1)`, notes, **Save → Review release → Start rollout**.
2. **Testers** tab: create an email list, add yourself, copy the opt-in link, install from Play on your phone and check login, booking, sell and insurance against production.

### 7. Closed test (personal accounts: 12 testers × 14 days)
1. **Testing → Closed testing → Create track** (or use Alpha), **Promote release** from internal, add a tester list with at least 12 Google accounts, send them the opt-in link. They must stay opted in for 14 days.
2. Fix anything they report; each new build goes up with `eas submit` (step 9).

### 8. Production
1. Personal accounts: Dashboard → **Apply for production** after the 14 days and answer the questions.
2. **Production → Countries/regions**: add India (and any others).
3. **Production → Create new release** → add the tested build from the library (or promote from closed testing) → **Review release → Start rollout to Production**. Use a staged rollout (e.g. 20%) if you like.
4. Google reviews it (hours to a few days). The listing goes live when approved.

## Every later release

### 9. Automated uploads
One-time: Google Cloud Console → enable **Google Play Android Developer API** → create a **service account** → Keys → add **JSON** key. Play Console → **Users and permissions** → invite the service account email with *Release to testing tracks*, *Release to production* and *Manage store presence* for this app. Then either:
- `npx eas-cli credentials` → Android → production → upload the JSON as the **Google Service Account Key**, or
- `gh secret set GOOGLE_PLAY_SERVICE_ACCOUNT_JSON -R TheCoder30ec4/BikeLoApp < key.json` for CI.

Release loop:
1. Merge to `main` (CI and e2e green).
2. Bump `expo.version` in `app.json` if users should see a new version.
3. `npx eas-cli build -p android --profile production --auto-submit` → lands on the **internal** track as a draft.
4. Test it, then promote internal → closed → production in Play Console (or via the API).
