import type { TechniqueListItem } from '@tatamap/shared';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { keepQuotes } from '../../../web/src/lib/typography';
import { readTechnique, useCatalog } from '../data/catalog';
import { LiveThumbnail, Thumbnail } from '../library/Thumbnail';
import { colors, display } from '../theme';
import { Belt } from '../ui/Belt';

/** The block that changes every day: one technique, and where it leads. */
export function TechniqueOfDay({
  technique,
  playing,
  onOpen,
}: {
  technique: TechniqueListItem;
  playing: boolean;
  onOpen: (slug: string, name: string) => void;
}) {
  const { slug, name, level, stepCount, endPosition, preview } = technique;
  // Read again as techniques get saved: this one may not be yet, at the first launch.
  const { savedCount } = useCatalog();
  // biome-ignore lint/correctness/useExhaustiveDependencies: `savedCount` is the retry trigger
  const steps = useMemo(
    () => (playing ? readTechnique(slug)?.steps : undefined),
    [playing, slug, savedCount],
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`La technique du jour : ${name}`}
      onPress={() => onOpen(slug, name)}
      style={({ pressed }) => [styles.mat, pressed && { opacity: 0.85 }]}
    >
      <View style={{ gap: 10 }}>
        <Text style={styles.label}>La technique du jour</Text>
        <Text style={styles.name}>{keepQuotes(name)}</Text>
      </View>
      {steps ? <LiveThumbnail steps={steps} /> : <Thumbnail pose={preview} />}
      <View style={styles.facts}>
        <Belt level={level} large color={colors.fieldInk} />
        <Text style={styles.fact}>{stepCount} étapes</Text>
        <Text style={styles.fact}>{endPosition?.name ?? 'Soumission'}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mat: { backgroundColor: colors.field, paddingHorizontal: 16, paddingVertical: 32, gap: 20 },
  label: { color: colors.fieldInk, fontSize: 18, fontWeight: '700' },
  name: { color: colors.fieldInk, ...display(56) },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 24, rowGap: 8 },
  fact: { color: colors.fieldInk, fontSize: 16, fontWeight: '700' },
});
