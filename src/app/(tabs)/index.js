import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Footer, SectionTitle } from '../../components/site';
import { Button, MAX_WIDTH, Notice, ProductCard, useGrid } from '../../components/ui';
import { applyFilters, FILTER_GROUPS, filterOptions } from '../../lib/filters';
import { openShop } from '../../lib/nav';
import { useProducts } from '../../lib/products';
import { colors, sans, serif, swatches } from '../../theme';

const group = (key) => FILTER_GROUPS.find((g) => g.key === key);
const fromHome = (choice) => openShop({ ...choice, from: 'home' });

export default function Home() {
  const { products, loading, reload } = useProducts();
  const { columns, cardWidth } = useGrid();
  const { width, height } = useWindowDimensions();
  const wide = width >= 900;

  const newest = applyFilters(products, { sort: 'New arrivals' }).slice(0, 12);
  const loved = products.filter((p) => p.is_bestseller).slice(0, columns);

  // Each tile uses a different saree, so the same photo isn't repeated down the page.
  const used = new Set();
  const pick = (match) => {
    const found = products.find((p) => match(p) && !used.has(p.id)) ?? products.find(match);
    if (found) used.add(found.id);
    return found;
  };
  const hero = pick((p) => p.id === 'SAR017') ?? pick(() => true);
  const feature = pick((p) => p.occasions?.includes('Wedding'));
  const occasions = ['Wedding', 'Festive', 'Office', 'Everyday'].map((o) => ({ label: o, p: pick((x) => x.occasions?.includes(o)) })).filter((x) => x.p);
  const weaves = filterOptions(products, group('weave')).map((w) => ({ label: w, p: pick((x) => x.weave === w) })).filter((x) => x.p);

  const inner = Math.min(width, MAX_WIDTH) - 32;
  const tile = wide ? Math.floor((inner - 48) / 4) : Math.floor((inner - 16) / 2);
  const circle = width >= MAX_WIDTH ? 112 : 96;

  const grid = (items) => (
    <View style={styles.grid}>
      {items.map((p) => (
        <ProductCard key={p.id} product={p} width={cardWidth} />
      ))}
    </View>
  );

  return (
    <ScrollView refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}>
      <Notice />
      {hero && (
        <View style={{ height: wide ? Math.min(Math.max(height * 0.68, 440), 640) : 440 }}>
          <Image source={{ uri: hero.image_url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={400} />
          <View style={styles.shade}>
            <View style={[styles.heroText, !wide && { alignItems: 'center' }]}>
              <Text style={styles.heroEyebrow}>The wedding and festive edit</Text>
              <Text accessibilityRole="header" style={[styles.heroTitle, !wide && { fontSize: 42, lineHeight: 46, textAlign: 'center' }]}>
                Six yards,{'\n'}a thousand stories
              </Text>
              <Pressable accessibilityRole="button" dataSet={{ gold: 'button' }} onPress={() => openShop()} style={styles.heroButton}>
                <Text style={styles.heroButtonText}>Shop all sarees</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}

      <View style={styles.page}>
        <SectionTitle eyebrow="Fresh off the loom" title="New arrivals" />
        {grid(newest)}

        <SectionTitle eyebrow="Dressed for the day" title="Shop by occasion" />
        <View style={styles.grid}>
          {occasions.map(({ label, p }) => (
            <Pressable key={label} accessibilityRole="link" accessibilityLabel={`${label} sarees`} onPress={() => fromHome({ occasion: label })} dataSet={{ gold: 'frame' }} style={[styles.tile, { width: tile, height: tile * 1.4 }]}>
              <Image source={{ uri: p.image_url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
              <View style={styles.tileLabel}>
                <Text style={styles.tileText}>{label}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        <SectionTitle eyebrow="Know your weave" title="Our weaves" />
        <View style={styles.circles}>
          {weaves.map(({ label, p }) => (
            <Pressable key={label} accessibilityRole="link" accessibilityLabel={`${label} sarees`} onPress={() => fromHome({ weave: label })} style={{ alignItems: 'center', gap: 10, width: circle }}>
              <View dataSet={{ gold: 'frame' }} style={{ width: circle, height: circle, borderRadius: circle / 2 }}>
                <Image source={{ uri: p.image_url }} style={{ width: circle, height: circle, borderRadius: circle / 2, backgroundColor: colors.line }} contentFit="cover" transition={300} />
              </View>
              <Text style={styles.circleText}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {feature && (
        <View style={styles.band}>
          <View style={[styles.page, styles.feature, !wide && { flexDirection: 'column' }]}>
            <Image source={{ uri: feature.image_url }} style={[styles.featurePhoto, { width: wide ? Math.min((inner - 40) / 2, 420) : inner }]} contentFit="cover" transition={300} />
            <View style={[styles.featureText, wide && { flex: 1 }]}>
              <Text style={styles.featureEyebrow}>Look of the week</Text>
              <Text style={styles.featureTitle}>{feature.name}</Text>
              <Text style={styles.featureBody}>{feature.description}</Text>
              <Button label="View this saree" outline onPress={() => router.push(`/product/${feature.id}`)} />
            </View>
          </View>
        </View>
      )}

      <View style={styles.page}>
        {loved.length > 0 && (
          <>
            <SectionTitle eyebrow="Our most loved" title="Bestsellers" />
            {grid(loved)}
          </>
        )}

        <SectionTitle eyebrow="Find your shade" title="Shop by colour" />
        <View style={styles.circles}>
          {filterOptions(products, group('colour')).map((c) => (
            <Pressable key={c} accessibilityRole="button" accessibilityLabel={`${c} sarees`} onPress={() => fromHome({ colour: c })} style={styles.swatchItem}>
              <View style={[styles.swatch, { backgroundColor: swatches[c] ?? colors.gold }]} />
              <Text style={styles.swatchName}>{c}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Footer />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, rowGap: 28 },
  shade: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(32,14,18,0.42)' },
  heroText: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', alignItems: 'flex-start', padding: 24, paddingBottom: 48, gap: 14 },
  heroEyebrow: { fontFamily: sans, fontSize: 13, letterSpacing: 3, textTransform: 'uppercase', color: '#F1DFB8' },
  heroTitle: { fontFamily: serif, fontSize: 66, lineHeight: 68, color: '#FFFDF8' },
  heroButton: { marginTop: 8, backgroundColor: colors.gold, paddingHorizontal: 30, paddingVertical: 14, borderRadius: 30 },
  heroButtonText: { fontFamily: sans, fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: colors.charcoal },
  tile: { borderRadius: 16, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: colors.line },
  tileLabel: { backgroundColor: 'rgba(32,14,18,0.55)', paddingVertical: 12, alignItems: 'center' },
  tileText: { fontFamily: serif, fontSize: 24, color: '#FFFDF8' },
  circles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 22 },
  circleText: { fontFamily: serif, fontSize: 18, color: colors.charcoal, textAlign: 'center' },
  band: { backgroundColor: colors.sand, marginTop: 56, paddingVertical: 40 },
  feature: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 56 },
  featurePhoto: { aspectRatio: 4 / 5, borderTopLeftRadius: 200, borderTopRightRadius: 200, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, backgroundColor: colors.line },
  featureText: { alignItems: 'center', gap: 14, paddingHorizontal: 8 },
  featureEyebrow: { fontFamily: serif, fontStyle: 'italic', fontSize: 20, color: colors.gold },
  featureTitle: { fontFamily: serif, fontSize: 40, lineHeight: 44, color: colors.charcoal, textAlign: 'center' },
  featureBody: { fontFamily: sans, fontSize: 15, lineHeight: 24, color: colors.muted, textAlign: 'center', maxWidth: 420 },
  swatchItem: { alignItems: 'center', width: 58, gap: 6 },
  swatch: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: colors.line },
  swatchName: { fontFamily: sans, fontSize: 12, color: colors.muted },
});
