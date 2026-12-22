import './style.css';
import { GoogleGenAI, InteractionWebRTCTransport } from '@google/genai';
import { Capacitor } from '@capacitor/core';

const app = document.querySelector('#app');
app.innerHTML = `
<div class="shell">
<header><div class="brand"><div class="mini-orb"></div><div><b>ZXH-OFFICIAL AI</b><small>YOUR PERSONAL LIVE ASSISTANT</small></div></div><span class="status" id="status">Ready</span></header>
<main>
<section class="welcome" id="welcome"><div class="orb-wrap"><div class="orb"></div></div><p class="eyebrow">MEET YOUR AI ASSISTANT</p><h1>Speak freely.<br><span>Think beyond.</span></h1><p class="sub">Talk naturally in English or Urdu. Ask anything, explore ideas, and get real-time answers.</p><button class="primary" id="start">Start talking <span>↗</span></button></section>
<section class="chat hidden" id="chat"><div class="chat-top"><button class="back" id="back">‹</button><div><b>Live Voice</b><small>Gemini Live 1 · Real-time</small></div><button class="end" id="end">End</button></div><div class="live-orb-wrap"><div class="orb live-orb" id="liveOrb"></div><div class="pulse"></div></div><div class="listening" id="listening">Ready when you are</div><div class="transcript" id="transcript">Your conversation will appear here.</div><div class="controls"><button class="round secondary" id="mute">⌁</button><button class="round mic" id="mic">🎙</button><button class="round secondary" id="clear">⌫</button></div><div class="voice-row"><label for="voice">AI voice</label><select id="voice"><option value="Kore">Female · Kore</option><option value="Puck">Male · Puck</option></select></div></section>
<section class="quick"><h2>Quick tools</h2><div class="tools"><button data-prompt="Explain this clearly in simple words.">✧ <span>Explain</span></button><button data-prompt="Help me translate between Urdu and English.">文 <span>Translate</span></button><button data-prompt="Help me brainstorm creative ideas.">✎ <span>Ideas</span></button><button data-prompt="Help me plan my day and set priorities.">◷ <span>Plan</span></button></div></section>
</main><footer>POWERED BY GEMINI LIVE 1 <span>•</span> BUILT BY ZXH-OFFICIAL</footer></div><audio id="remoteAudio" autoplay playsinline></audio>`;

const $ = id => document.getElementById(id);
let live=null, stream=null, muted=false, transcriptParts=[];
const apiBase=(import.meta.env.VITE_TOKEN_API_URL||'').replace(/\/$/,'');
const setStatus=s=>{ $('status').textContent=s; $('listening').textContent=s; };
async function connect(){
 if(!apiBase) throw new Error('Backend URL is not configured. Set VITE_TOKEN_API_URL before building.');
 setStatus('Requesting microphone…');
 stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
 const res=await fetch(`${apiBase}/api/live-session`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({voice:$('voice').value})});
 if(!res.ok) throw new Error(`Session service error (${res.status})`);
 const {interactionId,authToken}=await res.json();
 const ai=new GoogleGenAI({apiKey:authToken,apiVersion:'v1beta'});
 live=await ai.interactions.connect(interactionId,{transport:new InteractionWebRTCTransport({mediaStream:stream,audioElement:$('remoteAudio')}),api_version:'v1beta'},{timeout_ms:30000});
 setStatus('Listening…'); $('liveOrb').classList.add('active');
 (async()=>{const transcripts=new Map();try{for await(const event of live.receive()){
  if(event.event_type==='output.transcript.start') transcripts.set(event.transcript_id,{source:event.source||'model',parts:[]});
  else if(event.event_type==='output.transcript.delta'&&event.transcription_type!=='interim'&&event.text) transcripts.get(event.transcript_id)?.parts.push(event.text);
  else if(event.event_type==='output.transcript.stop'){const item=transcripts.get(event.transcript_id);if(item){transcriptParts.push(`${item.source==='user'?'You':'ZXH AI'}: ${item.parts.join('')}`);$('transcript').textContent=transcriptParts.slice(-12).join('\\n\\n');transcripts.delete(event.transcript_id);}}
  else if(event.event_type==='interaction.status_update') setStatus(event.status==='idle'?'Ready for your next question':'Thinking…');
  else if(event.event_type==='interaction.requires_reconnection') setStatus('Reconnection required. Please reconnect.');
 }}catch(e){console.warn('Live receive loop ended',e);}})();
}
async function stop(){try{if(live)await live.complete();}catch{}live=null;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;muted=false;$('liveOrb').classList.remove('active');$('mute').textContent='⌁';setStatus('Ready');}
async function start(){$('welcome').classList.add('hidden');$('chat').classList.remove('hidden');try{await connect();}catch(e){setStatus(e.message||'Could not connect');alert(e.message||'Could not connect');await stop();$('chat').classList.add('hidden');$('welcome').classList.remove('hidden');}}
$('start').onclick=start;
$('end').onclick=async()=>{await stop();$('chat').classList.add('hidden');$('welcome').classList.remove('hidden');};
$('back').onclick=$('end').onclick;
$('mute').onclick=()=>{if(!stream)return;muted=!muted;stream.getAudioTracks().forEach(t=>t.enabled=!muted);$('mute').textContent=muted?'×':'⌁';setStatus(muted?'Microphone muted':'Listening…');};
$('mic').onclick=()=>{if(!stream)return;muted=false;stream.getAudioTracks().forEach(t=>t.enabled=true);$('mute').textContent='⌁';setStatus('Listening…');};
$('clear').onclick=()=>{transcriptParts=[];$('transcript').textContent='Transcript cleared.';};
document.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=async()=>{if(!live)await start();if(live)await live.send(b.dataset.prompt);});
window.addEventListener('beforeunload',()=>{if(stream)stream.getTracks().forEach(t=>t.stop());});
if(Capacitor.isNativePlatform())document.body.classList.add('native');