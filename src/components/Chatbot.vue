<template>
  <div class="chatbot-container">
    <h2>🤖 대전·충청권 관광 안내 챗봇</h2>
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
          <p>{{ msg.content }}</p>
        </template>
      </div>
      <div v-if="isLoading" class="loading">AI가 생각 중입니다...</div>
    </div>

    <form @submit.prevent="handleSend" class="input-form">
      <input
        v-model="userInput"
        type="text"
        placeholder="관광지, 맛집, 축제, 장소명을 물어보세요!"
        :disabled="isLoading"
      />
      <button type="submit" :disabled="isLoading || !userInput.trim()">전송</button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useChatbot } from '../composables/userChatbot.ts';

type TourApiDataset = {
  region: string;
  contentType: string;
  contentTypeId: string | number;
  total: number;
  items: Array<Record<string, any>>;
};

// 1. 빌드 타임에 JSON 모듈 가져오기
const datasetModules = import.meta.glob('../../data/*.json', { eager: true }) as Record<
  string,
  TourApiDataset | { default?: TourApiDataset }
>;

// 2. 데이터를 안전하게 파싱하여 구조화 (computed로 감싸 변경 감지가 가능하게 처리)
const localData = computed(() => {
  const datasets = Object.values(datasetModules)
    .map((module) => {
      if ('default' in module && module.default) {
        return module.default;
      }
      return module as TourApiDataset;
    })
    .filter((dataset): dataset is TourApiDataset => Boolean(dataset) && Array.isArray(dataset.items));

  return { datasets };
});

// 3. 데이터의 반응형을 유지하기 위해 훅에 전달
const { messages, isLoading, errorMessage, sendMessage } = useChatbot(() => localData.value);
const userInput = ref('');

// 4. .env 파일에 등록된 값을 바로 읽어서 호출에 사용
const handleSend = async () => {
  if (!userInput.value.trim()) return;

  const textToSend = userInput.value;
  userInput.value = '';

  // 쳇봇 자체에서는 인자를 넘기지 않고 sendMessage 내부에서 환경 변수를 탐색하도록 맡깁니다.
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