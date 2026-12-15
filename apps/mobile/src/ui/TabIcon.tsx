import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Tabs } from '../navigation';

const circle = (x: number, y: number) => `M${x - 2.5} ${y}a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0`;

/** Same icons as the site's tab bar. */
const PATHS: Record<keyof Tabs, string> = {
  Home: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z',
  Library: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  Map: `${circle(6, 6)}${circle(18, 6)}${circle(6, 18)}${circle(18, 18)}M8.5 6h7M8 8l8 8M6 8.5v7`,
};

export function TabIcon({ name, color }: { name: keyof Tabs; color: ColorValue }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path
        d={PATHS[name]}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
