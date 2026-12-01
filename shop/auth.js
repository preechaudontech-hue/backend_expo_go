const jwt = require('jsonwebtoken');

// ต้องเข้าสู่ระบบก่อน: ตรวจ header Authorization: Bearer <token> (token จาก /api/login)
// ใช้กับการเพิ่ม / แก้ / ลบ ส่วนการดูข้อมูล (GET) เปิดให้ทุกคน
// JWT_SECRET ใช้ค่าเดียวกับ server.js (production ต้องตั้งค่าเสมอ server.js ตรวจไว้แล้ว)
module.exports = function requireAuth(req, res, next) {
  const m = /^Bearer (.+)$/.exec(req.get('Authorization') || '');
  if (!m) return res.status(401).json({ error: 'ต้องเข้าสู่ระบบก่อน (ไม่ได้ส่ง token มา)' });
  try {
    req.user = jwt.verify(m[1], process.env.JWT_SECRET || 'dev-only-secret').sub;
    next();
  } catch {
    res.status(401).json({ error: 'token ไม่ถูกต้องหรือหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
  }
};
