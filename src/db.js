const mongoose = require('mongoose');

async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI chưa được cấu hình.');
  }

  if (/[<>]/.test(uri)) {
    throw new Error('MONGODB_URI vẫn chứa placeholder; hãy thay bằng thông tin xác thực MongoDB Atlas thật.');
  }

  await mongoose.connect(uri);
  console.log('Đã kết nối MongoDB Atlas');
}

module.exports = { connectDB };
