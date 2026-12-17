import { isRunningInExpoGo } from 'expo';
import { Alert, Platform } from 'react-native';
import { bannerUnitId } from './unit-id';

type AdsModule = typeof import('react-native-google-mobile-ads');

/** AdMob, or null in Expo Go, which does not contain its native code (importing it would crash). */
export const admob: AdsModule | null = isRunningInExpoGo()
  ? null
  : (require('react-native-google-mobile-ads') as AdsModule);

// Written in full: Metro replaces these names by their values at build time.
const RELEASE_ID = Platform.select({
  ios: process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS,
  android: process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID,
});
/** This build's banner, or null when it can't show any ad. */
export const unitId = admob && bannerUnitId(__DEV__, admob.TestIds.BANNER, RELEASE_ID);

async function start(ads: AdsModule): Promise<boolean> {
  const { AdsConsent, AdsConsentDebugGeography, MaxAdContentRating } = ads;
  try {
    // Google's consent form (GDPR), then Apple's tracking question when AdMob is set up for it.
    // Shown only when an answer is missing.
    await AdsConsent.gatherConsent(
      __DEV__ ? { debugGeography: AdsConsentDebugGeography.EEA } : undefined,
    );
  } catch {
    // No network, for instance: the answer of a previous launch still counts.
  }
  const { canRequestAds } = await AdsConsent.getConsentInfo();
  if (!canRequestAds) return false;
  await ads.default().setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.PG });
  await ads.default().initialize();
  return true;
}

let started: Promise<boolean> | null = null;

/**
 * Asks for consent if needed, then starts AdMob: once per launch, the first time an ad could show.
 * False when ads may not be requested; the next call tries again.
 */
export function startAds(): Promise<boolean> {
  if (!admob) return Promise.resolve(false);
  started ??= start(admob)
    .catch(() => false)
    .then((ok) => {
      if (!ok) started = null;
      return ok;
    });
  return started;
}

/** Lets the user change their answer to the consent form, which must stay possible at any time. */
export async function changeAdChoices(): Promise<void> {
  if (!admob) return;
  const { AdsConsent, AdsConsentDebugGeography, AdsConsentPrivacyOptionsRequirementStatus } = admob;
  try {
    const info = await AdsConsent.requestInfoUpdate(
      __DEV__ ? { debugGeography: AdsConsentDebugGeography.EEA } : undefined,
    );
    if (
      info.privacyOptionsRequirementStatus !== AdsConsentPrivacyOptionsRequirementStatus.REQUIRED
    ) {
      Alert.alert('Choix publicitaires', "Il n'y a aucun choix à faire là où tu te trouves.");
      return;
    }
    await AdsConsent.showPrivacyOptionsForm();
  } catch {
    Alert.alert('Choix publicitaires', 'Vérifie ta connexion, puis réessaie.');
  }
}
