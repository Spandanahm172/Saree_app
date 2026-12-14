export const PRICE_RANGES = [
  { label: 'Under ₹3,000', min: 0, max: 2999 },
  { label: '₹3,000 – ₹5,000', min: 3000, max: 4999 },
  { label: '₹5,000 – ₹10,000', min: 5000, max: 10000 },
  { label: 'Above ₹10,000', min: 10001, max: Infinity },
];

export const FILTER_GROUPS = [
  { key: 'price', title: 'Price', values: (p) => PRICE_RANGES.filter((r) => p.price >= r.min && p.price <= r.max).map((r) => r.label) },
  { key: 'fabric', title: 'Fabric', values: (p) => [p.fabric] },
  { key: 'weave', title: 'Saree type / weave', values: (p) => [p.weave] },
  { key: 'occasion', title: 'Occasion', values: (p) => p.occasions ?? [] },
  { key: 'colour', title: 'Colour', values: (p) => [p.colour] },
  { key: 'work', title: 'Work / design', values: (p) => (p.work ? [p.work] : []) },
  { key: 'availability', title: 'Availability', values: (p) => (p.stock > 0 ? ['In stock'] : []) },
];

export const SORTS = ['Recommended', 'New arrivals', 'Price: low to high', 'Price: high to low', 'Biggest discount'];

const off = (p) => (p.mrp > p.price ? 1 - p.price / p.mrp : 0);
const newest = (a, b) => String(b.created_at).localeCompare(String(a.created_at));

const comparators = {
  Recommended: (a, b) => (b.stock > 0) - (a.stock > 0) || b.is_bestseller - a.is_bestseller || newest(a, b),
  'New arrivals': newest,
  'Price: low to high': (a, b) => a.price - b.price,
  'Price: high to low': (a, b) => b.price - a.price,
  'Biggest discount': (a, b) => off(b) - off(a),
};

// Within one group any choice may match (Red OR Blue); every group must match (colour AND price).
// Every word typed in the search box must appear somewhere in the product's details.
export function applyFilters(products, { selected = {}, query = '', sort = 'Recommended' } = {}) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return products
    .filter((p) =>
      FILTER_GROUPS.every((g) => !selected[g.key]?.length || g.values(p).some((v) => selected[g.key].includes(v))),
    )
    .filter((p) => {
      const text = [p.name, p.fabric, p.weave, p.colour, p.work, ...(p.occasions ?? [])].join(' ').toLowerCase();
      return words.every((w) => text.includes(w));
    })
    .sort(comparators[sort] ?? comparators.Recommended);
}

export function filterOptions(products, group) {
  if (group.key === 'price') {
    return PRICE_RANGES.map((r) => r.label).filter((label) => products.some((p) => group.values(p).includes(label)));
  }
  return [...new Set(products.flatMap(group.values))].sort();
}
