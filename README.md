# 🗺️ 대전마실 (Daejeon Masil)

> 대전·충청권 로컬 관광 정보와 활발한 동네 이야기를 전하는 지역 특화 웹 서비스입니다. 
> 공공 데이터 기반의 관광 지도, 익명 소통 게시판, 그리고 AI 마스코트 '늑구'가 제공하는 인공지능 로컬 가이드를 만나보세요!

---

## 🚀 주요 기능

### 1. 지역 관광 정보
- **초성 검색**: 한글 초성 검색(예: `ㅅㅅㄷ` ➔ `성심당`) 및 실시간 주소/전화번호 통합 검색
- **유형별 필터**: 관광지, 레포츠, 문화시설, 쇼핑, 숙박, 여행코스, 음식점, 축제·공연 등 8대 카테고리 지원
- **지도 연동**: Leaflet & OpenStreetMap 기반 인터랙티브 지도 마커 표시 및 아웃링크 연동

### 2. 동네 이야기 (익명 커뮤니티)
- **익명 CRUD**: 별도의 회원가입 없이 게시글 작성, 수정, 삭제가 가능한 로컬 소통 공간
- **비밀번호 검증**: 게시글 수정/삭제 시 작성 당시 설정한 비밀번호 검증 (Base64 암호화 처리)
- **좋아요 & 조회수**: 상세 페이지 조회수 자동 카운팅 및 토글식 좋아요 기능
- **초기 데이터 시딩**: 첫 방문 시 20개의 가짜 로컬 여행 가이드 글을 자동으로 로컬 스토리지에 주입

### 3. AI 가이드 늑구 (챗봇)
- **늑구 페르소나**: 대전·충청 마스코트인 늑대 캐릭터 '늑구' 콘셉트의 다정하고 귀여운 반말체 (모든 문장 끝이 `~구`로 종결)
- **토큰 세이브 필터링**: 사용자 질문 키워드를 실시간 분석하여 필요한 관광 데이터셋만 엄선한 뒤, OpenAI API에 최적화된 형태로 전달해 연산 속도 향상 및 토큰 사용량 절감
- **동적 이미지 치환**: AI가 답변 중 `[이미지: contentid]`를 반환하면 프론트엔드에서 로컬 썸네일 이미지(`<img>` 태그)로 실시간 치환하여 출력

---

## 🛠️ 기술 스택

- **Frontend**: Vue 3 (Composition API, `<script setup>`), TypeScript, Vite
- **Routing**: Vue Router 5
- **Libraries**:
  - `leaflet`: 지도 렌더링 및 위치 마커 표시
  - `marked`: 마크다운 형식의 게시글 및 챗봇 말풍선 렌더링
  - `openai`: OpenAI Chat Completions API 통신 및 관리
- **Data Store**: Web Local Storage

---

## 📂 프로젝트 구조

```text
ssafy_team_project/
├── data/                    # 대전·충청권 카테고리별 공공 JSON 데이터
├── document/                # 프로젝트 문서 폴더
│   ├── functional_specification.md # 기능명세서
│   └── refactoring_plan.md        # 디자인 및 구조 리팩토링 계획서
├── src/
│   ├── assets/              # 이미지, 아이콘 등 정적 에셋 (늑구 캐릭터 일러스트 등)
│   ├── components/          # 게시판(List/Detail/CreateEdit) 및 개별 컴포넌트
│   ├── composables/         # 챗봇 데이터 필터링 및 OpenAI API 통신 로직 (userChatbot.ts)
│   ├── router/              # Vue Router 설정
│   ├── types/               # TypeScript 인터페이스 선언
│   ├── utils/               # 로컬 스토리지 데이터 CRUD 및 동기화 유틸 (storage.ts)
│   └── views/               # 주요 3대 메인 뷰 (Tourism/Community/Chatbot)
└── README.md                # 본 파일
```

---

## 💻 시작하기 (Getting Started)

### 1. 환경 변수 설정
프로젝트 최상단 루트 디렉토리에 `.env` 파일을 생성하고 아래 변수를 설정합니다.

```env
VITE_OPENAI_API_KEY=your_openai_api_key_here
VITE_OPENAI_MODEL=gpt-4o-mini
```

### 2. 의존성 패키지 설치
```bash
npm install
```

### 3. 로컬 개발 서버 구동
```bash
npm run dev
```

### 4. 빌드 및 배포본 생성
```bash
npm run build
```

---

## 🎨 디자인 가이드라인

본 프로젝트는 대전마실 고유의 소프트 그린 테마로 시각적 일관성을 지니고 있습니다.

- **Brand Green**: `#087a4b` (`var(--brand)`), `#eef9f3` (`var(--brand-soft)`)
- **Brand Navy**: `#102846` (`var(--navy)`)
- **Card Styling**: 모서리 둥글기 `12px` 및 부드러운 그림자(`var(--shadow)`) 적용
- **Responsive**: 데스크톱 및 모바일 반응형 완벽 지원

---

## 📋 관련 문서 바로가기
- [기능명세서 상세 보기](file:///C:/Users/SSAFY/Desktop/de/ssafy_team_project/document/functional_specification.md)
- [디자인 리팩토링 계획서 보기](file:///C:/Users/SSAFY/Desktop/de/ssafy_team_project/document/refactoring_plan.md)
