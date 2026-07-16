<script setup lang="ts">
import { ref } from 'vue';
import { useChatbot } from '../composables/userChatbot';
import { marked } from 'marked';
import neukguFull from '../assets/neukgu-full.png';
import neukguFace from '../assets/neukgu-face.png';

// 8가지 카테고리 JSON 데이터 로드
import rawSightseeing from '../../data/대전_충청권_관광지.json';
import rawLeports from '../../data/대전_충청권_레포츠.json';
import rawCulture from '../../data/대전_충청권_문화시설.json';
import rawShopping from '../../data/대전_충청권_쇼핑.json';
import rawAccommodation from '../../data/대전_충청권_숙박.json';
import rawCourse from '../../data/대전_충청권_여행코스.json';
import rawRestaurant from '../../data/대전_충청권_음식점.json';
import rawFestival from '../../data/대전_충청권_축제공연행사.json';

const modelName = import.meta.env.VITE_OPENAI_MODEL || 'gpt-4o-mini';

const datasetsList = [
  rawSightseeing,
  rawLeports,
  rawCulture,
  rawShopping,
  rawAccommodation,
  rawCourse,
  rawRestaurant,
  rawFestival,
];

// 💡 [챗봇 기능 이식] 8가지 JSON의 장소 데이터를 Map으로 로드해 [이미지: ID] 태그를 즉시 실제 썸네일로 치환한다.
const imageLookupMap = new Map<string, string>();
datasetsList.forEach((dataset) => {
  if (dataset && Array.isArray(dataset.items)) {
    dataset.items.forEach((item: any) => {
      const imgUrl = item.firstimage2 || item.firstimage || '';
      if (item.contentid && imgUrl) {
        imageLookupMap.set(item.contentid, imgUrl);
      }
    });
  }
});

const localData = ref({
  datasets: datasetsList,
});

const { messages, isLoading, errorMessage, sendMessage } = useChatbot(localData);
const userInput = ref('');

const renderMarkdown = (text: string) => {
  if (!text) return '';

  // GPT가 생성한 [이미지: ID] 태그를 실제 로컬 썸네일 <img> 태그로 안전하게 치환
  const processedText = text.replace(/\[이미지:\s*(\d+)\]/g, (_match, contentId) => {
    const realImgUrl = imageLookupMap.get(contentId);
    if (realImgUrl) {
      return `<img src="${realImgUrl}" alt="가이드 이미지" class="safe-render-img" />`;
    }
    return '';
  });

  return marked(processedText);
};

const handleSend = async () => {
  if (!userInput.value.trim()) return;
  const textToSend = userInput.value;
  userInput.value = '';
  await sendMessage(textToSend);
};

const QUICK_PROMPTS = [
  '유성구 근처 관광지 추천해줘',
  '대전 대표 맛집 코스 짜줘',
  '충청권 숙박 시설 추천해줘',
  '이번 주 축제·공연 알려줘',
];
</script>

<template>
  <div class="chatbot-shell">
    <!-- ── 히어로 배너 ── -->
    <section class="chatbot-hero">
      <div class="chatbot-hero__inner">
        <div class="chatbot-hero__text">
          <p class="section-eyebrow">AI GUIDE · POWERED BY {{ modelName }}</p>
          <h1>AI 대전가이드 늑구</h1>
          <p class="hero-description">
            관광지, 맛집, 문화시설, 레포츠, 축제, 숙박, 쇼핑, 여행코스까지<br />
            대전·충청권의 모든 정보를 늑구가 똑똑하게 안내해준다구!
          </p>
        </div>
        <img :src="neukguFull" alt="대전 마스코트 늑구" class="chatbot-hero__mascot" />
      </div>
    </section>

    <!-- ── 챗봇 본문 ── -->
    <main class="chatbot-main">
      <!-- 에러 배너 -->
      <div v-if="errorMessage" class="error-banner">
        ⚠️ {{ errorMessage }}
      </div>

      <!-- 대화창 -->
      <div class="chat-window" aria-live="polite" aria-label="대화 내용">
        <!-- 초기 안내 메시지 -->
        <div v-if="messages.filter(m => m.role !== 'system').length === 0" class="chat-welcome">
          <img :src="neukguFace" alt="늑구" class="chat-welcome__icon" />
          <strong>안녕! 대전가이드 늑구라구~</strong>
          <p>아래 질문으로 시작해보라구 👇</p>

          <div class="quick-prompts">
            <button
              v-for="prompt in QUICK_PROMPTS"
              :key="prompt"
              type="button"
              class="quick-prompt-btn"
              @click="userInput = prompt; handleSend()"
            >
              {{ prompt }}
            </button>
          </div>
        </div>

        <!-- 메시지 목록 -->
        <template v-for="(msg, index) in messages" :key="index">
          <div
            v-if="msg.role !== 'system'"
            class="message"
            :class="msg.role === 'user' ? 'message--user' : 'message--ai'"
          >
            <span v-if="msg.role === 'user'" class="message__avatar">👤</span>
            <img v-else :src="neukguFace" alt="늑구" class="message__avatar message__avatar--mascot" />
            <div
              class="message__bubble markdown-body"
              v-html="renderMarkdown(msg.content)"
            />
          </div>
        </template>

        <!-- 로딩 인디케이터 -->
        <div v-if="isLoading" class="message message--ai">
          <img :src="neukguFace" alt="늑구" class="message__avatar message__avatar--mascot" />
          <div class="message__bubble message__bubble--loading">
            <span class="loading-dot" />
            <span class="loading-dot" />
            <span class="loading-dot" />
          </div>
        </div>
      </div>

      <!-- 입력창 -->
      <form class="chat-input-form" @submit.prevent="handleSend">
        <div class="chat-input-wrap">
          <span class="chat-input-icon" aria-hidden="true">⌕</span>
          <input
            v-model="userInput"
            type="text"
            placeholder="어디 가고 싶은지 말해달라구! (예: 유성구 근처 맛집 코스)"
            aria-label="챗봇에게 질문하기"
            :disabled="isLoading"
          />
          <button
            type="submit"
            :disabled="isLoading || !userInput.trim()"
            aria-label="전송"
          >
            전송
          </button>
        </div>
      </form>
    </main>
  </div>
</template>

<style scoped>
.chatbot-shell {
  min-height: calc(100vh - 66px);
  background: var(--background);
  display: flex;
  flex-direction: column;
}

/* ── 히어로 배너 ── */
.chatbot-hero {
  background: linear-gradient(112deg, #eef9f3 0%, #f8fcfb 48%, #e2f0fb 100%);
  border-bottom: 1px solid rgba(188, 214, 203, 0.75);
  padding: 48px 20px 40px;
}

.chatbot-hero__inner {
  max-width: min(900px, calc(100% - 40px));
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.chatbot-hero__text {
  flex: 1;
}

.chatbot-hero__mascot {
  width: clamp(120px, 20vw, 190px);
  height: auto;
  flex-shrink: 0;
  filter: drop-shadow(0 10px 20px rgba(16, 40, 70, 0.15));
  animation: mascotFloat 3.5s ease-in-out infinite;
}

@keyframes mascotFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

.section-eyebrow {
  margin: 0 0 8px;
  color: var(--brand);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.16em;
}

.chatbot-hero h1 {
  margin: 0 0 10px;
  color: var(--navy);
  font-size: clamp(28px, 4vw, 40px);
  font-weight: 900;
  letter-spacing: -1px;
  line-height: 1.15;
}

.hero-description {
  margin: 0;
  color: var(--muted);
  font-size: 1rem;
  line-height: 1.7;
}

/* ── 챗봇 메인 ── */
.chatbot-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  max-width: min(860px, calc(100% - 40px));
  width: 100%;
  margin: 0 auto;
  padding: 2rem 0 2rem;
}

/* ── 에러 배너 ── */
.error-banner {
  background: #fff1f1;
  border: 1px solid #fecaca;
  color: #c0392b;
  border-radius: var(--radius);
  padding: 0.85rem 1.25rem;
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

/* ── 대화창 ── */
.chat-window {
  flex: 1;
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  border: 1px solid var(--line);
  padding: 1.5rem;
  margin-bottom: 1rem;
  min-height: 420px;
  max-height: calc(100vh - 400px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  scroll-behavior: smooth;
}

/* ── 초기 안내 ── */
.chat-welcome {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.5rem;
  padding: 2rem 1rem;
  color: var(--muted);
}

.chat-welcome__icon {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--brand-soft);
  box-shadow: 0 4px 14px rgba(16, 40, 70, 0.1);
}

.chat-welcome strong {
  color: var(--navy);
  font-size: 1.15rem;
}

.quick-prompts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  justify-content: center;
  margin-top: 0.75rem;
}

.quick-prompt-btn {
  background: var(--brand-soft);
  color: var(--brand);
  border: 1px solid rgba(8, 122, 75, 0.2);
  border-radius: 999px;
  padding: 0.5rem 1rem;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.quick-prompt-btn:hover {
  background: var(--brand);
  color: white;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(8, 122, 75, 0.25);
}

/* ── 메시지 버블 ── */
.message {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
  animation: slideUp 0.2s ease;
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}

.message--user {
  flex-direction: row-reverse;
}

.message__avatar {
  flex-shrink: 0;
  font-size: 1.3rem;
  line-height: 1;
  margin-top: 4px;
}

.message__avatar--mascot {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--surface);
  border: 1px solid var(--line);
  box-shadow: 0 2px 6px rgba(16, 40, 70, 0.08);
}

.message__bubble {
  max-width: 78%;
  padding: 0.85rem 1.1rem;
  border-radius: 16px;
  font-size: 0.95rem;
  line-height: 1.65;
  word-break: break-word;
}

.message--user .message__bubble {
  background: var(--brand);
  color: white;
  border-bottom-right-radius: 4px;
}

.message--ai .message__bubble {
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--line);
  box-shadow: 0 2px 8px rgba(30, 52, 78, 0.06);
  border-bottom-left-radius: 4px;
}

/* ── 로딩 버블 ── */
.message__bubble--loading {
  display: flex;
  gap: 5px;
  align-items: center;
  padding: 1rem 1.2rem;
}

.loading-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--brand);
  animation: bounce 1.2s infinite;
}

.loading-dot:nth-child(2) { animation-delay: 0.2s; }
.loading-dot:nth-child(3) { animation-delay: 0.4s; }

@keyframes bounce {
  0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
  40%           { transform: translateY(-6px); opacity: 1; }
}

/* ── 마크다운 내용 스타일 ── */
:deep(.markdown-body) {
  font-size: 0.95rem;
  line-height: 1.7;
}

:deep(.markdown-body ul),
:deep(.markdown-body ol) {
  padding-left: 1.4rem;
  margin: 0.5rem 0;
}

:deep(.markdown-body li) {
  margin-bottom: 0.35rem;
}

:deep(.markdown-body h3) {
  margin: 1rem 0 0.5rem;
  font-size: 1rem;
  color: var(--navy);
}

:deep(.markdown-body strong) {
  color: var(--navy);
}

:deep(.markdown-body a) {
  color: var(--brand);
  text-decoration: underline;
}

/* 챗봇 [이미지: ID] 태그가 치환된 실제 썸네일 렌더링 */
:deep(.markdown-body img.safe-render-img),
:deep(.markdown-body img) {
  display: block;
  width: 100%;
  max-width: 320px;
  height: auto;
  margin: 10px 0 4px;
  border-radius: 10px;
  border: 1px solid var(--line);
  box-shadow: 0 2px 10px rgba(16, 40, 70, 0.08);
  transition: transform 0.2s ease;
}

:deep(.markdown-body img.safe-render-img:hover),
:deep(.markdown-body img:hover) {
  transform: scale(1.01);
  cursor: zoom-in;
}

:deep(.message--user .markdown-body strong),
:deep(.message--user .markdown-body a) {
  color: white;
}

/* ── 입력창 ── */
.chat-input-form {
  position: sticky;
  bottom: 0;
}

.chat-input-wrap {
  display: flex;
  align-items: center;
  gap: 0;
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-radius: 999px;
  box-shadow: var(--shadow);
  padding: 0 8px 0 20px;
  transition: border-color 0.2s;
}

.chat-input-wrap:focus-within {
  border-color: var(--brand);
}

.chat-input-icon {
  color: var(--brand);
  font-size: 1.25rem;
  margin-right: 6px;
  flex-shrink: 0;
}

.chat-input-wrap input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  padding: 0.85rem 0;
  font-size: 0.97rem;
  color: var(--text);
}

.chat-input-wrap input::placeholder {
  color: var(--muted);
}

.chat-input-wrap button {
  flex-shrink: 0;
  background: var(--brand);
  color: white;
  border: none;
  border-radius: 999px;
  padding: 0.6rem 1.3rem;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
  margin: 4px 0;
}

.chat-input-wrap button:hover:not(:disabled) {
  background: var(--brand-dark);
  transform: scale(1.03);
}

.chat-input-wrap button:disabled {
  background: var(--muted);
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 640px) {
  .chatbot-hero {
    padding: 32px 20px 28px;
  }

  .chatbot-hero__inner {
    flex-direction: row-reverse;
    gap: 14px;
  }

  .chatbot-hero__mascot {
    width: clamp(84px, 26vw, 120px);
  }

  .chatbot-main {
    padding: 1rem 0 1.5rem;
  }

  .chat-window {
    min-height: 300px;
    max-height: calc(100vh - 360px);
    padding: 1rem;
  }

  .message__bubble {
    max-width: 90%;
  }
}
</style>
