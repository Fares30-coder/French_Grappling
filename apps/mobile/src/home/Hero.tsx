import type { TechniqueDetail } from '@tatamap/shared';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { PositionGroup } from '../../../web/src/features/library/by-position';
import { twoLines } from '../../../web/src/lib/typography';
import { loadTechnique, useCatalog } from '../data/catalog';
import { WebViewer } from '../prototypes/WebViewer';
import { colors, DISPLAY_FONT, display } from '../theme';

/** The fighters stand over the letters, above the title. */
const OFFSET = [0, -0.04] as const;
const ignore = () => {};

/**
 * The first screen is a mat, as on the site: the position's name is printed on it, the fighters
 * move over the letters, and the bottom bar changes position. Touches go through the scene: a drag
 * scrolls the page, a tap opens the technique.
 */
export function Hero({
  groups,
  count,
  height,
  mounted,
  playing,
  onOpen,
  onLibrary,
}: {
  groups: readonly PositionGroup[];
  count: number | undefined;
  height: number;
  /** Off when another screen covers this one. */
  mounted: boolean;
  playing: boolean;
  onOpen: (slug: string, name: string) => void;
  onLibrary: () => void;
}) {
  const { width } = useWindowDimensions();
  const [picked, setPicked] = useState(0);
  const group = groups[picked];
  // A sweep shows the most movement; the catalog may have none from this position.
  const slug = (group?.techniques.find((t) => t.category === 'sweep') ?? group?.techniques[0])
    ?.slug;

  // The previous fighters stay until the next technique has loaded: no empty mat in between.
  const [shown, setShown] = useState<TechniqueDetail | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  // Asked again when the catalog gets further: at the first launch, the network may come late.
  const { status } = useCatalog();
  // biome-ignore lint/correctness/useExhaustiveDependencies: `status` is the retry trigger
  useEffect(() => {
    if (!slug || shown?.slug === slug) return;
    let current = true;
    loadTechnique(slug).then((technique) => {
      if (!current) return;
      setShown(technique);
      setStepIndex(0);
    }, ignore);
    return () => {
      current = false;
    };
  }, [slug, shown, status]);

  const letters = Math.min(width * 0.31, height * 0.2);
  return (
    <View style={[styles.mat, { height }]}>
      {group && (
        <View
          style={styles.name}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          {twoLines(group.name).map((line, i) => (
            <Text
              key={line}
              allowFontScaling={false}
              style={[
                styles.letters,
                { fontSize: letters, lineHeight: letters * 1.04 },
                i === 1 && { alignSelf: 'flex-end', marginTop: letters * -0.24 },
              ]}
            >
              {line}
            </Text>
          ))}
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={shown ? `Voir ${shown.name}` : 'Démonstration'}
        disabled={!shown}
        onPress={() => shown && onOpen(shown.slug, shown.name)}
        style={StyleSheet.absoluteFill}
      >
        <View style={styles.scene}>
          {mounted && shown && (
            <WebViewer
              maxDpr={2}
              offset={OFFSET}
              steps={shown.steps}
              stepIndex={stepIndex}
              playing={playing}
              speed={1}
              cameraKey={0}
              onStepChange={setStepIndex}
              onFirstFrame={ignore}
              onSample={ignore}
              onError={ignore}
            />
          )}
        </View>
      </Pressable>

      <View style={styles.bottom}>
        <Text accessibilityRole="header" style={styles.title}>
          Le jiu-jitsu brésilien en{' '}3D, expliqué en{' '}français
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onLibrary}
          style={({ pressed }) => [styles.cta, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.ctaText}>
            {count ? `Voir les ${count} techniques` : 'Voir les techniques'}
          </Text>
        </Pressable>
        {/* Kept empty while the catalog loads: the title above does not move. */}
        <View style={styles.positions}>
          {groups.map((g, i) => (
            <Pressable
              key={g.slug}
              accessibilityRole="button"
              accessibilityLabel={`Position de départ : ${g.name}`}
              accessibilityState={{ selected: i === picked }}
              onPress={() => setPicked(i)}
              style={[styles.position, i === picked && { backgroundColor: colors.fieldInk }]}
            >
              <Text style={[styles.positionName, i === picked && { color: colors.field }]}>
                {g.name}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mat: { backgroundColor: colors.field, overflow: 'hidden', justifyContent: 'flex-end' },
  name: { position: 'absolute', top: '3%', left: 12, right: 12 },
  letters: { color: colors.fieldInk, fontFamily: DISPLAY_FONT, letterSpacing: -2 },
  scene: { flex: 1, pointerEvents: 'none' },
  bottom: { padding: 16, gap: 16, pointerEvents: 'box-none' },
  title: { color: colors.fieldInk, ...display(31), pointerEvents: 'none' },
  cta: {
    minHeight: 48,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 24,
    borderRadius: 24,
    backgroundColor: colors.fieldInk,
  },
  ctaText: { color: colors.field, fontSize: 16, fontWeight: '700' },
  positions: { flexDirection: 'row', gap: 6, minHeight: 56 },
  position: {
    flex: 1,
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(28, 31, 33, 0.35)',
  },
  positionName: { color: colors.fieldInk, ...display(17) },
});
