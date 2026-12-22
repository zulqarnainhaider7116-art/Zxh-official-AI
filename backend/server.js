import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const app = express();
app.set('trust proxy', 1);

const allowedOrigin = process.env.ALLOWED_ORIGIN;
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || !allowedOrigin || origin === allowedOrigin || origin === 'https://localhost') return callback(null, true);
    return callback(new Error('Origin not allowed'));
  }
}));
app.use(express.json({ limit: '32kb' }));
app.use('/api/', rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: true, legacyHeaders: false }));

const MODEL = '@cf/meta/llama-3.1-8b-instruct';

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'ZXH-OFFICIAL AI · Cloudflare Workers AI' });
});

app.post('/api/chat', async (req, res) => {
  try {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;
    if (!accountId || !apiToken) {
      return res.status(503).json({ error: 'Free AI service is not configured yet.' });
    }

    const incoming = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages = incoming
      .filter(m => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
      .slice(-12)
      .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));

    if (!messages.length || messages[messages.length - 1].role !== 'user') {
      return res.status(400).json({ error: 'Please send a message first.' });
    }

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${encodeURIComponent(MODEL)}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messages: [
            {
              role: 'system',
              content: 'You are ZXH-OFFICIAL AI, a helpful bilingual assistant. Reply in the same language as the user. Understand Urdu written in Urdu script and Roman Urdu. Be clear, accurate, friendly, and concise. Never claim to have performed actions you did not perform.'
            },
            ...messages
          ],
          max_tokens: 700,
          temperature: 0.6
        })
      }
    );

    const data = await response.json();
    if (!response.ok || data?.success === false) {
      console.error('Cloudflare AI request failed:', response.status, data?.errors || data);
      return res.status(response.status === 429 ? 429 : 502).json({
        error: response.status === 429 ? 'Free daily AI limit reached. Please try again later.' : 'Free AI service could not answer right now.'
      });
    }

    const answer = data?.result?.response || data?.result?.output?.[0]?.content?.[0]?.text;
    if (!answer) return res.status(502).json({ error: 'AI returned an empty response.' });

    res.set('Cache-Control', 'no-store');
    res.json({ answer });
  } catch (err) {
    console.error('Chat request failed:', err?.message || err);
    res.status(502).json({ error: 'Could not reach the free AI service.' });
  }
});

export default app;

if (!process.env.VERCEL) {
  app.listen(Number(process.env.PORT || 8080), '0.0.0.0', () => console.log('ZXH-OFFICIAL AI free service ready'));
}
