<script setup lang="ts">
import { ref, onMounted } from 'vue';
import ListView from './components/ListView.vue';
import DetailView from './components/DetailView.vue';
import CreateEditView from './components/CreateEditView.vue';
import { storageService } from './utils/storage';
import type { PageType } from './types/index';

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
  <div id="app" class="app-container">
    <header class="app-header">
      <h1 @click="goToList" class="logo">📋 게시판</h1>
    </header>

    <main class="app-main">
      <!-- 목록 페이지 -->
      <ListView
        v-if="currentPage === 'list'"
        @view-detail="goToDetail"
        @create-post="goToCreate"
      />

      <!-- 상세 페이지 -->
      <DetailView
        v-if="currentPage === 'detail' && selectedPostId"
        :post-id="selectedPostId"
        @back="goToList"
        @edit="goToEdit"
      />

      <!-- 작성 페이지 -->
      <CreateEditView
        v-if="currentPage === 'create'"
        mode="create"
        @save="goToList"
        @cancel="goToList"
      />

      <!-- 수정 페이지 -->
      <CreateEditView
        v-if="currentPage === 'edit' && editPostId"
        mode="edit"
        :post-id="editPostId"
        @save="goToList"
        @cancel="goToList"
      />
    </main>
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
  background-color: #f5f5f5;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.logo {
  font-size: 1.8rem;
  cursor: pointer;
  transition: transform 0.2s;
}

.logo:hover {
  transform: scale(1.05);
}

.app-main {
  max-width: 1200px;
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
</style>