// แอปจัดการสินค้า: เข้าสู่ระบบ → ดูสินค้า → เพิ่ม / แก้ / ลบ ผ่าน API (ต้องส่ง token)
import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const API_URL = 'https://login-api-fhjq.onrender.com'; // แก้เป็น URL ของตัวเอง (ไม่มี / ปิดท้าย)

// เรียก API พร้อมตั้งเวลารอ 60 วินาที ถ้ามี token จะแนบ header Authorization ให้
async function callApi(path, { method = 'GET', body, token } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  try {
    const res = await fetch(API_URL + path, {
      method, headers, body: body ? JSON.stringify(body) : undefined, signal: controller.signal,
    });
    const data = await res.json();
    return { ok: res.ok, data };
  } finally {
    clearTimeout(timer);
  }
}

const EMPTY_FORM = { id: null, name: '', price: '', stock: '', emoji: '📦', category: '' };

export default function App() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [user, setUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(null); // null = หน้ารายการ, มีค่า = หน้าฟอร์ม
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function run(task) {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await task();
    } catch (e) {
      setError('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่');
    } finally {
      setLoading(false);
    }
  }

  async function loadAll() {
    const cats = await callApi('/api/categories');
    if (cats.ok) setCategories(cats.data.categories);
    const prods = await callApi('/api/products');
    if (prods.ok) setProducts(prods.data.products);
  }

  const handleLogin = () => run(async () => {
    const { ok, data } = await callApi('/api/login', { method: 'POST', body: { username, password } });
    if (!ok) return setError(data.error);
    setToken(data.token);
    setUser(data.user);
    await loadAll();
  });

  // บันทึก: ไม่มี id = เพิ่มใหม่ (POST), มี id = แก้ไข (PUT)
  const handleSave = () => run(async () => {
    const body = {
      name: form.name,
      price: Number(form.price),
      stock: Number(form.stock || 0),
      emoji: form.emoji,
      category: form.category, // id ของประเภท
    };
    const path = form.id ? '/api/products/' + form.id : '/api/products';
    const { ok, data } = await callApi(path, { method: form.id ? 'PUT' : 'POST', body, token });
    if (!ok) return setError(data.error);
    setForm(null);
    setNotice(form.id ? 'แก้ไขแล้ว' : 'เพิ่มสินค้าแล้ว');
    await loadAll();
  });

  const handleDelete = () => run(async () => {
    const { ok, data } = await callApi('/api/products/' + form.id, { method: 'DELETE', token });
    if (!ok) return setError(data.error);
    setForm(null);
    setNotice('ลบสินค้าแล้ว');
    await loadAll();
  });

  function openForm(p) {
    setError('');
    setNotice('');
    if (!p) return setForm({ ...EMPTY_FORM, category: categories[0] ? categories[0].id : '' });
    setForm({ id: p.id, name: p.name, price: String(p.price), stock: String(p.stock), emoji: p.emoji, category: p.categoryId });
  }

  function handleLogout() {
    setUser(null);
    setToken('');
    setPassword('');
    setForm(null);
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>จัดการสินค้า</Text>
        <TextInput style={styles.input} placeholder="ชื่อผู้ใช้" autoCapitalize="none"
          value={username} onChangeText={setUsername} />
        <TextInput style={styles.input} placeholder="รหัสผ่าน" secureTextEntry
          value={password} onChangeText={setPassword} />
        <TouchableOpacity style={[styles.button, loading && styles.disabled]} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>เข้าสู่ระบบ</Text>}
        </TouchableOpacity>
        {loading && <Text style={styles.hint}>ครั้งแรกอาจใช้เวลาถึง 1 นาที</Text>}
        {error !== '' && <Text style={styles.error}>{error}</Text>}
        <StatusBar style="auto" />
      </View>
    );
  }

  if (form) {
    const set = (key) => (value) => setForm({ ...form, [key]: value });
    return (
      <ScrollView contentContainerStyle={styles.formPage}>
        <Text style={styles.title}>{form.id ? 'แก้ไขสินค้า' : 'เพิ่มสินค้า'}</Text>
        <Text style={styles.label}>ชื่อสินค้า</Text>
        <TextInput style={styles.input} value={form.name} onChangeText={set('name')} placeholder="เช่น ปากกาลูกลื่น" />
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>ราคา (บาท)</Text>
            <TextInput style={styles.input} value={form.price} onChangeText={set('price')} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>คงเหลือ</Text>
            <TextInput style={styles.input} value={form.stock} onChangeText={set('stock')} keyboardType="numeric" />
          </View>
          <View style={{ width: 70 }}>
            <Text style={styles.label}>อีโมจิ</Text>
            <TextInput style={styles.input} value={form.emoji} onChangeText={set('emoji')} />
          </View>
        </View>
        <Text style={styles.label}>ประเภท</Text>
        <View style={styles.chips}>
          {categories.map((c) => (
            <TouchableOpacity key={c.id} onPress={() => set('category')(c.id)}
              style={[styles.chip, form.category === c.id && styles.chipOn]}>
              <Text style={form.category === c.id ? styles.chipTextOn : styles.chipText}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {error !== '' && <Text style={styles.error}>{error}</Text>}
        <TouchableOpacity style={[styles.button, loading && styles.disabled]} onPress={handleSave} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>บันทึก</Text>}
        </TouchableOpacity>
        {form.id && (
          <TouchableOpacity style={[styles.button, styles.danger]} onPress={handleDelete} disabled={loading}>
            <Text style={styles.buttonText}>ลบสินค้านี้</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={() => setForm(null)} disabled={loading}>
          <Text style={styles.link}>ยกเลิก</Text>
        </TouchableOpacity>
        <StatusBar style="auto" />
      </ScrollView>
    );
  }

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.hello}>สวัสดี {user.name}</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logoutText}>ออกจากระบบ</Text>
        </TouchableOpacity>
      </View>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TouchableOpacity style={styles.button} onPress={() => openForm(null)}>
          <Text style={styles.buttonText}>+ เพิ่มสินค้า</Text>
        </TouchableOpacity>
      </View>
      {notice !== '' && <Text style={styles.notice}>{notice}</Text>}
      {error !== '' && <Text style={styles.error}>{error}</Text>}
      {loading && <ActivityIndicator style={{ marginTop: 12 }} />}
      <FlatList
        data={products}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListEmptyComponent={!loading && <Text style={styles.hint}>ยังไม่มีสินค้า กด + เพิ่มสินค้า</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => openForm(item)}>
            <Text style={styles.emoji}>{item.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>{item.category} · คงเหลือ {item.stock}</Text>
            </View>
            <Text style={styles.price}>{item.price} บาท</Text>
          </TouchableOpacity>
        )}
      />
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: '#fff', justifyContent: 'center', padding: 24, gap: 12 },
  page: { flex: 1, backgroundColor: '#f4f6f8', paddingTop: 48 },
  formPage: { padding: 24, paddingTop: 56, gap: 8, backgroundColor: '#fff', flexGrow: 1 },
  title: { fontSize: 26, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  label: { color: '#444', fontWeight: 'bold', marginTop: 4 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, fontSize: 16 },
  row: { flexDirection: 'row', gap: 8 },
  button: { backgroundColor: '#2f80ed', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  danger: { backgroundColor: '#eb445a' },
  disabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  hint: { color: '#666', textAlign: 'center' },
  notice: { color: '#2e7d32', textAlign: 'center', marginTop: 8 },
  error: { color: '#d32f2f', textAlign: 'center', margin: 8 },
  link: { color: '#2f80ed', textAlign: 'center', marginTop: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16 },
  hello: { fontSize: 18, fontWeight: 'bold' },
  logoutText: { color: '#eb445a', fontWeight: 'bold' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd' },
  chipOn: { backgroundColor: '#2f80ed', borderColor: '#2f80ed' },
  chipText: { color: '#333' },
  chipTextOn: { color: '#fff', fontWeight: 'bold' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 10, padding: 12 },
  emoji: { fontSize: 32 },
  name: { fontSize: 16, fontWeight: 'bold' },
  meta: { color: '#666', fontSize: 13 },
  price: { fontSize: 16, fontWeight: 'bold', color: '#2f80ed' },
});
