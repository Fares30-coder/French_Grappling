import { isRunningInExpoGo } from 'expo';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { createNoAds, type Sdk, storeKey } from './no-ads';

// Written in full: Metro replaces these names by their values at build time.
const key = storeKey(
  __DEV__,
  // Not even present in a release's code.
  __DEV__ ? process.env.EXPO_PUBLIC_REVENUECAT_TEST : undefined,
  Platform.select({
    ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS,
    android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID,
  }),
);

/** RevenueCat, or null without a key and in Expo Go, which does not contain its native code. */
function configure(): Sdk | null {
  if (!key || isRunningInExpoGo()) return null;
  const { default: Purchases } =
    require('react-native-purchases') as typeof import('react-native-purchases');
  // No account in the app: RevenueCat gives each install an anonymous ID.
  Purchases.configure({ apiKey: key });
  return Purchases;
}

export const noAds = createNoAds(configure());
export const useNoAds = () => useSyncExternalStore(noAds.subscribe, noAds.get);
