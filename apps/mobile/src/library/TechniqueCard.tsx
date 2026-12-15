import { LEVEL_BELTS, type TechniqueListItem } from '@tatamap/shared';
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { scoreOf } from '../../../web/src/lib/score';
import { readTechnique } from '../data/catalog';
import { colors } from '../theme';
import { Belt } from '../ui/Belt';
import { RouteLine } from '../ui/RouteLine';
import { LiveThumbnail, Thumbnail } from './Thumbnail';

function ScoreBadge({ technique }: { technique: TechniqueListItem }) {
  const score = scoreOf(technique);
  if (score.kind === 'none') return null;
  return score.kind === 'submission' ? (
    <View style={[styles.badge, { backgroundColor: colors.opponent }]}>
      <Text style={[styles.badgeText, { color: colors.onOpponent }]}>Soumission</Text>
    </View>
  ) : (
    <View style={[styles.badge, { backgroundColor: colors.accent }]}>
      <Text style={[styles.badgeText, { color: colors.onAccent }]}>+{score.points}</Text>
    </View>
  );
}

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
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.thumbnail}>
        {steps ? <LiveThumbnail steps={steps} /> : <Thumbnail pose={technique.preview} />}
        <ScoreBadge technique={technique} />
      </View>
      <Text style={styles.name}>{name}</Text>
      <RouteLine from={startPosition.name} to={endPosition?.name} />
      <View style={[styles.row, { gap: 16 }]}>
        <Belt level={level} />
        <Text style={styles.muted}>{stepCount} étapes</Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { gap: 8 },
  thumbnail: { borderRadius: 6, overflow: 'hidden', backgroundColor: colors.thumbnail },
  badge: {
    position: 'absolute',
    top: 12,
    left: 12,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 16, fontWeight: '800' },
  name: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  muted: { color: colors.inkMuted, fontSize: 14 },
});
