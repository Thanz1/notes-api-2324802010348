const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

async function uploadAttachment(file, noteId) {
  if (!supabase) {
    throw new Error('Thiếu cấu hình SUPABASE_URL hoặc SUPABASE_SERVICE_KEY trong .env');
  }

  const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `${noteId}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from('attachments')
    .upload(filePath, file.buffer, {
      contentType: file.mimetype || 'application/octet-stream',
      upsert: false
    });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from('attachments').getPublicUrl(filePath);
  return {
    url: data.publicUrl,
    name: file.originalname
  };
}

module.exports = { uploadAttachment };
