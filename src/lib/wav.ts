/**
 * Tarayıcıda ses kaydı/dosyasını Evren ASR'nin güvenle okuyacağı
 * 16 kHz mono 16-bit PCM WAV'a çevirir (MediaRecorder webm/opus yerine).
 */

const TARGET_RATE = 16000;

function floatTo16BitWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // fmt boyutu
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte hızı
  view.setUint16(32, 2, true); // blok hizası
  view.setUint16(34, 16, true); // bit
  writeStr(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return buffer;
}

function downsample(input: Float32Array, from: number, to: number): Float32Array {
  if (to >= from) return input;
  const ratio = from / to;
  const length = Math.round(input.length / ratio);
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}

/** Herhangi bir ses Blob'unu (webm/mp3/wav/m4a...) 16 kHz mono WAV'a çevirir. */
export async function toWavFile(blob: Blob, name = "kayit.wav"): Promise<File> {
  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    // Kanalları mono'ya indir
    let mono: Float32Array;
    if (decoded.numberOfChannels === 1) {
      mono = decoded.getChannelData(0).slice();
    } else {
      const a = decoded.getChannelData(0);
      const b = decoded.getChannelData(1);
      mono = new Float32Array(a.length);
      for (let i = 0; i < a.length; i++) mono[i] = (a[i] + b[i]) / 2;
    }
    const resampled = downsample(mono, decoded.sampleRate, TARGET_RATE);
    return new File([floatTo16BitWav(resampled, TARGET_RATE)], name, { type: "audio/wav" });
  } finally {
    void ctx.close();
  }
}
