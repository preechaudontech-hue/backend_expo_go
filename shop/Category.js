const mongoose = require('mongoose');

// ตาราง (collection) ประเภทสินค้า เช่น เครื่องดื่ม, ขนม
const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'กรุณากรอกชื่อประเภท'], unique: true, trim: true, maxlength: 50 },
    description: { type: String, trim: true, maxlength: 200, default: '' },
  },
  // autoCreate/autoIndex: false = ไม่สร้าง collection ให้เอง นักเรียนสร้างใน Atlas เอง
  // (ไม่มี unique index ใน MongoDB แล้ว ชื่อซ้ำตรวจใน routes.js แทน)
  { timestamps: true, autoCreate: false, autoIndex: false }
);

module.exports = mongoose.model('Category', categorySchema);
