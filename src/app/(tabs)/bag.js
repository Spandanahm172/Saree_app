import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SectionTitle } from '../../components/site';
import { Button, Empty } from '../../components/ui';
import { useProducts } from '../../lib/products';
import { useStore } from '../../lib/store';
import { colors, rupees, serif } from '../../theme';

export default function Bag() {
  const { products } = useProducts();
  const { bag, setQty } = useStore();
  // Prices always come from the catalogue, never from what was stored on the device.
  const items = products.filter((p) => bag[p.id]).map((p) => ({ ...p, qty: Math.min(bag[p.id], p.stock) }));
  const total = items.reduce((sum, p) => sum + p.price * p.qty, 0);

  if (!items.length) return <Empty title="Your bag is empty." action="Browse sarees" onPress={() => router.navigate('/shop')} />;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <SectionTitle title="Your bag" />
      {items.map((p) => (
        <View key={p.id} style={styles.item}>
          <Pressable accessibilityLabel={p.name} onPress={() => router.push(`/product/${p.id}`)}>
            <Image source={{ uri: p.image_url }} style={styles.photo} contentFit="cover" contentPosition="top" />
          </Pressable>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.name}>{p.name}</Text>
            <Text style={styles.price}>{p.qty ? rupees(p.price * p.qty) : 'Sold out'}</Text>
            <View style={styles.qtyRow}>
              <Pressable accessibilityLabel={`One less ${p.name}`} onPress={() => setQty(p.id, p.qty - 1)} style={styles.step}>
                <Text>−</Text>
              </Pressable>
              <Text>{p.qty}</Text>
              <Pressable accessibilityLabel={`One more ${p.name}`} disabled={p.qty >= p.stock} onPress={() => setQty(p.id, p.qty + 1)} style={[styles.step, p.qty >= p.stock && { opacity: 0.3 }]}>
                <Text>+</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => setQty(p.id, 0)}>
                <Text style={styles.remove}>Remove</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ))}
      <View style={styles.total}>
        <Text style={styles.name}>Total</Text>
        <Text style={styles.price}>{rupees(total)}</Text>
      </View>
      <Button label="Checkout" disabled={!total} onPress={() => router.push('/checkout')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 16, gap: 16 },
  item: { flexDirection: 'row', gap: 12, backgroundColor: colors.paper, padding: 10, borderRadius: 8 },
  photo: { width: 90, height: 115, borderRadius: 6, backgroundColor: colors.line },
  name: { fontFamily: serif, fontSize: 16, color: colors.charcoal },
  price: { fontWeight: '600', color: colors.charcoal, fontSize: 16 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  step: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  remove: { color: colors.burgundy, textDecorationLine: 'underline' },
  total: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: colors.line, paddingTop: 14 },
});
