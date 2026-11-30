// ใส่ข้อมูลตัวอย่างเมื่อฐานข้อมูลยังว่าง (เรียกจาก server.js ตอนเริ่มทำงาน)
const Category = require('./Category');
const Product = require('./Product');
const sample = require('./sample-products');

module.exports = async function seedIfEmpty() {
  if ((await Category.countDocuments()) > 0 || (await Product.countDocuments()) > 0) return;
  const names = [...new Set(sample.map((p) => p.category))];
  const cats = await Category.insertMany(names.map((name) => ({ name })));
  const byName = Object.fromEntries(cats.map((c) => [c.name, c._id]));
  await Product.insertMany(
    sample.map(({ id, category, ...rest }) => ({ ...rest, category: byName[category] }))
  );
  console.log('ใส่ข้อมูลตัวอย่างแล้ว: ' + cats.length + ' ประเภท, ' + sample.length + ' สินค้า');
};
