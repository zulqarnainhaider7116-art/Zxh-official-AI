import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { GoogleGenAI } from '@google/genai';

const app = express();
const allowedOrigin = process.env.ALLOWED_ORIGIN;
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || !allowedOrigin || origin === allowedOrigin || origin === 'https://localhost') return callback(null, true);
    return callback(new Error('Origin not allowed'));
  }
}));
app.use(express.json({ limit:'16kb' }));
app.use('/api/', rateLimit({ windowMs:60_000, limit:20, standardHeaders:true, legacyHeaders:false }));

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey:process.env.GEMINI_API_KEY, apiVersion:'v1beta' })
  : null;

app.get('/health', (_req,res) => res.json({ ok:true, service:'ZXH-OFFICIAL AI token service' }));
app.post('/api/live-session', async (req,res) => {
  try {
    if (!ai) return res.status(500).json({ error:'Gemini service is not configured' });
    const voice = req.body?.voice === 'Puck' ? 'Puck' : 'Kore';
    const interaction = await ai.interactions.create({
      model:'gemini-live-1',
      store:false,
      system_instruction:'You are ZXH-OFFICIAL AI. Respond naturally in English or Urdu, matching the user language. Be helpful, warm and precise.',
      generation_config:{ thinking_level:'low', speech_config:[{ voice, language:'en-US' }] },
      api_version:'v1beta'
    });
    const token = await ai.interactions.authTokens.create(interaction.id, { api_version:'v1beta' });
    res.set('Cache-Control','no-store');
    res.json({ interactionId:interaction.id, authToken:token.auth_token });
  } catch (err) {
    console.error('Session creation failed:', err?.message || err);
    res.status(502).json({ error:'Could not create Gemini Live session' });
  }
});
export default app;

if (!process.env.VERCEL) {
  app.listen(Number(process.env.PORT || 8080), '0.0.0.0', () => console.log('ZXH AI token service ready'));
}