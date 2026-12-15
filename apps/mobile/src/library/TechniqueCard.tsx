import { LEVEL_BELTS, type TechniqueListItem } from '@tatamap/shared';
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { scoreOf } from '../../../web/src/lib/score';
import { keepQuotes } from '../../../web/src/lib/typography';
import { readTechnique } from '../data/catalog';
import { colors, display } from '../theme';
import { Belt } from '../ui/Belt';
import { ScoreChip } from '../ui/Score';
import { LiveThumbnail, Thumbnail } from './Thumbnail';

export const TechniqueCard = memo(function TechniqueCard({
  technique,
  playing,
  onOpen,
}: {
  technique: TechniqueListItem;
  /** Animates the thumbnail, once the technique's steps are saved on the phone. */
  playing: boolean;
  onOpen: (technique: TechniqueListItem) => void;
}) {
  const { name, level, stepCount, startPosition, endPosition } = technique;
  const steps = useMemo(
    () => (playing ? readTechnique(technique.slug)?.steps : undefined),
    [playing, technique.slug],
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, de ${startPosition.name} vers ${endPosition?.name ?? 'soumission'}, ${LEVEL_BELTS[level].label}, ${stepCount} étapes`}
      onPress={() => onOpen(technique)}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
    >
      <View>
        {steps ? <LiveThumbnail steps={steps} /> : <Thumbnail pose={technique.preview} />}
        <ScoreChip score={scoreOf(technique)} />
      </View>
      <View style={styles.text}>
        <Text style={styles.name}>{keepQuotes(name)}</Text>
        <View style={styles.facts}>
          <Belt level={level} color={colors.fieldInk} />
          <Text style={styles.steps}>{stepCount} étapes</Text>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { overflow: 'hidden', borderRadius: 6, backgroundColor: colors.field },
  text: { gap: 16, padding: 16, paddingTop: 4 },
  name: { color: colors.fieldInk, ...display(31) },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 16,
    rowGap: 4,
  },
  steps: { color: colors.fieldInk, fontSize: 14, fontWeight: '500' },
});
