import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Message } from '../purchases/no-ads';
import { noAds, useNoAds } from '../purchases/purchases';
import { colors } from '../theme';
import { Button } from '../ui/Button';

const run = async (action: () => Promise<Message>) => {
  const message = await action();
  if (message) Alert.alert(message.title, message.text);
};

/** At the bottom of the home screen: the one-time purchase that removes the ads, never a pop-up. */
export function RemoveAds() {
  const { status, price, busy, available } = useNoAds();
  if (!available || status === 'unknown') return null;
  if (status === 'owned') return <Text style={styles.owned}>Version sans pub. Merci !</Text>;
  return (
    <View style={[styles.root, busy && { opacity: 0.5 }]} pointerEvents={busy ? 'none' : 'auto'}>
      <Button
        label={price ? `Sans pub, ${price}` : 'Sans pub'}
        onPress={() => void run(noAds.buy)}
      />
      <Text style={styles.text}>Un seul achat, pas d'abonnement.</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void run(noAds.restore)}
        style={({ pressed }) => [styles.restore, pressed && { opacity: 0.6 }]}
      >
        <Text style={styles.restoreText}>Restaurer mes achats</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingTop: 16, paddingBottom: 8 },
  text: { color: colors.inkMuted, fontSize: 14, marginTop: 8 },
  restore: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  restoreText: { color: colors.inkMuted, fontSize: 14, textDecorationLine: 'underline' },
  owned: { color: colors.inkMuted, fontSize: 14, paddingVertical: 16 },
});
