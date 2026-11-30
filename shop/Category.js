const mongoose = require('mongoose');

// ตาราง (collection) ประเภทสินค้า เช่น เครื่องดื่ม, ขนม
const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'กรุณากรอกชื่อประเภท'], unique: true, trim: true, maxlength: 50 },
    description: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Category', categorySchema);
