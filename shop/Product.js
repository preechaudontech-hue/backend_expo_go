const mongoose = require('mongoose');

// ตาราง (collection) สินค้า แต่ละชิ้นอ้างถึงประเภทสินค้าด้วย category (id ของประเภท)
const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'กรุณากรอกชื่อสินค้า'], trim: true, maxlength: 100 },
    price: { type: Number, required: [true, 'กรุณากรอกราคา'], min: [0, 'ราคาต้องไม่ติดลบ'] },
    stock: { type: Number, min: [0, 'จำนวนต้องไม่ติดลบ'], default: 0 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: [true, 'กรุณาเลือกประเภทสินค้า'] },
    emoji: { type: String, trim: true, maxlength: 8, default: '📦' },
    description: { type: String, trim: true, maxlength: 300, default: '' },
  },
  // ไม่สร้าง collection ให้เอง นักเรียนสร้างใน Atlas เอง
  { timestamps: true, autoCreate: false, autoIndex: false }
);

module.exports = mongoose.model('Product', productSchema);
