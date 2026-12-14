import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { applyFilters } from '../src/lib/filters.js';

const products = JSON.parse(readFileSync(new URL('../data/products.json', import.meta.url)));

test('different filters must all match', () => {
  const found = applyFilters(products, {
    selected: { fabric: ['Silk'], occasion: ['Wedding'], colour: ['Maroon'], price: ['₹5,000 – ₹10,000'] },
  });
  assert.deepEqual(found.map((p) => p.name), ['Maroon Butta Silk']);
});

test('choices within one filter widen the result', () => {
  const found = applyFilters(products, { selected: { colour: ['Maroon', 'Black'] } });
  assert.deepEqual(found.map((p) => p.colour).sort(), ['Black', 'Black', 'Maroon']);
});

test('search needs every word', () => {
  assert.deepEqual(applyFilters(products, { query: 'banarasi black' }).map((p) => p.name), ['Black Gold Brocade']);
  assert.equal(applyFilters(products, { query: 'banarasi teal' }).length, 0);
});

test('price sorting, and sold-out sarees last by default', () => {
  const prices = applyFilters(products, { sort: 'Price: low to high' }).map((p) => p.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  assert.equal(applyFilters(products).at(-1).stock, 0);
});
