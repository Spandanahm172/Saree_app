import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useProducts } from '../lib/products';
import { useStore } from '../lib/store';
import { colors, discount, rupees, serif } from '../theme';

export const MAX_WIDTH = 1100;

export function useGrid() {
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const columns = width >= 900 ? 4 : width >= 620 ? 3 : 2;
  return { columns, cardWidth: Math.floor((width - 32 - (columns - 1) * 12) / columns) };
}

export function Chip({ label, active, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && { color: colors.paper }]}>{label}</Text>
    </Pressable>
  );
}

export function Button({ label, onPress, outline, disabled, style }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, outline && styles.buttonOutline, disabled && { opacity: 0.45 }, style]}
    >
      <Text style={[styles.buttonText, outline && { color: colors.burgundy }]}>{label}</Text>
    </Pressable>
  );
}

export function Price({ product, large }) {
  const off = discount(product);
  return (
    <Text style={[styles.price, large && { fontSize: 22 }]}>
      {rupees(product.price)}
      {off > 0 && (
        <Text style={styles.mrp}>
          {'  '}
          <Text style={{ textDecorationLine: 'line-through' }}>{rupees(product.mrp)}</Text> {off}% off
        </Text>
      )}
    </Text>
  );
}

export function ProductCard({ product, width }) {
  const { wishlist, toggleWish } = useStore();
  const saved = wishlist.includes(product.id);
  return (
    <View style={{ width }}>
      <Pressable accessibilityRole="link" accessibilityLabel={product.name} onPress={() => router.push(`/product/${product.id}`)}>
        <Image source={{ uri: product.image_url }} style={[styles.photo, { width, height: width * 1.3 }]} contentFit="cover" transition={150} />
        {product.stock === 0 && <Text style={styles.badge}>Sold out</Text>}
        <Text numberOfLines={1} style={styles.name}>{product.name}</Text>
        <Text numberOfLines={1} style={styles.meta}>{product.weave} · {product.fabric}</Text>
        <Price product={product} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={saved ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        onPress={() => toggleWish(product.id)}
        style={styles.heart}
      >
        <Text style={{ fontSize: 18, color: colors.burgundy }}>{saved ? '♥' : '♡'}</Text>
      </Pressable>
    </View>
  );
}

export function Notice() {
  const { demo, error, reload } = useProducts();
  if (error) {
    return (
      <Pressable onPress={reload} style={styles.notice}>
        <Text style={styles.noticeText}>Couldn’t load sarees: {error}. Tap to try again.</Text>
      </Pressable>
    );
  }
  if (!demo) return null;
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>Sample catalogue. Connect your database to show your own sarees.</Text>
    </View>
  );
}

export function Empty({ title, action, onPress }) {
  return (
    <View style={{ alignItems: 'center', padding: 48, gap: 16 }}>
      <Text style={{ fontFamily: serif, fontSize: 18, color: colors.charcoal, textAlign: 'center' }}>{title}</Text>
      {action && <Button label={action} onPress={onPress} outline />}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.paper },
  chipActive: { backgroundColor: colors.burgundy, borderColor: colors.burgundy },
  chipText: { color: colors.charcoal, fontSize: 13 },
  button: { backgroundColor: colors.burgundy, borderWidth: 1, borderColor: colors.burgundy, borderRadius: 4, paddingVertical: 13, paddingHorizontal: 20, alignItems: 'center' },
  buttonOutline: { backgroundColor: 'transparent' },
  buttonText: { color: colors.paper, fontWeight: '600' },
  photo: { borderRadius: 6, backgroundColor: colors.line },
  name: { fontFamily: serif, fontSize: 15, color: colors.charcoal, marginTop: 8 },
  meta: { fontSize: 12, color: colors.muted, marginVertical: 2 },
  price: { fontSize: 15, fontWeight: '600', color: colors.charcoal },
  mrp: { fontSize: 12, fontWeight: '400', color: colors.muted },
  heart: { position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 17, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 8, left: 8, backgroundColor: colors.charcoal, color: colors.paper, fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 3 },
  notice: { backgroundColor: colors.gold, padding: 8 },
  noticeText: { fontSize: 12, textAlign: 'center', color: colors.charcoal },
});
