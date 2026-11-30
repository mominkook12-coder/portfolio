// 영상마다 밝은 대표 장면(webp)과 짧은 무음 미리보기(mp4)를 "미리보기" 폴더에 만든다.
// 저장소에는 넣지 않고(.gitignore) GitHub에 올릴 때마다 다시 만든다.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { FFMPEG, FFPROBE, run, probe } from './ffmpeg.mjs';

const LENGTH = 6;
export function previews(root) {
  const dir = path.join(root, '미리보기'), index = path.join(dir, 'index.json');
  let known = {};
  try { known = JSON.parse(fs.readFileSync(index, 'utf8')); } catch {}
  const used = new Set(), next = {};

  // 파일 내용으로 이름을 정한다. 크기와 수정 시각이 같으면 다시 읽지 않는다
  function id(file) {
    const st = fs.statSync(file), key = path.relative(root, file).split(path.sep).join('/'), tag = st.size + ':' + Math.round(st.mtimeMs);
    const old = known[key];
    const hash = old && old.tag === tag ? old.hash : crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 14);
    next[key] = { tag, hash };
    return hash;
  }
  // 열 장면을 뽑아 그림이 가장 풍부한(파일이 가장 큰) 장면을 고른다
  function best(file, duration) {
    let top = { size: 0, at: 0 };
    for (let i = 0; i < 10; i++) {
      const at = duration * (i + 0.5) / 10;
      const r = run(['-ss', at.toFixed(2), '-i', file, '-frames:v', '1', '-vf', 'scale=320:-2', '-q:v', '6', '-f', 'image2pipe', '-c:v', 'mjpeg', '-']);
      if (r.stdout && r.stdout.length > top.size) top = { size: r.stdout.length, at };
    }
    return top.at;
  }
  function make(file) {
    const hash = id(file), still = path.join(dir, hash + '.webp'), clip = path.join(dir, hash + '.mp4');
    used.add(hash + '.webp'); used.add(hash + '.mp4');
    if (!(fs.existsSync(still) && fs.existsSync(clip))) {
      if (!FFMPEG || !FFPROBE) return null;
      const p = probe(file);
      if (!p || !p.duration) return null;
      fs.mkdirSync(dir, { recursive: true });
      const tall = p.height > p.width, at = best(file, p.duration);
      const start = Math.max(0, Math.min(at - 1, p.duration - LENGTH)), a = path.join(dir, 'tmp.webp'), b = path.join(dir, 'tmp.mp4');
      const r1 = run(['-ss', at.toFixed(2), '-i', file, '-frames:v', '1', '-vf', `scale='min(${tall ? 540 : 1120},iw)':-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '80', a]);
      const r2 = run(['-ss', start.toFixed(2), '-i', file, '-t', String(LENGTH), '-an', '-vf', `fps=24,scale=${tall ? 360 : 512}:-2:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-maxrate', '800k', '-bufsize', '1600k', '-map_metadata', '-1', '-movflags', '+faststart', b]);
      if (r1.status !== 0 || r2.status !== 0) { fs.rmSync(a, { force: true }); fs.rmSync(b, { force: true }); return null; }
      fs.renameSync(a, still); fs.renameSync(b, clip);
    }
    return { still: hash + '.webp', clip: hash + '.mp4' };
  }
  function finish() {
    if (!fs.existsSync(dir)) return;
    for (const n of fs.readdirSync(dir)) if (/\.(webp|mp4)$/.test(n) && !used.has(n)) fs.rmSync(path.join(dir, n), { force: true });
    fs.writeFileSync(index, JSON.stringify(next));
  }
  return { make, finish };
}
