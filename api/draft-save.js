// api/draft-save.js
// POST { sessionId, formData, currentIndex, maxReached }
// → creates or updates a Draft record in Airtable, returns { resumeCode, recordId }

const BASE    = process.env.AIRTABLE_BASE;
const TABLE   = process.env.AIRTABLE_TABLE;
const PAT     = process.env.AIRTABLE_PAT;
const AT_URL  = `https://api.airtable.com/v0/${BASE}/${TABLE}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  const { sessionId, formData, currentIndex, maxReached, recordId } = req.body;
  if (!formData) return res.status(400).json({ error: 'Missing formData' });

  const draftPayload = JSON.stringify({ values: formData, currentIndex, maxReached, savedAt: Date.now() });

  // Build a human-readable business name for the primary field
  const bizName = formData.biz_name || '(unnamed)';
  const label   = `DRAFT — ${bizName} — Step ${(currentIndex || 0) + 1}`;

  const fields = {
    'Business Name': label,
    'Draft Data':    draftPayload,
    'Status':        'Draft',
    'Last Saved':    new Date().toISOString(),
    'Current Step':  (currentIndex || 0) + 1,
  };

  // If we already have a record, patch it; otherwise create
  try {
    let atRes;
    if (recordId) {
      atRes = await fetch(`${AT_URL}/${recordId}`, {
        method:  'PATCH',
        headers: { 'Authorization': `Bearer ${PAT}`, 'Content-Type': 'application/json' },
        body:    JSON.stringify({ fields }),
      });
    } else {
      // Also store the Resume Code on first create
      const code = genCode();
      fields['Resume Code'] = code;
      atRes = await fetch(AT_URL, {
        method:  'POST',
        headers: { 'Authorization': `Bearer ${PAT}`, 'Content-Type': 'application/json' },
        body:    JSON.stringify({ fields }),
      });
      const data = await atRes.json();
      if (!atRes.ok) return res.status(500).json({ error: data });
      return res.json({ recordId: data.id, resumeCode: code });
    }

    const data = await atRes.json();
    if (!atRes.ok) return res.status(500).json({ error: data });
    return res.json({ recordId: data.id, resumeCode: data.fields?.['Resume Code'] || null });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

function genCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = 'WS-';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
