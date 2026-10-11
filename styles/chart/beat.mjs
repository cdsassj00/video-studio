// Write the chart beat (music.mjs) to a WAV:  node styles/chart/beat.mjs <out.wav> <seconds> [--bpm 118] [--key 0] [--hits 13.75,16.3]
import { makeTrack } from './music.mjs';
const [out, sec, ...rest] = process.argv.slice(2);
if (!out || !sec) { console.error('usage: node beat.mjs <out.wav> <seconds> [--bpm n] [--key n] [--hits a,b]'); process.exit(1); }
const opt = (k) => (rest.includes(k) ? rest[rest.indexOf(k) + 1] : undefined);
const hits = (opt('--hits') || '').split(',').filter(Boolean).map(Number);
makeTrack(out, Number(sec), { bpm: Number(opt('--bpm') || 118), key: Number(opt('--key') || 0), hits });
console.log(`✓ ${out} (${sec}s beat)`);
