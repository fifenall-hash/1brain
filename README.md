# 1Brain — 두뇌개발 트레이닝 PWA

모바일·태블릿 환경에서 화면 잘림이나 스크롤 없이 앱처럼 즐길 수 있는 두뇌개발 트레이닝 웹 앱입니다.

- **바로 실행**: https://fifenall-hash.github.io/1brain/

## 주요 기능
- **6가지 두뇌 트레이닝 게임**: 패턴 기억(공간기억), 스피드 암산(수리연산), 다른 도형 찾기(관찰집중), 순서 터치(시각탐색), 리듬 시퀀스(작업기억), 순간 반응(순발력)
- **모바일·태블릿 최적화**: `100dvh`, `env(safe-area-inset-*)`, 컨테이너 쿼리 기반 자동 맞춤 보드로 화면 잘림 및 불필요한 스크롤 제거
- **PWA 간편설치**: `manifest.json`, `sw.js`, `icon.ico` 및 PWA 아이콘 포함, Android/Chrome 원클릭 간편설치 및 iOS/iPadOS 설치 가이드 제공
- **업데이트 즉시 반영**: `sw.js`는 Network-First (`cache: 'no-cache'`) + `skipWaiting()` + `clients.claim()` 전략으로 코드 업데이트 반영을 방해하지 않으면서 오프라인 폴백 지원
