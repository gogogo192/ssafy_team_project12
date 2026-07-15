<script setup lang="ts">
// 💡 작성한 Chatbot.vue 컴포넌트를 가져옵니다. 
// (파일 위치에 따라 경로를 '../components/Chatbot.vue' 등으로 맞춰야 할 수도 있습니다)
import Chatbot from './components/Chatbot.vue';
</script>

<template>
  <main class="app-container">
    <header class="app-header">
      <h1>🎉 You did it!</h1>
      <p>
        Visit <a href="https://vuejs.org/" target="_blank" rel="noopener">vuejs.org</a> to read the documentation
      </p>
    </header>

    <hr class="divider" />

    <section class="chatbot-section">
      <Chatbot />
    </section>
  </main>
</template>

<style scoped>
/* 화면 중앙 정렬 및 가독성을 위한 간단한 스타일 */
.app-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 2rem;
  font-family: Arial, sans-serif;
}

.app-header {
  text-align: center;
  margin-bottom: 2rem;
}

.app-header h1 {
  color: #42b883; /* Vue 공식 시그니처 초록색 */
}

.divider {
  border: 0;
  height: 1px;
  background: #e0e0e0;
  margin: 2rem 0;
}

.chatbot-section {
  display: flex;
  justify-content: center;
}
</style>