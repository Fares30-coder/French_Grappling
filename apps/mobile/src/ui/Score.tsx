import { StyleSheet, Text, View } from 'react-native';
import type { Score } from '../../../web/src/lib/score';
import { colors, display } from '../theme';

/** Corner badge of a library card: "+2" like a scoreboard, or "Soumission". */
export function ScoreChip({ score }: { score: Score }) {
  if (score.kind === 'none') return null;
  return (
    <View style={styles.chip}>
      <Text style={score.kind === 'points' ? styles.chipPoints : styles.submission}>
        {score.kind === 'points' ? `+${score.points}` : 'Soumission'}
      </Text>
    </View>
  );
}

/** The score under a technique's title: what it earns, and the big number. */
export function ScorePanel({ score }: { score: Score }) {
  if (score.kind === 'none') return null;
  const [label, detail] =
    score.kind === 'points' ? [score.label, score.next] : ['Pas de points', "le combat s'arrête"];
  return (
    <View accessible style={styles.panel}>
      <View style={styles.words}>
        <Text style={styles.word}>{label}</Text>
        {detail && <Text style={styles.word}>{detail}</Text>}
      </View>
      <View style={styles.value}>
        <Text style={score.kind === 'points' ? styles.points : styles.submission}>
          {score.kind === 'points' ? `+${score.points}` : 'Soumission'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    position: 'absolute',
    top: 12,
    left: 12,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: colors.fieldInk,
  },
  chipPoints: { color: colors.field, ...display(24) },
  submission: { color: colors.field, fontSize: 15, fontWeight: '700' },
  panel: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    overflow: 'hidden',
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.fieldInk,
  },
  words: {
    flexShrink: 1,
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  word: { color: colors.fieldInk, fontSize: 13, fontWeight: '500' },
  value: { justifyContent: 'center', paddingHorizontal: 16, backgroundColor: colors.fieldInk },
  points: { color: colors.field, ...display(44) },
});
