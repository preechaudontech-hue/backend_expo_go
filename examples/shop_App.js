// แอปร้านค้า: เข้าสู่ระบบ แล้วดูสินค้าจากตาราง categories และ products ผ่าน API ของตัวเอง
import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const API_URL = 'https://login-api-fhjq.onrender.com'; // แก้เป็น URL ของตัวเอง (ไม่มี / ปิดท้าย)

// เรียก API พร้อมตั้งเวลารอ 60 วินาที (เซิร์ฟเวอร์ฟรีตื่นช้าในครั้งแรก)
async function callApi(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const res = await fetch(API_URL + path, { ...options, signal: controller.signal });
    const data = await res.json();
    return { ok: res.ok, data };
  } finally {
    clearTimeout(timer);
  }
}

export default function App() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [selected, setSelected] = useState(''); // '' = ทุกประเภท
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ห่อการเรียก API: แสดงสถานะกำลังโหลด และจัดการเมื่อเชื่อมต่อไม่ได้
  async function run(task) {
    setError('');
    setLoading(true);
    try {
      await task();
    } catch (e) {
      setError('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่');
    } finally {
      setLoading(false);
    }
  }

  // ดึงสินค้า ถ้าเลือกประเภทให้กรองด้วย ?category=ชื่อประเภท
  async function loadProducts(category) {
    const query = category ? '?category=' + encodeURIComponent(category) : '';
    const { ok, data } = await callApi('/api/products' + query);
    if (ok) setProducts(data.products);
    else setError(data.error);
  }

  const handleLogin = () => run(async () => {
    const { ok, data } = await callApi('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (!ok) return setError(data.error);
    setUser(data.user);
    // เข้าสู่ระบบสำเร็จ: โหลดตาราง categories และ products
    const cats = await callApi('/api/categories');
    if (cats.ok) setCategories(cats.data.categories);
    await loadProducts('');
  });

  const choose = (name) => run(async () => {
    setSelected(name);
    await loadProducts(name);
  });

  function handleLogout() {
    setUser(null);
    setPassword('');
    setCategories([]);
    setProducts([]);
    setSelected('');
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>เข้าสู่ระบบร้านค้า</Text>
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

  const chips = [{ id: 'all', name: '' }, ...categories];
  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.hello}>สวัสดี {user.name}</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logout}>ออกจากระบบ</Text>
        </TouchableOpacity>
      </View>

      {/* แถบประเภทสินค้า (ตาราง categories) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}
        contentContainerStyle={styles.chipContent}>
        {chips.map((c) => (
          <TouchableOpacity key={c.id} onPress={() => choose(c.name)} disabled={loading}
            style={[styles.chip, selected === c.name && styles.chipOn]}>
            <Text style={selected === c.name ? styles.chipTextOn : styles.chipText}>{c.name || 'ทั้งหมด'}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading && <ActivityIndicator style={{ marginTop: 16 }} />}
      {error !== '' && <Text style={styles.error}>{error}</Text>}

      {/* รายการสินค้า (ตาราง products) */}
      <FlatList
        data={products}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListEmptyComponent={!loading && <Text style={styles.hint}>ไม่มีสินค้าในประเภทนี้</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.emoji}>{item.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>{item.category}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.price}>{item.price} บาท</Text>
              <Text style={item.stock > 0 ? styles.meta : styles.out}>
                {item.stock > 0 ? 'เหลือ ' + item.stock : 'หมด'}
              </Text>
            </View>
          </View>
        )}
      />
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: '#fff', justifyContent: 'center', padding: 24, gap: 12 },
  page: { flex: 1, backgroundColor: '#f4f6f8', paddingTop: 48 },
  title: { fontSize: 26, fontWeight: 'bold', textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, fontSize: 16 },
  button: { backgroundColor: '#2f80ed', padding: 14, borderRadius: 8, alignItems: 'center' },
  disabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  hint: { color: '#666', textAlign: 'center' },
  error: { color: '#d32f2f', textAlign: 'center', margin: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16 },
  hello: { fontSize: 18, fontWeight: 'bold' },
  logout: { color: '#eb445a', fontWeight: 'bold' },
  chipRow: { flexGrow: 0, marginTop: 12 },
  chipContent: { paddingHorizontal: 16, gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd' },
  chipOn: { backgroundColor: '#2f80ed', borderColor: '#2f80ed' },
  chipText: { color: '#333' },
  chipTextOn: { color: '#fff', fontWeight: 'bold' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 10, padding: 12 },
  emoji: { fontSize: 32 },
  name: { fontSize: 16, fontWeight: 'bold' },
  meta: { color: '#666', fontSize: 13 },
  price: { fontSize: 16, fontWeight: 'bold', color: '#2f80ed' },
  out: { color: '#d32f2f', fontSize: 13, fontWeight: 'bold' },
});
