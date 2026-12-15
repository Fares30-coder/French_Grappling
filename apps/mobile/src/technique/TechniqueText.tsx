import {
  CATEGORY_LABELS_FR,
  CATEGORY_PLURALS_FR,
  CHAIN_TYPE_LABELS_FR,
  GI_MODE_LABELS_FR,
  LEVEL_BELTS,
  type TechniqueDetail,
  type TechniqueListQuery,
  type TechniqueSummary,
} from '@tatamap/shared';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { scoreOf } from '../../../web/src/lib/score';
import { keepQuotes } from '../../../web/src/lib/typography';
import { colors, display } from '../theme';
import { Belt } from '../ui/Belt';
import { RouteLine } from '../ui/RouteLine';
import { ScorePanel } from '../ui/Score';
import { SponsorCard } from '../ui/SponsorCard';

function List({ title, items, good }: { title: string; items: string[]; good: boolean }) {
  if (items.length === 0) return null;
  return (
    <View style={[styles.list, { borderColor: good ? colors.accent : colors.opponent }]}>
      <Text
        accessibilityRole="header"
        style={[styles.heading, { color: good ? colors.accentBright : colors.opponentBright }]}
      >
        {title}
      </Text>
      {items.map((item) => (
        <View key={item} style={styles.item}>
          <Text style={styles.body}>•</Text>
          <Text style={[styles.body, { flex: 1 }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

function LibraryLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, voir dans la bibliothèque`}
      onPress={onPress}
      style={({ pressed }) => [styles.libraryLink, pressed && { opacity: 0.6 }]}
    >
      <Text style={styles.libraryLinkText}>{label}</Text>
    </Pressable>
  );
}

/** The technique at a glance, in a blue block from edge to edge, like the top of the site's page. */
export function TechniqueSummaryBlock({
  technique,
  onFilter,
}: {
  technique: TechniqueDetail;
  /** Opens the library on this filter. */
  onFilter: (filter: TechniqueListQuery) => void;
}) {
  const { name, category, level, gi, startPosition, endPosition } = technique;
  return (
    <View style={styles.summary}>
      <Text accessibilityRole="header" style={styles.name}>
        {keepQuotes(name)}
      </Text>
      <ScorePanel score={scoreOf(technique)} />
      <View style={styles.facts}>
        <Belt level={level} large color={colors.fieldInk} />
        <Text style={styles.gi}>{GI_MODE_LABELS_FR[gi]}</Text>
      </View>
      <RouteLine from={startPosition.name} to={endPosition?.name} />
      <View style={styles.links}>
        <LibraryLink
          label={CATEGORY_PLURALS_FR[category]}
          onPress={() => onFilter({ categorie: category })}
        />
        <LibraryLink
          label={`Depuis : ${startPosition.name}`}
          onPress={() => onFilter({ position: startPosition.slug })}
        />
      </View>
    </View>
  );
}

/** Everything to read about a technique, under its summary. */
export function TechniqueText({
  technique,
  stepIndex,
  onStep,
  onOpen,
}: {
  technique: TechniqueDetail;
  stepIndex: number;
  onStep: (index: number) => void;
  onOpen: (technique: TechniqueSummary) => void;
}) {
  return (
    <View style={styles.root}>
      <View>
        <Text accessibilityRole="header" style={[styles.heading, { marginBottom: 12 }]}>
          Étapes
        </Text>
        {technique.steps.map((step, i) => {
          const current = i === stepIndex;
          return (
            <Pressable
              key={step.order}
              accessibilityRole="button"
              accessibilityState={{ selected: current }}
              onPress={() => onStep(i)}
              style={[styles.step, current && styles.stepCurrent]}
            >
              <Text style={[styles.order, current && styles.orderCurrent]}>{step.order}</Text>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                {step.text !== '' && (
                  <Text style={[styles.stepText, current && { color: colors.inkSoft }]}>
                    {step.text}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>

      <List title="Points clés" items={technique.keyPoints} good />
      <List title="Erreurs fréquentes" items={technique.commonMistakes} good={false} />

      <SponsorCard />

      {technique.chains.length > 0 && (
        <View>
          <Text accessibilityRole="header" style={[styles.heading, { marginBottom: 12 }]}>
            Enchaînements
          </Text>
          {technique.chains.map(({ type, technique: next }) => (
            <Pressable
              key={`${type}-${next.slug}`}
              accessibilityRole="button"
              onPress={() => onOpen(next)}
              style={({ pressed }) => [styles.chain, pressed && { opacity: 0.6 }]}
            >
              <Text style={styles.muted}>{CHAIN_TYPE_LABELS_FR[type]}</Text>
              <Text style={styles.chainName}>{next.name}</Text>
              <Text style={styles.muted}>
                <Text
                  style={{
                    color:
                      next.category === 'submission' ? colors.opponentBright : colors.accentBright,
                  }}
                >
                  {CATEGORY_LABELS_FR[next.category]}
                </Text>
                , {LEVEL_BELTS[next.level].label.toLowerCase()}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 32 },
  summary: {
    gap: 20,
    marginHorizontal: -16,
    paddingHorizontal: 16,
    paddingVertical: 24,
    backgroundColor: colors.field,
  },
  name: { color: colors.fieldInk, ...display(52) },
  gi: { color: colors.fieldInk, fontSize: 16, fontWeight: '700' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 28, rowGap: 8 },
  muted: { color: colors.inkMuted, fontSize: 14 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  libraryLink: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.fieldInk,
  },
  libraryLinkText: { color: colors.fieldInk, fontSize: 14, fontWeight: '500' },
  heading: { color: colors.ink, ...display(28) },
  step: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: colors.line,
  },
  stepCurrent: { borderTopWidth: 2, paddingTop: 11, borderColor: colors.brand },
  order: {
    width: 22,
    textAlign: 'right',
    color: colors.inkMuted,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  orderCurrent: { color: colors.brand, fontWeight: '800' },
  stepTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  stepText: { color: colors.inkMuted, fontSize: 15, lineHeight: 22 },
  list: { borderTopWidth: 3, paddingTop: 14, gap: 10 },
  item: { flexDirection: 'row', gap: 10 },
  body: { color: colors.ink, fontSize: 16, lineHeight: 24 },
  chain: { gap: 2, paddingVertical: 14, borderTopWidth: 1, borderColor: colors.line },
  chainName: { color: colors.ink, fontSize: 17, fontWeight: '700' },
});
