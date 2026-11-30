// 자료 폴더를 읽어 홈페이지가 쓰는 목록(media.js)을 만든다.
//   node tools/build-media.mjs           한 번 만들기
//   node tools/build-media.mjs --watch   켜 두는 동안 폴더가 바뀔 때마다 다시 만들기
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { previews } from './previews.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IMAGE = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']);
const VIDEO = new Set(['.mp4', '.webm']);
const MEDIA = new Set([...IMAGE, ...VIDEO]);
const FOLDERS = {
  banner: { dir: '이벤트배너', kind: IMAGE, label: '이벤트 배너' },
  backwall: { dir: '백월영상', kind: VIDEO, label: '백월 영상' },
  viplogo: { dir: 'VIP로고영상', kind: VIDEO, label: 'VIP로고 영상' },
  signature: { dir: '시그니처배너', kind: MEDIA, label: '시그니처 배너' },
  poster: { dir: '포스터', kind: MEDIA, label: '포스터' },
};
const MB = 1024 * 1024;
const order = (a, b) => a.localeCompare(b, 'ko', { numeric: true, sensitivity: 'base' });
const url = (...parts) => parts.map(encodeURIComponent).join('/');
const ext = (name) => path.extname(name).toLowerCase();
const stem = (name) => name.slice(0, name.length - path.extname(name).length);
// "01_노리터" 처럼 순서를 정하려고 붙인 앞 번호는 제목에서 뺀다
// 이름이 숫자뿐이면 '포스터 1'처럼 보여준다
const title = (name, label) => /^\d+$/.test(stem(name)) ? label + ' ' + Number(stem(name)) : stem(name).replace(/^\d+\s*[_.\-]\s*/, '').replace(/_/g, ' ').trim() || stem(name);

// "(팬더티비_뮤즈) 시가"는 제목 "시가", 팀 "뮤즈", 소속 "팬더티비 뮤즈"로 나눈다. "[아르쥬 포스터] ..."도 같다
function split(name, label) {
  const m = /^(?:\d+\s*[_.\-]\s*)?[([]([^)\]]+)[)\]]\s*(.+)$/.exec(stem(name));
  if (!m) return { title: title(name, label) };
  const by = m[1].replace(/_/g, ' ').replace(/\s*포스터$/, '').trim(), team = by.split(/\s+/).pop();
  return { title: m[2].replace(/_/g, ' ').trim(), by, team };
}

function list(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && !/^[.~]/.test(e.name)).map((e) => e.name).sort(order);
}

function build() {
  const media = {}, notes = [], prev = previews(ROOT);
  for (const [key, { dir, kind, label }] of Object.entries(FOLDERS)) {
    const full = path.join(ROOT, '자료', dir);
    fs.mkdirSync(full, { recursive: true });
    const names = list(full);
    media[key] = [];
    for (const name of names) {
      const e = ext(name);
      const twin = IMAGE.has(e) && names.some((n) => VIDEO.has(ext(n)) && stem(n) === stem(name));
      if (twin && kind !== IMAGE) continue; // 같은 이름의 영상이 있으면 그 영상의 썸네일로만 쓴다
      if (!kind.has(e)) {
        // 영상과 이름이 같은 이미지는 썸네일, 같은 이름의 txt는 설명이나 주소
        const partner = names.some((n) => n !== name && kind.has(ext(n)) && stem(n) === stem(name));
        if (!(partner && (e === '.txt' || IMAGE.has(e)))) notes.push(`건너뜀: ${dir}/${name} (${[...kind].map((x) => x.slice(1)).join(', ')}만 됩니다)`);
        continue;
      }
      const item = { src: url('자료', dir, name), ...split(name, label) };
      if (VIDEO.has(e)) item.video = true;
      const text = names.find((n) => ext(n) === '.txt' && stem(n) === stem(name));
      if (text) {
        const value = fs.readFileSync(path.join(full, text), 'utf8').replace(/^﻿/, '').trim().slice(0, 300);
        if (key !== 'banner') item.desc = value;
        else if (/^https?:\/\/\S+$/i.test(value)) item.link = value;
        else notes.push(`주소 아님: ${dir}/${text} (https:// 로 시작하는 주소 한 줄만 적어주세요)`);
      }
      if (item.video) {
        const thumb = names.find((n) => IMAGE.has(ext(n)) && stem(n) === stem(name));
        if (thumb) item.poster = url('자료', dir, thumb);
        const made = prev.make(path.join(full, name));
        if (made) { item.preview = url('미리보기', made.clip); if (!thumb) item.poster = url('미리보기', made.still); }
      }
      const size = fs.statSync(path.join(full, name)).size;
      if (size > 100 * MB) notes.push(`너무 큼: ${dir}/${name} (${Math.round(size / MB)}MB, GitHub은 100MB까지)`);
      else if (size > 25 * MB) notes.push(`큰 파일: ${dir}/${name} (${Math.round(size / MB)}MB, 방문자에게 느릴 수 있고 GitHub 웹 화면으로는 올릴 수 없습니다)`);
      media[key].push(item);
    }
  }
  prev.finish();
  media.files = list(path.join(ROOT, 'videos')).filter((n) => VIDEO.has(ext(n))).map((n) => url('videos', n));
  const out = '// 자동으로 만들어지는 파일입니다. 고치지 마세요. (tools/build-media.mjs)\nwindow.MEDIA = ' + JSON.stringify(media, null, 1) + ';\n';
  const file = path.join(ROOT, 'media.js');
  const changed = !fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== out;
  if (changed) fs.writeFileSync(file, out);
  return { media, notes, changed };
}

function report({ media, notes }) {
  console.log(Object.entries(FOLDERS).map(([k, v]) => `${v.dir} ${media[k].length}개`).join(', '));
  notes.forEach((n) => console.log('  ' + n));
}

console.log('자료를 읽는 중입니다. 새 영상은 미리보기를 만드느라 조금 걸립니다.');
report(build());
if (process.argv.includes('--watch')) {
  console.log('\n자료 폴더를 지켜보는 중입니다. 파일을 넣고 홈페이지를 새로고침하세요. 이 창을 닫으면 멈춥니다.');
  let timer;
  const again = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { const r = build(); if (r.changed) { console.log('\n' + new Date().toLocaleTimeString('ko-KR') + ' 반영했습니다.'); report(r); } }
      catch (e) { console.log('잠시 뒤 다시 시도합니다: ' + e.message); again(); }
    }, 700);
  };
  for (const dir of ['자료', 'videos']) fs.watch(path.join(ROOT, dir), { recursive: true }, again);
}
