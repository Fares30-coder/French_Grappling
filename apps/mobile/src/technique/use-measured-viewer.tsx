import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FrameStatsSample } from '../../../web/src/features/dev/FrameStats';
import { NativeViewer } from '../prototypes/NativeViewer';
import type { PrototypeProps } from '../prototypes/types';
import { WebViewer } from '../prototypes/WebViewer';
import { colors } from '../theme';

// Temporary: both 3D prototypes stay available, with their measurements, until the low-end Android
// test settles the engine (ADR 0008). Then this file and one prototype go away.
const PROTOTYPES = {
  A: { label: 'A · natif', Viewer: NativeViewer },
  B3: { label: 'B · web ×3', Viewer: (p: PrototypeProps) => <WebViewer {...p} maxDpr={3} /> },
  B2: { label: 'B · web ×2', Viewer: (p: PrototypeProps) => <WebViewer {...p} maxDpr={2} /> },
};
type PrototypeId = keyof typeof PROTOTYPES;
const IDS = Object.keys(PROTOTYPES) as PrototypeId[];

type ViewerProps = Omit<PrototypeProps, 'onFirstFrame' | 'onSample'>;

/** The viewer to show, and the bar that switches engines and shows their measurements. */
export function useMeasuredViewer() {
  const [prototype, setPrototype] = useState<PrototypeId>('B2');
  const [sample, setSample] = useState<FrameStatsSample | null>(null);
  const [firstFrameMs, setFirstFrameMs] = useState<number | null>(null);
  const openedAt = useRef<number | null>(null);

  const onFirstFrame = useCallback(() => {
    if (openedAt.current === null) return;
    setFirstFrameMs(Math.round(performance.now() - openedAt.current));
    openedAt.current = null;
  }, []);
  const choose = (id: PrototypeId) => {
    if (id === prototype) return;
    openedAt.current = performance.now();
    setPrototype(id);
    setSample(null);
    setFirstFrameMs(null);
  };

  const { Viewer } = PROTOTYPES[prototype];
  return {
    viewer: (props: ViewerProps) => (
      <Viewer key={prototype} {...props} onFirstFrame={onFirstFrame} onSample={setSample} />
    ),
    measures: (
      <View style={styles.bar}>
        <View style={styles.tabs}>
          {IDS.map((id) => {
            const selected = id === prototype;
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.tab, selected && { backgroundColor: colors.ink }]}
                onPress={() => choose(id)}
              >
                <Text style={[styles.tabText, selected && { color: colors.ground }]}>
                  {PROTOTYPES[id].label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.stats}>
          {sample ? `${sample.fps} FPS · pire image ${sample.worstMs} ms` : 'Mesure…'}
          {firstFrameMs !== null && ` · ouverture ${firstFrameMs} ms`}
        </Text>
      </View>
    ),
  };
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: 16, paddingVertical: 8, gap: 6 },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: {
    flex: 1,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: colors.surface,
  },
  tabText: { color: colors.inkSoft, fontSize: 13, fontWeight: '600' },
  stats: { color: colors.inkMuted, fontVariant: ['tabular-nums'], textAlign: 'center' },
});
