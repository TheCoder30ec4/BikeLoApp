# Maestro E2E flows

Flows run against **staging**. Test IDs come from `docs/contracts/app-contract.md` section 10.

| File | What it checks |
|---|---|
| `guest_browse.yaml` | Buy list loads, price shows `₹ … /-`, bike detail image is visible, back works. |
| `signup_verify.yaml` | Signup with a throwaway address reaches the OTP screen with the resend cooldown text. |
| `login_book.yaml` | QA user logs in, books a bike, the lead sheet opens and submits with a toast. |
| `dark_mode.yaml` | Switches to Dark in Profile and takes screenshots of home, buy, detail and login. |

Credentials are passed as env vars (`QA_USER_EMAIL`, `QA_USER_PASSWORD`, `SIGNUP_EMAIL`). Never put them in these files.

## Run in CI

1. Add repository secrets: `STAGING_API_URL`, `QA_USER_EMAIL`, `QA_USER_PASSWORD`.
2. GitHub → Actions → **e2e** → **Run workflow**.
3. Download the `maestro-e2e` artifact for the JUnit report and screenshots.

Workflow: `.github/workflows/e2e.yml` (manual trigger only).

## Run locally on a Pixel 8a

1. On the phone: enable Developer options, then USB debugging. Plug it in and accept the prompt.
2. Install `adb` (Android platform-tools) and Maestro (`curl -Ls "https://get.maestro.mobile.dev" | bash`).
3. Build the app against staging, either:
   - `EXPO_PUBLIC_API_URL=<staging-url> npx expo run:android --variant release`, or
   - an EAS preview APK (`preview` profile, staging API), then `adb install -r <file>.apk`.
4. Check the device: `adb devices` should list the Pixel 8a.
5. Run the flows:
   ```bash
   maestro test .maestro -e QA_USER_EMAIL=... -e QA_USER_PASSWORD=... -e SIGNUP_EMAIL=<throwaway address>
   ```
   `SIGNUP_EMAIL` must be set for `signup_verify.yaml`, which runs as part of the directory.

Screenshots are written to `~/.maestro/tests/`.
