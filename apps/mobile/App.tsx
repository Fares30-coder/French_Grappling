import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { refreshCatalog } from './src/data/catalog';
import { LibraryScreen } from './src/library/LibraryScreen';
import type { Screens } from './src/navigation';
import { TechniqueScreen } from './src/technique/TechniqueScreen';
import { colors } from './src/theme';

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

export default function App() {
  useEffect(() => {
    void refreshCatalog();
  }, []);
  return (
    <NavigationContainer theme={theme}>
      <StatusBar style="light" />
      <Stack.Navigator screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen
          name="Library"
          component={LibraryScreen}
          options={{ title: 'Bibliothèque' }}
        />
        <Stack.Screen
          name="Technique"
          component={TechniqueScreen}
          options={({ route }) => ({ title: route.params.name })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
