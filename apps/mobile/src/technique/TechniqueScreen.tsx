import { useIsFocused } from '@react-navigation/native';
import type { TechniqueDetail } from '@tatamap/shared';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { loadTechnique } from '../data/catalog';
import { shareTechnique } from '../links';
import type { ScreenProps } from '../navigation';
import { stats } from '../stats';
import { colors } from '../theme';
import { Button } from '../ui/Button';
import { FightersLegend } from '../ui/FightersLegend';
import { PlayerControls } from './PlayerControls';
import { TechniqueSummaryBlock, TechniqueText } from './TechniqueText';
import { useMeasuredViewer } from './use-measured-viewer';

export function TechniqueScreen({ route, navigation }: ScreenProps<'Technique'>) {
  const { slug } = route.params;
  const insets = useSafeAreaInsets();
  // A technique opened from a chain stacks on this one: only the visible screen runs a viewer.
  const focused = useIsFocused();
  const [technique, setTechnique] = useState<TechniqueDetail | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [cameraKey, setCameraKey] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const { viewer, measures } = useMeasuredViewer();

  const load = useCallback(() => {
    setLoadFailed(false);
    loadTechnique(slug).then(setTechnique, () => setLoadFailed(true));
  }, [slug]);
  useEffect(load, [load]);

  const loaded = technique !== null;
  useEffect(() => {
    if (loaded) stats.techniqueViewed(slug);
  }, [loaded, slug]);
  const completed = useRef(false);

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: !fullscreen, gestureEnabled: !fullscreen });
  }, [navigation, fullscreen]);
  // Android's back button first leaves full screen.
  useEffect(() => {
    if (!fullscreen) return;
    return navigation.addListener('beforeRemove', (e) => {
      e.preventDefault();
      setFullscreen(false);
    });
  }, [navigation, fullscreen]);

  if (!technique) {
    return (
      <View style={styles.center}>
        {loadFailed ? (
          <>
            <Text style={styles.message}>
              Cette technique n'est pas encore enregistrée sur ton téléphone. Connecte-toi pour la
              charger.
            </Text>
            <Pressable accessibilityRole="button" style={styles.retry} onPress={load}>
              <Text style={styles.retryText}>Réessayer</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color={colors.ink} />
        )}
      </View>
    );
  }

  const goToStep = (index: number) => {
    setPlaying(false);
    setStepIndex(index);
  };
  // Only called by the playback, never when a step is picked by hand.
  const onStepPlayed = (index: number) => {
    setStepIndex(index);
    if (index !== technique.steps.length - 1 || completed.current) return;
    // Once per visit, however many times the animation is replayed.
    completed.current = true;
    stats.animationCompleted(slug);
  };
  const step = technique.steps[stepIndex];

  return (
    <View
      style={[
        styles.root,
        fullscreen && { paddingTop: insets.top, paddingBottom: insets.bottom + 12 },
      ]}
    >
      {measuring && measures}
      {viewerError && <Text style={styles.error}>{viewerError}</Text>}
      {/* Same tree in both modes: entering full screen never restarts the animation. */}
      <View style={[styles.viewer, fullscreen ? { flex: 1 } : { aspectRatio: 4 / 3 }]}>
        {focused &&
          viewer({
            steps: technique.steps,
            stepIndex,
            playing,
            speed,
            cameraKey,
            onStepChange: onStepPlayed,
            onError: setViewerError,
          })}
        <View style={styles.legend}>
          <FightersLegend />
          <Text style={styles.legendText}>
            Étape {stepIndex + 1} sur {technique.steps.length}
          </Text>
        </View>
      </View>
      <PlayerControls
        steps={technique.steps}
        stepIndex={stepIndex}
        playing={playing}
        speed={speed}
        fullscreen={fullscreen}
        onStep={goToStep}
        onPlaying={setPlaying}
        onSpeed={setSpeed}
        onRecenter={() => setCameraKey((k) => k + 1)}
        onFullscreen={setFullscreen}
      />
      <Text style={styles.stepTitle} numberOfLines={2}>
        {step?.title}
      </Text>
      {!fullscreen && (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 32 }}
        >
          <TechniqueSummaryBlock
            technique={technique}
            onFilter={(filter) => navigation.popTo('Tabs', { screen: 'Library', params: filter })}
          />
          {/* Development only: the prototypes' measurements (ADR 0008). */}
          {__DEV__ && (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              style={{ marginTop: 16 }}
              onPress={() => setMeasuring((m) => !m)}
            >
              <Text style={styles.measure}>
                {measuring ? 'Masquer les mesures 3D' : 'Afficher les mesures 3D'}
              </Text>
            </Pressable>
          )}
          <View style={{ marginVertical: 24 }}>
            <Button
              label="Partager cette étape"
              onPress={() => shareTechnique(slug, technique.name, stepIndex)}
            />
          </View>
          <TechniqueText
            technique={technique}
            stepIndex={stepIndex}
            onStep={goToStep}
            onOpen={({ slug: next, name }) => navigation.push('Technique', { slug: next, name })}
          />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'flex-start', padding: 16, gap: 16 },
  message: { color: colors.inkMuted, fontSize: 16, lineHeight: 23 },
  retry: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  retryText: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  measure: { color: colors.inkMuted, fontSize: 14, textDecorationLine: 'underline' },
  error: { color: colors.opponentSoft, paddingHorizontal: 16, paddingVertical: 8 },
  viewer: { width: '100%', backgroundColor: colors.field },
  legend: {
    position: 'absolute',
    top: 10,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    pointerEvents: 'none',
  },
  legendText: {
    color: colors.fieldInk,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  stepTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 22,
    // Two lines, always: the page must not jump as the steps play.
    minHeight: 68,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  scroll: { flex: 1, borderTopWidth: 1, borderColor: colors.line },
});
