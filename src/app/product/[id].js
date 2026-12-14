import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Footer, SectionTitle } from '../../components/site';
import { Button, Empty, MAX_WIDTH, Price, ProductCard, useGrid } from '../../components/ui';
import { track } from '../../lib/api';
import { useProducts } from '../../lib/products';
import { useStore } from '../../lib/store';
import { colors, sans, serif } from '../../theme';

export default function Product() {
  const { id } = useLocalSearchParams();
  const { products, loading } = useProducts();
  const { wishlist, toggleWish, bag, setQty } = useStore();
  const { columns, cardWidth } = useGrid();
  const p = products.find((x) => x.id === id);

  const productId = p?.id;
  useEffect(() => {
    if (productId) track('view', productId);
  }, [productId]);

  if (!p) return loading ? null : <Empty title="This saree is no longer available." action="Browse sarees" onPress={() => router.navigate('/shop')} />;

  const inBag = bag[p.id] ?? 0;
  const similar = products.filter((x) => x.id !== p.id && (x.weave === p.weave || x.colour === p.colour)).slice(0, columns);
  const details = [
    ['Fabric', p.fabric],
    ['Weave', p.weave],
    ['Colour', p.colour],
    ['Work', p.work],
    ['Length', p.length_m && `${p.length_m} metres`],
    ['Blouse', p.blouse_included === undefined ? null : p.blouse_included ? 'Unstitched blouse piece included' : 'Not included'],
    ['Occasion', p.occasions?.join(' / ')],
    ['Care', p.care],
    ['Origin', p.origin],
  ].filter(([, v]) => v);

  return (
    <ScrollView key={p.id}>
      <Stack.Screen options={{ title: p.name }} />
      <View style={styles.page}>
        <View style={styles.top}>
          <View style={styles.photoColumn}>
            <Image source={{ uri: p.image_url }} style={styles.photo} contentFit="cover" contentPosition="top" />
            {p.image_credit && <Text style={styles.credit}>{p.image_credit}</Text>}
          </View>
          <View style={styles.info}>
            <Text style={styles.name}>{p.name}</Text>
            <Price product={p} large />
            {p.description && <Text style={styles.body}>{p.description}</Text>}
            {p.stock > 0 && p.stock <= 3 && <Text style={styles.low}>Only {p.stock} left</Text>}
            {p.stock === 0 ? (
              <Button label="Sold out" disabled />
            ) : inBag ? (
              <Button label="Go to bag" onPress={() => router.navigate('/bag')} />
            ) : (
              <Button label="Add to bag" onPress={() => setQty(p.id, 1)} />
            )}
            <Button outline label={wishlist.includes(p.id) ? 'Saved to wishlist' : 'Add to wishlist'} onPress={() => toggleWish(p.id)} />
            <View>
              {details.map(([k, v]) => (
                <View key={k} style={styles.detail}>
                  <Text style={styles.key}>{k}</Text>
                  <Text style={styles.value}>{v}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
        {similar.length > 0 && (
          <>
            <SectionTitle eyebrow="More like this" title="You may also like" />
            <View style={styles.similar}>
              {similar.map((x) => (
                <ProductCard key={x.id} product={x} width={cardWidth} />
              ))}
            </View>
          </>
        )}
      </View>
      <Footer />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: 16, paddingTop: 28 },
  top: { flexDirection: 'row', flexWrap: 'wrap', gap: 48 },
  photoColumn: { flexGrow: 1, flexBasis: 320 },
  photo: { width: '100%', aspectRatio: 4 / 5, borderRadius: 18, backgroundColor: colors.line },
  credit: { fontSize: 10, color: colors.muted, marginTop: 4 },
  info: { flexGrow: 1, flexBasis: 320, gap: 14 },
  name: { fontFamily: serif, fontSize: 38, lineHeight: 42, color: colors.charcoal },
  body: { fontFamily: sans, fontSize: 15, color: colors.muted, lineHeight: 24 },
  low: { color: colors.burgundy, fontWeight: '600' },
  detail: { flexDirection: 'row', paddingVertical: 9, borderBottomWidth: 1, borderColor: colors.line },
  key: { width: 110, color: colors.muted, fontFamily: sans },
  value: { flex: 1, color: colors.charcoal, fontFamily: sans },
  similar: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
