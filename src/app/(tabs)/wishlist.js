import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SectionTitle } from '../../components/site';
import { Empty, MAX_WIDTH, ProductCard, useGrid } from '../../components/ui';
import { useProducts } from '../../lib/products';
import { useStore } from '../../lib/store';

export default function Wishlist() {
  const { products } = useProducts();
  const { wishlist } = useStore();
  const { cardWidth } = useGrid();
  const saved = products.filter((p) => wishlist.includes(p.id));

  if (!saved.length) return <Empty title="Sarees you save will appear here." action="Browse sarees" onPress={() => router.navigate('/shop')} />;

  return (
    <ScrollView>
      <SectionTitle eyebrow="Saved for later" title="Your wishlist" />
      <View style={{ width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 16, rowGap: 28 }}>
        {saved.map((p) => (
          <ProductCard key={p.id} product={p} width={cardWidth} />
        ))}
      </View>
    </ScrollView>
  );
}
