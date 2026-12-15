import { LEVEL_BELTS, type TechniqueListItem } from '@tatamap/shared';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { scoreOf } from '../../../web/src/lib/score';
import { keepQuotes } from '../../../web/src/lib/typography';
import { colors, display } from '../theme';
import { Belt } from '../ui/Belt';
import { ScoreChip } from '../ui/Score';
import { Preview } from './Preview';

export const TechniqueCard = memo(function TechniqueCard({
  technique,
  onOpen,
}: {
  technique: TechniqueListItem;
  onOpen: (technique: TechniqueListItem) => void;
}) {
  const { name, level, stepCount, startPosition, endPosition } = technique;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, de ${startPosition.name} vers ${endPosition?.name ?? 'soumission'}, ${LEVEL_BELTS[level].label}, ${stepCount} étapes`}
      onPress={() => onOpen(technique)}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
    >
      <View>
        <Preview technique={technique} />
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
