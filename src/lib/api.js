// The app talks only to our API. No database address or password is ever in the app.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

export async function getProducts() {
  const response = await fetch(`${API_URL}/products`);
  if (!response.ok) throw new Error(`Server replied ${response.status}`);
  return response.json();
}

export async function placeOrder(order) {
  const response = await fetch(`${API_URL}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  }).catch(() => {
    throw new Error('Could not reach the shop. Check your connection and try again.');
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof body.detail === 'string' ? body.detail : 'Please check your details and try again.');
  }
  return body;
}

// Anonymous activity for the dashboards: 'view', 'wishlist_add' or 'bag_add'.
// A failure here is ignored so it never gets in the shopper's way.
export function track(type, productId) {
  if (!API_URL) return;
  fetch(`${API_URL}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, product_id: productId }),
  }).catch(() => {});
}
