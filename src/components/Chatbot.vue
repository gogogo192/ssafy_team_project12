<template>
  <div class="chatbot-container">
    <h2>🤖 대전·충청권 맛집 안내 챗봇 ({{ modelName }})</h2>
    <p class="intro">
      질문하면 로컬 JSON 데이터를 기반으로 답변하며, 시스템에 설정된 OpenAI API를 통해 스마트하게 추천을 제공합니다.
    </p>

    <div v-if="errorMessage" class="error-banner">
      {{ errorMessage }}
    </div>

    <div class="chat-window">
      <div v-for="(msg, index) in messages" :key="index" :class="['message', msg.role]">
        <template v-if="msg.role !== 'system'">
          <strong>{{ msg.role === 'user' ? '👤 나' : '🤖 AI' }}:</strong>
          <p class="message-content">{{ msg.content }}</p>
        </template>
      </div>
      <div v-if="isLoading" class="loading">AI가 답변을 생각 중입니다...</div>
    </div>

    <form @submit.prevent="handleSend" class="input-form">
      <input
        v-model="userInput"
        type="text"
        placeholder="맛있는 가게나 음식을 물어보세요! (예: 칼국수 집 추천해줘)"
        :disabled="isLoading"
      />
      <button type="submit" :disabled="isLoading || !userInput.trim()">전송</button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useChatbot } from '../composables/userChatbot.ts'; 

// 💡 메인 폴더의 data 폴더 내에 있는 맛집 JSON 데이터 직접 import
import rawRestaurantData from '../../data/대전_충청권_음식점.json';

// 사용 중인 모델명 표시용 (디버깅 지원)
const modelName = import.meta.env.VITE_OPENAI_MODEL || 'gpt-5-mini';

// 💡 수입한 JSON 데이터를 챗봇 훅 규격인 { datasets: [...] } 형태로 가공하여 반응형 변수로 감싸기
const localData = ref({
  datasets: [rawRestaurantData]
});

// 💡 반응형 구조가 보장된 상태로 훅에 주입합니다.
const { messages, isLoading, errorMessage, sendMessage } = useChatbot(localData);
const userInput = ref('');

const handleSend = async () => {
  if (!userInput.value.trim()) return;

  const textToSend = userInput.value;
  userInput.value = '';

  await sendMessage(textToSend);
};
</script>

<style scoped>
.chatbot-container {
  max-width: 600px;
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
  height: 400px;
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
  max-width: 80%;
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

.message-content {
  white-space: pre-wrap; /* 줄바꿈 및 마크다운 줄바꿈 규칙 지원 */
  margin: 5px 0 0;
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

.input-form input:focus {
  border-color: #007bff;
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
  cursor: not-allowed;
}

.loading {
  font-size: 0.9rem;
  color: #666;
  font-style: italic;
  text-align: left;
}
</style>