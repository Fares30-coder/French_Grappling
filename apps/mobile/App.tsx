import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ABOUT_TITLE } from '@tatamap/shared';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AboutScreen } from './src/about/AboutScreen';
import { refreshCatalog } from './src/data/catalog';
import { HomeScreen } from './src/home/HomeScreen';
import { LibraryScreen } from './src/library/LibraryScreen';
import { MapScreen } from './src/map/MapScreen';
import type { Screens, Tabs } from './src/navigation';
import { TechniqueScreen } from './src/technique/TechniqueScreen';
import { colors } from './src/theme';
import { Wordmark } from './src/ui/Logo';
import { TabIcon } from './src/ui/TabIcon';

const Tab = createBottomTabNavigator<Tabs>();
const Stack = createNativeStackNavigator<Screens>();
const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.ink,
    background: colors.ground,
    card: colors.ground,
    text: colors.ink,
    border: colors.line,
  },
};

function TabsScreen() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color }) => <TabIcon name={route.name} color={color} />,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.inkMuted,
        headerTitleAlign: 'center',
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
  useEffect(() => {
    void refreshCatalog();
  }, []);
  return (
    <NavigationContainer theme={theme}>
      <StatusBar style="light" />
      <Stack.Navigator screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="Tabs" component={TabsScreen} options={{ headerShown: false }} />
        <Stack.Screen
          name="Technique"
          component={TechniqueScreen}
          options={({ route }) => ({ title: route.params.name })}
        />
        <Stack.Screen name="About" component={AboutScreen} options={{ title: ABOUT_TITLE }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
