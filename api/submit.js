// api/submit.js
// POST { formData, recordId?, resumeCode? }
// → upserts final submission into Airtable, returns { ok: true }

const BASE   = process.env.AIRTABLE_BASE;
const TABLE  = process.env.AIRTABLE_TABLE;
const PAT    = process.env.AIRTABLE_PAT;
const AT_URL = `https://api.airtable.com/v0/${BASE}/${TABLE}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  const { formData: d, recordId, resumeCode } = req.body;
  if (!d) return res.status(400).json({ error: 'Missing formData' });

  const products  = Array.isArray(d.products)          ? d.products.join(', ')          : (d.products || '');
  const platforms = Array.isArray(d.onboarding_platform) ? d.onboarding_platform.join(', ') : (d.onboarding_platform || '');

  const fields = {
    'Business Name':            d.biz_name || '(unnamed)',
    'Tagline':                  d.tagline || '',
    'Primary Brand Color':      d.primary_color || '',
    'Accent Color':             d.accent_color || '',
    'Inspiration URLs':         d.inspiration_urls || '',
    'Preferred Feel':           d.preferred_feel || '',
    'Tone of Writing':          d.tone || '',
    'ARN / RIA Number':         d.arn || '',
    'SEBI Registration Number': d.sebi_reg || '',
    'EUIN':                     d.euin || '',
    'GST Number':               d.gst || '',
    'PAN':                      d.pan || '',
    'Registered Office Address':d.address || '',
    'City':                     d.city || '',
    'State & PIN':              d.state_pin || '',
    'Primary Phone':            d.phone || '',
    'WhatsApp Number':          d.whatsapp || '',
    'Primary Email':            d.email || '',
    'Support Email':            d.support_email || '',
    'Business Hours':           d.hours || '',
    'LinkedIn URL':             d.linkedin_url || '',
    'YouTube URL':              d.youtube_url || '',
    'Instagram URL':            d.instagram_url || '',
    'Facebook URL':             d.facebook_url || '',
    'Twitter Handle':           d.twitter_handle || '',
    'Podcast / Other Channel URL': d.podcast_url || '',
    'Products Offered':         products,
    'Onboarding Platforms':     platforms,
    'Main Headline':            d.headline || '',
    'Sub-Headline':             d.subheadline || '',
    'Primary CTA Destination':  d.cta_destination || '',
    'Primary CTA Label':        d.cta_label || '',
    'Submitted At':             new Date().toISOString(),
    'Resume Code':              resumeCode || '',
    'Status':                   'Submitted',
    'Draft Data':               '',  // clear draft payload
  };

  // Remove blank fields
  Object.keys(fields).forEach(k => { if (fields[k] === '') delete fields[k]; });

  try {
    let atRes;
    if (recordId) {
      atRes = await fetch(`${AT_URL}/${recordId}`, {
        method:  'PATCH',
        headers: { 'Authorization': `Bearer ${PAT}`, 'Content-Type': 'application/json' },
        body:    JSON.stringify({ fields }),
      });
    } else {
      atRes = await fetch(AT_URL, {
        method:  'POST',
        headers: { 'Authorization': `Bearer ${PAT}`, 'Content-Type': 'application/json' },
        body:    JSON.stringify({ fields }),
      });
    }
    const data = await atRes.json();
    if (!atRes.ok) return res.status(500).json({ error: data });
    return res.json({ ok: true, recordId: data.id });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
