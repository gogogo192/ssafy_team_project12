<template>
  <div class="chatbot-container">
    <h2>🤖 지역 관광 안내 챗봇</h2>

    <div v-if="errorMessage" class="error-banner">
      {{ errorMessage }}
    </div>

    <div class="chat-window">
      <div 
        v-for="(msg, index) in messages" 
        :key="index" 
        :class="['message', msg.role]"
      >
        <template v-if="msg.role !== 'system'">
          <strong>{{ msg.role === 'user' ? '👤 나' : '🤖 AI' }}:</strong>
          <p>{{ msg.content }}</p>
        </template>
      </div>
      <div v-if="isLoading" class="loading">AI가 생각 중입니다...</div>
    </div>

    <form @submit.prevent="handleSend" class="input-form">
      <input 
        v-model="userInput" 
        type="text" 
        placeholder="관광지나 맛집을 물어보세요!"
        :disabled="isLoading"
      />
      <button type="submit" :disabled="isLoading || !userInput.trim()">전송</button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
// 💡 useChatbot 함수가 있는 파일 경로를 정확히 적어주세요.
import { useChatbot } from '../composables/userChatbot.ts'; 

// 예시 데이터 (실제 데이터 객체로 매핑해서 사용하세요)
const sampleLocalData = {
  attractions: [{ name: '해운대 해수욕장', location: '부산' }],
  festivals: [{ name: '불꽃축제', date: '10월' }],
  restaurants: [{ name: '소문난 국밥', menu: '돼지국밥' }],
  communityPosts: []
};

const { messages, isLoading, errorMessage, sendMessage } = useChatbot(sampleLocalData);
const userInput = ref('');

const handleSend = async () => {
  if (!userInput.value.trim()) return;
  const textToSend = userInput.value;
  userInput.value = '';
  await sendMessage(textToSend);
};
</script>

<style scoped>
.chatbot-container { max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #ccc; border-radius: 8px; font-family: sans-serif; }
.chat-window { height: 400px; overflow-y: auto; border: 1px solid #eee; padding: 10px; margin-bottom: 10px; display: flex; flex-direction: column; gap: 10px; }
.message { padding: 10px; border-radius: 6px; max-width: 80%; }
.message.user { background-color: #e3f2fd; align-self: flex-end; }
.message.assistant { background-color: #f5f5f5; align-self: flex-start; }
.error-banner { color: red; background: #ffebee; padding: 10px; margin-bottom: 10px; border-radius: 4px; }
.input-form { display: flex; gap: 8px; }
.input-form input { flex: 1; padding: 8px; border: 1px solid #ccc; border-radius: 4px; }
.input-form button { padding: 8px 16px; background-color: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; }
.input-form button:disabled { background-color: #ccc; cursor: not-allowed; }
.loading { font-size: 0.9rem; color: #666; font-style: italic; }
</style>