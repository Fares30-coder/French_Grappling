import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type Screens = {
  Library: undefined;
  Technique: { slug: string; name: string };
};
export type ScreenProps<Name extends keyof Screens> = NativeStackScreenProps<Screens, Name>;
