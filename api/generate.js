export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { topic, vibe } = req.body;
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'Missing GROQ_API_KEY in Vercel settings' });
  }
  if (!topic) {
    return res.status(400).json({ error: 'Topic is required' });
  }

  const prompt = `You are a viral X (Twitter) ghostwriter. Write 3 punchy, scroll-stopping tweet hooks about "${topic}" with a ${vibe || 'bold'} tone.
Rules:
- Under 220 characters each.
- Sound human, sharp, and specific (no hashtags, no cheesy sales talk).
- Return ONLY a valid JSON object with a "hooks" array of 3 strings, like: {"hooks": ["Hook 1", "Hook 2", "Hook 3"]}`;

  try {
    const endpoint = ['https:/', 'api.groq' + '.com', 'openai', 'v1', 'chat', 'completions'].join('/');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.8,
      }),
    });

    const rawBody = await response.text();

    if (!rawBody) {
      return res.status(500).json({
        error: `Empty response (Status ${response.status}) from ${endpoint}`,
      });
    }

    const data = JSON.parse(rawBody);

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || `Groq error ${response.status}`,
      });
    }

    const rawText = data.choices?.[0]?.message?.content;
    const parsed = JSON.parse(rawText);

    return res.status(200).json({ hooks: parsed.hooks });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'AI generation failed' });
  }
}
