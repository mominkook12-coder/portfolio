// FFmpeg 찾기: 환경 변수, PATH, Shutter Encoder 순서
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SHUTTER = 'C:/Program Files/Shutter Encoder/Library';
const works = (bin) => { const r = spawnSync(bin, ['-version'], { encoding: 'utf8' }); return !r.error && r.status === 0; };
function locate(name) {
  const env = process.env[name.toUpperCase()];
  const exe = path.join(SHUTTER, name + '.exe');
  return [env, name, fs.existsSync(exe) ? exe : null].find((b) => b && works(b)) || null;
}
export const FFMPEG = locate('ffmpeg');
export const FFPROBE = locate('ffprobe');

export function run(args) {
  return spawnSync(FFMPEG, ['-v', 'error', '-nostdin', '-y', ...args], { maxBuffer: 64 * 1024 * 1024 });
}
export function probe(file) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height:format=duration,size', '-of', 'json', file], { encoding: 'utf8' });
  try {
    const j = JSON.parse(r.stdout), v = j.streams.find((s) => s.codec_type === 'video');
    if (!v) return null;
    const duration = Number(j.format.duration) || 0, size = Number(j.format.size) || 0;
    return { codec: v.codec_name, width: v.width, height: v.height, duration, size, mbps: duration ? size * 8 / duration / 1e6 : 0 };
  } catch { return null; }
}
