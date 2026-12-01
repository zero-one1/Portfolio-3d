const ROBOT_SPEECH_TEXT =
  "Hello! I am Karuna Gawai's studio bot. Welcome to her portfolio.";

let cachedRobotWav: ArrayBuffer | null = null;
let inflightRobotFetch: Promise<ArrayBuffer | null> | null = null;
let robotCtx: AudioContext | null = null;
let activeRobotSource: AudioBufferSourceNode | null = null;
let speechEndTimer: number | null = null;

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!robotCtx) {
    robotCtx = new AudioCtx();
  }
  return robotCtx;
}

export function prefetchRobotVoice(): Promise<ArrayBuffer | null> {
  if (cachedRobotWav) return Promise.resolve(cachedRobotWav);
  if (inflightRobotFetch) return inflightRobotFetch;

  inflightRobotFetch = (async () => {
    try {
      const res = await fetch('/api/robot-voice');
      if (!res.ok) return null;
      const data = (await res.json()) as { audioBase64?: string };
      if (!data.audioBase64) return null;
      cachedRobotWav = base64ToArrayBuffer(data.audioBase64);
      return cachedRobotWav;
    } catch {
      return null;
    } finally {
      inflightRobotFetch = null;
    }
  })();

  return inflightRobotFetch;
}

export function playRobotChirp(): boolean {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (ctx.state !== 'running') {
      return false;
    }

    const now = ctx.currentTime;
    const notes: Array<[number, number, number, number]> = [
      [520, 740, 0.0, 0.09],
      [680, 980, 0.1, 0.09],
      [880, 1140, 0.2, 0.12],
    ];
    notes.forEach(([fStart, fEnd, offset, dur]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + offset;
      osc.frequency.setValueAtTime(fStart, t0);
      osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.08, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
    return true;
  } catch {
    return false;
  }
}

export function playRobotFootstep(pitchScale = 1): void {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160 * pitchScale, now);
    osc.frequency.exponentialRampToValueAtTime(62 * pitchScale, now + 0.065);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  } catch {
    // Ignore locked audio context
  }
}

export function stopRobotVoice(): void {
  if (speechEndTimer !== null) {
    window.clearTimeout(speechEndTimer);
    speechEndTimer = null;
  }
  if (activeRobotSource) {
    try {
      activeRobotSource.stop();
      activeRobotSource.disconnect();
    } catch {
      // Ignore already stopped buffer source
    }
    activeRobotSource = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speechSynthesis cancel failure
    }
  }
}

function speakWithBrowserRobotTTS(
  onStart?: () => void,
  onEnd?: () => void,
): boolean {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(ROBOT_SPEECH_TEXT);
    utterance.rate = 0.96;
    utterance.pitch = 1.32;
    utterance.volume = 0.9;

    const voices = synth.getVoices();
    const preferredVoice =
      voices.find(
        (v) =>
          /en/i.test(v.lang) &&
          /google.*english|samantha|daniel|zira|karen|alex/i.test(v.name),
      ) ?? voices.find((v) => /en/i.test(v.lang));
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (speechEndTimer !== null) {
        window.clearTimeout(speechEndTimer);
        speechEndTimer = null;
      }
      onEnd?.();
    };

    utterance.onstart = () => {
      onStart?.();
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    onStart?.();
    synth.speak(utterance);

    speechEndTimer = window.setTimeout(finish, 4800);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}

export async function unlockRobotAudio(): Promise<boolean> {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

export async function playRobotVoice(options?: {
  onStart?: () => void;
  onEnd?: () => void;
  requireUnlocked?: boolean;
}): Promise<boolean> {
  const onStart = options?.onStart;
  const onEnd = options?.onEnd;
  const requireUnlocked = options?.requireUnlocked ?? false;

  stopRobotVoice();

  try {
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }

    if (requireUnlocked && (!ctx || ctx.state !== 'running')) {
      return false;
    }

    playRobotChirp();

    const wavBytes = cachedRobotWav ?? (await prefetchRobotVoice());
    if (wavBytes && ctx && ctx.state === 'running') {
      const audioBuffer = await ctx.decodeAudioData(wavBytes.slice(0));
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;

      // Subtle robotic comb-resonator + bandpass sheen while preserving speech clarity
      const dryGain = ctx.createGain();
      dryGain.gain.value = 0.72;

      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.34;

      const delay = ctx.createDelay(0.05);
      delay.delayTime.value = 0.0085;

      const feedback = ctx.createGain();
      feedback.gain.value = 0.42;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1480;
      filter.Q.value = 1.4;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.92;

      source.connect(dryGain);
      dryGain.connect(masterGain);

      source.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(filter);
      filter.connect(wetGain);
      wetGain.connect(masterGain);

      masterGain.connect(ctx.destination);

      source.onended = () => {
        if (activeRobotSource === source) {
          activeRobotSource = null;
        }
        onEnd?.();
      };

      activeRobotSource = source;
      onStart?.();
      source.start(ctx.currentTime + 0.28);
      return true;
    }

    if (requireUnlocked) {
      return false;
    }
    return speakWithBrowserRobotTTS(onStart, onEnd);
  } catch {
    if (requireUnlocked) {
      return false;
    }
    return speakWithBrowserRobotTTS(onStart, onEnd);
  }
}
