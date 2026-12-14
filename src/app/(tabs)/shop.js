import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Footer, SectionTitle } from '../../components/site';
import { Button, Chip, Empty, MAX_WIDTH, Notice, ProductCard, useGrid } from '../../components/ui';
import { applyFilters, FILTER_GROUPS, filterOptions, SORTS } from '../../lib/filters';
import { useProducts } from '../../lib/products';
import { colors, sans, serif } from '../../theme';

export default function Shop() {
  const params = useLocalSearchParams();
  const { products, loading, reload } = useProducts();
  const { columns, cardWidth } = useGrid();
  const insets = useSafeAreaInsets();
  const [panel, setPanel] = useState(null); // 'filter' | 'sort' | null

  // The address holds the filters, search and sort, so Back, Refresh and shared links all match the screen.
  const selected = useMemo(() => {
    const found = {};
    for (const g of FILTER_GROUPS) if (params[g.key]) found[g.key] = String(params[g.key]).split('|');
    return found;
  }, [params]);
  const query = params.q ? String(params.q) : '';
  const sort = SORTS.includes(params.sort) ? params.sort : SORTS[0];

  const filterParams = (next) =>
    Object.fromEntries(FILTER_GROUPS.map((g) => [g.key, next[g.key]?.length ? next[g.key].join('|') : undefined]));
  const setQuery = (q) => router.setParams({ q: q || undefined });
  const setSort = (s) => router.setParams({ sort: s === SORTS[0] ? undefined : s });

  const results = useMemo(() => applyFilters(products, { selected, query, sort }), [products, selected, query, sort]);
  const active = Object.entries(selected).flatMap(([key, values]) => values.map((value) => ({ key, value })));

  const without = (key, value) => {
    const values = selected[key] ?? [];
    return { ...selected, [key]: values.includes(value) ? values.filter((v) => v !== value) : [...values, value] };
  };
  const toggle = (key, value) => router.setParams(filterParams(without(key, value)));
  const clear = () => router.setParams({ ...filterParams({}), q: undefined, from: undefined });

  // Removing the last filter returns a shopper who came from the home screen to the home screen.
  const removeFilters = (next) => {
    const nothingLeft = Object.values(next).every((v) => !v.length);
    const cameFromHome = params.from === 'home';
    if (!nothingLeft || !cameFromHome) return router.setParams(filterParams(next));
    clear();
    setTimeout(() => (router.canGoBack() ? router.back() : router.replace('/')), 0);
  };

  return (
    <View style={{ flex: 1 }}>
      <Notice />
      <FlatList
        key={columns}
        data={results}
        numColumns={columns}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProductCard product={item} width={cardWidth} />}
        columnWrapperStyle={styles.gridRow}
        refreshing={loading}
        onRefresh={reload}
        ListFooterComponent={<Footer />}
        ListEmptyComponent={loading ? null : <Empty title="No sarees match your choices." action="Clear all" onPress={clear} />}
        // An element, not a function, so the search box keeps its focus while typing.
        ListHeaderComponent={
          <>
      <SectionTitle eyebrow="The collection" title={active.length === 1 ? `${active[0].value} sarees` : 'All sarees'} />
      <View style={styles.bar}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search silk, maroon, wedding…"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Search sarees"
          autoCorrect={false}
          style={styles.search}
        />
        <View style={styles.row}>
          <Text style={styles.count}>{results.length} {results.length === 1 ? 'saree' : 'sarees'}</Text>
          <Chip label={active.length ? `Filter (${active.length})` : 'Filter'} onPress={() => setPanel('filter')} />
          <Chip label={`Sort: ${sort}`} onPress={() => setPanel('sort')} />
        </View>
        {active.length > 0 && (
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {active.map(({ key, value }) => (
              <Chip key={key + value} active label={`${value}  ✕`} onPress={() => removeFilters(without(key, value))} />
            ))}
            <Pressable accessibilityRole="button" onPress={() => removeFilters({})}>
              <Text style={styles.link}>Clear all</Text>
            </Pressable>
          </View>
        )}
      </View>
          </>
        }
      />

      <Modal visible={panel !== null} transparent animationType="slide" onRequestClose={() => setPanel(null)}>
        <View style={styles.backdrop}>
          <Pressable style={{ flex: 1 }} accessibilityLabel="Close" onPress={() => setPanel(null)} />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.sheetTitle}>{panel === 'sort' ? 'Sort by' : 'Filters'}</Text>
            <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 12 }}>
              {panel === 'sort' &&
                SORTS.map((s) => (
                  <Chip key={s} label={s} active={s === sort} onPress={() => { setSort(s); setPanel(null); }} />
                ))}
              {panel === 'filter' &&
                FILTER_GROUPS.map((g) => (
                  <View key={g.key} style={{ gap: 8 }}>
                    <Text style={styles.groupTitle}>{g.title}</Text>
                    <View style={[styles.row, { flexWrap: 'wrap' }]}>
                      {filterOptions(products, g).map((v) => (
                        <Chip key={v} label={v} active={selected[g.key]?.includes(v)} onPress={() => toggle(g.key, v)} />
                      ))}
                    </View>
                  </View>
                ))}
            </ScrollView>
            {panel === 'filter' && (
              <View style={styles.row}>
                <Button label="Clear all" outline onPress={clear} />
                <Button label={`Show ${results.length}`} onPress={() => setPanel(null)} style={{ flex: 1 }} />
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: 16, paddingBottom: 4, gap: 10 },
  search: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 30, paddingHorizontal: 20, paddingVertical: 12, color: colors.charcoal, fontFamily: sans },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  count: { flex: 1, color: colors.muted, fontFamily: sans },
  link: { color: colors.burgundy, textDecorationLine: 'underline', padding: 6 },
  gridRow: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 16, gap: 16, marginTop: 28 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '80%', width: '100%', maxWidth: 620, alignSelf: 'center', backgroundColor: colors.ivory, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, gap: 12 },
  sheetTitle: { fontFamily: serif, fontSize: 20, color: colors.burgundy },
  groupTitle: { fontWeight: '600', color: colors.charcoal },
});
