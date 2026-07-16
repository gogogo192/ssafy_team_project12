<template>
  <!-- 플로팅 트리거 버튼 (팝업이 닫혀있을 때) -->
  <button
    v-if="!isOpen"
    class="neukgu-trigger"
    @click="toggleChat"
    aria-label="AI 대전가이드 늑구 열기"
  >
    <span class="pulse-ring"></span>
    <img :src="neukguFace" alt="늑구" class="trigger-face" />
    <span class="trigger-badge">늑구</span>
  </button>

  <!-- 챗봇 팝업 창 (열려있을 때) -->
  <div
    v-else
    class="neukgu-popup"
    :class="{ 'is-mobile-fullscreen': isMobile }"
  >
    <header class="widget-header">
      <div class="header-info">
        <img :src="neukguFace" alt="늑구" class="header-avatar" />
        <div class="header-titles">
          <h3>AI 대전가이드 늑구</h3>
          <span class="header-status"><span class="status-dot"></span>대전·충청 안내중</span>
        </div>
      </div>
      <div class="header-actions">
        <button
          class="action-btn"
          @click="clearHistory"
          title="대화 초기화"
          :disabled="messages.length === 0"
        >
          🧹
        </button>
        <button class="action-btn close-btn" @click="toggleChat" title="접기">
          ✕
        </button>
      </div>
    </header>

    <div v-if="messages.length === 0" class="widget-intro">
      <p class="intro-desc">
        대전·충청권의 <strong>맛집·관광지·문화시설·레포츠·축제·숙박·쇼핑·여행코스</strong>를
        늑구가 똑똑하게 안내해준다구!
      </p>
      <div class="quick-chips">
        <button @click="fillInput('유성구 맛집 추천해줘')">🍲 유성구 맛집</button>
        <button @click="fillInput('옥천 가볼만한 곳 알려줘')">🏞️ 옥천 관광지</button>
        <button @click="fillInput('가족과 가기 좋은 여행코스')">🚗 여행코스</button>
      </div>
    </div>

    <div v-if="errorMessage" class="error-banner">
      {{ errorMessage }}
    </div>

    <div class="chat-window" ref="chatWindowRef">
      <div class="message assistant welcome-msg" v-if="messages.length === 0">
        <img :src="neukguFace" alt="늑구" class="msg-avatar" />
        <div class="message-content">
          어서오라구~! 대전·충청 어디로 떠나고 싶냐구? 편하게 물어봐달라구!
        </div>
      </div>

      <template v-for="(msg, index) in messages" :key="index">
        <div
          v-if="msg.role !== 'system'"
          :class="['message', msg.role]"
        >
          <img
            v-if="msg.role === 'assistant'"
            :src="neukguFace"
            alt="늑구"
            class="msg-avatar"
          />
          <div
            class="message-content markdown-body"
            v-html="renderMarkdown(msg.content)"
          ></div>
        </div>
      </template>

      <div v-if="isLoading" class="message assistant">
        <img :src="neukguFace" alt="늑구" class="msg-avatar" />
        <div class="message-content loading-bubble">
          <span class="loading-dots"><span></span><span></span><span></span></span>
          <span class="loading-text">늑구가 열심히 찾는 중이라구...</span>
        </div>
      </div>
    </div>

    <form @submit.prevent="handleSend" class="input-form">
      <input
        v-model="userInput"
        type="text"
        placeholder="어디 가고 싶은지 말해달라구! (예: 유성구 맛집)"
        :disabled="isLoading"
        ref="inputRef"
      />
      <button type="submit" :disabled="isLoading || !userInput.trim()" aria-label="전송">
        <svg viewBox="0 0 24 24" class="send-icon">
          <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" fill="currentColor"></path>
        </svg>
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { useChatbot } from '../composables/userChatbot.ts';
import { marked } from 'marked';
import neukguFace from '../assets/neukgu-face.png';

// 8가지 카테고리 데이터 로드
import rawSightseeing from '../../data/대전_충청권_관광지.json';
import rawLeports from '../../data/대전_충청권_레포츠.json';
import rawCulture from '../../data/대전_충청권_문화시설.json';
import rawShopping from '../../data/대전_충청권_쇼핑.json';
import rawAccommodation from '../../data/대전_충청권_숙박.json';
import rawCourse from '../../data/대전_충청권_여행코스.json';
import rawRestaurant from '../../data/대전_충청권_음식점.json';
import rawFestival from '../../data/대전_충청권_축제공연행사.json';

// 💡 8가지 JSON 내부의 모든 장소 데이터를 key-value Map으로 로드하여, O(1)의 속도로 즉각 이미지를 매핑해온다.
const imageLookupMap = new Map<string, string>();

const datasetsList = [
  rawSightseeing,
  rawLeports,
  rawCulture,
  rawShopping,
  rawAccommodation,
  rawCourse,
  rawRestaurant,
  rawFestival
];

// Map 사전 빌드 과정 (firstimage2가 우선, 없으면 firstimage)
datasetsList.forEach(dataset => {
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
  datasets: datasetsList
});

const { messages, isLoading, errorMessage, sendMessage } = useChatbot(localData);
const userInput = ref('');

// 팝업 열림/닫힘 및 모바일 감지 상태값
const isOpen = ref(false);
const isMobile = ref(false);

const chatWindowRef = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);

// 💡 마크다운 변환 전, GPT가 생성한 안전한 고유 [이미지: ID] 태그를
// 실제 로컬 메모리 상의 원본 썸네일 이미지 주소 태그(<img>)로 치환해 출력한다.
const renderMarkdown = (text: string) => {
  if (!text) return '';

  let processedText = text;
  const imageTagRegex = /\[이미지:\s*(\d+)\]/g;

  processedText = processedText.replace(imageTagRegex, (_match, contentId) => {
    const realImgUrl = imageLookupMap.get(contentId);
    if (realImgUrl) {
      return `<img src="${realImgUrl}" alt="가이드 이미지" class="safe-render-img" />`;
    }
    return '';
  });

  return marked(processedText);
};

// 팝업 닫기/열기 토글
const toggleChat = () => {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    nextTick(() => {
      scrollToBottom();
      inputRef.value?.focus();
    });
  }
};

const clearHistory = () => {
  if (confirm('대화 기록을 모두 삭제하고 초기화할까요?')) {
    messages.value = [];
  }
};

const fillInput = (text: string) => {
  userInput.value = text;
  inputRef.value?.focus();
};

const handleSend = async () => {
  if (!userInput.value.trim()) return;
  const textToSend = userInput.value;
  userInput.value = '';
  await sendMessage(textToSend);
};

const scrollToBottom = () => {
  if (chatWindowRef.value) {
    chatWindowRef.value.scrollTop = chatWindowRef.value.scrollHeight;
  }
};

watch([messages, isLoading], () => {
  nextTick(() => {
    scrollToBottom();
  });
}, { deep: true });

// 모바일 해상도 감지
const checkViewport = () => {
  isMobile.value = window.innerWidth <= 500;
};

onMounted(() => {
  checkViewport();
  window.addEventListener('resize', checkViewport);
});

onUnmounted(() => {
  window.removeEventListener('resize', checkViewport);
});
</script>

<style scoped>
/* ==========================================================================
   1. 플로팅 트리거 버튼 (늑구 마스코트)
   ========================================================================== */
.neukgu-trigger {
  position: fixed;
  bottom: 28px;
  right: 28px;
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--brand) 0%, var(--brand-dark) 100%);
  border: 3px solid #ffffff;
  cursor: pointer;
  box-shadow: 0 10px 26px rgba(8, 122, 75, 0.38);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275),
    box-shadow 0.3s ease;
  z-index: 1000;
}

.neukgu-trigger:hover {
  transform: translateY(-5px) scale(1.05);
  box-shadow: 0 14px 30px rgba(8, 122, 75, 0.5);
}

.trigger-face {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  object-fit: cover;
  background: #ffffff;
}

.trigger-badge {
  position: absolute;
  bottom: -6px;
  right: -4px;
  font-size: 0.62rem;
  font-weight: 900;
  color: #ffffff;
  background: var(--navy);
  padding: 2px 8px;
  border-radius: 10px;
  border: 2px solid #ffffff;
  letter-spacing: 0.02em;
}

.pulse-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid rgba(8, 122, 75, 0.45);
  animation: pulse 2s infinite;
  pointer-events: none;
}

@keyframes pulse {
  0% { transform: scale(1); opacity: 1; }
  100% { transform: scale(1.5); opacity: 0; }
}

/* ==========================================================================
   2. 팝업 컨테이너
   ========================================================================== */
.neukgu-popup {
  position: fixed;
  bottom: 28px;
  right: 28px;
  width: 384px;
  height: 620px;
  max-height: calc(100vh - 56px);
  background: var(--surface);
  border-radius: 18px;
  border: 1px solid var(--line);
  box-shadow: 0 18px 48px rgba(16, 40, 70, 0.22);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  z-index: 1001;
  animation: slideIn 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  font-family: 'Noto Sans KR', 'Segoe UI', Arial, sans-serif;
}

@keyframes slideIn {
  from { transform: translateY(24px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

/* ==========================================================================
   3. 헤더
   ========================================================================== */
.widget-header {
  background: linear-gradient(135deg, var(--brand) 0%, var(--brand-dark) 100%);
  color: #ffffff;
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  user-select: none;
}

.header-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  background: #ffffff;
  border: 2px solid rgba(255, 255, 255, 0.7);
  flex-shrink: 0;
}

.header-titles h3 {
  font-size: 0.98rem;
  font-weight: 800;
  margin: 0;
  line-height: 1.2;
}

.header-status {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.7rem;
  opacity: 0.9;
  margin-top: 2px;
}

.status-dot {
  width: 7px;
  height: 7px;
  background-color: #4ade80;
  border-radius: 50%;
  animation: blink 1.5s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.action-btn {
  background: none;
  border: none;
  color: #ffffff;
  font-size: 1rem;
  cursor: pointer;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
}

.action-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.2);
}

.action-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.close-btn {
  font-size: 0.9rem;
}

/* ==========================================================================
   4. 인트로 & 추천 칩
   ========================================================================== */
.widget-intro {
  padding: 14px 16px;
  background: var(--brand-soft);
  border-bottom: 1px solid var(--line);
}

.intro-desc {
  font-size: 0.8rem;
  color: var(--text);
  margin: 0 0 10px;
  line-height: 1.5;
}

.intro-desc strong {
  color: var(--brand-dark);
}

.quick-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-chips button {
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--surface);
  border: 1px solid rgba(8, 122, 75, 0.25);
  padding: 5px 12px;
  border-radius: 999px;
  color: var(--brand);
  cursor: pointer;
  transition: all 0.2s;
}

.quick-chips button:hover {
  background: var(--brand);
  color: #ffffff;
}

/* ==========================================================================
   5. 대화 창
   ========================================================================== */
.chat-window {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  background-color: var(--background);
  display: flex;
  flex-direction: column;
  gap: 14px;
  scroll-behavior: smooth;
}

.message {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  max-width: 90%;
  animation: fadeIn 0.25s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}

.message.user {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.message.assistant {
  align-self: flex-start;
}

.msg-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--surface);
  border: 1px solid var(--line);
  flex-shrink: 0;
  margin-top: 2px;
}

.message-content {
  padding: 10px 13px;
  border-radius: 14px;
  font-size: 0.88rem;
  line-height: 1.55;
  box-sizing: border-box;
  overflow: hidden;
  word-break: break-word;
}

.message.user .message-content {
  background: var(--brand);
  color: #ffffff;
  border-bottom-right-radius: 4px;
}

.message.assistant .message-content {
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--line);
  box-shadow: 0 2px 8px rgba(16, 40, 70, 0.05);
  border-bottom-left-radius: 4px;
}

.welcome-msg .message-content {
  background: var(--brand-soft) !important;
  border: 1px solid rgba(8, 122, 75, 0.2) !important;
  color: var(--brand-dark) !important;
}

/* 로딩 버블 */
.loading-bubble {
  display: flex;
  align-items: center;
  gap: 8px;
}

.loading-dots {
  display: flex;
  gap: 4px;
}

.loading-dots span {
  width: 6px;
  height: 6px;
  background-color: var(--brand);
  border-radius: 50%;
  display: inline-block;
  animation: bounce 1.4s infinite ease-in-out both;
}

.loading-dots span:nth-child(1) { animation-delay: -0.32s; }
.loading-dots span:nth-child(2) { animation-delay: -0.16s; }

@keyframes bounce {
  0%, 80%, 100% { transform: scale(0); }
  40% { transform: scale(1); }
}

.loading-text {
  font-size: 0.75rem;
  color: var(--muted);
  font-style: italic;
}

/* 에러 배너 */
.error-banner {
  color: #c0392b;
  background: #fff1f1;
  border-bottom: 1px solid #fecaca;
  padding: 8px 15px;
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
}

/* ==========================================================================
   6. 입력 폼
   ========================================================================== */
.input-form {
  padding: 12px;
  background-color: var(--surface);
  border-top: 1px solid var(--line);
  display: flex;
  gap: 8px;
  align-items: center;
}

.input-form input {
  flex: 1;
  padding: 10px 15px;
  border: 1.5px solid var(--line);
  border-radius: 999px;
  outline: none;
  font-size: 0.85rem;
  background-color: var(--background);
  transition: all 0.2s;
}

.input-form input:focus {
  border-color: var(--brand);
  background-color: var(--surface);
  box-shadow: 0 0 0 3px rgba(8, 122, 75, 0.12);
}

.input-form button {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  background: var(--brand);
  color: #ffffff;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s, background 0.2s;
}

.input-form button:hover:not(:disabled) {
  background: var(--brand-dark);
  transform: scale(1.05);
}

.input-form button:disabled {
  background: var(--muted);
  opacity: 0.5;
  cursor: not-allowed;
}

.send-icon {
  width: 16px;
  height: 16px;
}

/* ==========================================================================
   7. 마크다운 & 이미지 렌더링
   ========================================================================== */
.message-content :deep(.markdown-body) {
  width: 100%;
  box-sizing: border-box;
  font-size: 0.85rem;
  line-height: 1.55;
}

/* 이미지가 작든 크든 무조건 말풍선 가로 폭에 100% 맞춤 */
.message-content :deep(img.safe-render-img),
.message-content :deep(.markdown-body img) {
  display: block !important;
  box-sizing: border-box !important;
  width: 100% !important;
  max-width: 100% !important;
  height: auto !important;
  max-height: none !important;
  object-fit: fill !important;
  margin: 12px 0 4px 0 !important;
  border-radius: 8px !important;
  box-shadow: 0 2px 8px rgba(16, 40, 70, 0.08) !important;
  border: 1px solid var(--line) !important;
  transition: transform 0.2s ease-in-out !important;
}

.message-content :deep(img.safe-render-img:hover),
.message-content :deep(.markdown-body img:hover) {
  transform: scale(1.005) !important;
  cursor: zoom-in !important;
}

.message-content :deep(.markdown-body ul),
.message-content :deep(.markdown-body ol) {
  padding-left: 16px;
  margin: 4px 0;
}

.message-content :deep(.markdown-body strong) {
  color: var(--navy);
}

.message.user .message-content :deep(.markdown-body strong) {
  color: #ffffff;
}

.message-content :deep(.markdown-body a) {
  color: var(--brand);
  text-decoration: underline;
}

/* ==========================================================================
   8. 모바일 전체화면
   ========================================================================== */
.neukgu-popup.is-mobile-fullscreen {
  bottom: 0;
  right: 0;
  width: 100% !important;
  height: 100% !important;
  max-height: 100vh !important;
  border-radius: 0 !important;
  border: none !important;
}

@media (max-width: 480px) {
  .neukgu-trigger {
    bottom: 20px;
    right: 20px;
  }
}
</style>
