const test = require('node:test');
const assert = require('node:assert/strict');
const { connectDB } = require('./db');

test('connectDB reports when MONGODB_URI is missing', async () => {
  await assert.rejects(connectDB(undefined), /MONGODB_URI chưa được cấu hình/);
});

test('connectDB reports when MONGODB_URI still contains a placeholder', async () => {
  await assert.rejects(
    connectDB('mongodb+srv://user:<password>@cluster.example.mongodb.net/notes'),
    /vẫn chứa placeholder/
  );
});
