import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/ui';
import { colors, rupees, serif } from '../theme';

export default function OrderSuccess() {
  const { number, total } = useLocalSearchParams();
  const demo = number === 'DEMO';

  return (
    <View style={styles.page}>
      <Text style={styles.tick}>✓</Text>
      <Text style={styles.title}>{demo ? 'Demo order complete' : 'Order placed'}</Text>
      {!demo && <Text style={styles.number}>Order number {number}</Text>}
      {!!total && <Text style={styles.body}>Total {rupees(total)}</Text>}
      <Text style={styles.body}>
        {demo ? 'This is a demo, so nothing was saved.' : 'This was a test order. No payment was taken and nothing will be shipped.'}
      </Text>
      <Button label="Continue shopping" onPress={() => router.replace('/shop')} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  tick: { fontSize: 36, color: colors.paper, backgroundColor: colors.burgundy, width: 72, height: 72, lineHeight: 72, borderRadius: 36, textAlign: 'center', overflow: 'hidden' },
  title: { fontFamily: serif, fontSize: 28, color: colors.burgundy },
  number: { fontSize: 16, fontWeight: '600', color: colors.charcoal },
  body: { color: colors.muted, textAlign: 'center' },
});
