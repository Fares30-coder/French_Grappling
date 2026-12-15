import { type TechniqueDetail, techniqueDetailSchema } from '@tatamap/shared';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import type { FrameStatsSample } from '../web/src/features/dev/FrameStats';
import { NativeViewer } from './prototypes/NativeViewer';
import type { PrototypeProps } from './prototypes/types';
import { WebViewer } from './prototypes/WebViewer';

// Prototypes A and B side by side on the same technique, with the same measurements (ADR 0008).
const DATA_URL = 'https://tatamap.fr/data/v1/techniques/ciseau-garde-fermee.json';
const PROTOTYPES = {
  A: { label: 'A · natif', Viewer: NativeViewer },
  B3: { label: 'B · web ×3', Viewer: (p: PrototypeProps) => <WebViewer {...p} maxDpr={3} /> },
  B2: { label: 'B · web ×2', Viewer: (p: PrototypeProps) => <WebViewer {...p} maxDpr={2} /> },
};
type PrototypeId = keyof typeof PROTOTYPES;
const IDS = Object.keys(PROTOTYPES) as PrototypeId[];

export default function App() {
  const [technique, setTechnique] = useState<TechniqueDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prototype, setPrototype] = useState<PrototypeId>('A');
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [sample, setSample] = useState<FrameStatsSample | null>(null);
  const [firstFrameMs, setFirstFrameMs] = useState<number | null>(null);
  const openedAt = useRef(0);

  useEffect(() => {
    fetch(DATA_URL)
      .then((r) => r.json())
      .then((json) => {
        openedAt.current = performance.now();
        setTechnique(techniqueDetailSchema.parse(json));
      })
      .catch((e: unknown) => setError(String(e)));
  }, []);

  const open = (id: PrototypeId) => {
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
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.tabs}>
        {IDS.map((id) => (
          <Pressable
            key={id}
            style={[styles.tab, id === prototype && styles.tabActive]}
            onPress={() => open(id)}
          >
            <Text style={styles.tabText}>{PROTOTYPES[id].label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.stats}>
        {sample ? `${sample.fps} FPS · pire image ${sample.worstMs} ms` : 'Mesure…'}
        {firstFrameMs !== null && ` · ouverture ${firstFrameMs} ms`}
      </Text>
      {error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.viewer}>
        {technique && (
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
        )}
      </View>
      {step && (
        <Text style={styles.step}>
          {step.order}. {step.title}
        </Text>
      )}
      <Pressable style={styles.button} onPress={() => setPlaying((p) => !p)}>
        <Text style={styles.buttonText}>{playing ? 'Pause' : 'Lecture'}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0b0f14' },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 8 },
  tab: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#1f2937',
    alignItems: 'center',
  },
  tabActive: { backgroundColor: '#1D9E75' },
  stats: { color: '#5eead4', fontVariant: ['tabular-nums'], padding: 12, textAlign: 'center' },
  error: { color: '#fca5a5', paddingHorizontal: 16 },
  viewer: { flex: 1 },
  step: { color: '#cbd5e1', fontSize: 15, paddingHorizontal: 16, paddingVertical: 12 },
  button: {
    margin: 16,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#1D9E75',
    alignItems: 'center',
  },
  tabText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
