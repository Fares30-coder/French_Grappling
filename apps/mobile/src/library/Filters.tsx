import {
  CATEGORIES,
  CATEGORY_PLURALS_FR,
  LEVEL_BELTS,
  LEVELS,
  type PositionListItem,
  type TechniqueListItem,
  type TechniqueListQuery,
} from '@tatamap/shared';
import { Fragment } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

type Key = Exclude<keyof TechniqueListQuery, 'q'>;
type Option = { [K in Key]: { key: K; value: TechniqueListQuery[K]; label: string } }[Key];

/** One scrolling row of toggles, as on the site's phone layout: only options that lead somewhere. */
export function Filters({
  techniques,
  positions,
  query,
  onChange,
}: {
  techniques: TechniqueListItem[];
  positions: PositionListItem[];
  query: TechniqueListQuery;
  onChange: (patch: Partial<TechniqueListQuery>) => void;
}) {
  const groups: Option[][] = [
    CATEGORIES.flatMap((value) => {
      const count = techniques.filter((t) => t.category === value).length;
      const label = `${CATEGORY_PLURALS_FR[value]} (${count})`;
      return count > 0 ? [{ key: 'categorie' as const, value, label }] : [];
    }),
    positions
      .filter((p) => techniques.some((t) => t.startPosition.slug === p.slug))
      .map((p) => ({ key: 'position', value: p.slug, label: p.name })),
    LEVELS.filter((value) => techniques.some((t) => t.level === value)).map((value) => ({
      key: 'niveau',
      value,
      label: LEVEL_BELTS[value].label,
    })),
    [
      { key: 'gi', value: 'gi', label: 'Gi' },
      { key: 'gi', value: 'nogi', label: 'No-gi' },
    ],
  ];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.scroll}
      contentContainerStyle={styles.row}
    >
      {groups
        .filter((options) => options.length > 0)
        .map((options, i) => (
          <Fragment key={options[0]?.key}>
            {i > 0 && <View style={styles.separator} />}
            {options.map(({ key, value, label }) => {
              const selected = query[key] === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => onChange({ [key]: selected ? undefined : value })}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
                </Pressable>
              );
            })}
          </Fragment>
        ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -16 },
  row: { gap: 8, paddingHorizontal: 16, alignItems: 'center' },
  separator: { width: 1, height: 28, marginHorizontal: 6, backgroundColor: colors.lineStrong },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  chipSelected: { backgroundColor: colors.brand, borderColor: colors.brand },
  label: { color: colors.inkSoft, fontSize: 14 },
  labelSelected: { color: colors.onBrand, fontWeight: '700' },
});
