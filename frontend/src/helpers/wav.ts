const HEADER_BYTES = 44;

const TARGET_LEVEL = 0.1;
const MAX_GAIN = 20;

/** Raise the volume of quiet speech, which the recognizer would discard. */
export function raiseVolume(samples: Float32Array): Float32Array {
  let power = 0;
  let peak = 0;
  for (const sample of samples) {
    power += sample * sample;
    peak = Math.max(peak, Math.abs(sample));
  }
  if (peak === 0) return samples;
  const level = Math.sqrt(power / samples.length);
  const gain = Math.min(MAX_GAIN, TARGET_LEVEL / level, 0.95 / peak);
  return gain > 1 ? samples.map((sample) => sample * gain) : samples;
}

/** Build a mono 16-bit WAV file. */
export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const pcm = new Int16Array(samples.length);
  samples.forEach((sample, i) => {
    pcm[i] = Math.round(Math.max(-1, Math.min(1, sample)) * 32767);
  });
  return new Blob([header(pcm.byteLength, sampleRate), pcm], { type: "audio/wav" });
}

/** Join mono 16-bit WAV files of the same sample rate, with a pause in between. */
export function joinWavs(wavs: Uint8Array<ArrayBuffer>[], pauseSeconds: number): Blob {
  let sampleRate = 0;
  const parts: BlobPart[] = [];
  let length = 0;
  for (const wav of wavs) {
    const { data, rate } = readWav(wav);
    if (parts.length > 0) {
      const pause = new Uint8Array(Math.round(rate * pauseSeconds) * 2);
      parts.push(pause);
      length += pause.length;
    }
    parts.push(data);
    length += data.length;
    sampleRate = rate;
  }
  return new Blob([header(length, sampleRate), ...parts], { type: "audio/wav" });
}

/** Length of WAV files joined with that pause in between. */
export function joinedSeconds(wavs: Uint8Array<ArrayBuffer>[], pauseSeconds: number): number {
  const seconds = wavs.map(readWav).map(({ data, rate }) => data.length / 2 / rate);
  return seconds.reduce((sum, s) => sum + s, 0) + pauseSeconds * Math.max(0, wavs.length - 1);
}

function readWav(wav: Uint8Array<ArrayBuffer>) {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const rate = view.getUint32(24, true);
  // The data chunk is not always right after the format one.
  let offset = 12;
  while (offset + 8 <= wav.length) {
    const id = String.fromCharCode(...wav.subarray(offset, offset + 4));
    const size = view.getUint32(offset + 4, true);
    if (id === "data") return { rate, data: wav.subarray(offset + 8, offset + 8 + size) };
    offset += 8 + size + (size % 2);
  }
  throw new Error("Invalid WAV file");
}

function header(dataBytes: number, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(HEADER_BYTES);
  const view = new DataView(buffer);
  const text = (offset: number, value: string) =>
    [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, HEADER_BYTES - 8 + dataBytes, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, dataBytes, true);
  return buffer;
}
