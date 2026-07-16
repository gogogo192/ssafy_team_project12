<script setup lang="ts">
import { ref, onMounted } from 'vue';
import ListView from './components/ListView.vue';
import DetailView from './components/DetailView.vue';
import CreateEditView from './components/CreateEditView.vue';
import { storageService } from './utils/storage';
import type { PageType } from './types/index';
import TourismView from './views/TourismView.vue';

// 1. 임포트하는 컴포넌트 이름을 Chatbot으로 통일합니다.
// (만약 실제 파일명이 ChatbotView.vue라면 아래 주석처럼 변경해 주세요)
// import Chatbot from './components/ChatbotView.vue';
import Chatbot from './components/Chatbot.vue';

const currentPage = ref<PageType>('list');
const selectedPostId = ref<string | null>(null);
const editPostId = ref<string | null>(null);

// 게시글 작성 페이지로 이동
const goToCreate = () => {
  currentPage.value = 'create';
  editPostId.value = null;
};

// 게시글 상세 페이지로 이동
const goToDetail = (postId: string) => {
  selectedPostId.value = postId;
  currentPage.value = 'detail';
};

// 게시글 수정 페이지로 이동
const goToEdit = (postId: string) => {
  editPostId.value = postId;
  currentPage.value = 'edit';
};

// 목록 페이지로 돌아가기
const goToList = () => {
  currentPage.value = 'list';
  selectedPostId.value = null;
  editPostId.value = null;
};

// 초기화 (테스트용)
onMounted(() => {
  const posts = storageService.getAllPosts();
  if (posts.length === 0) {
    storageService.initializeSampleData();
  }
});
</script>


<template>
    <div class="site-root">
    <!-- 대전마실 관광 화면 -->
    <TourismView />

    <!-- LocalHub 게시판 -->
    <section id="community-board">
  <div id="app" class="app-container">
    <header class="app-header">
      <div class="header-content">
        <h1 @click="goToList" class="logo">📋 LocalHub 게시판</h1>
      </div>
    </header>

    <main class="app-main">
      <ListView
        v-if="currentPage === 'list'"
        @view-detail="goToDetail"
        @create-post="goToCreate"
      />

      <DetailView
        v-if="currentPage === 'detail' && selectedPostId"
        :post-id="selectedPostId"
        @back="goToList"
        @edit="goToEdit"
      />

      <CreateEditView
        v-if="currentPage === 'create'"
        mode="create"
        @save="goToList"
        @cancel="goToList"
      />

      <CreateEditView
        v-if="currentPage === 'edit' && editPostId"
        mode="edit"
        :post-id="editPostId"
        @save="goToList"
        @cancel="goToList"
      />

      <hr class="section-divider" />
      <Chatbot />
    </main>
  </div>
  </section>
  </div>
</template>


<style scoped>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.app-container {
  min-height: 100vh;
  background-color: #f8fafc;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 1.5rem 1rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.header-content {
  max-width: 900px;
  margin: 0 auto;
  display: flex;
  align-items: center;
}

.logo {
  font-size: 1.8rem;
  cursor: pointer;
  transition: transform 0.2s;
  font-weight: 800;
  letter-spacing: -0.5px;
}

.logo:hover {
  transform: scale(1.02);
}

.app-main {
  max-width: 900px;
  margin: 0 auto;
  padding: 2rem 1rem;
}

@media (max-width: 768px) {
  .app-main {
    padding: 1rem;
  }

  .logo {
    font-size: 1.4rem;
  }
}

.section-divider {
  margin: 3rem 0;
  border: 0;
  height: 1px;
  background: #e2e8f0;
}
</style>
