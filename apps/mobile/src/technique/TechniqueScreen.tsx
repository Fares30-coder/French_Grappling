import type { TechniqueDetail } from '@tatamap/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { FrameStatsSample } from '../../../web/src/features/dev/FrameStats';
import { loadTechnique } from '../data/catalog';
import type { ScreenProps } from '../navigation';
import { NativeViewer } from '../prototypes/NativeViewer';
import type { PrototypeProps } from '../prototypes/types';
import { WebViewer } from '../prototypes/WebViewer';
import { colors } from '../theme';

// Both 3D prototypes stay side by side until the low-end Android measurements (ADR 0008).
const PROTOTYPES = {
  A: { label: 'A · natif', Viewer: NativeViewer },
  B3: { label: 'B · web ×3', Viewer: (p: PrototypeProps) => <WebViewer {...p} maxDpr={3} /> },
  B2: { label: 'B · web ×2', Viewer: (p: PrototypeProps) => <WebViewer {...p} maxDpr={2} /> },
};
type PrototypeId = keyof typeof PROTOTYPES;
const IDS = Object.keys(PROTOTYPES) as PrototypeId[];

export function TechniqueScreen({ route }: ScreenProps<'Technique'>) {
  const { slug } = route.params;
  const insets = useSafeAreaInsets();
  const [technique, setTechnique] = useState<TechniqueDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prototype, setPrototype] = useState<PrototypeId>('B2');
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [sample, setSample] = useState<FrameStatsSample | null>(null);
  const [firstFrameMs, setFirstFrameMs] = useState<number | null>(null);
  const openedAt = useRef(0);

  useEffect(() => {
    let current = true;
    loadTechnique(slug)
      .then((loaded) => {
        if (!current) return;
        openedAt.current = performance.now();
        setTechnique(loaded);
      })
      .catch(() => {
        if (current)
          setError("Cette technique n'est pas encore enregistrée. Connecte-toi une fois.");
      });
    return () => {
      current = false;
    };
  }, [slug]);

  const choose = (id: PrototypeId) => {
    if (id === prototype) return;
    openedAt.current = performance.now();
    setPrototype(id);
    setStepIndex(0);
    setPlaying(true);
    setSample(null);
    setFirstFrameMs(null);
    setError(null);
  };
  const onFirstFrame = useCallback(
    () => setFirstFrameMs(Math.round(performance.now() - openedAt.current)),
    [],
  );

  const { Viewer } = PROTOTYPES[prototype];
  const step = technique?.steps[stepIndex];
  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <View style={styles.tabs}>
        {IDS.map((id) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityState={{ selected: id === prototype }}
            style={[styles.tab, id === prototype && styles.tabActive]}
            onPress={() => choose(id)}
          >
            <Text style={[styles.tabText, id === prototype && { color: colors.ground }]}>
              {PROTOTYPES[id].label}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.stats}>
        {sample ? `${sample.fps} FPS · pire image ${sample.worstMs} ms` : 'Mesure…'}
        {firstFrameMs !== null && ` · ouverture ${firstFrameMs} ms`}
      </Text>
      {error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.viewer}>
        {technique ? (
          <Viewer
            key={prototype}
            steps={technique.steps}
            stepIndex={stepIndex}
            playing={playing}
            onStepChange={setStepIndex}
            onFirstFrame={onFirstFrame}
            onSample={setSample}
            onError={setError}
          />
        ) : (
          !error && <ActivityIndicator color={colors.ink} style={{ flex: 1 }} />
        )}
      </View>
      {technique && step && (
        <View style={styles.step}>
          <Text style={styles.stepCount}>
            Étape {stepIndex + 1} sur {technique.steps.length}
          </Text>
          <Text style={styles.stepTitle}>{step.title}</Text>
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        style={styles.button}
        onPress={() => setPlaying((p) => !p)}
      >
        <Text style={styles.buttonText}>{playing ? 'Pause' : 'Lecture'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 8 },
  tab: {
    flex: 1,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: colors.surface,
  },
  tabActive: { backgroundColor: colors.ink },
  tabText: { color: colors.inkSoft, fontSize: 13, fontWeight: '600' },
  stats: {
    color: colors.inkMuted,
    fontVariant: ['tabular-nums'],
    padding: 10,
    textAlign: 'center',
  },
  error: { color: colors.opponentSoft, paddingHorizontal: 16 },
  viewer: { flex: 1 },
  step: { paddingHorizontal: 16, paddingTop: 12, minHeight: 72 },
  stepCount: { color: colors.inkMuted, fontSize: 13 },
  stepTitle: { color: colors.ink, fontSize: 17, fontWeight: '700', marginTop: 2 },
  button: {
    margin: 16,
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: colors.ink,
    alignItems: 'center',
  },
  buttonText: { color: colors.ground, fontSize: 16, fontWeight: '700' },
});
