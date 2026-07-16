<template>
  <button 
    v-if="isFloating && !isOpen" 
    class="chatbot-floating-trigger" 
    @click="toggleChat"
    aria-label="챗봇 열기"
  >
    <span class="pulse-ring"></span>
    <span class="trigger-icon">🤖</span>
    <span class="trigger-badge">가이드</span>
  </button>

  <div 
    v-if="!isFloating || (isFloating && isOpen)"
    class="chatbot-main-container" 
    :class="{ 
      'is-floating': isFloating, 
      'is-mobile-fullscreen': isFloating && isMobile 
    }"
  >
    <header class="widget-header">
      <div class="header-info">
        <span class="status-dot"></span>
        <h3>🤖 안심 가이드 챗봇</h3>
        <span class="model-tag">{{ modelName }}</span>
      </div>
      <div class="header-actions">
        <button 
          class="action-btn toggle-mode-btn" 
          @click="toggleLayoutMode" 
          :title="isFloating ? '게시판 하단에 고정하기' : '화면에 플로팅으로 띄우기'"
        >
          {{ isFloating ? '📌 고정' : '🎈 팝업' }}
        </button>

        <button 
          class="action-btn" 
          @click="clearHistory" 
          title="대화 초기화"
          :disabled="messages.length === 0"
        >
          🧹
        </button>

        <button 
          v-if="isFloating" 
          class="action-btn close-btn" 
          @click="toggleChat" 
          title="접기"
        >
          ✕
        </button>
      </div>
    </header>

    <div v-if="messages.length === 0" class="widget-intro">
      <p class="intro-desc">
        대전·충청권의 <strong>맛집, 관광지, 문화시설, 레포츠, 축제, 숙박, 쇼핑, 여행코스</strong> 정보를 기반으로 똑똑하게 안내해 드립니다.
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
        <div class="msg-sender">🤖 AI 가이드</div>
        <div class="message-content">어서오세요! 대전·충청권의 어디로 떠나고 싶으신가요? 편하게 물어보세요!</div>
      </div>

      <div 
        v-for="(msg, index) in messages" 
        :key="index" 
        :class="['message', msg.role]"
      >
        <template v-if="msg.role !== 'system'">
          <div class="msg-sender">
            <span>{{ msg.role === 'user' ? '👤 나' : '🤖 AI' }}</span>
          </div>
          <div 
            class="message-content markdown-body" 
            v-html="renderMarkdown(msg.content)"
          ></div>
        </template>
      </div>
      
      <div v-if="isLoading" class="loading-wrapper">
        <div class="loading-dots">
          <span></span><span></span><span></span>
        </div>
        <div class="loading-text">가이드를 열심히 탐색 중입니다...</div>
      </div>
    </div>

    <form @submit.prevent="handleSend" class="input-form">
      <input
        v-model="userInput"
        type="text"
        placeholder="어디로 갈까요? (예: 유성구 맛집)"
        :disabled="isLoading"
        ref="inputRef"
      />
      <button type="submit" :disabled="isLoading || !userInput.trim()">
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

// 8가지 카테고리 데이터 로드
import rawSightseeing from '../../data/대전_충청권_관광지.json';
import rawLeports from '../../data/대전_충청권_레포츠.json';
import rawCulture from '../../data/대전_충청권_문화시설.json';
import rawShopping from '../../data/대전_충청권_쇼핑.json';
import rawAccommodation from '../../data/대전_충청권_숙박.json';
import rawCourse from '../../data/대전_충청권_여행코스.json';
import rawRestaurant from '../../data/대전_충청권_음식점.json';
import rawFestival from '../../data/대전_충청권_축제공연행사.json';

const modelName = import.meta.env.VITE_OPENAI_MODEL || 'gpt-5-mini';

// 💡 [개선] 8가지 JSON 내부의 모든 장소 데이터를 key-value Map으로 로드하여, O(1)의 속도로 즉각 이미지를 매핑해올 수 있게 세팅합니다.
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

// 레이아웃 모드 제어 상태값
const isFloating = ref(false); 
const isOpen = ref(false);     
const isMobile = ref(false);

const chatWindowRef = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);

// 💡 [핵심 교정] 마크다운 변환 전, GPT가 생성한 안전한 고유 [이미지: ID] 태그를 
// 실제 깨짐이 불가능한 로컬 메모리 상의 원본 썸네일 이미지 주소 태그(<img>)로 치환해 출력합니다.
const renderMarkdown = (text: string) => {
  if (!text) return '';
  
  let processedText = text;
  
  // 정규식으로 [이미지: 고유ID] 패턴 감지
  const imageTagRegex = /\[이미지:\s*(\d+)\]/g;
  
  processedText = processedText.replace(imageTagRegex, (match, contentId) => {
    const realImgUrl = imageLookupMap.get(contentId);
    if (realImgUrl) {
      // 💡 마크다운 이미지 문법 대신 정밀 제어가 가능한 html <img> 태그로 직접 렌더링
      return `<img src="${realImgUrl}" alt="가이드 이미지" class="safe-render-img" />`;
    }
    return ''; // 이미지 주소가 데이터셋에 없으면 출력 생략
  });

  return marked(processedText);
};

// 레이아웃 스위칭 함수
const toggleLayoutMode = () => {
  isFloating.value = !isFloating.value;
  if (isFloating.value) {
    isOpen.value = true;
  }
  nextTick(() => {
    scrollToBottom();
    inputRef.value?.focus();
  });
};

// 플로팅 닫기/열기 토글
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
   1. 기본 컨테이너 스타일 (정적 고정형 모드)
   ========================================================================== */
.chatbot-main-container {
  max-width: 650px;
  margin: 20px auto;
  background-color: #ffffff;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
}

/* ==========================================================================
   2. 플로팅 활성화 시 레이아웃 변환 클래스 (.is-floating)
   ========================================================================== */
.chatbot-main-container.is-floating {
  position: fixed;
  bottom: 30px;
  right: 30px;
  width: 380px;
  height: 600px;
  max-height: 80vh;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 16px;
  z-index: 1001;
  animation: slideIn 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
}

@keyframes slideIn {
  from { transform: translateY(30px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

/* 플로팅 모드 활성화 버튼 (Trigger) */
.chatbot-floating-trigger {
  position: fixed;
  bottom: 30px;
  right: 30px;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(118, 75, 162, 0.35);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  z-index: 1000;
}

.chatbot-floating-trigger:hover {
  transform: translateY(-5px) scale(1.05);
  box-shadow: 0 12px 28px rgba(118, 75, 162, 0.5);
}

.trigger-icon {
  font-size: 1.8rem;
  line-height: 1;
}

.trigger-badge {
  font-size: 0.65rem;
  font-weight: 800;
  background: rgba(255, 255, 255, 0.2);
  padding: 1px 6px;
  border-radius: 8px;
  margin-top: 2px;
}

.pulse-ring {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 2px solid rgba(118, 75, 162, 0.5);
  animation: pulse 2s infinite;
  pointer-events: none;
  z-index: -1;
}

@keyframes pulse {
  0% { transform: scale(1); opacity: 1; }
  100% { transform: scale(1.4); opacity: 0; }
}

/* ==========================================================================
   3. 세부 공통 UI 스타일들
   ========================================================================== */
/* 헤더 */
.widget-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 14px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  user-select: none;
}

.header-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-dot {
  width: 8px;
  height: 8px;
  background-color: #4ade80;
  border-radius: 50%;
  animation: blink 1.5s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.header-info h3 {
  font-size: 0.95rem;
  font-weight: 700;
  margin: 0;
}

.model-tag {
  font-size: 0.65rem;
  background: rgba(255, 255, 255, 0.15);
  padding: 2px 6px;
  border-radius: 4px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.action-btn {
  background: none;
  border: none;
  color: white;
  font-size: 1.1rem;
  cursor: pointer;
  width: 28px;
  height: 28px;
  border-radius: 6px;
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

/* 모드 전환 버튼 (고정/팝업) */
.toggle-mode-btn {
  font-size: 0.75rem !important;
  font-weight: 700;
  border: 1px solid rgba(255, 255, 255, 0.3) !important;
  padding: 2px 8px !important;
  width: auto !important;
  height: auto !important;
  border-radius: 12px !important;
  background-color: rgba(255, 255, 255, 0.1) !important;
}

.toggle-mode-btn:hover {
  background-color: rgba(255, 255, 255, 0.25) !important;
}

.close-btn {
  font-size: 0.95rem;
}

/* 가이드 인트로 및 추천 칩스 */
.widget-intro {
  padding: 15px;
  background: #f8fafc;
  border-bottom: 1px solid #edf2f7;
}

.intro-desc {
  font-size: 0.8rem;
  color: #64748b;
  margin: 0 0 10px;
  line-height: 1.4;
}

.quick-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-chips button {
  font-size: 0.75rem;
  background: white;
  border: 1px solid #e2e8f0;
  padding: 5px 12px;
  border-radius: 20px;
  color: #475569;
  cursor: pointer;
  transition: all 0.2s;
}

.quick-chips button:hover {
  border-color: #667eea;
  color: #667eea;
  background-color: #f1f5f9;
}

/* 대화 창 */
.chat-window {
  flex: 1;
  height: 450px; 
  overflow-y: auto;
  padding: 15px;
  background-color: #fafafa;
  display: flex;
  flex-direction: column;
  gap: 15px;
  border-bottom: 1px solid #eee;
}

.chatbot-main-container.is-floating .chat-window {
  height: auto !important;
}

.message {
  display: flex;
  flex-direction: column;
  max-width: 85%;
  animation: fadeIn 0.25s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}

.message.user {
  align-self: flex-end;
}

.message.assistant {
  align-self: flex-start;
}

.msg-sender {
  font-size: 0.75rem;
  font-weight: 700;
  color: #64748b;
  margin-bottom: 4px;
  padding-left: 4px;
}

.message.user .msg-sender {
  text-align: right;
  padding-right: 4px;
}

/* 말풍선 박스 가로 풀-너비 고정 */
.message-content {
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 0.9rem;
  line-height: 1.5;
  box-shadow: 0 1px 2px rgba(0,0,0,0.03);
  
  display: flex;
  flex-direction: column;
  width: 100%;             
  max-width: 100%;         
  box-sizing: border-box;
  overflow: hidden;        
}

.message.user .message-content {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-bottom-right-radius: 2px;
}

.message.assistant .message-content {
  background: white;
  color: #1e293b;
  border-bottom-left-radius: 2px;
  border: 1px solid rgba(0, 0, 0, 0.05);
}

.welcome-msg .message-content {
  background: #eff6ff !important;
  border: 1px solid #bfdbfe !important;
  color: #1e3a8a !important;
}

/* 로딩 상태 */
.loading-wrapper {
  align-self: flex-start;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 5px;
}

.loading-dots {
  display: flex;
  gap: 4px;
}

.loading-dots span {
  width: 6px;
  height: 6px;
  background-color: #764ba2;
  border-radius: 50%;
  display: inline-block;
  animation: bounce 1.4s infinite ease-in-out both;
}

.loading-dots span:nth-child(1) { animation-delay: -0.32s; }
.loading-dots span:nth-child(2) { animation-delay: -0.16s; }

@keyframes bounce {
  0%, 80%, 100% { transform: scale(0); }
  40% { transform: scale(1.0); }
}

.loading-text {
  font-size: 0.75rem;
  color: #94a3b8;
  font-style: italic;
}

/* 에러 배너 */
.error-banner {
  color: #ef4444;
  background: #fef2f2;
  border-bottom: 1px solid #fee2e2;
  padding: 8px 15px;
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
}

/* 입력 폼 */
.input-form {
  padding: 12px;
  background-color: white;
  display: flex;
  gap: 8px;
  align-items: center;
}

.input-form input {
  flex: 1;
  padding: 10px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 24px;
  outline: none;
  font-size: 0.85rem;
  background-color: #f8fafc;
  transition: all 0.2s;
}

.input-form input:focus {
  border-color: #764ba2;
  background-color: white;
  box-shadow: 0 0 0 3px rgba(118, 75, 162, 0.15);
}

.input-form button {
  width: 36px;
  height: 36px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s, opacity 0.2s;
}

.input-form button:hover:not(:disabled) {
  transform: scale(1.05);
}

.input-form button:disabled {
  background: #cbd5e1;
  cursor: not-allowed;
}

.send-icon {
  width: 16px;
  height: 16px;
}

/* 마크다운 미디어 스타일링 */
.message-content :deep(.markdown-body) {
  width: 100%;
  box-sizing: border-box;
  font-size: 0.85rem;
  line-height: 1.5;
}
/* 💡 [최종 해결] 이미지가 작든 크든 무조건 메시지창(말풍선) 가로 길이에 100% 칼같이 맞춤 */
.message-content :deep(img.safe-render-img),
.message-content :deep(.markdown-body img) {
  display: block !important;
  box-sizing: border-box !important;
  
  /* 👈 [핵심] 이미지가 말풍선 가로 폭(100%)을 완전히 다 차지하도록 강제 확장/축소합니다. */
  width: 100% !important;           
  max-width: 100% !important;       
  
  /* 👈 세로는 절대 자르지 않고(No Crop), 100%로 맞춰진 가로 길이에 따라 원본 비율대로 늘어납니다. */
  height: auto !important;          
  max-height: none !important;      
  
  /* 👈 왜곡이나 잘림 현상을 완전 방지합니다. */
  object-fit: fill !important;      
  
  /* 👈 말풍선 시작점(왼쪽)과 정렬을 맞춰 어색한 여백을 없앱니다. */
  margin: 12px 0 4px 0 !important;  
  
  border-radius: 6px !important;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06) !important;
  border: 1px solid rgba(0, 0, 0, 0.08) !important;
  transition: transform 0.2s ease-in-out !important;
}

/* 마우스를 올렸을 때의 스케일 인터랙션 */
.message-content :deep(img.safe-render-img:hover),
.message-content :deep(.markdown-body img:hover) {
  transform: scale(1.005) !important;
  cursor: zoom-in !important;
}

.message-content :deep(.markdown-body ul) {
  padding-left: 15px;
  margin: 4px 0;
}

/* ==========================================================================
   4. 모바일 전체화면 (isFloating 모드 활성화 및 모바일 디바이스인 경우만)
   ========================================================================== */
.chatbot-main-container.is-mobile-fullscreen {
  bottom: 0;
  right: 0;
  width: 100% !important;
  height: 100% !important;
  max-height: 100vh !important;
  border-radius: 0 !important;
  border: none !important;
}

@media (max-width: 480px) {
  .chatbot-floating-trigger {
    bottom: 20px;
    right: 20px;
  }
}
</style>