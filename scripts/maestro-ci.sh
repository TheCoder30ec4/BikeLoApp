#!/usr/bin/env bash
# Runs inside reactivecircus/android-emulator-runner, which executes each `script:` line
# separately, so multi-line commands must live here. Credentials come from the job env.
set -euo pipefail
export PATH="$HOME/.maestro/bin:$PATH"

adb install -r android/app/build/outputs/apk/release/app-release.apk
adb push .maestro/fixtures/rc_fixture.pdf /sdcard/Download/rc_fixture.pdf
adb push .maestro/fixtures/bike_photo.png /sdcard/Pictures/bike_photo.png
adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/bike_photo.png

maestro test .maestro \
  -e QA_USER_EMAIL="$QA_USER_EMAIL" \
  -e QA_USER_PASSWORD="$QA_USER_PASSWORD" \
  -e QA_ADMIN_EMAIL="$QA_ADMIN_EMAIL" \
  -e QA_ADMIN_PASSWORD="$QA_ADMIN_PASSWORD" \
  -e SIGNUP_EMAIL="$SIGNUP_EMAIL" \
  -e E2E_BIKE_INDEX="${E2E_BIKE_INDEX:-0}" \
  --format junit --output maestro-report.xml
