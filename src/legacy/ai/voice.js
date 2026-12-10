/* STUDYX Intelligence — voix : synthèse locale du navigateur + reconnaissance.
   Honnêteté : speechSynthesis utilise les voix installées sur l'appareil (hors ligne pour
   la plupart des voix système). La reconnaissance vocale dépend du navigateur : sur Safari
   iOS récent elle peut être traitée sur l'appareil, mais STUDYX ne peut pas le garantir —
   c'est écrit tel quel dans l'interface. Aucune écoute en arrière-plan. */
import { store } from '../core/store.js';
import { normalizeStreamText } from './text.js';

export function voicePrefs() {
  store.state.ai ||= {};
  store.state.ai.voice ||= { lang: 'fr-FR', voiceURI: null, rate: 1, pitch: 1, volume: 1, autoSpeak: false, recognition: true };
  return store.state.ai.voice;
}

export function listVoices() {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices().map((v) => ({ name: v.name, lang: v.lang, uri: v.voiceURI, local: v.localService }));
}

export function voicesReady() {
  return new Promise((res) => {
    const v = listVoices();
    if (v.length) return res(v);
    const t = setTimeout(() => res(listVoices()), 1200);
    speechSynthesis.addEventListener('voiceschanged', () => { clearTimeout(t); res(listVoices()); }, { once: true });
  });
}

export function speechSupported() { return 'speechSynthesis' in window; }

let current = null;
export function speak(text, { onEnd, lang } = {}) {
  if (!speechSupported()) return false;
  stopSpeaking();
  const prefs = voicePrefs();
  const clean = normalizeStreamText(String(text));
  const utt = new SpeechSynthesisUtterance(clean.slice(0, 8000));
  const voices = listVoices();
  const chosen = prefs.voiceURI ? voices.find((v) => v.uri === prefs.voiceURI) : null;
  const target = lang || prefs.lang;
  const byLang = voices.find((v) => v.lang.replace('_', '-').toLowerCase().startsWith(target.slice(0, 2).toLowerCase()));
  if (chosen) utt.voice = speechSynthesis.getVoices().find((v) => v.voiceURI === chosen.uri) || null;
  else if (byLang) utt.voice = speechSynthesis.getVoices().find((v) => v.voiceURI === byLang.uri) || null;
  utt.lang = utt.voice?.lang || target;
  utt.rate = prefs.rate; utt.pitch = prefs.pitch; utt.volume = prefs.volume;
  utt.onend = () => { current = null; onEnd?.(); };
  utt.onerror = (e) => { current = null; onEnd?.(); console.warn('[STUDYX voix]', e.error); };
  current = utt;
  speechSynthesis.speak(utt);
  return true;
}
export function stopSpeaking() {
  if (speechSupported()) { try { speechSynthesis.cancel(); } catch { } }
  current = null;
}
export function isSpeaking() { return speechSupported() && speechSynthesis.speaking; }

/* ------------------------------------------------------------------ */
/*  Reconnaissance vocale                                              */
/* ------------------------------------------------------------------ */
export function recognitionSupported() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function createRecognizer({ lang = null, interim = true, onResult, onEnd, onError } = {}) {
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  const prefs = voicePrefs();
  rec.lang = lang || prefs.lang || 'fr-FR';
  rec.continuous = false;
  rec.interimResults = interim;
  rec.maxAlternatives = 1;
  let finalText = '';
  rec.onresult = (ev) => {
    let interimText = '';
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const r = ev.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interimText += r[0].transcript;
    }
    onResult?.({ final: finalText, interim: interimText, done: false });
  };
  rec.onerror = (e) => {
    const messages = {
      'not-allowed': 'Micro refusé. Autorise le micro dans les réglages du navigateur pour dicter.',
      'no-speech': 'Aucune parole détectée.',
      'audio-capture': 'Aucun micro détecté sur l’appareil.',
      network: 'Le service de reconnaissance du navigateur n’a pas pu être joint (la dictée en ligne est alors indisponible).',
      'service-not-allowed': 'Reconnaissance vocale bloquée par le navigateur.',
    };
    onError?.(messages[e.error] || `Erreur de reconnaissance : ${e.error}`);
  };
  rec.onend = () => { onResult?.({ final: finalText, interim: '', done: true }); onEnd?.(); };
  return {
    start: () => { try { rec.start(); return true; } catch { return false; } },
    stop: () => { try { rec.stop(); } catch { } },
    abort: () => { try { rec.abort(); } catch { } },
  };
}

export const VOICE_LANGS = [
  { id: 'fr-FR', label: 'Français (France)' },
  { id: 'fr-CA', label: 'Français (Canada)' },
  { id: 'en-US', label: 'Anglais (États-Unis)' },
  { id: 'en-GB', label: 'Anglais (Royaume-Uni)' },
  { id: 'zh-CN', label: 'Chinois (mandarin)' },
];
