<template>
  <!-- 💡 기존처럼 게시판 하단에 고정되어 배치되는 컨테이너 -->
  <div class="chatbot-static-container">
    
    <!-- 헤더 영역 -->
    <header class="widget-header">
      <div class="header-info">
        <span class="status-dot"></span>
        <h3>🤖 대전·충청권 통합 안심 가이드 챗봇</h3>
        <span class="model-tag">{{ modelName }}</span>
      </div>
      <div class="header-actions">
        <!-- 💡 히스토리 초기화 (대화방 비우기) 버튼 -->
        <button 
          class="action-btn" 
          @click="clearHistory" 
          title="대화 초기화"
          :disabled="messages.length === 0"
        >
          🧹
        </button>
      </div>
    </header>

    <!-- 소개/인트로 가이드 (첫 대화가 시작되면 스크롤 확보를 위해 사라짐) -->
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

    <!-- 에러 표시 배너 -->
    <div v-if="errorMessage" class="error-banner">
      {{ errorMessage }}
    </div>

    <!-- 챗 히스토리 윈도우 (기존 450px 높이 유지) -->
    <div class="chat-window" ref="chatWindowRef">
      <!-- 웰컴 메시지 -->
      <div class="message assistant welcome-msg" v-if="messages.length === 0">
        <div class="msg-sender">🤖 AI 가이드</div>
        <div class="message-content">어서오세요! 대전·충청권의 어디로 떠나고 싶으신가요? 편하게 물어보세요!</div>
      </div>

      <!-- 정렬된 대화 메시지 목록 -->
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
      
      <!-- 로딩 상태 표시 -->
      <div v-if="isLoading" class="loading-wrapper">
        <div class="loading-dots">
          <span></span><span></span><span></span>
        </div>
        <div class="loading-text">가이드를 열심히 탐색 중입니다...</div>
      </div>
    </div>

    <!-- 입력 폼 영역 -->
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
import { ref, watch, nextTick } from 'vue';
import { useChatbot } from '../composables/userChatbot.ts'; 
import { marked } from 'marked';

// 데이터 로드
import rawSightseeing from '../../data/대전_충청권_관광지.json';
import rawLeports from '../../data/대전_충청권_레포츠.json';
import rawCulture from '../../data/대전_충청권_문화시설.json';
import rawShopping from '../../data/대전_충청권_쇼핑.json';
import rawAccommodation from '../../data/대전_충청권_숙박.json';
import rawCourse from '../../data/대전_충청권_여행코스.json';
import rawRestaurant from '../../data/대전_충청권_음식점.json';
import rawFestival from '../../data/대전_충청권_축제공연행사.json';

const modelName = import.meta.env.VITE_OPENAI_MODEL || 'gpt-5-mini';

const localData = ref({
  datasets: [
    rawSightseeing,
    rawLeports,
    rawCulture,
    rawShopping,
    rawAccommodation,
    rawCourse,
    rawRestaurant,
    rawFestival
  ]
});

const { messages, isLoading, errorMessage, sendMessage } = useChatbot(localData);
const userInput = ref('');

const chatWindowRef = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);

// 마크다운 렌더러
const renderMarkdown = (text: string) => {
  if (!text) return '';
  return marked(text);
};

// 히스토리 초기화 (대화 비우기)
const clearHistory = () => {
  if (confirm('대화 기록을 모두 삭제하고 초기화할까요?')) {
    messages.value = [];
  }
};

// 추천어 칩 클릭 시 입력창에 주입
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

// 스크롤 하단 자동 고정
const scrollToBottom = () => {
  if (chatWindowRef.value) {
    chatWindowRef.value.scrollTop = chatWindowRef.value.scrollHeight;
  }
};

// 메시지가 추가되거나 로딩 상태가 바뀔 때 스크롤 최하단 이동
watch([messages, isLoading], () => {
  nextTick(() => {
    scrollToBottom();
  });
}, { deep: true });
</script>

<style scoped>
/* ==========================================================================
   1. 정적 인라인 컨테이너 스타일 (게시판 하단 고정형)
   ========================================================================== */
.chatbot-static-container {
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
}

/* 헤더 */
.widget-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 14px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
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

/* 대화 창 (기존 450px 높이 사양 고수) */
.chat-window {
  height: 450px;
  overflow-y: auto;
  padding: 15px;
  background-color: #fafafa;
  display: flex;
  flex-direction: column;
  gap: 15px;
  border-bottom: 1px solid #eee;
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

.message-content {
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 0.9rem;
  line-height: 1.5;
  box-shadow: 0 1px 2px rgba(0,0,0,0.03);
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

/* 마크다운 이미지/리스트 컴팩트 가시화 */
.message-content :deep(.markdown-body) {
  font-size: 0.85rem;
  line-height: 1.5;
}

.message-content :deep(.markdown-body img) {
  max-width: 100%;
  height: auto;
  border-radius: 6px;
  margin-top: 6px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.message-content :deep(.markdown-body ul) {
  padding-left: 15px;
  margin: 4px 0;
}
</style>