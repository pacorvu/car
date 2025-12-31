import { getSupabaseClient } from '../database/supabase.js';

export const checkStorage = async (req, res) => {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.storage.listBuckets();

    if (error) {
      return res.status(400).json({ status: 'Error', message: error.message });
    }

    res.status(200).json({ status: 'Connected', buckets: data });
  } catch (error) {
    res.status(500).json({ status: 'Error', message: error.message });
  }
};

export const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const supabase = getSupabaseClient();
    const file = req.file;
    const fileName = `${Date.now()}_${file.originalname}`;
    
    // Default bucket name, or pass in body
    const bucketName = req.body.bucket || 'images'; 

    // Upload to Supabase
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file.buffer, {
        contentType: file.mimetype,
      });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    // Get public URL
    const { data: publicUrlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(fileName);

    res.status(200).json({ 
      message: 'File uploaded successfully', 
      file: data,
      url: publicUrlData.publicUrl 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
