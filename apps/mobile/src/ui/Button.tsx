import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

export function Button({
  label,
  onPress,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && { backgroundColor: colors.ink, borderColor: colors.ink },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.label, primary && { color: colors.ground }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 46,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 18,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
  },
  label: { color: colors.ink, fontSize: 15, fontWeight: '700' },
});
