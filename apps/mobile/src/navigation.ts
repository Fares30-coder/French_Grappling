import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { TechniqueListQuery } from '@tatamap/shared';

/** The site's three sections. */
export type Tabs = {
  Home: undefined;
  /** Opens on these filters (a position, a category); without params, keeps the current ones. */
  Library: TechniqueListQuery | undefined;
  Map: { position: string } | undefined;
};
/** Pages above the tabs. */
export type Screens = {
  Tabs: NavigatorScreenParams<Tabs> | undefined;
  Technique: { slug: string; name: string };
  About: undefined;
};
export type ScreenProps<Name extends keyof Screens> = NativeStackScreenProps<Screens, Name>;
export type TabProps<Name extends keyof Tabs> = CompositeScreenProps<
  BottomTabScreenProps<Tabs, Name>,
  NativeStackScreenProps<Screens>
>;
