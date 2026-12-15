import { LEVEL_BELTS, type Level, type TechniqueListItem } from '@tatamap/shared';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { scoreOf } from '../../../web/src/lib/score';
import { colors } from '../theme';
import { Thumbnail } from './Thumbnail';

function Belt({ level }: { level: Level }) {
  const { label, color } = LEVEL_BELTS[level];
  return (
    <View style={styles.row}>
      <View style={[styles.belt, { backgroundColor: color }]}>
        <View style={styles.beltBar} />
      </View>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

/** "Garde fermée ━━● Montée": green towards a position, orange towards a submission. */
function Route({ technique }: { technique: TechniqueListItem }) {
  const { startPosition, endPosition } = technique;
  const backgroundColor = endPosition ? colors.accent : colors.opponent;
  return (
    <View style={styles.row}>
      <Text style={styles.muted}>{startPosition.name}</Text>
      <View style={[styles.routeLine, { backgroundColor }]} />
      <View style={[styles.routeEnd, { backgroundColor }]} />
      <Text style={styles.muted}>{endPosition?.name ?? 'Soumission'}</Text>
    </View>
  );
}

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
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.thumbnail}>
        <Thumbnail pose={technique.preview} />
        <ScoreBadge technique={technique} />
      </View>
      <Text style={styles.name}>{name}</Text>
      <Route technique={technique} />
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
  belt: {
    width: 52,
    height: 12,
    borderRadius: 2,
    overflow: 'hidden',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  beltBar: { width: 16, backgroundColor: '#000' },
  routeLine: { flex: 1, height: 2, minWidth: 24 },
  routeEnd: { width: 10, height: 10, borderRadius: 5, marginLeft: -10 },
});
