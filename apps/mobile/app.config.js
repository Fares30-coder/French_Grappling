// On top of app.json: what the AdMob library needs at build time (see src/ads).
// The real app IDs come from the build's environment; by default, Google's sample apps, which only
// ever show test ads. An app without any ID crashes at launch.
const SAMPLE_IOS = 'ca-app-pub-3940256099942544~1458002511';
const SAMPLE_ANDROID = 'ca-app-pub-3940256099942544~3347511713';

// Ad buyers allowed to count an install without the advertising ID. List given by Google:
// https://developers.google.com/admob/ios/3p-skadnetworks (to refresh before each release).
const SK_AD_NETWORKS =
  'cstr6suwn9 4fzdc2evr5 2fnua5tdw4 ydx93a7ass p78axxw29g v72qych5uu ludvb6z3bs cp8zw746q7 3sh42y64q3 c6k4g5qg8m s39g8k73mm wg4vff78zm 3qy4746246 f38h382jlk hs6bdukanm mlmmfzh3r3 v4nxqhlyqp wzmmz9fp6w su67r6k2v3 yclnxrl5pm t38b2kh725 7ug5zh24hu gta9lk7p23 vutu7akeur y5ghdn5j9k v9wttpbfk9 n38lu8286q 47vhws6wlr kbd757ywx3 9t245vhmpl a2p9lx4jpn 22mmun2rn5 44jx6755aq k674qkevps 4468km3ulz 2u9pt9hc89 8s468mfl3y klf5c3l5u5 ppxm28t8ap kbmxgpxpgc uw77j35x4d 578prtvx9j 4dzt52r2t5 tl55sbb4fm c3frkrj4fj e5fvkxwrpn 8c4e2ghe7u 3rd42ekr43 97r2b46745 3qcr597p9d'.split(
    ' ',
  );

module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    [
      'react-native-google-mobile-ads',
      {
        iosAppId: process.env.ADMOB_IOS_APP_ID || SAMPLE_IOS,
        androidAppId: process.env.ADMOB_ANDROID_APP_ID || SAMPLE_ANDROID,
        // Nothing is sent to Google before the consent form (src/ads/ads.ts).
        delayAppMeasurementInit: true,
        userTrackingUsageDescription:
          "Ton accord permet d'afficher des annonces plus proches de tes centres d'intérêt. Tatamap fonctionne pareil si tu refuses.",
        skAdNetworkItems: SK_AD_NETWORKS.map((id) => `${id}.skadnetwork`),
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          extraProguardRules: [
            '-keep class com.google.android.gms.internal.consent_sdk.** { *; }',
            // WorkManager (brought by AdMob) creates its Room database by reflection. Room 2.2.5 keeps
            // the class but not its constructor: without this, the release app crashes at launch.
            '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
          ].join('\n'),
        },
      },
    ],
  ],
});
