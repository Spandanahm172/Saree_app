import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ProductsProvider } from '../lib/products';
import { StoreProvider } from '../lib/store';
import { colors, serif } from '../theme';

export default function RootLayout() {
  return (
    <ProductsProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.ivory },
            headerTintColor: colors.burgundy,
            headerTitleStyle: { fontFamily: serif },
            contentStyle: { backgroundColor: colors.ivory },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'AARA' }} />
          <Stack.Screen name="product/[id]" options={{ title: 'AARA' }} />
          <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
          <Stack.Screen name="order-success" options={{ title: 'Order', headerBackVisible: false, headerLeft: () => null }} />
        </Stack>
      </StoreProvider>
    </ProductsProvider>
  );
}
