# 🎨 대전마실 디자인 통일 및 화면 분리 리팩토링 계획서

본 계획서는 **대전마실** 프로젝트의 3대 핵심 기능(지역 관광 정보, 동네 이야기 CRUD 게시판, AI 챗봇 가이드)을 독립적인 화면으로 분리하고, 대전마실 특유의 디자인 레이아웃(초록/남색 톤, 깔끔한 카드 디자인, 고급스러운 그림자 및 모서리 둥글기 등)으로 시각적 통일성을 확보하기 위한 작업 계획입니다.

---

## 📌 현재 구조 분석

현재는 `dev` 브랜치가 병합되어 `vue-router` 환경이 갖추어져 있지만, 실제 `App.vue`에서는 `<router-view>` 대신 모든 컴포넌트가 한 페이지에 상하로 나열되어 있거나 개별 스타일이 혼재되어 있습니다.

- **지역 관광 (`TourismView.vue`)**: 최상단 네비게이션 헤더(`site-header`)와 히어로 영역, 지도/카드 레이아웃이 정의되어 있고, 아름다운 브랜드 색상(`--brand: #087a4b`)과 글로벌 스타일이 선언되어 있습니다.
- **동네 이야기 (`CommunityView.vue` / CRUD 컴포넌트들)**: 기존 LocalHub 게시판 스타일(보라색/파란색 그라데이션)을 그대로 가지고 있어 대전마실의 자연스럽고 편안한 초록/남색 톤과 대비를 이룹니다.
- **챗봇 가이드 (`Chatbot.vue`)**: `CommunityView` 하단에 결합되어 있으나 독립적인 페이지로 빠져야 하며, 기본 회색/파란색 말풍선 디자인을 대전마실의 디자인 톤에 맞추어 리팩토링해야 합니다.

---

## 🛠️ 리팩토링 주요 작업 단계

```mermaid
graph TD
    A[1. App.vue 레이아웃 추출] --> B[2. 라우터 설정 및 신규 뷰 작성]
    B --> C[3. TourismView.vue 헤더 정리]
    C --> D[4. CommunityView.vue 디자인 통일]
    D --> E[5. ChatbotView.vue 분리 및 디자인 개선]
    E --> F[6. 전체 빌드 및 검증]
```

### 1. 공통 레이아웃 추출 및 `App.vue` 구조화
- **대상 파일**: [App.vue](file:///C:/Users/SSAFY/Desktop/ssafy-team-project/src/App.vue)
- **작업 내용**:
  - `TourismView.vue`에 선언되어 있던 전역 스타일 변수(CSS Variables)와 글로벌 스타일(`html`, `body` 설정 등)을 `App.vue`로 이관하여 전체 페이지에 일관되게 적용합니다.
  - 대전마실의 고유 상단 네비게이션 헤더(`site-header`)를 `App.vue`로 분리하여 공통 레이아웃으로 설정합니다.
  - 메뉴 링크를 Vue Router의 `<router-link>` 형태로 교체합니다:
    - **지역 관광** ➔ `/tourism`
    - **동네 이야기** ➔ `/community`
    - **챗봇 가이드** ➔ `/chatbot` (신설)
  - 기존에 직접 컴포넌트를 마운트하던 방식에서 `<router-view>`를 사용해 라우팅에 따라 동적으로 화면이 전환되도록 변경합니다.

### 2. 라우터 설정 확장 및 챗봇 뷰 추가
- **대상 파일**:
  - [router/index.ts](file:///C:/Users/SSAFY/Desktop/ssafy-team-project/src/router/index.ts)
  - `src/views/ChatbotView.vue` (신규 파일 생성)
- **작업 내용**:
  - `/chatbot` 경로를 추가하고, 새로 만들 `ChatbotView` 컴포넌트와 매핑합니다.
  - 기존 `src/components/Chatbot.vue`를 래핑하거나 직접 `ChatbotView.vue`로 승격시켜 페이지 역할을 수행하도록 구성합니다.

### 3. `TourismView.vue` 정리
- **대상 파일**: [TourismView.vue](file:///C:/Users/SSAFY/Desktop/ssafy-team-project/src/views/TourismView.vue)
- **작업 내용**:
  - `App.vue`로 이관된 공통 네비게이션 헤더(`site-header`)와 글로벌 스타일 선언 부분을 삭제하여 중복을 피합니다.
  - 스티키 레이아웃이 정상적으로 작동하고, 스크롤 및 지도가 깨지지 않도록 레이아웃 높이를 재조정합니다.

### 4. `CommunityView.vue` 및 CRUD 컴포넌트 디자인 통일
- **대상 파일**:
  - [CommunityView.vue](file:///C:/Users/SSAFY/Desktop/ssafy-team-project/src/views/CommunityView.vue)
  - [ListView.vue](file:///C:/Users/SSAFY/Desktop/ssafy-team-project/src/components/ListView.vue)
  - [DetailView.vue](file:///C:/Users/SSAFY/Desktop/ssafy-team-project/src/components/DetailView.vue)
  - [CreateEditView.vue](file:///C:/Users/SSAFY/Desktop/ssafy-team-project/src/components/CreateEditView.vue)
- **작업 내용**:
  - 기존의 보라색/파란색 그라데이션 헤더를 걷어내고, 대전마실 테마에 맞춘 타이틀 및 서브 타이틀 영역을 디자인합니다.
  - 글쓰기 버튼, 페이지네이션 버튼, 모달 버튼 등의 색상을 대전마실 브랜드 컬러인 초록색 계열(`var(--brand)`) 및 마우스 호버 시 어두운 초록색 계열(`var(--brand-dark)`)로 일괄 수정합니다.
  - 게시글 목록 테이블 및 카드 형태의 UI를 대전마실의 깔끔한 카드 스타일과 그림자(`var(--shadow)`), 테두리선(`var(--line)`) 규격으로 리디자인하여 조화롭게 만듭니다.

### 5. `ChatbotView.vue` (챗봇 화면) 디자인 고도화
- **대상 파일**: `src/views/ChatbotView.vue`
- **작업 내용**:
  - 대전마실 테마와 어울리는 히어로 인트로 배너("AI 대전·충청 안심 가이드 챗봇")를 구현합니다.
  - **챗봇 대화방 레이아웃**:
    - 사용자 말풍선: 대전마실 소프트 그린(`var(--brand-soft)`) 또는 브랜드 컬러(`var(--brand)`) 적용.
    - AI 말풍선: 깔끔한 흰색 바탕에 연한 그림자(`var(--shadow)`) 및 얇은 테두리(`var(--line)`) 적용.
  - 전송 입력창 및 전송 버튼을 대전마실 지역 관광 검색바 디자인 요소와 동일하게 라운딩 처리 및 초록색 강조 버튼으로 리디자인합니다.
  - 스크롤 영역을 깔끔하게 제어하여 모바일/데스크톱 화면 모두에서 스크롤이 무너지지 않도록 설정합니다.

---

## 📈 예상 화면 디자인 변경 사항

| 구분 | 리팩토링 전 | 리팩토링 후 |
| :--- | :--- | :--- |
| **공통 헤더** | 각 화면마다 다름 / App.vue에 나열 | `App.vue`에 1개로 고정, `<router-link>` 네비게이션 제공 |
| **주요 색상** | 보라색 그라데이션, 일반 파란색 버튼 | 초록색(`var(--brand)`), 남색(`var(--navy)`), 연회색 테마 적용 |
| **화면 구성** | 한 페이지에 스크롤로 모두 노출 | 라우터를 통해 `/tourism`, `/community`, `/chatbot` 개별 페이지 로딩 |
| **카드/컴포넌트** | 각 컴포넌트별 개별 테두리 및 폰트 | 대전마실의 그림자(`var(--shadow)`) 및 둥글기(`12px` 등) 규격 적용 |

---

## 🚦 검증 계획
1. **라우팅 검증**: 상단 네비게이션 메뉴 클릭 시 주소창이 변경되며 화면이 알맞게 스위칭되는지 확인.
2. **반응형 레이아웃 검증**: 모바일 화면 크기 및 데스크톱 크기에서 상단 네비게이션, 지도 상세카드, 게시판 테이블, 챗봇 입력창이 깨지지 않는지 체크.
3. **기능 검증**:
   - 지역 관광 지도 표시 및 필터링 기능 정상 작동 여부.
   - 게시판 글 작성/수정/삭제/조회 기능 정상 작동 여부.
   - 챗봇 질의응답 및 마크다운 렌더링 정상 작동 여부.
