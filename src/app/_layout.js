import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SiteHeader } from '../components/site';
import { loadFonts } from '../lib/fonts';
import { ProductsProvider } from '../lib/products';
import { StoreProvider } from '../lib/store';
import { colors, serif } from '../theme';

loadFonts();
const web = Platform.OS === 'web';

export default function RootLayout() {
  return (
    <ProductsProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        {/* The website has one shop header everywhere; phones keep the app's own bars. */}
        {web && <SiteHeader />}
        <Stack
          screenOptions={{
            headerShown: !web,
            headerStyle: { backgroundColor: colors.ivory },
            headerTintColor: colors.burgundy,
            headerTitleStyle: { fontFamily: serif },
            contentStyle: { backgroundColor: colors.ivory },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'PS' }} />
          <Stack.Screen name="product/[id]" options={{ title: 'PS' }} />
          <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
          <Stack.Screen name="order-success" options={{ title: 'Order', headerBackVisible: false, headerLeft: () => null }} />
        </Stack>
      </StoreProvider>
    </ProductsProvider>
  );
}
