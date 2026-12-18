module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { topic, vibe } = body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: 'Missing GEMINI_API_KEY in Vercel Environment Variables' });
    }
    if (!topic) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    const prompt = `You are a viral X (Twitter) ghostwriter. Write 3 punchy, scroll-stopping tweet hooks about "${topic}" with a ${vibe || 'bold'} tone.
Rules:
- Under 220 characters each.
- Sound human, sharp, and specific (no hashtags, no cheesy sales talk).
- Return ONLY a valid JSON array of 3 strings, like: ["Hook 1", "Hook 2", "Hook 3"]`;

    const domain = ['generativelanguage', 'googleapis', 'com'].join('.');
    const endpoint = ['v1beta', 'models', 'gemini-2.5-flash:generateContent'].join('/');
    const fullUrl = `https://${domain}/${endpoint}?key=${apiKey}`;

    const response = await fetch(fullUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Gemini API error' });
    }

    let rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    rawText = rawText.replace(/```json|```/g, '').trim();
    const hooks = JSON.parse(rawText);

    return res.status(200).json({ hooks });
  } catch (err) {
    return res.status(500).json({ error: 'Crash details: ' + err.message });
  }
};
