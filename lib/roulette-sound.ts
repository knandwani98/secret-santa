type AudioContextCtor = typeof AudioContext;

let context: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctor =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  return context;
}

function getNoiseBuffer(audio: AudioContext) {
  if (noiseBuffer && noiseBuffer.sampleRate === audio.sampleRate) return noiseBuffer;
  const length = Math.floor(audio.sampleRate * 0.08);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

export async function unlockRouletteAudio() {
  const audio = getAudioContext();
  if (!audio) return;
  if (audio.state === "suspended") {
    try {
      await audio.resume();
    } catch {
      // Autoplay can still be blocked; the spin continues without sound.
    }
  }
}

function tone(
  audio: AudioContext,
  {
    frequency,
    duration,
    volume,
    type = "triangle",
  }: {
    frequency: number;
    duration: number;
    volume: number;
    type?: OscillatorType;
  },
) {
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

export function playRouletteTick(progress: number) {
  const audio = getAudioContext();
  if (!audio || audio.state !== "running") return;

  const clamped = Math.min(1, Math.max(0, progress));
  const now = audio.currentTime;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();

  source.buffer = getNoiseBuffer(audio);
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(2400 - clamped * 900, now);
  filter.Q.setValueAtTime(7, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.55 - clamped * 0.18, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  source.start(now);
  source.stop(now + 0.06);

  tone(audio, {
    frequency: 190 + Math.random() * 30,
    duration: 0.028,
    volume: 0.07,
    type: "triangle",
  });
}

export function playRouletteLand() {
  const audio = getAudioContext();
  if (!audio || audio.state !== "running") return;

  tone(audio, {
    frequency: 523.25,
    duration: 0.16,
    volume: 0.12,
    type: "sine",
  });
  window.setTimeout(() => {
    const current = getAudioContext();
    if (!current || current.state !== "running") return;
    tone(current, {
      frequency: 783.99,
      duration: 0.28,
      volume: 0.14,
      type: "sine",
    });
  }, 90);
}
