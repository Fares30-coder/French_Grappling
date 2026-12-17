#!/bin/bash
# Builds the signed Android App Bundle for the Play Console: pnpm build:android
#
# The upload key never enters the repo: it lives in ~/.tatamap/upload.jks, its password in the
# macOS Keychain (service "tatamap-upload-key"). How to create both: docs/test-ferme-android.md.
set -euo pipefail
cd "$(dirname "$0")/.."

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
KEYSTORE="${TATAMAP_KEYSTORE:-$HOME/.tatamap/upload.jks}"
ALIAS="${TATAMAP_KEY_ALIAS:-upload}"
PASSWORD="${TATAMAP_KEY_PASSWORD:-$(security find-generic-password -s tatamap-upload-key -w 2>/dev/null || true)}"
[ -f "$KEYSTORE" ] || { echo "No upload key at $KEYSTORE" >&2; exit 1; }
[ -n "$PASSWORD" ] || { echo "No password for the upload key in the Keychain" >&2; exit 1; }

for name in ADMOB_ANDROID_APP_ID EXPO_PUBLIC_ADMOB_BANNER_ANDROID EXPO_PUBLIC_REVENUECAT_ANDROID EXPO_PUBLIC_POSTHOG_KEY; do
  [ -n "${!name:-}" ] || grep -qs "^$name=." .env.local || echo "Note: $name is not set: no ads, purchase or statistics in this build."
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
