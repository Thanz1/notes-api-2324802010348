const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user');

const router = express.Router();
const emailPattern = /^\S+@\S+\.\S+$/;

function readCredentials(body) {
  if (
    !body ||
    typeof body.email !== 'string' ||
    typeof body.password !== 'string' ||
    !emailPattern.test(body.email) ||
    body.password.length < 8
  ) {
    return null;
  }

  return { email: body.email.toLowerCase(), password: body.password };
}

router.post('/register', async (req, res) => {
  const credentials = readCredentials(req.body);
  if (!credentials) {
    return res.status(400).json({ error: 'Email hoặc mật khẩu không hợp lệ' });
  }

  try {
    const passwordHash = await bcrypt.hash(credentials.password, 10);
    const user = await User.create({ email: credentials.email, passwordHash });
    return res.status(201).json({ id: user._id.toString(), email: user.email });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Email đã được đăng ký' });
    }
    throw err;
  }
});

router.post('/login', async (req, res) => {
  const credentials = readCredentials(req.body);
  if (!credentials) {
    return res.status(400).json({ error: 'Email hoặc mật khẩu không hợp lệ' });
  }

  const user = await User.findOne({ email: credentials.email });
  if (!user || !(await bcrypt.compare(credentials.password, user.passwordHash))) {
    return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng' });
  }

  const token = jwt.sign(
    { email: user.email },
    process.env.JWT_SECRET,
    { subject: user._id.toString(), expiresIn: '1h' }
  );
  return res.json({ token });
});

module.exports = router;
