# 2rueprice.com app

Mobile app (iOS and Android) for 2rueprice.com: buy and sell used bikes and spare parts, and request bike insurance.

## Stack

- Expo SDK 54, React Native 0.81, React 19, Expo Router
- TanStack Query for server state, AsyncStorage and SecureStore for local state
- Jest with jest-expo, React Native Testing Library and MSW for tests
- Maestro for end-to-end flows

## Setup

1. Install the Node version in `.nvmrc`.
2. `npm ci`
3. `cp .env.example .env` and set `EXPO_PUBLIC_API_URL`. It defaults to `https://api.2rueprice.com`.

`EXPO_PUBLIC_*` values are bundled into the app and are public. Never put secrets there.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Start the Expo dev server |
| `npm run android` | Build and run on Android (`expo run:android`) |
| `npm run ios` | Build and run on iOS (`expo run:ios`) |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run lint` | Lint with `expo lint` |
| `npm test` | Run the Jest suite |
| `npm test -- --coverage` | Run Jest with a coverage report |
| `npm run e2e` | Run the Maestro flows in `.maestro/` |

## Tests

- Unit and component tests use jest-expo, React Native Testing Library and MSW for API mocking.
- Test files live in `__tests__/`, `test/` and next to the source as `*.test.ts(x)`.
- Shared setup is in `jest.setup.ts`, config in `jest.config.js`.

## End-to-end

- Flows and fixtures: see `.maestro/README.md`.
- CI: `.github/workflows/e2e.yml`, manual trigger only. It needs five repository secrets: `STAGING_API_URL`, `QA_USER_EMAIL`, `QA_USER_PASSWORD`, `QA_ADMIN_EMAIL`, `QA_ADMIN_PASSWORD`.

## Builds

EAS profiles are in `eas.json`. Each profile sets its own `EXPO_PUBLIC_API_URL`:

| Profile | API URL | Output |
|---|---|---|
| `development` | `https://staging-api.2rueprice.com` | Internal dev client |
| `preview` | `https://staging-api.2rueprice.com` | Internal APK |
| `production` | `https://api.2rueprice.com` | Android app bundle, iOS Release |


Sideload APKs: Actions → **build-apk** → Run workflow (production or staging). Play Store releases: see [docs/RELEASE.md](docs/RELEASE.md).
