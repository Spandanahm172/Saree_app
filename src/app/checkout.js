import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SectionTitle } from '../components/site';
import { Button, Empty } from '../components/ui';
import { API_URL, placeOrder } from '../lib/api';
import { useProducts } from '../lib/products';
import { useStore } from '../lib/store';
import { colors, rupees, serif } from '../theme';

const FIELDS = [
  { key: 'name', label: 'Full name', check: /^.{2,80}$/, error: 'Enter your name', autoComplete: 'name' },
  { key: 'phone', label: 'Mobile number', check: /^[6-9][0-9]{9}$/, error: 'Enter a 10-digit mobile number', autoComplete: 'tel', keyboardType: 'phone-pad', maxLength: 10 },
  { key: 'address', label: 'Address', check: /^.{10,300}$/, error: 'Enter your house, street and area', autoComplete: 'street-address' },
  { key: 'city', label: 'City', check: /^.{2,60}$/, error: 'Enter your city' },
  { key: 'state', label: 'State', check: /^.{2,60}$/, error: 'Enter your state' },
  { key: 'pincode', label: 'PIN code', check: /^[1-9][0-9]{5}$/, error: 'Enter a 6-digit PIN code', autoComplete: 'postal-code', keyboardType: 'number-pad', maxLength: 6 },
];

const newRequestId = () => Array.from({ length: 32 }, () => Math.floor(Math.random() * 36).toString(36)).join('');

export default function Checkout() {
  const { products, reload } = useProducts();
  const { bag, clearBag } = useStore();
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState(null);
  const [sending, setSending] = useState(false);

  const items = products
    .filter((p) => bag[p.id] && p.stock > 0)
    .map((p) => ({ ...p, qty: Math.min(bag[p.id], p.stock, 5) }));
  const total = items.reduce((sum, p) => sum + p.price * p.qty, 0);
  // The same bag keeps the same id, so retrying after a lost connection can't order twice.
  const signature = items.map((p) => `${p.id}x${p.qty}`).join();
  const requestId = useMemo(newRequestId, [signature]);

  if (!items.length) return <Empty title="Your bag is empty." action="Browse sarees" onPress={() => router.replace('/shop')} />;

  const submit = async () => {
    const customer = Object.fromEntries(FIELDS.map((f) => [f.key, (form[f.key] ?? '').trim()]));
    const found = Object.fromEntries(FIELDS.filter((f) => !f.check.test(customer[f.key])).map((f) => [f.key, f.error]));
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length) return;

    setSending(true);
    try {
      const receipt = API_URL
        ? await placeOrder({
            request_id: requestId,
            customer,
            items: items.map((p) => ({ product_id: p.id, quantity: p.qty })),
            expected_total: total,
          })
        : { order_number: 'DEMO', total };
      clearBag();
      router.replace({ pathname: '/order-success', params: { number: receipt.order_number, total: receipt.total } });
      reload();
    } catch (e) {
      setProblem(e.message);
      setSending(false);
      reload();
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <SectionTitle title="Checkout" />
        <Text style={styles.notice}>Test checkout: no payment is taken. Please use made-up details.</Text>

        <Text style={styles.heading}>Your order</Text>
        {items.map((p) => (
          <View key={p.id} style={styles.line}>
            <Text style={styles.lineName}>{p.name} × {p.qty}</Text>
            <Text style={styles.lineName}>{rupees(p.price * p.qty)}</Text>
          </View>
        ))}
        <View style={[styles.line, styles.total]}>
          <Text style={styles.heading}>Total</Text>
          <Text style={styles.heading}>{rupees(total)}</Text>
        </View>

        <Text style={styles.heading}>Delivery details</Text>
        {FIELDS.map(({ key, label, check, error, ...input }) => (
          <View key={key} style={{ gap: 4 }}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
              {...input}
              accessibilityLabel={label}
              value={form[key] ?? ''}
              onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))}
              style={[styles.input, errors[key] && { borderColor: colors.burgundy }]}
            />
            {errors[key] && <Text style={styles.error}>{errors[key]}</Text>}
          </View>
        ))}

        {problem && <Text accessibilityRole="alert" style={styles.error}>{problem}</Text>}
        <Button label={sending ? 'Placing order…' : 'Place test order'} disabled={sending} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 16, gap: 12 },
  notice: { backgroundColor: colors.gold, padding: 10, borderRadius: 6, textAlign: 'center', color: colors.charcoal },
  heading: { fontFamily: serif, fontSize: 18, color: colors.charcoal },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  lineName: { color: colors.charcoal },
  total: { borderTopWidth: 1, borderColor: colors.line, paddingTop: 10, marginBottom: 8 },
  label: { fontSize: 13, color: colors.muted },
  input: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10, color: colors.charcoal },
  error: { color: colors.burgundy, fontSize: 13 },
});
