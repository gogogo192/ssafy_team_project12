<template>
  <div class="chatbot-container">
    <h2>🤖 대전·충청권 통합 안심 가이드 챗봇 ({{ modelName }})</h2>
    <p class="intro">
      대전·충청권의 <strong>맛집, 관광지, 문화시설, 레포츠, 축제, 숙박, 쇼핑, 여행코스</strong> 정보를 기반으로 똑똑하게 안내해 드립니다.
    </p>

    <div v-if="errorMessage" class="error-banner">
      {{ errorMessage }}
    </div>

    <div class="chat-window">
      <div v-for="(msg, index) in messages" :key="index" :class="['message', msg.role]">
        <template v-if="msg.role !== 'system'">
          <strong>{{ msg.role === 'user' ? '👤 나' : '🤖 AI' }}:</strong>
          <div 
            class="message-content markdown-body" 
            v-html="renderMarkdown(msg.content)"
          ></div>
        </template>
      </div>
      <div v-if="isLoading" class="loading">AI가 열심히 분석하고 있습니다...</div>
    </div>

    <form @submit.prevent="handleSend" class="input-form">
      <input
        v-model="userInput"
        type="text"
        placeholder="어디로 갈까요? (예: 유성구 근처 가볼 만한 관광지나 맛집 코스 짜줘)"
        :disabled="isLoading"
      />
      <button type="submit" :disabled="isLoading || !userInput.trim()">전송</button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useChatbot } from '../composables/userChatbot.ts'; 
import { marked } from 'marked'; // 💡 마크다운 변환 라이브러리 추가

// 8가지 카테고리 JSON 원본 데이터 로드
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

// 💡 [추가] 마크다운 문자열을 HTML로 안전하게 변환해주는 헬퍼 함수
const renderMarkdown = (text: string) => {
  if (!text) return '';
  return marked(text);
};

const handleSend = async () => {
  if (!userInput.value.trim()) return;

  const textToSend = userInput.value;
  userInput.value = '';

  await sendMessage(textToSend);
};
</script>

<style scoped>
/* 기존 스타일 유지하되, 이미지 스타일 가다듬기 */
.chatbot-container {
  max-width: 650px;
  margin: 20px auto;
  padding: 20px;
  border: 1px solid #ccc;
  border-radius: 8px;
  font-family: sans-serif;
  background-color: #fff;
}
.intro {
  margin: 0 0 16px;
  font-size: 0.95rem;
  color: #555;
  line-height: 1.5;
}
.chat-window {
  height: 450px;
  overflow-y: auto;
  border: 1px solid #eee;
  padding: 10px;
  margin-bottom: 15px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background-color: #fafafa;
  border-radius: 6px;
}
.message {
  padding: 10px;
  border-radius: 6px;
  max-width: 85%;
  text-align: left;
  line-height: 1.4;
}
.message.user {
  background-color: #e3f2fd;
  align-self: flex-end;
}
.message.assistant {
  background-color: #f5f5f5;
  align-self: flex-start;
}

/* 💡 [수정] 마크다운 내부 요소와 이미지 크기 조절 스타일 추가 */
.message-content {
  margin: 5px 0 0;
}
:deep(.markdown-body) {
  font-size: 0.95rem;
  line-height: 1.6;
}
:deep(.markdown-body img) {
  max-width: 100%;
  height: auto;
  border-radius: 6px;
  margin-top: 8px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.1);
}
:deep(.markdown-body ul) {
  padding-left: 20px;
  margin: 8px 0;
}
:deep(.markdown-body li) {
  margin-bottom: 6px;
}
:deep(.markdown-body h3) {
  margin-top: 15px;
  margin-bottom: 8px;
  font-size: 1.1rem;
}

.error-banner {
  color: red;
  background: #ffebee;
  padding: 10px;
  margin-bottom: 10px;
  border-radius: 4px;
  text-align: left;
}
.input-form {
  display: flex;
  gap: 8px;
}
.input-form input {
  flex: 1;
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  outline: none;
}
.input-form button {
  padding: 8px 16px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 600;
}
.input-form button:disabled {
  background-color: #ccc;
}
.loading {
  font-size: 0.9rem;
  color: #666;
  font-style: italic;
  text-align: left;
}
</style>