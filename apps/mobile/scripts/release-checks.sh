# Shared by build-android.sh and build-ios.sh (sourced, run from apps/mobile).

# A build setting: from the environment, else from .env.local (where Expo reads it too).
setting() {
  local value="${!1:-}"
  [ -n "$value" ] || value="$(grep -s "^$1=" .env.local | tail -1 | cut -d= -f2- | tr -d '"' || true)"
  printf '%s' "$value"
}

# check_admob ANDROID|IOS: sets APP_ID and BANNER, or exits.
# AdMob needs both IDs, and each in its own field. With the banner alone, the app would run on
# Google's sample app ID; with the app ID alone, it would show no ad.
check_admob() {
  local app_var="ADMOB_$1_APP_ID" banner_var="EXPO_PUBLIC_ADMOB_BANNER_$1"
  APP_ID="$(setting "$app_var")"
  BANNER="$(setting "$banner_var")"
  if [ -z "$APP_ID$BANNER" ]; then
    echo "Note: no AdMob IDs: no ads in this build."
  elif [ -z "$APP_ID" ] || [ -z "$BANNER" ]; then
    echo "$app_var and $banner_var go together: set both or neither" >&2
    exit 1
  elif [[ "$APP_ID" != ca-app-pub-*~* || "$BANNER" != ca-app-pub-*/* ]]; then
    echo "AdMob IDs look swapped: the app ID has a ~, the banner ID a /" >&2
    exit 1
  elif [[ "$APP_ID$BANNER" == *3940256099942544* ]]; then
    echo "These are Google's sample AdMob IDs: a release needs the real ones" >&2
    exit 1
  fi
}
