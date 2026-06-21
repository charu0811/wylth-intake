// api/upload.js
// POST multipart/form-data with a single "file" field
// → uploads to Cloudinary, returns { url, publicId }

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
  const UPLOAD_PRESET = process.env.CLOUDINARY_UPLOAD_PRESET; // unsigned preset

  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    return res.status(500).json({ error: 'Cloudinary env vars not set' });
  }

  try {
    // Read raw multipart body and forward directly to Cloudinary
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const rawBody = Buffer.concat(chunks);

    // Extract content-type header (includes boundary for multipart)
    const contentType = req.headers['content-type'];

    const cloudRes = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
      {
        method: 'POST',
        headers: { 'Content-Type': contentType },
        body: rawBody,
      }
    );

    const data = await cloudRes.json();
    if (!cloudRes.ok) return res.status(500).json({ error: data });

    return res.json({
      url:      data.secure_url,
      publicId: data.public_id,
      format:   data.format,
    });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
