import { Tabs } from 'expo-router/js-tabs';
import { Platform, Text } from 'react-native';
import { useStore } from '../../lib/store';
import { colors, serif } from '../../theme';

const icon = (glyph) =>
  function TabIcon({ color }) {
    return <Text style={{ color, fontSize: 18, lineHeight: 22 }}>{glyph}</Text>;
  };

export default function TabsLayout() {
  const { wishlist, bag } = useStore();
  const inBag = Object.values(bag).reduce((a, b) => a + b, 0);
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.ivory },
        headerTitleStyle: { fontFamily: serif, color: colors.burgundy, letterSpacing: 2 },
        headerTitleAlign: 'center',
        sceneStyle: { backgroundColor: colors.ivory },
        // Browsers have no safe-area padding, so the labels need the extra height there.
        tabBarStyle: [{ backgroundColor: colors.paper, borderTopColor: colors.line }, Platform.OS === 'web' && { height: 60 }],
        tabBarActiveTintColor: colors.burgundy,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', headerTitle: 'AARA', tabBarIcon: icon('⌂') }} />
      <Tabs.Screen name="shop" options={{ title: 'Sarees', headerTitle: 'The Saree Edit', tabBarIcon: icon('▦') }} />
      <Tabs.Screen name="wishlist" options={{ title: 'Wishlist', tabBarIcon: icon('♡'), tabBarBadge: wishlist.length || undefined }} />
      <Tabs.Screen name="bag" options={{ title: 'Bag', tabBarIcon: icon('◫'), tabBarBadge: inBag || undefined }} />
    </Tabs>
  );
}
