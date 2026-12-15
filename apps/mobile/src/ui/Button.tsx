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
        primary && { backgroundColor: colors.brand, borderColor: colors.brand },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.label, primary && { color: colors.onBrand }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 46,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.lineStronger,
  },
  label: { color: colors.ink, fontSize: 15, fontWeight: '700' },
});
