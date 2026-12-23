#!/bin/bash
# Archives the iOS app for App Store Connect: pnpm build:ios
#
# Signing is automatic (Xcode must be signed in to the Apple account of team TATAMAP_APPLE_TEAM).
# Upload: Xcode > Window > Organizer > the archive > Distribute App > App Store Connect.
# Each upload needs a new ios.buildNumber in app.json.
set -euo pipefail
cd "$(dirname "$0")/.."

source scripts/release-checks.sh
check_admob IOS

for name in EXPO_PUBLIC_REVENUECAT_IOS EXPO_PUBLIC_POSTHOG_KEY; do
  [ -n "$(setting "$name")" ] || echo "Note: $name is not set: no purchase or statistics in this build."
done

TEAM="${TATAMAP_APPLE_TEAM:-7W7VNTCJ59}"
ARCHIVE="$PWD/ios/build/Tatamap.xcarchive"

pnpm build:viewer
CI=1 npx expo prebuild -p ios
rm -rf "$ARCHIVE"
(cd ios && caffeinate -i xcodebuild -workspace Tatamap.xcworkspace -scheme Tatamap \
  -configuration Release -destination 'generic/platform=iOS' -archivePath "$ARCHIVE" \
  -allowProvisioningUpdates DEVELOPMENT_TEAM="$TEAM" CODE_SIGN_STYLE=Automatic \
  COMPILER_INDEX_STORE_ENABLE=NO archive)

# Check what was archived, not what was configured.
APP="$ARCHIVE/Products/Applications/Tatamap.app"
plist() { /usr/libexec/PlistBuddy -c "Print :$1" "$APP/Info.plist"; }
if [ -n "$APP_ID" ]; then
  [ "$(plist GADApplicationIdentifier)" = "$APP_ID" ] || { echo "Wrong AdMob app ID in the archive" >&2; exit 1; }
  grep -qaF "$BANNER" "$APP/main.jsbundle" || { echo "Banner ID missing from the JS bundle" >&2; exit 1; }
fi
echo "Version $(plist CFBundleShortVersionString) ($(plist CFBundleVersion)), team $TEAM"
echo "Ready: $ARCHIVE"
echo "Upload: open it (open \"$ARCHIVE\") then Distribute App > App Store Connect."
