<script setup lang="ts">
import { ref } from 'vue'

const isOpen = ref(false)
</script>

<template>
  <!-- 플로팅 버튼 (닫혀있을 때) -->
  <button v-if="!isOpen" class="floating-btn" @click="isOpen = true">
    💬 대전 여행 챗봇
  </button>

  <!-- 챗봇 윈도우 (열려있을 때) -->
  <div v-else class="chat-widget-wrapper">
    <div class="chat-header">
      <span>대전·충청 통합 가이드</span>
      <button @click="isOpen = false">✕</button>
    </div>
    
    <!-- 기존 챗봇 내용 (messages, input 등) 주입 -->
    <div class="chat-body">
      <!-- 여기서 위에서 만든 챗봇 컴포넌트 로직을 재사용하거나 여기에 직접 구현 -->
      <slot />
    </div>
  </div>
</template>

<style scoped>
/* 플로팅 버튼 */
.floating-btn {
  position: fixed;
  bottom: 20px;
  right: 20px;
  padding: 15px 25px;
  background: #007bff;
  color: white;
  border-radius: 50px;
  border: none;
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  cursor: pointer;
  z-index: 1000;
}

/* 챗봇 윈도우 */
.chat-widget-wrapper {
  position: fixed;
  bottom: 80px;
  right: 20px;
  width: 380px;
  height: 600px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.2);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  z-index: 1000;
}

/* 모바일 반응형 처리 */
@media (max-width: 480px) {
  .chat-widget-wrapper {
    width: 95vw;
    height: 80vh;
    right: 2.5vw;
    bottom: 10px;
  }
}
</style>