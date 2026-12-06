# Maestro E2E flows

Flows run against **staging**. Test IDs come from `docs/contracts/app-contract.md` sections 10 and 13.6.

| File | What it checks |
|---|---|
| `guest_browse.yaml` | Buy list loads, price shows `₹ … /-`, bike detail image is visible, back works. |
| `signup_verify.yaml` | Signup with a throwaway address reaches the OTP screen with the resend cooldown text. |
| `login_book.yaml` | QA user logs in, books a bike, the lead sheet opens and submits with a toast. |
| `dark_mode.yaml` | Switches to Dark in Profile and takes screenshots of home, buy, detail and login. |
| `sell_submit.yaml` | QA user logs in, fills the Sell form and submits; `sell-success` is shown. |
| `insurance_submit.yaml` | QA user logs in, fills the Insurance form for an existing bike, attaches `rc_fixture.pdf` from Downloads and submits. |
| `admin_edit_bike.yaml` | Admin logs in, opens the first bike in the admin list, changes the price, adds a photo, deletes it, restores the original price. Changes staging data, so run it only against QA data. |

Credentials are passed as env vars (`QA_USER_EMAIL`, `QA_USER_PASSWORD`, `QA_ADMIN_EMAIL`, `QA_ADMIN_PASSWORD`, `SIGNUP_EMAIL`). Never put them in these files.

Fixtures live in `.maestro/fixtures/`: `rc_fixture.pdf` (insurance document) and `bike_photo.png` (added to a bike in `admin_edit_bike`).

## Run in CI

1. Add repository secrets (5 in total): `STAGING_API_URL`, `QA_USER_EMAIL`, `QA_USER_PASSWORD`, `QA_ADMIN_EMAIL`, `QA_ADMIN_PASSWORD`.
2. The workflow runs on every PR to `main`, or manually: GitHub → Actions → **e2e** → **Run workflow**.
3. Download the `maestro-e2e` artifact for the JUnit report and screenshots.

Workflow: `.github/workflows/e2e.yml`. Jobs:
- `api-smoke` (about 30 s): `node scripts/e2e-api.mjs smoke` logs in as both QA accounts and checks `/healthz`, `/bikes/` and `/users/me` (uuid ids, relative image urls, admin role).
- `maestro`: builds the APK against staging and uploads it (`app-staging-apk`), snapshots every bike's price and photos, runs every flow on an emulator, restores any bike the flows changed (`e2e-api.mjs restore`, runs even if a flow fails), then deletes the throwaway signup user (`qa+<run id>@example.com`) with `node scripts/e2e-api.mjs cleanup`.

Data left behind: the API has no delete endpoint for sell listings or insurance requests, so each run leaves one sell listing ("Maestro QA Bike") and one insurance request (MH12AB1234) under the QA user. `admin_edit_bike` restores the price it changes, and adds then deletes one photo.

## Run locally on a Pixel 8a

1. On the phone: enable Developer options, then USB debugging. Plug it in and accept the prompt.
2. Install `adb` (Android platform-tools) and Maestro (`curl -Ls "https://get.maestro.mobile.dev" | bash`).
3. Build the app against staging, either:
   - `EXPO_PUBLIC_API_URL=<staging-url> npx expo run:android --variant release`, or
   - an EAS preview APK (`preview` profile, staging API), then `adb install -r <file>.apk`.
4. Check the device: `adb devices` should list the Pixel 8a.
5. Run the flows:
   Push the fixtures first (Pixel 8a, USB debugging on):
   ```bash
   adb push .maestro/fixtures/rc_fixture.pdf /sdcard/Download/rc_fixture.pdf
   adb push .maestro/fixtures/bike_photo.png /sdcard/Pictures/bike_photo.png
   adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/bike_photo.png
   ```
   Then run the flows:
   ```bash
   maestro test .maestro -e QA_USER_EMAIL=... -e QA_USER_PASSWORD=... -e QA_ADMIN_EMAIL=... -e QA_ADMIN_PASSWORD=... -e SIGNUP_EMAIL=<throwaway address>
   ```
   `SIGNUP_EMAIL` must be set for `signup_verify.yaml`, which runs as part of the directory. The admin flow needs the admin pair; the insurance flow's file picker needs `rc_fixture.pdf` in Downloads.

Screenshots are written to `~/.maestro/tests/`.
