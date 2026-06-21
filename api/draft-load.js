// api/draft-load.js
// GET ?code=WS-XXXXXX
// → returns { recordId, resumeCode, payload } or 404

const BASE   = process.env.AIRTABLE_BASE;
const TABLE  = process.env.AIRTABLE_TABLE;
const PAT    = process.env.AIRTABLE_PAT;
const AT_URL = `https://api.airtable.com/v0/${BASE}/${TABLE}`;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');

  const code = (req.query.code || '').toUpperCase().trim();
  if (!code) return res.status(400).json({ error: 'Missing code' });

  try {
    const filter = encodeURIComponent(`{Resume Code}="${code}"`);
    const atRes  = await fetch(`${AT_URL}?filterByFormula=${filter}`, {
      headers: { 'Authorization': `Bearer ${PAT}` },
    });
    const data = await atRes.json();
    if (!atRes.ok) return res.status(500).json({ error: data });

    const rec = data.records?.[0];
    if (!rec) return res.status(404).json({ error: 'Not found' });

    const raw = rec.fields['Draft Data'];
    if (!raw) return res.status(404).json({ error: 'No draft data' });

    return res.json({
      recordId:   rec.id,
      resumeCode: rec.fields['Resume Code'],
      payload:    JSON.parse(raw),
    });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
