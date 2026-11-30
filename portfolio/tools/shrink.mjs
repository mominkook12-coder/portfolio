// 자료 폴더의 큰 영상과 이미지를 웹용으로 줄인다. 원본은 저장소 밖 "원본 영상" 폴더로 옮긴다.
//   node tools/shrink.mjs              모든 폴더
//   node tools/shrink.mjs VIP로고영상   그 폴더만
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, FFPROBE, run, probe } from './ffmpeg.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEEP = path.resolve(ROOT, '..', '..', '원본 영상');
const VIDEO = new Set(['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v']);
const IMAGE = new Set(['.png', '.jpg', '.jpeg']);
const MB = 1024 * 1024;
const only = process.argv.slice(2);
if (!FFMPEG || !FFPROBE) { console.log('FFmpeg를 찾지 못했습니다. Shutter Encoder를 설치하거나 FFmpeg를 설치해 주세요.'); process.exit(1); }

const mb = (n) => (n / MB).toFixed(1) + 'MB';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shrink-'));
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function move(from, to) { // 다른 프로그램이 잠깐 쓰고 있으면 기다렸다가 다시 한다
  for (let i = 0; ; i++) {
    try { return fs.renameSync(from, to); } catch (e) {
      if (i >= 10 || !['EBUSY', 'EPERM', 'EACCES'].includes(e.code)) throw e;
      wait(3000);
    }
  }
}
function keepPath(dir, name) {
  const folder = path.join(KEEP, dir); fs.mkdirSync(folder, { recursive: true });
  const e = path.extname(name), s = name.slice(0, name.length - e.length);
  for (let i = 1; ; i++) { const p = path.join(folder, i === 1 ? name : `${s} (${i})${e}`); if (!fs.existsSync(p)) return p; }
}
function replace(file, made, target) {
  const dir = path.basename(path.dirname(file)), kept = keepPath(dir, path.basename(file));
  if (target !== file && fs.existsSync(target)) throw new Error('같은 이름의 파일이 이미 있습니다: ' + path.basename(target));
  move(file, kept);
  try { fs.copyFileSync(made, target); } catch (e) { move(kept, file); throw e; }
}

let before = 0, after = 0, count = 0, failed = 0;
for (const dir of fs.readdirSync(path.join(ROOT, '자료'))) {
  const full = path.join(ROOT, '자료', dir);
  if (!fs.statSync(full).isDirectory() || (only.length && !only.includes(dir))) continue;
  for (const name of fs.readdirSync(full)) {
    const file = path.join(full, name), e = path.extname(name).toLowerCase(), size = fs.statSync(file).size;
    const stem = name.slice(0, name.length - e.length);
    let made, target, args;
    if (VIDEO.has(e)) {
      const p = probe(file);
      if (!p) { console.log('읽지 못함: ' + dir + '/' + name); failed++; continue; }
      const tall = p.height > p.width, max = tall ? 1080 : 1440, web = e === '.mp4' || e === '.webm';
      const big = Math.max(p.width, p.height) > 1920 || p.mbps > 4.6, codec = !['h264', 'vp9', 'av1', 'vp8'].includes(p.codec);
      if (web && !big && !codec) continue;
      made = path.join(tmp, 'out.mp4'); target = path.join(full, stem + '.mp4');
      const rate = tall ? 4000 : 2800;
      args = ['-i', file, '-map', '0:v:0', '-map', '0:a:0?', '-vf', `scale='min(${max},iw)':-2:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', rate + 'k', '-bufsize', rate * 2 + 'k', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '128k', '-map_metadata', '-1', '-movflags', '+faststart', made];
      console.log(`줄이는 중: ${dir}/${name} (${p.width}x${p.height}, ${mb(size)})`);
      const r = run(args), q = r.status === 0 && probe(made);
      if (!q || Math.abs(q.duration - p.duration) > 1) { console.log('  실패했습니다. 원본은 그대로입니다.'); failed++; continue; }
      if (web && !codec && q.size >= size) { console.log('  이미 충분히 작아 그대로 둡니다.'); continue; }
    } else if (IMAGE.has(e) && size > MB) {
      made = path.join(tmp, 'out.webp'); target = path.join(full, stem + '.webp');
      console.log(`줄이는 중: ${dir}/${name} (${mb(size)})`);
      const r = run(['-i', file, '-vf', "scale='min(2400,iw)':-2:flags=lanczos", '-frames:v', '1', '-c:v', 'libwebp', '-quality', '88', made]);
      if (r.status !== 0 || !fs.statSync(made).size || fs.statSync(made).size >= size) { console.log('  그대로 둡니다.'); continue; }
    } else continue;
    try {
      const s = fs.statSync(made).size;
      replace(file, made, target);
      before += size; after += s; count++;
      console.log(`  ${mb(size)} -> ${mb(s)}`);
    } catch (err) { console.log('  바꾸지 못했습니다. 원본은 그대로입니다: ' + err.message); failed++; }
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(count ? `\n${count}개를 ${mb(before)}에서 ${mb(after)}로 줄였습니다. 원본은 "${KEEP}"에 있습니다.` : '\n줄일 파일이 없습니다.');
if (failed) { console.log(`${failed}개는 줄이지 못했습니다.`); process.exitCode = 1; }
