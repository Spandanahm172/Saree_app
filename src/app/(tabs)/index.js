import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Chip, MAX_WIDTH, Notice, ProductCard, useGrid } from '../../components/ui';
import { applyFilters, FILTER_GROUPS, filterOptions } from '../../lib/filters';
import { useProducts } from '../../lib/products';
import { colors, serif, swatches } from '../../theme';

const group = (key) => FILTER_GROUPS.find((g) => g.key === key);
// Every visit from the home screen starts with only the choice made here.
const shop = (choice) => {
  const reset = Object.fromEntries([...FILTER_GROUPS.map((g) => g.key), 'q', 'sort', 'from'].map((k) => [k, undefined]));
  router.navigate({ pathname: '/shop', params: { ...reset, ...choice } });
};

export default function Home() {
  const { products, loading, reload } = useProducts();
  const { columns, cardWidth } = useGrid();
  const newest = applyFilters(products, { sort: 'New arrivals' }).slice(0, columns * 2);
  const hero = applyFilters(products)[0];

  return (
    <ScrollView refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}>
      <Notice />
      <View style={styles.page}>
        {hero && (
          <View>
            <Image source={{ uri: hero.image_url }} style={styles.hero} contentFit="cover" />
            <View style={styles.heroText}>
              <Text style={styles.title}>The Saree Edit</Text>
              <Text style={styles.sub}>Discover timeless drapes for every occasion.</Text>
              <Button label="Shop all sarees" onPress={() => shop({})} />
            </View>
          </View>
        )}

        <Text style={styles.heading}>Shop by occasion</Text>
        <View style={styles.row}>
          {filterOptions(products, group('occasion')).map((o) => (
            <Chip key={o} label={o} onPress={() => shop({ occasion: o, from: 'home' })} />
          ))}
        </View>

        <Text style={styles.heading}>Shop by colour</Text>
        <View style={styles.row}>
          {filterOptions(products, group('colour')).map((c) => (
            <Pressable key={c} accessibilityRole="button" accessibilityLabel={`${c} sarees`} onPress={() => shop({ colour: c, from: 'home' })} style={styles.swatchItem}>
              <View style={[styles.swatch, { backgroundColor: swatches[c] ?? colors.gold }]} />
              <Text style={styles.swatchName}>{c}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.heading}>New arrivals</Text>
        <View style={styles.grid}>
          {newest.map((p) => (
            <ProductCard key={p.id} product={p} width={cardWidth} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: 16, gap: 14 },
  hero: { width: '100%', height: 260, borderRadius: 8, backgroundColor: colors.line },
  heroText: { paddingVertical: 16, gap: 8, alignItems: 'center' },
  title: { fontFamily: serif, fontSize: 30, color: colors.burgundy },
  sub: { color: colors.muted, textAlign: 'center' },
  heading: { fontFamily: serif, fontSize: 20, color: colors.charcoal, marginTop: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatchItem: { alignItems: 'center', width: 52, gap: 4 },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.line },
  swatchName: { fontSize: 11, color: colors.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 20 },
});
