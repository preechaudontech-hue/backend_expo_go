// เส้นทางร้านค้า: ประเภทสินค้า (/api/categories) และ สินค้า (/api/products)
// ใช้ฐานข้อมูล MongoDB เดียวกับระบบ login (ต้องตั้ง MONGODB_URI)
const express = require('express');
const mongoose = require('mongoose');
const Category = require('./Category');
const Product = require('./Product');
const requireAuth = require('./auth');

const router = express.Router();

// ไม่มีฐานข้อมูล = ตอบ 503 แทนที่จะรอค้าง (ใช้กับเส้นทางร้านค้าเท่านั้น)
router.use(['/categories', '/products'], (_req, res, next) => {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ error: 'ระบบร้านค้าต้องใช้ฐานข้อมูล (ยังไม่ได้ตั้ง MONGODB_URI)' });
  next();
});

// ส่งสินค้ากลับเป็นรูปแบบที่แอปใช้ง่าย: category เป็นชื่อประเภท, categoryId เป็น id
function shape(p) {
  const o = p.toObject();
  const cat = o.category && o.category.name ? o.category : null;
  return {
    id: String(o._id), name: o.name, price: o.price, stock: o.stock, emoji: o.emoji, description: o.description,
    category: cat ? cat.name : '', categoryId: String(cat ? cat._id : o.category),
  };
}
const catShape = (c) => ({ id: String(c._id), name: c.name, description: c.description });

// ตอบ error ให้อ่านง่าย: ข้อมูลไม่ถูกต้อง 400, ชื่อซ้ำ 409
function fail(res, e) {
  if (e.name === 'ValidationError') return res.status(400).json({ error: Object.values(e.errors).map((x) => x.message).join(', ') });
  if (e.code === 11000) return res.status(409).json({ error: 'ชื่อนี้มีอยู่แล้ว' });
  if (e.name === 'CastError') return res.status(400).json({ error: 'id ไม่ถูกต้อง' });
  console.error(e);
  res.status(500).json({ error: 'เซิร์ฟเวอร์มีปัญหา' });
}

// ---------- ประเภทสินค้า ----------
router.get('/categories', async (_req, res) => {
  try { res.json({ categories: (await Category.find().sort('name')).map(catShape) }); } catch (e) { fail(res, e); }
});
// ชื่อประเภทห้ามซ้ำ (ตรวจในโค้ด เพราะนักเรียนสร้าง collection เองโดยไม่มี unique index)
async function nameTaken(name, exceptId) {
  if (typeof name !== 'string' || !name.trim()) return false;
  const filter = { name: name.trim() };
  if (exceptId) filter._id = { $ne: exceptId };
  return !!(await Category.exists(filter));
}

router.post('/categories', requireAuth, async (req, res) => {
  try {
    const b = req.body || {};
    if (await nameTaken(b.name)) return res.status(409).json({ error: 'ชื่อนี้มีอยู่แล้ว' });
    const c = await Category.create({ name: b.name, description: b.description });
    res.status(201).json({ category: catShape(c) });
  } catch (e) { fail(res, e); }
});
router.put('/categories/:id', requireAuth, async (req, res) => {
  try {
    const b = req.body || {};
    if (await nameTaken(b.name, req.params.id)) return res.status(409).json({ error: 'ชื่อนี้มีอยู่แล้ว' });
    const c = await Category.findByIdAndUpdate(req.params.id,
      { name: b.name, description: b.description }, { new: true, runValidators: true });
    if (!c) return res.status(404).json({ error: 'ไม่พบประเภทสินค้า' });
    res.json({ category: catShape(c) });
  } catch (e) { fail(res, e); }
});
router.delete('/categories/:id', requireAuth, async (req, res) => {
  try {
    if (await Product.exists({ category: req.params.id })) return res.status(409).json({ error: 'ลบไม่ได้ ยังมีสินค้าในประเภทนี้' });
    const c = await Category.findByIdAndDelete(req.params.id);
    if (!c) return res.status(404).json({ error: 'ไม่พบประเภทสินค้า' });
    res.json({ ok: true });
  } catch (e) { fail(res, e); }
});

// ---------- สินค้า ----------
// GET /api/products?category=<ชื่อประเภท>&q=<คำค้น>
router.get('/products', async (req, res) => {
  try {
    const filter = {};
    if (req.query.category) {
      const c = await Category.findOne({ name: String(req.query.category) });
      if (!c) return res.json({ products: [] });
      filter.category = c._id;
    }
    if (req.query.q) {
      const safe = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = { $regex: safe, $options: 'i' };
    }
    res.json({ products: (await Product.find(filter).populate('category').sort('name')).map(shape) });
  } catch (e) { fail(res, e); }
});
router.get('/products/:id', async (req, res) => {
  try {
    const p = await Product.findById(req.params.id).populate('category');
    if (!p) return res.status(404).json({ error: 'ไม่พบสินค้า' });
    res.json({ product: shape(p) });
  } catch (e) { fail(res, e); }
});
// body: { name, price, stock, category: <id ของประเภท>, emoji, description }
router.post('/products', requireAuth, async (req, res) => {
  try {
    const { name, price, stock, category, emoji, description } = req.body || {};
    if (category && !(await Category.exists({ _id: category }))) return res.status(400).json({ error: 'ไม่พบประเภทสินค้านี้' });
    const p = await Product.create({ name, price, stock, category, emoji, description });
    res.status(201).json({ product: shape(await p.populate('category')) });
  } catch (e) { fail(res, e); }
});
router.put('/products/:id', requireAuth, async (req, res) => {
  try {
    const { name, price, stock, category, emoji, description } = req.body || {};
    const p = await Product.findByIdAndUpdate(req.params.id, { name, price, stock, category, emoji, description },
      { new: true, runValidators: true });
    if (!p) return res.status(404).json({ error: 'ไม่พบสินค้า' });
    res.json({ product: shape(await p.populate('category')) });
  } catch (e) { fail(res, e); }
});
router.delete('/products/:id', requireAuth, async (req, res) => {
  try {
    const p = await Product.findByIdAndDelete(req.params.id);
    if (!p) return res.status(404).json({ error: 'ไม่พบสินค้า' });
    res.json({ ok: true });
  } catch (e) { fail(res, e); }
});

module.exports = router;
