#!/bin/bash
# Builds the signed Android App Bundle for the Play Console: pnpm build:android
#
# The upload key never enters the repo: it lives in ~/.tatamap/upload.jks, its password in the
# macOS Keychain (service "tatamap-upload-key"). How to create both: docs/test-ferme-android.md.
set -euo pipefail
cd "$(dirname "$0")/.."

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
# A build setting: from the environment, else from .env.local (where Expo reads it too).
setting() {
  local value="${!1:-}"
  [ -n "$value" ] || value="$(grep -s "^$1=" .env.local | tail -1 | cut -d= -f2- | tr -d '"' || true)"
  printf '%s' "$value"
}

# AdMob needs both IDs, and each in its own field. With the banner alone, the app would run on
# Google's sample app ID; with the app ID alone, it would show no ad.
APP_ID="$(setting ADMOB_ANDROID_APP_ID)"
BANNER="$(setting EXPO_PUBLIC_ADMOB_BANNER_ANDROID)"
if [ -z "$APP_ID$BANNER" ]; then
  echo "Note: no AdMob IDs: no ads in this build."
elif [ -z "$APP_ID" ] || [ -z "$BANNER" ]; then
  echo "ADMOB_ANDROID_APP_ID and EXPO_PUBLIC_ADMOB_BANNER_ANDROID go together: set both or neither" >&2
  exit 1
elif [[ "$APP_ID" != ca-app-pub-*~* || "$BANNER" != ca-app-pub-*/* ]]; then
  echo "AdMob IDs look swapped: the app ID has a ~, the banner ID a /" >&2
  exit 1
elif [[ "$APP_ID$BANNER" == *3940256099942544* ]]; then
  echo "These are Google's sample AdMob IDs: a release needs the real ones" >&2
  exit 1
fi

KEYSTORE="${TATAMAP_KEYSTORE:-$HOME/.tatamap/upload.jks}"
ALIAS="${TATAMAP_KEY_ALIAS:-upload}"
PASSWORD="${TATAMAP_KEY_PASSWORD:-$(security find-generic-password -s tatamap-upload-key -w 2>/dev/null || true)}"
[ -f "$KEYSTORE" ] || { echo "No upload key at $KEYSTORE" >&2; exit 1; }
[ -n "$PASSWORD" ] || { echo "No password for the upload key in the Keychain" >&2; exit 1; }

for name in EXPO_PUBLIC_REVENUECAT_ANDROID EXPO_PUBLIC_POSTHOG_KEY; do
  [ -n "$(setting "$name")" ] || echo "Note: $name is not set: no purchase or statistics in this build."
done

# --resume: after a stop (disk full), keep what is already compiled. Only if nothing changed since.
if [ "${1:-}" != "--resume" ]; then
  pnpm build:viewer
  CI=1 npx expo prebuild -p android --no-install
else
  echo "Resuming: changes to app.json, the IDs or the 3D page since the last full build are ignored."
fi

# Through the environment, not the command line, where any process could read the password.
# 32-bit ARM too: it is still found on entry-level phones.
ABIS="${TATAMAP_ABIS:-arm64-v8a,armeabi-v7a}"
export KEYSTORE ALIAS PASSWORD
gradle() {
  # perl, because bash cannot export names with dots, and `env NAME=value` shows up in `ps`.
  caffeinate -i perl -e '
    my $p = "ORG_GRADLE_PROJECT_android.injected.signing.";
    @ENV{"${p}store.file", "${p}key.alias"} = @ENV{"KEYSTORE", "ALIAS"};
    @ENV{"${p}store.password", "${p}key.password"} = (delete $ENV{PASSWORD}) x 2;
    exec @ARGV or die "exec: $!";
  ' ./gradlew "$1" --no-daemon --max-workers=1 --console=plain \
    "-PreactNativeArchitectures=$ABIS"
}
# One process per heavy stage: C++ and R8 together swap several GB on an 8 GB Mac.
cd android
for abi in ${ABIS//,/ }; do gradle ":app:buildCMakeRelWithDebInfo[$abi]"; done
gradle :app:minifyReleaseWithR8
gradle :app:bundleRelease

AAB=app/build/outputs/bundle/release/app-release.aab
# Not keytool -printcert: it crashes when the Mac is in French.
SIGNER="$(LC_ALL=C "$JAVA_HOME/bin/jarsigner" -J-Duser.language=en -verify -verbose:summary -certs "$AAB")"
[[ "$SIGNER" == *"jar verified"* && "$SIGNER" == *"CN="* ]] || { echo "Not signed" >&2; exit 1; }
# Never upload a bundle signed with the public debug key.
[[ "$SIGNER" != *"CN=Android Debug"* ]] || { echo "Signed with the debug key" >&2; exit 1; }
echo "Signed by:$(grep -m1 'CN=' <<< "$SIGNER")"
echo "Ready: apps/mobile/android/$AAB"
