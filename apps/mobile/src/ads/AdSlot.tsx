import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useNoAds } from '../purchases/purchases';
import { colors } from '../theme';
import { SponsorCard } from '../ui/SponsorCard';
import { admob, startAds } from './ads';
import { bannerUnitId } from './unit-id';

// Written in full: Metro replaces these names by their values at build time.
const RELEASE_ID = Platform.select({
  ios: process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS,
  android: process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID,
});
const unitId = admob && bannerUnitId(__DEV__, admob.TestIds.BANNER, RELEASE_ID);

/**
 * The app's only ad, in the flow of the technique page like the site's: an AdMob banner, or
 * "become a sponsor" when there is none (refused, offline, nothing to show). The frame has the
 * banner's size from the start: the text around never moves under a finger.
 * Nothing at all for someone who bought "no ads", and no consent form before knowing it.
 */
export function AdSlot() {
  const { status } = useNoAds();
  const [state, setState] = useState<'waiting' | 'ready' | 'none'>(unitId ? 'waiting' : 'none');
  useEffect(() => {
    if (!unitId || status !== 'free') return;
    let mounted = true;
    void startAds().then((ok) => mounted && setState(ok ? 'ready' : 'none'));
    return () => {
      mounted = false;
    };
  }, [status]);

  if (status === 'owned' || (status === 'unknown' && state === 'none')) return null;
  if (state === 'none' || !admob || !unitId) return <SponsorCard />;
  const { BannerAd, BannerAdSize } = admob;
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.label}>Publicité</Text>
      <View style={styles.frame}>
        {state === 'ready' && (
          <BannerAd
            unitId={unitId}
            size={BannerAdSize.MEDIUM_RECTANGLE}
            onAdFailedToLoad={() => setState('none')}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.inkFaint, fontSize: 12 },
  // 300 x 250, the size of MEDIUM_RECTANGLE.
  frame: { minHeight: 250, alignItems: 'center', justifyContent: 'center' },
});
