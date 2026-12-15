import { ABOUT_LEAD, ABOUT_SECTIONS } from '@tatamap/shared';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { writeToUs } from '../links';
import { colors } from '../theme';
import { Button } from '../ui/Button';

export function AboutScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 32 }]}>
      <Text style={styles.lead}>{ABOUT_LEAD}</Text>
      {ABOUT_SECTIONS.map(({ title, paragraphs }) => (
        <View key={title} style={styles.section}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {paragraphs.map((p) => (
            <Text key={p} style={styles.text}>
              {p}
            </Text>
          ))}
        </View>
      ))}
      <Button label="Nous contacter" primary onPress={() => writeToUs()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 28 },
  lead: { color: colors.ink, fontSize: 18, lineHeight: 26 },
  section: { gap: 8 },
  title: { color: colors.ink, fontSize: 22, fontWeight: '800' },
  text: { color: colors.inkMuted, fontSize: 16, lineHeight: 25 },
});
