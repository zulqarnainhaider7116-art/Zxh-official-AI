import './style.css';
import { Capacitor } from '@capacitor/core';

const app = document.querySelector('#app');
app.innerHTML = `
<div class="shell">
<header><div class="brand"><div class="mini-orb"></div><div><b>ZXH-OFFICIAL AI</b><small>YOUR PERSONAL AI ASSISTANT</small></div></div><span class="status" id="status">Ready</span></header>
<main>
<section class="welcome" id="welcome"><div class="orb-wrap"><div class="orb"></div></div><p class="eyebrow">MEET YOUR AI ASSISTANT</p><h1>Speak freely.<br><span>Think beyond.</span></h1><p class="sub">Talk or type in English, Urdu, or Roman Urdu. Your assistant listens, thinks, and speaks back.</p><button class="primary" id="start">Start chatting <span>↗</span></button></section>
<section class="chat hidden" id="chat"><div class="chat-top"><button class="back" id="back">‹</button><div><b>Voice Assistant</b><small>FREE AI · DEVICE VOICE</small></div><button class="end" id="end">End</button></div><div class="live-orb-wrap"><div class="orb live-orb" id="liveOrb"></div><div class="pulse"></div></div><div class="listening" id="listening">Ready when you are</div><div class="transcript" id="transcript">Your conversation will appear here.</div><div class="composer"><input id="message" type="text" maxlength="2000" placeholder="Type in Urdu or English…"><button id="send">Send</button></div><div class="controls"><button class="round secondary" id="mute" title="Stop speaking">◼</button><button class="round mic" id="mic" title="Speak">🎙</button><button class="round secondary" id="clear" title="Clear chat">⌫</button></div><div class="voice-row"><label for="voice">Voice</label><select id="voice"><option value="female">Female</option><option value="male">Male</option></select><label for="language">Speech</label><select id="language"><option value="ur-PK">Urdu</option><option value="en-US">English</option></select></div></section>
<section class="quick"><h2>Quick tools</h2><div class="tools"><button data-prompt="Explain this clearly in simple words.">✧ <span>Explain</span></button><button data-prompt="Translate this between Urdu and English.">文 <span>Translate</span></button><button data-prompt="Help me brainstorm creative ideas.">✎ <span>Ideas</span></button><button data-prompt="Help me plan my day and set priorities.">◷ <span>Plan</span></button></div></section>
</main><footer>FREE AI + DEVICE VOICE <span>•</span> BUILT BY ZXH-OFFICIAL</footer></div>`;
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || (Capacitor.isNativePlatform() ? 'https://zxh-official-ai-api.vercel.app' : '')).replace(/\/$/, '');
const $ = id => document.getElementById(id);
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null, listening = false, busy = false, history = [], speechVoices = [];
function setStatus(message) { $('status').textContent = message; $('listening').textContent = message; }
function renderHistory() {
  $('transcript').textContent = history.slice(-10).map(m => `${m.role === 'user' ? 'You' : 'ZXH AI'}: ${m.content}`).join('\n\n') || 'Your conversation will appear here.';
  $('transcript').scrollTop = $('transcript').scrollHeight;
}
function loadVoices() { speechVoices = window.speechSynthesis ? window.speechSynthesis.getVoices() : []; }
if ('speechSynthesis' in window) { loadVoices(); window.speechSynthesis.onvoiceschanged = loadVoices; }
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const lang = /[\u0600-\u06FF]/.test(text) ? 'ur' : 'en';
  const wanted = $('voice').value;
  const candidates = speechVoices.filter(v => v.lang.toLowerCase().startsWith(lang));
  const match = candidates.find(v => wanted === 'female'
    ? /female|woman|zira|samantha|sara|heera/i.test(v.name)
    : /male|man|david|mark|daniel/i.test(v.name));
  utterance.voice = match || candidates[0] || null;
  utterance.lang = lang === 'ur' ? 'ur-PK' : 'en-US';
  utterance.rate = 1;
  utterance.onstart = () => setStatus('Speaking…');
  utterance.onend = () => setStatus('Ready when you are');
  window.speechSynthesis.speak(utterance);
}
async function askAI(text) {
  if (!text.trim() || busy) return;
  busy = true;
  history.push({ role: 'user', content: text.trim() });
  renderHistory(); setStatus('Thinking…'); $('liveOrb').classList.add('active');
  try {
    const response = await fetch(`${API_BASE_URL}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history.slice(-12) })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `AI service error (${response.status})`);
    history.push({ role: 'assistant', content: data.answer }); renderHistory(); speak(data.answer);
    setStatus('Ready when you are');
  } catch (error) {
    history.pop(); renderHistory(); setStatus(error.message || 'AI service unavailable');
  } finally { busy = false; $('liveOrb').classList.remove('active'); }
}
function stopListening() {
  if (recognition) { try { recognition.stop(); } catch {} }
  listening = false; $('mic').textContent = '🎙';
}
function startListening() {
  if (!SpeechRecognition) { setStatus('Voice input unsupported here. Please type your message.'); return; }
  stopListening(); recognition = new SpeechRecognition(); recognition.lang = $('language').value;
  recognition.continuous = false; recognition.interimResults = false; recognition.maxAlternatives = 1;
  recognition.onstart = () => { listening = true; $('mic').textContent = '■'; setStatus('Listening…'); };
  recognition.onresult = event => { const text = event.results?.[0]?.[0]?.transcript || ''; if (text) askAI(text); };
  recognition.onerror = event => setStatus(event.error === 'not-allowed' ? 'Microphone permission denied' : 'Voice input stopped. You can type instead.');
  recognition.onend = () => { listening = false; $('mic').textContent = '🎙'; if (!busy) setStatus('Ready when you are'); };
  try { recognition.start(); } catch { setStatus('Could not start microphone. Try again.'); }
}
function openChat() { $('welcome').classList.add('hidden'); $('chat').classList.remove('hidden'); setStatus(SpeechRecognition ? 'Ready when you are' : 'Type a message to begin'); }
$('start').onclick = openChat;
$('end').onclick = () => { stopListening(); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); $('chat').classList.add('hidden'); $('welcome').classList.remove('hidden'); setStatus('Ready'); };
$('back').onclick = $('end').onclick;
$('mic').onclick = () => listening ? stopListening() : startListening();
$('mute').onclick = () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); setStatus('Speech stopped'); };
$('clear').onclick = () => { history = []; renderHistory(); };
$('send').onclick = () => { const value = $('message').value.trim(); if (!value) return; $('message').value = ''; stopListening(); askAI(value); };
$('message').addEventListener('keydown', event => { if (event.key === 'Enter') $('send').click(); });
document.querySelectorAll('[data-prompt]').forEach(button => { button.onclick = () => { if ($('chat').classList.contains('hidden')) openChat(); askAI(button.dataset.prompt); }; });
window.addEventListener('beforeunload', () => { stopListening(); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); });
if (Capacitor.isNativePlatform()) document.body.classList.add('native');
