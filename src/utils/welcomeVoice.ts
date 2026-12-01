const WELCOME_MESSAGE = 'Welcome to my workspace.';

let cachedWavBuffer: ArrayBuffer | null = null;
let inflightFetch: Promise<ArrayBuffer | null> | null = null;
let activeCtx: AudioContext | null = null;
let activeSource: AudioBufferSourceNode | null = null;
let hasPlayedOnce = false;

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function speakWithBrowserTTS(): void {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(WELCOME_MESSAGE);
    utterance.rate = 0.94;
    utterance.pitch = 1.02;
    utterance.volume = 0.88;

    const voices = synth.getVoices();
    const preferredVoice =
      voices.find(
        (v) =>
          /en/i.test(v.lang) &&
          /female|samantha|victoria|karen|zira|google.*us.*english/i.test(v.name),
      ) ?? voices.find((v) => /en/i.test(v.lang));
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    synth.speak(utterance);
  } catch {
    // Browser speech synthesis blocked or unavailable
  }
}

export function prefetchWelcomeVoice(): Promise<ArrayBuffer | null> {
  if (cachedWavBuffer) {
    return Promise.resolve(cachedWavBuffer);
  }
  if (inflightFetch) {
    return inflightFetch;
  }

  inflightFetch = (async () => {
    try {
      const res = await fetch('/api/welcome-voice');
      if (!res.ok) return null;
      const data = (await res.json()) as { audioBase64?: string };
      if (!data.audioBase64) return null;
      cachedWavBuffer = base64ToArrayBuffer(data.audioBase64);
      return cachedWavBuffer;
    } catch {
      return null;
    } finally {
      inflightFetch = null;
    }
  })();

  return inflightFetch;
}

export function stopWelcomeVoice(allowReplay = false): void {
  if (allowReplay) {
    hasPlayedOnce = false;
  }
  if (activeSource) {
    try {
      activeSource.stop();
      activeSource.disconnect();
    } catch {
      // Ignore already stopped source
    }
    activeSource = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speechSynthesis cancel errors
    }
  }
}

export async function playWelcomeVoiceOnce(delaySeconds = 0.08): Promise<void> {
  if (hasPlayedOnce) {
    return;
  }
  hasPlayedOnce = true;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtx) {
      speakWithBrowserTTS();
      return;
    }

    if (!activeCtx) {
      activeCtx = new AudioCtx();
    }
    if (activeCtx.state === 'suspended') {
      await activeCtx.resume().catch(() => {});
    }

    const wavBytes = cachedWavBuffer ?? (await prefetchWelcomeVoice());
    if (!wavBytes || !activeCtx) {
      speakWithBrowserTTS();
      return;
    }

    stopWelcomeVoice(false);

    const audioBuffer = await activeCtx.decodeAudioData(wavBytes.slice(0));
    if (!activeCtx) return;

    const source = activeCtx.createBufferSource();
    const gain = activeCtx.createGain();
    source.buffer = audioBuffer;
    gain.gain.setValueAtTime(0.9, activeCtx.currentTime);

    source.connect(gain);
    gain.connect(activeCtx.destination);

    source.onended = () => {
      if (activeSource === source) {
        activeSource = null;
      }
    };

    activeSource = source;
    const startTime = activeCtx.currentTime + Math.max(0, delaySeconds);
    source.start(startTime);
  } catch {
    speakWithBrowserTTS();
  }
}
