import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Chip, Empty, MAX_WIDTH, Notice, ProductCard, useGrid } from '../../components/ui';
import { applyFilters, FILTER_GROUPS, filterOptions, SORTS } from '../../lib/filters';
import { useProducts } from '../../lib/products';
import { colors, serif } from '../../theme';

export default function Shop() {
  const params = useLocalSearchParams();
  const { products, loading, reload } = useProducts();
  const { columns, cardWidth } = useGrid();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState({});
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(SORTS[0]);
  const [panel, setPanel] = useState(null); // 'filter' | 'sort' | null

  // Arriving from "Shop by occasion / colour" on the home screen starts a fresh filter.
  useEffect(() => {
    if (!params.t) return;
    const next = {};
    for (const key of ['occasion', 'colour']) if (params[key]) next[key] = [params[key]];
    setSelected(next);
    setQuery('');
  }, [params.t]);

  const results = useMemo(() => applyFilters(products, { selected, query, sort }), [products, selected, query, sort]);
  const active = Object.entries(selected).flatMap(([key, values]) => values.map((value) => ({ key, value })));

  const toggle = (key, value) =>
    setSelected((s) => {
      const values = s[key] ?? [];
      return { ...s, [key]: values.includes(value) ? values.filter((v) => v !== value) : [...values, value] };
    });
  const clear = () => {
    setSelected({});
    setQuery('');
  };

  return (
    <View style={{ flex: 1 }}>
      <Notice />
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
              <Chip key={key + value} active label={`${value}  ✕`} onPress={() => toggle(key, value)} />
            ))}
            <Pressable accessibilityRole="button" onPress={clear}>
              <Text style={styles.link}>Clear all</Text>
            </Pressable>
          </View>
        )}
      </View>

      <FlatList
        key={columns}
        data={results}
        numColumns={columns}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProductCard product={item} width={cardWidth} />}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={styles.list}
        refreshing={loading}
        onRefresh={reload}
        ListEmptyComponent={loading ? null : <Empty title="No sarees match your choices." action="Clear all" onPress={clear} />}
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
  search: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 6, paddingHorizontal: 14, paddingVertical: 10, color: colors.charcoal },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  count: { flex: 1, color: colors.muted },
  link: { color: colors.burgundy, textDecorationLine: 'underline', padding: 6 },
  list: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: 16, gap: 20 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '80%', width: '100%', maxWidth: 620, alignSelf: 'center', backgroundColor: colors.ivory, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, gap: 12 },
  sheetTitle: { fontFamily: serif, fontSize: 20, color: colors.burgundy },
  groupTitle: { fontWeight: '600', color: colors.charcoal },
});
