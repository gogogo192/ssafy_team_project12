<script setup lang="ts">
import { useRoute } from 'vue-router';
import Chatbot from './components/Chatbot.vue';

const route = useRoute();
</script>

<template>
  <div class="site-root">
    <!-- ── 공통 상단 네비게이션 ── -->
    <header class="site-header">
      <div class="site-header__inner">
        <router-link to="/tourism" class="brand">
          <span class="brand-symbol">●</span>
          <span>대전마실</span>
        </router-link>

        <nav class="main-nav" aria-label="주요 메뉴">
          <router-link to="/tourism" :class="{ active: route.path === '/tourism' }">
            🗺️ 지역 관광
          </router-link>
          <router-link to="/community" :class="{ active: route.path === '/community' }">
            💬 동네 이야기
          </router-link>
          <router-link to="/chatbot" :class="{ active: route.path === '/chatbot' }">
            🐺 AI 대전가이드 늑구
          </router-link>
        </nav>
      </div>
    </header>

    <!-- ── 라우터 뷰 (각 화면) ── -->
    <router-view />

    <!-- ── 전역 챗봇 팝업 (AI 가이드 전용 페이지 외 모든 화면 우측 하단에 플로팅) ── -->
    <Chatbot v-if="route.path !== '/chatbot'" />
  </div>
</template>

<style>
/* ── 전역 CSS 변수 (대전마실 디자인 시스템) ── */
:root {
  --brand: #087a4b;
  --brand-dark: #045d39;
  --brand-soft: #e8f5ee;
  --navy: #102846;
  --text: #172033;
  --muted: #667386;
  --background: #f3f7fa;
  --surface: #ffffff;
  --line: #dce4ea;
  --shadow: 0 12px 34px rgba(30, 52, 78, 0.1);
  --radius: 12px;
}

* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  min-width: 320px;
  background:
    radial-gradient(
      circle at 10% 15%,
      rgba(82, 189, 137, 0.09),
      transparent 25%
    ),
    var(--background);
  color: var(--text);
  font-family: 'Noto Sans KR', 'Segoe UI', Arial, sans-serif;
}

button, input, select, textarea {
  font: inherit;
}

#app {
  width: 100%;
}
</style>

<style scoped>
.site-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* ── 상단 네비게이션 ── */
.site-header {
  position: sticky;
  top: 0;
  z-index: 1000;
  border-bottom: 1px solid rgba(220, 228, 234, 0.9);
  background-color: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(14px);
}

.site-header__inner {
  display: flex;
  width: min(1420px, calc(100% - 40px));
  min-height: 66px;
  margin: 0 auto;
  align-items: center;
  justify-content: space-between;
}

/* ── 브랜드 로고 ── */
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--navy);
  font-size: 22px;
  font-weight: 900;
  text-decoration: none;
  letter-spacing: -0.5px;
  transition: opacity 0.2s;
}

.brand:hover {
  opacity: 0.8;
}

.brand-symbol {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border-radius: 50% 50% 50% 10%;
  background-color: var(--brand);
  color: white;
  font-size: 14px;
  transform: rotate(-45deg);
  flex-shrink: 0;
}

/* ── 메인 네비게이션 ── */
.main-nav {
  display: flex;
  align-self: stretch;
  gap: 0;
}

.main-nav a {
  display: flex;
  align-items: center;
  padding: 0 1.25rem;
  color: var(--muted);
  font-size: 0.95rem;
  font-weight: 600;
  text-decoration: none;
  border-bottom: 3px solid transparent;
  transition: color 0.2s, border-color 0.2s;
  white-space: nowrap;
}

.main-nav a:hover {
  color: var(--brand);
}

.main-nav a.active {
  color: var(--brand);
  border-bottom-color: var(--brand);
}

@media (max-width: 640px) {
  .site-header__inner {
    width: calc(100% - 24px);
    min-height: 56px;
  }

  .brand {
    font-size: 18px;
  }

  .brand-symbol {
    width: 30px;
    height: 30px;
    font-size: 12px;
  }

  .main-nav a {
    padding: 0 0.75rem;
    font-size: 0.82rem;
  }
}
</style>
