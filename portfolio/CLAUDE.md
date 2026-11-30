# 민국 포트폴리오 사이트

## 목표
모션 디자이너 민국(채널명 큰손 팩토리)의 포트폴리오 사이트. 방문자가 (1) 영상, 시그니처 배너, 포스터 작업을 보고 (2) 카카오톡 비즈 채널로 의뢰하게 만드는 것이 이 사이트의 목적이다. GitHub Pages로 배포한다.

## 현재 상태
- `index.html` 한 파일에 HTML, CSS, JS가 다 들어 있다. 빌드 도구는 없다.
- 디자인은 Hallmark 디자인 스킬(github.com/Nutlope/hallmark) 규칙을 따랐다. 2026-11-30 기준 `sloplint --render` FAIL 0(39b, 59, 79, 83은 waive, 77은 dismiss). 린트 화면 점검은 홈만 보므로 나머지 화면은 직접 확인한다.
  - 장르: modern-minimal. 테마: custom(사용자 요청으로 흰 바탕).
  - 색: 바탕 순백. 브랜드 컬러는 로고의 파랑에서 가져온 `oklch(50% 0.2 266)`(`--color-accent`), 중성색은 같은 계열로 옅게 물들인다. 모서리는 둥글게(`--radius-card` 20px, 버튼은 알약형).
  - 글자: 제목 800, 항목 제목과 버튼 700, 본문 400(다크 모드 350). `--weight-*` 토큰을 쓴다.
  - 다크 모드: `[data-mode="dark"]` 토큰 블록. 기본은 라이트이고, 오른쪽 아래 `#modeToggle`로 바꾸며 localStorage `mode`에 저장한다. 색을 바꿀 때는 두 모드를 모두 확인한다.
  - 로고: 내비게이션에는 base64로 내장했다(앱 미리보기가 옆 파일을 못 읽기 때문). 파일은 `images/logo.webp`(투명), 원본은 `images/logo-original.webp`.
  - 구조: 한 파일 안의 네 화면(`#home`, `#video`, `#signature`, `#poster`). `html[data-view]`로 하나만 보인다. 홈은 이벤트 배너 슬라이드(`#slider`, 5:2), 영상(`#reels`: 백월/VIP로고 버튼으로 바꾸며 넘겨 봄), 시그니처 배너(2x2 + 더보기), 포스터(4칸 + 더보기), 의뢰 과정 순서다. 홈의 보이는 제목과 문구, 버튼은 사용자 요청으로 뺐고 h1은 `.reader`(화면 낭독기용)다. 홈에서는 페이지를 옮기지 않고 본다.
  - 영상 세부 카테고리: 전체(`#video`), 백월 영상(`#backwall`), VIP로고 영상(`#viplogo`). 작업의 `data-sub`로 나눈다. `#broadcast`는 영상으로 간다.
  - 영상은 어두운 16:9 스크린(`.frame--video`), 배너와 포스터는 밝은 프레임으로 구분한다.
  - CSS 맨 위 주석에 Hallmark 스탬프와 waive 목록이 있다. 수정할 때 같이 갱신한다.
- 카카오톡: 오른쪽 아래 노란 버튼 하나만 둔다(사용자 요청, 다른 곳에 카카오 버튼이나 문구를 추가하지 않는다). `https://pf.kakao.com/_gYeFX/chat`로 바로 연결한다. SDK와 앱 키는 쓰지 않는다.

## 자료와 목록
- 사용자가 `자료/` 안의 폴더(이벤트배너, 백월영상, VIP로고영상, 시그니처배너, 포스터)에 파일을 넣으면 자동으로 나온다. 이름은 자유이고 제목이 된다. 자세한 규칙은 README.md.
- `tools/build-media.mjs`가 폴더를 읽어 `media.js`(window.MEDIA)를 만든다. media.js는 손으로 고치지 않고 git에도 넣지 않는다. 사용자는 `자동 반영 켜기.bat` 또는 `자료 반영하기.bat`을 쓴다.
- GitHub에 push하면 저장소 맨 위(이 폴더의 부모)의 `.github/workflows/pages.yml`이 목록을 다시 만들고 index.html, media.js, images, videos, 자료만 배포한다.
- 빈 카테고리도 항상 자리를 보여준다(사용자 요청, 숨기지 않는다). 인터넷 주소에서는 폴더 이름 대신 "준비 중입니다."가 나온다(스크립트의 `live`).
- 포스터와 시그니처 배너는 이미지와 영상(mp4, webm)을 모두 받는다. 포스터는 9:16 움직이는 포스터가 기본이다. 영상 칸은 보일 때만 한 장면을 불러오고 누르면 재생된다.
- 기존 영상 작업 6개(THE LEAGUE AIR 등)는 index.html에 남아 있고 `videos/`의 같은 이름 mp4를 쓴다. 사이트에서는 파일이 있는 것만 보인다.
- 작업 설명은 사용자가 준 사실만 쓴다. 수치, 고객사, 후기는 지어내지 않는다.

- 용량: 큰 영상은 커밋 전에 `용량 줄이기.bat`(tools/shrink.mjs)으로 줄인다. 한 번 커밋한 큰 파일은 지워도 저장소 기록에 남는다. 원본은 저장소 밖 `원본 영상/`에 있다.
- 미리보기: `tools/previews.mjs`가 영상마다 밝은 대표 장면(webp)과 6초 무음 미리보기(mp4)를 `미리보기/`에 만든다. git에 넣지 않고 배포할 때 다시 만든다(Actions에서 FFmpeg 설치).
- 이름: `(팬더티비_뮤즈) 시가`, `[아르쥬 포스터] ...`는 build-media가 제목, 팀, 소속으로 나눈다.
- 홈의 `#wallSection`(작업 한눈에 보기): VIP로고 영상과 백월 영상 두 묶음(`.wall-group`)을 따로 보여준다(사용자 요청, 섞지 않고 포스터는 넣지 않는다). 칸은 모두 16:9, 묶음마다 팀별 버튼과 더보기(12개 초과, 휴대폰 8개 초과). 움직임 멈추기는 하나다. 작업 수는 실제 개수다.
- 홈 영상 줄에는 썸네일 줄(`.thumbs`)이 있고, 첫 장면은 대표 장면이다.

- 링크 미리보기: `<head>`의 og 태그와 `images/share.jpg`(1200x630), 아이콘은 `images/icon.png`. 제목이나 이미지를 바꾸면 카카오 공유 디버거에서 캐시를 지워야 바로 보인다.

## 작업 규칙
1. 디자인을 바꾸기 전에 Hallmark 스킬이 설치돼 있으면 불러서 따른다. 설치돼 있지 않으면 아래 설치 명령을 사용자에게 안내한다.
   - 설치: `npx skills add https://github.com/nutlope/hallmark --skill hallmark`
   - 전체를 다시 만들 때: `/hallmark redesign index.html`
   - 점검만 할 때: `/hallmark audit index.html`
   - 수정한 뒤에는 `sloplint --render`를 돌려서 FAIL을 0으로 맞춘다.
     `node "$env:USERPROFILE\.claude\skills\hallmark\scripts\sloplint.mjs" index.html --genre modern-minimal --render`
   - 설치된 것(이 PC): Git, Node.js LTS, 전역 `puppeteer-core`, 설치된 Chrome, `~/.claude/skills/hallmark`.
2. Hallmark Floor 규칙 중 이 사이트에서 특히 지킬 것:
   - 색과 폰트는 `:root` 토큰만 쓴다. `transition: all`은 쓰지 않는다. 모션은 transform과 opacity만 쓴다.
   - 대문자로 자간을 벌린 라벨, eyebrow, 이모지 아이콘, 글자에 붙은 화살표, 보라색-파란색 그라데이션, 카드 안의 카드는 쓰지 않는다.
   - 지어낸 숫자, 후기, 로고 월은 넣지 않는다.
   - 채워진(filled) 기본 버튼은 화면에 하나까지만 둔다(지금 홈에는 없다). 카카오 노란색은 카카오 버튼에만 쓴다.
   - 1280x800에서 첫 화면에 이벤트 배너가 스크롤 없이 다 보여야 한다. 390px 폭에서 가로 스크롤이 생기면 안 된다.
3. 한글은 Pretendard가 받고 영문은 Mona Sans(보통 폭, 300~800)가 받는다. `word-break: keep-all`을 유지한다.
4. 문구는 짧게 쓰고, 민국만 할 수 있는 말을 쓴다. "혁신적인", "새로운 차원" 같은 표현은 쓰지 않는다.

## 확인 방법
- 로컬 미리보기: `npx serve .` 또는 `python3 -m http.server 8000`
- 데스크톱 1280x800과 모바일 390x844 두 화면에서 확인한다.

## 배포 (GitHub Pages)
1. 저장소는 이 폴더의 부모 폴더(`portfolio`)이고 공개 저장소 `mominkook12-coder/portfolio`에 연결돼 있다. 이 폴더는 저장소 안의 `portfolio/`다.
2. 저장소 Settings → Pages → Source를 GitHub Actions로 고른다.
3. push할 때마다 자동 배포된다. 주소는 `https://keunsonfactory.kr/`(옛 주소 `https://mominkook12-coder.github.io/portfolio/`는 자동으로 넘어온다).
4. 도메인 `keunsonfactory.kr`은 가비아에서 관리한다(2027-12-01 만료). DNS는 A 4개(185.199.108~111.153)와 www CNAME(`mominkook12-coder.github.io.`). 소유 확인용 TXT(`_github-pages-challenge-mominkook12-coder`)는 지우지 않는다. GitHub Pages Custom domain과 Enforce HTTPS를 켰다. Actions 배포라 CNAME 파일은 필요 없다.
- 파일 하나 100MB, 사이트 전체 1GB, 월 전송량 100GB(소프트 제한)를 넘지 않게 한다. GitHub 웹 화면 업로드는 파일당 25MB까지다.
