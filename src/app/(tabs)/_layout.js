import { Tabs } from 'expo-router/js-tabs';
import { Platform } from 'react-native';
import { Icon } from '../../components/Icon';
import { useStore } from '../../lib/store';
import { colors, serif } from '../../theme';

const icon = (name) =>
  function TabIcon({ color }) {
    return <Icon name={name} color={color} />;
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
        // On the website the shop header replaces the title bar and the bottom tabs.
        headerShown: Platform.OS !== 'web',
        tabBarStyle: [{ backgroundColor: colors.paper, borderTopColor: colors.line }, Platform.OS === 'web' && { display: 'none' }],
        tabBarActiveTintColor: colors.burgundy,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', headerTitle: 'PS', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="shop" options={{ title: 'Sarees', headerTitle: 'The Saree Edit', tabBarIcon: icon('grid') }} />
      <Tabs.Screen name="wishlist" options={{ title: 'Wishlist', tabBarIcon: icon('heart'), tabBarBadge: wishlist.length || undefined }} />
      <Tabs.Screen name="bag" options={{ title: 'Bag', tabBarIcon: icon('bag'), tabBarBadge: inBag || undefined }} />
    </Tabs>
  );
}
