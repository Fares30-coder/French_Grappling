import type { Step } from '@tatamap/shared';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

const SPEEDS: number[] = [0.5, 1, 1.5];

const ICONS = {
  previous: 'M6 5v14M19 5l-9 7 9 7z',
  next: 'M18 5v14M5 5l9 7-9 7z',
  recenter: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
} as const;

function RoundedButton({
  label,
  disabled = false,
  onPress,
  children,
}: {
  label: string;
  disabled?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}
    >
      {children}
    </Pressable>
  );
}

function IconButton({
  icon,
  ...button
}: {
  icon: keyof typeof ICONS;
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <RoundedButton {...button}>
      <Svg width={18} height={18} viewBox="0 0 24 24">
        <Path
          d={ICONS[icon]}
          fill="none"
          stroke={colors.ink}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </RoundedButton>
  );
}

/** Progress by step, then previous / play / next, speed, re-frame and full screen. */
export function PlayerControls({
  steps,
  stepIndex,
  playing,
  speed,
  fullscreen,
  onStep,
  onPlaying,
  onSpeed,
  onRecenter,
  onFullscreen,
}: {
  steps: Step[];
  stepIndex: number;
  playing: boolean;
  speed: number;
  fullscreen: boolean;
  onStep: (index: number) => void;
  onPlaying: (playing: boolean) => void;
  onSpeed: (speed: number) => void;
  onRecenter: () => void;
  onFullscreen: (fullscreen: boolean) => void;
}) {
  // One button that cycles: three side by side do not fit next to the others on a phone.
  const nextSpeed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1;
  const speedLabel = `${String(speed).replace('.', ',')}×`;
  return (
    <View style={styles.root}>
      {/* Decorative: the same steps are in the list below, with real touch targets. */}
      <View style={styles.progress} accessible={false} importantForAccessibility="no">
        {steps.map((step, i) => (
          <Pressable
            key={step.order}
            accessible={false}
            onPress={() => onStep(i)}
            style={styles.segmentTouch}
          >
            <View
              style={[
                styles.segment,
                i < stepIndex && { backgroundColor: colors.inkFaint },
                i === stepIndex && { backgroundColor: colors.brand },
              ]}
            />
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <IconButton
          icon="previous"
          label="Étape précédente"
          disabled={stepIndex === 0}
          onPress={() => onStep(stepIndex - 1)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={playing ? 'Pause' : 'Lecture'}
          onPress={() => onPlaying(!playing)}
          style={({ pressed }) => [styles.play, pressed && { opacity: 0.7 }]}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Path
              d={playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M8 5l12 7-12 7z'}
              fill={colors.ground}
            />
          </Svg>
        </Pressable>
        <IconButton
          icon="next"
          label="Étape suivante"
          disabled={stepIndex === steps.length - 1}
          onPress={() => onStep(stepIndex + 1)}
        />
        <RoundedButton label={`Vitesse ${speedLabel}`} onPress={() => onSpeed(nextSpeed)}>
          <Text style={styles.speed}>{speedLabel}</Text>
        </RoundedButton>
        <View style={{ flex: 1 }} />
        <IconButton icon="recenter" label="Recentrer la caméra" onPress={onRecenter} />
        <IconButton
          icon={fullscreen ? 'shrink' : 'expand'}
          label={fullscreen ? 'Quitter le plein écran' : 'Plein écran'}
          onPress={() => onFullscreen(!fullscreen)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingHorizontal: 16, gap: 6 },
  progress: { flexDirection: 'row', gap: 4 },
  segmentTouch: { flex: 1, height: 28, justifyContent: 'center' },
  segment: { height: 5, backgroundColor: colors.lineStrong },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
  },
  play: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  speed: { color: colors.ink, fontSize: 14, fontWeight: '600' },
});
