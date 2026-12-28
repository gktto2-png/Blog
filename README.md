# My Journal

Vite와 마크다운으로 만든 정적 개인 블로그입니다.

## 로컬 실행

```bash
npm install
npm run dev
```

## 정적 빌드

```bash
npm run build
```

생성된 `dist` 폴더를 GitHub Pages에 배포하면 됩니다.

## GitHub Pages 배포

1. 저장소 이름을 원하는 블로그 주소로 결정합니다.
2. 저장소의 `Settings > Pages > Source`에서 `GitHub Actions`를 선택합니다.
3. 프로젝트를 `main` 브랜치에 푸시하면 워크플로우가 자동으로 빌드하고 배포합니다.

## 새 글 작성

`content/posts/YYYY/MM/파일명.md` 위치에 마크다운 파일을 만들고 다음 형식의 front matter를 추가합니다.

```md
---
title: "글 제목"
date: "2026-12-23"
category: "Daily"
tags: [journal, start]
summary: "목록에 표시할 짧은 설명"
---

본문을 마크다운으로 작성합니다.
```
