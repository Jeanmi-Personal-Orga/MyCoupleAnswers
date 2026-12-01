import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, useColors } from '@/theme';

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.45 }}>{emoji}</Text>;
}

/** Onglets du bas : les pages principales de l'app. */
export default function TabsLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        // en-tête fin : plus de place pour le contenu
        headerStyle: { backgroundColor: colors.cream, height: insets.top + 36 },
        headerTitleStyle: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
        headerTintColor: colors.terracotta,
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.cream },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.creamDark },
        tabBarActiveTintColor: colors.terracotta,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 11 },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          headerShown: false,
          tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{ title: 'Conversation', tabBarIcon: ({ focused }) => <TabIcon emoji="💬" focused={focused} /> }}
      />
      <Tabs.Screen
        name="pet"
        options={{
          title: 'Compagnon',
          headerTitle: 'Votre compagnon',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🐾" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="challenges"
        options={{
          title: 'Défis',
          headerTitle: 'Défis & succès',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🎯" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{ title: 'Boutique', tabBarIcon: ({ focused }) => <TabIcon emoji="🛍️" focused={focused} /> }}
      />
    </Tabs>
  );
}
