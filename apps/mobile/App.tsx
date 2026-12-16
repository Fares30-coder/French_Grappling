import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ABOUT_TITLE } from '@tatamap/shared';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { AboutScreen } from './src/about/AboutScreen';
import { refreshCatalog } from './src/data/catalog';
import { HomeScreen } from './src/home/HomeScreen';
import { LibraryScreen } from './src/library/LibraryScreen';
import { PreviewRenderer } from './src/library/PreviewRenderer';
import { MapScreen } from './src/map/MapScreen';
import type { Screens, Tabs } from './src/navigation';
import { stats } from './src/stats';
import { TechniqueScreen } from './src/technique/TechniqueScreen';
import { colors, DISPLAY_FONT, display } from './src/theme';
import { Wordmark } from './src/ui/Logo';
import { TabIcon } from './src/ui/TabIcon';

const Tab = createBottomTabNavigator<Tabs>();
const Stack = createNativeStackNavigator<Screens>();
const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.brand,
    background: colors.ground,
    card: colors.ground,
    text: colors.ink,
    border: colors.line,
  },
};

const titleStyle = { fontFamily: DISPLAY_FONT, fontSize: display(22).fontSize };

function TabsScreen() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color }) => <TabIcon name={route.name} color={color} />,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.inkMuted,
        headerTitleAlign: 'center',
        headerTitleStyle: titleStyle,
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Accueil', headerTitle: () => <Wordmark /> }}
      />
      <Tab.Screen name="Library" component={LibraryScreen} options={{ title: 'Bibliothèque' }} />
      <Tab.Screen
        name="Map"
        component={MapScreen}
        options={{ title: 'Carte des positions', tabBarLabel: 'Carte' }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  // Local file: one blank frame at most. Without it (error), the system font takes over.
  const [fontLoaded, fontError] = useFonts({
    [DISPLAY_FONT]: require('./assets/fonts/ArchivoCondensed-Display.ttf'),
  });
  useEffect(() => {
    void refreshCatalog();
    stats.opened();
    // The app can stay in memory for days: coming back to it counts as opening it.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') stats.opened();
    });
    return () => subscription.remove();
  }, []);
  if (!fontLoaded && !fontError) return null;
  return (
    <NavigationContainer theme={theme}>
      {/* First, so under the screens. */}
      <PreviewRenderer />
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerTitleStyle: titleStyle }}
      >
        <Stack.Screen name="Tabs" component={TabsScreen} options={{ headerShown: false }} />
        <Stack.Screen
          name="Technique"
          component={TechniqueScreen}
          options={({ route }) => ({
            title: route.params.name,
            // One blue block with the viewer under it.
            headerStyle: { backgroundColor: colors.field },
            headerTintColor: colors.fieldInk,
            headerShadowVisible: false,
          })}
        />
        <Stack.Screen name="About" component={AboutScreen} options={{ title: ABOUT_TITLE }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
