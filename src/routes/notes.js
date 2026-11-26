const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const Note = require('../models/note');
const { uploadAttachment } = require('../storage');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });
router.use(requireAuth);

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

router.post('/', async (req, res) => {
  try {
    const { title, content, tags, pinned } = req.body || {};
    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'title là bắt buộc' });
    }

    const note = await Note.create({
      title: title.trim(),
      content: typeof content === 'string' ? content : '',
      tags: Array.isArray(tags) ? tags : [],
      pinned: Boolean(pinned),
      owner: req.user.sub
    });

    return res.status(201).json(note);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const filter = { owner: req.user.sub };
    if (req.query.tag) {
      filter.tags = req.query.tag;
    }

    const notes = await Note.find(filter).sort({ createdAt: -1 });
    return res.json(notes);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ error: 'Không tìm thấy ghi chú' });
  }

  const note = await Note.findOne({ _id: req.params.id, owner: req.user.sub });
  if (!note) {
    return res.status(404).json({ error: 'Không tìm thấy ghi chú' });
  }

  return res.json(note);
});

router.put('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ error: 'Không tìm thấy ghi chú' });
  }

  const updates = {};
  if (req.body.title !== undefined) {
    if (typeof req.body.title !== 'string' || !req.body.title.trim()) {
      return res.status(400).json({ error: 'title không hợp lệ' });
    }
    updates.title = req.body.title.trim();
  }
  if (req.body.content !== undefined) updates.content = req.body.content;
  if (req.body.tags !== undefined) updates.tags = req.body.tags;
  if (req.body.pinned !== undefined) updates.pinned = Boolean(req.body.pinned);

  const note = await Note.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.sub },
    updates,
    {
      new: true,
      runValidators: true
    }
  );

  if (!note) {
    return res.status(404).json({ error: 'Không tìm thấy ghi chú' });
  }

  return res.json(note);
});

router.delete('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ error: 'Không tìm thấy ghi chú' });
  }

  const deleted = await Note.findOneAndDelete({ _id: req.params.id, owner: req.user.sub });
  if (!deleted) {
    return res.status(404).json({ error: 'Không tìm thấy ghi chú' });
  }

  return res.status(204).send();
});

router.post('/:id/attachment', upload.single('file'), async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ error: 'Không tìm thấy ghi chú' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'Thiếu tệp gửi lên (field: file)' });
  }

  const note = await Note.findOne({ _id: req.params.id, owner: req.user.sub });
  if (!note) {
    return res.status(404).json({ error: 'Không tìm thấy ghi chú' });
  }

  try {
    const uploaded = await uploadAttachment(req.file, note._id.toString());
    note.attachmentUrl = uploaded.url;
    note.attachmentName = uploaded.name;
    await note.save();
    return res.json(note);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
