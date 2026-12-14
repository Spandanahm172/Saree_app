// Header, footer and section titles that give the website its shop-like frame.
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { openShop } from '../lib/nav';
import { useStore } from '../lib/store';
import { colors, sans, serif } from '../theme';
import { Icon } from './Icon';

const MENU = [
  { label: 'All sarees', choice: {} },
  { label: 'New arrivals', choice: { sort: 'New arrivals' } },
  { label: 'Silk', choice: { fabric: 'Silk' } },
  { label: 'Cotton', choice: { fabric: 'Cotton' } },
  { label: 'Banarasi', choice: { weave: 'Banarasi' } },
  { label: 'Kanjivaram', choice: { weave: 'Kanjivaram' } },
  { label: 'Sambalpuri', choice: { weave: 'Sambalpuri' } },
  { label: 'Bandhani', choice: { weave: 'Bandhani' } },
];

function IconLink({ name, label, count, onPress }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={count ? `${label}, ${count} items` : label} onPress={onPress} style={styles.iconLink}>
      <Icon name={name} color={colors.charcoal} />
      {count > 0 && <Text style={styles.count}>{count}</Text>}
    </Pressable>
  );
}

export function SiteHeader() {
  const wide = useWindowDimensions().width >= 900;
  const { wishlist, bag } = useStore();
  const inBag = Object.values(bag).reduce((a, b) => a + b, 0);

  const logo = (
    <Pressable accessibilityRole="link" accessibilityLabel="PS home" onPress={() => router.navigate('/')}>
      <Text dataSet={{ gold: 'text' }} style={[styles.logo, !wide && { fontSize: 32 }]}>PS</Text>
    </Pressable>
  );
  const icons = (
    <View style={styles.icons}>
      <IconLink name="search" label="Search" onPress={() => openShop()} />
      <IconLink name="heart" label="Wishlist" count={wishlist.length} onPress={() => router.navigate('/wishlist')} />
      <IconLink name="bag" label="Bag" count={inBag} onPress={() => router.navigate('/bag')} />
    </View>
  );
  const menu = MENU.map((m) => (
    <Pressable key={m.label} accessibilityRole="link" onPress={() => openShop(m.choice)}>
      <Text style={styles.menuText}>{m.label}</Text>
    </Pressable>
  ));

  return (
    <View>
      <View style={styles.announce}>
        <Text style={styles.announceText}>Test store · no payment is taken</Text>
      </View>
      <View style={styles.header}>
        {wide ? (
          <View style={styles.wideRow}>
            {logo}
            <View style={styles.wideMenu}>{menu}</View>
            {icons}
          </View>
        ) : (
          <>
            <View style={styles.narrowRow}>
              {logo}
              {icons}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.narrowMenu}>
              {menu}
            </ScrollView>
          </>
        )}
      </View>
      <View dataSet={{ gold: 'line' }} style={styles.goldLine} />
    </View>
  );
}

export function SectionTitle({ eyebrow, title }) {
  return (
    <View style={styles.section}>
      {eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      <View dataSet={{ gold: 'line' }} style={styles.divider} />
    </View>
  );
}

export function Footer() {
  return (
    <View style={styles.footer}>
      <View dataSet={{ gold: 'line' }} style={styles.footerEdge} />
      <Text dataSet={{ gold: 'text' }} style={styles.footerLogo}>PS</Text>
      <Text style={styles.footerLine}>Sarees for weddings, work and every day.</Text>
      <View style={styles.footerLinks}>
        {MENU.slice(0, 4).map((m) => (
          <Pressable key={m.label} accessibilityRole="link" onPress={() => openShop(m.choice)}>
            <Text style={styles.footerLink}>{m.label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.footerSmall}>Test site with sample prices.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  announce: { backgroundColor: colors.burgundy, paddingVertical: 8, alignItems: 'center' },
  announceText: { color: '#F7E7B0', fontFamily: sans, fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase' },
  header: { backgroundColor: colors.ivory },
  goldLine: { height: 2, backgroundColor: colors.gold },
  divider: { width: 72, height: 2, marginTop: 8, backgroundColor: colors.gold },
  footerEdge: { position: 'absolute', top: 0, left: 0, right: 0, height: 3, backgroundColor: colors.gold },
  wideRow: { flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: 1240, alignSelf: 'center', paddingHorizontal: 24, height: 84, gap: 24 },
  wideMenu: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 24 },
  narrowRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10 },
  narrowMenu: { paddingHorizontal: 16, paddingVertical: 10, gap: 20 },
  logo: { fontFamily: serif, fontSize: 44, letterSpacing: 2, color: colors.gold, fontWeight: '600' },
  menuText: { fontFamily: sans, fontSize: 14, letterSpacing: 0.6, color: colors.charcoal, paddingVertical: 4 },
  icons: { flexDirection: 'row', gap: 6 },
  iconLink: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  count: { position: 'absolute', top: 0, right: 0, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.burgundy, color: colors.ivory, fontSize: 10, lineHeight: 16, textAlign: 'center', fontFamily: sans },
  section: { alignItems: 'center', gap: 4, marginTop: 48, marginBottom: 22, paddingHorizontal: 16 },
  eyebrow: { fontFamily: serif, fontStyle: 'italic', fontSize: 18, color: colors.gold },
  sectionTitle: { fontFamily: serif, fontSize: 36, color: colors.charcoal, textAlign: 'center' },
  footer: { backgroundColor: colors.burgundy, paddingVertical: 44, paddingHorizontal: 20, alignItems: 'center', gap: 12, marginTop: 56 },
  footerLogo: { fontFamily: serif, fontSize: 30, letterSpacing: 6, color: colors.ivory },
  footerLine: { fontFamily: serif, fontStyle: 'italic', fontSize: 18, color: colors.ivory },
  footerLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 22 },
  footerLink: { fontFamily: sans, fontSize: 13, color: colors.ivory },
  footerSmall: { fontFamily: sans, fontSize: 11, color: '#E3CFCF', textAlign: 'center', maxWidth: 520 },
});
