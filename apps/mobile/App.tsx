import { Canvas, useFrame } from '@react-three/fiber/native';
import { type TechniqueDetail, techniqueDetailSchema } from '@tatamap/shared';
import { StatusBar } from 'expo-status-bar';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { TechniqueScene } from '../web/src/features/viewer/TechniqueScene';

// Prototype A (React Three Fiber native): the closed-guard scissor sweep from the public JSON.
const DATA_URL = 'https://tatamap.fr/data/v1/techniques/ciseau-garde-fermee.json';

/** Counts rendered frames inside the canvas and reports them once a second. */
function FpsMeter({ onFps }: { onFps: (fps: number) => void }) {
  const frames = useRef(0);
  const since = useRef(performance.now());
  useFrame(() => {
    frames.current += 1;
    const now = performance.now();
    if (now - since.current >= 1000) {
      onFps(Math.round((frames.current * 1000) / (now - since.current)));
      frames.current = 0;
      since.current = now;
    }
  });
  return null;
}

export default function App() {
  const [technique, setTechnique] = useState<TechniqueDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [fps, setFps] = useState(0);

  useEffect(() => {
    fetch(DATA_URL)
      .then((r) => r.json())
      .then((json) => setTechnique(techniqueDetailSchema.parse(json)))
      .catch((e: unknown) => setError(String(e)));
  }, []);

  const step = technique?.steps[stepIndex];
  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <Text style={styles.title}>{technique?.name ?? error ?? 'Chargement…'}</Text>
      <View style={styles.viewer}>
        {technique && (
          <Canvas style={{ flex: 1 }} frameloop={playing ? 'always' : 'demand'}>
            <color attach="background" args={['#334155']} />
            <Suspense fallback={null}>
              <TechniqueScene
                steps={technique.steps}
                stepIndex={stepIndex}
                playing={playing}
                onStepChange={setStepIndex}
                view="step"
                followStepCamera
                tatamiColor="#1f2937"
              />
            </Suspense>
            <FpsMeter onFps={setFps} />
          </Canvas>
        )}
        <Text style={styles.fps}>{fps} FPS</Text>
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
  title: { color: '#f8fafc', fontSize: 18, fontWeight: '600', padding: 16 },
  viewer: { flex: 1 },
  fps: { position: 'absolute', top: 8, right: 12, color: '#1D9E75', fontVariant: ['tabular-nums'] },
  step: { color: '#cbd5e1', fontSize: 15, paddingHorizontal: 16, paddingVertical: 12 },
  button: {
    margin: 16,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#1D9E75',
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
