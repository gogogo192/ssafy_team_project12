<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { storageService } from '../utils/storage';
import Pagination from './Pagination.vue';
import type { Post } from '../types/index';

const emit = defineEmits<{
  'view-detail': [postId: string];
  'create-post': [];
}>();

const currentPage = ref(1);
const searchKeyword = ref('');
const itemsPerPage = 10;

const allPosts = computed(() => {
  if (!searchKeyword.value.trim()) {
    return storageService.getAllPosts();
  }
  return storageService.searchPosts(searchKeyword.value);
});

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  return {
    posts: allPosts.value.slice(start, end),
    total: allPosts.value.length
  };
});

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const handleSearch = () => {
  currentPage.value = 1;
};

const handlePageChange = (page: number) => {
  currentPage.value = page;
};

const viewDetail = (postId: string) => {
  emit('view-detail', postId);
};

const createPost = () => {
  emit('create-post');
};

onMounted(() => {
  // 페이지 로드 시 첫 번째 게시글 선택
  currentPage.value = 1;
});
</script>

<template>
  <div class="list-view">
    <!-- 검색 & 작성 버튼 영역 -->
    <div class="list-header">
      <div class="search-box">
        <input
          v-model="searchKeyword"
          type="text"
          placeholder="제목이나 내용으로 검색..."
          class="search-input"
          @keyup.enter="handleSearch"
        />
        <button class="search-btn" @click="handleSearch">🔍 검색</button>
      </div>
      <button class="create-btn" @click="createPost">✏️ 새 글 작성</button>
    </div>

    <!-- 게시글 목록 -->
    <div class="posts-container">
      <div v-if="paginatedData.posts.length === 0" class="empty-state">
        <p>게시글이 없습니다.</p>
      </div>

      <div v-else class="posts-list">
        <article
          v-for="post in paginatedData.posts"
          :key="post.id"
          class="post-item"
          @click="viewDetail(post.id)"
        >
          <div class="post-info">
            <h3 class="post-title">{{ post.title }}</h3>
            <p class="post-preview">{{ post.content.substring(0, 80) }}...</p>
          </div>

          <div class="post-meta">
            <span class="post-date">{{ formatDate(post.createdAt) }}</span>
            <div class="post-stats">
              <span class="stat">👁️ {{ post.views }}</span>
              <span class="stat">❤️ {{ post.likes }}</span>
            </div>
          </div>
        </article>
      </div>
    </div>

    <!-- 페이지네이션 -->
    <Pagination
      :current-page="currentPage"
      :total-items="paginatedData.total"
      :items-per-page="itemsPerPage"
      @update:page="handlePageChange"
    />
  </div>
</template>

<style scoped>
.list-view {
  animation: fadeIn 0.3s ease-in;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.list-header {
  display: flex;
  gap: 1rem;
  margin-bottom: 2rem;
  flex-wrap: wrap;
  align-items: center;
}

.search-box {
  display: flex;
  gap: 0.5rem;
  flex: 1;
  min-width: 300px;
}

.search-input {
  flex: 1;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 0.95rem;
}

.search-input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.1);
}

.search-btn,
.create-btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.2s;
}

.search-btn {
  background: #f0f0f0;
  color: #333;
}

.search-btn:hover {
  background: #e0e0e0;
}

.create-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  white-space: nowrap;
}

.create-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.posts-container {
  min-height: 400px;
}

.empty-state {
  text-align: center;
  padding: 3rem;
  color: #999;
}

.posts-list {
  display: grid;
  gap: 1rem;
}

.post-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  cursor: pointer;
  transition: all 0.2s;
}

.post-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.post-info {
  flex: 1;
}

.post-title {
  margin-bottom: 0.5rem;
  color: #333;
  font-size: 1.1rem;
}

.post-preview {
  color: #666;
  font-size: 0.9rem;
  line-height: 1.4;
}

.post-meta {
  text-align: right;
  min-width: 200px;
  margin-left: 1rem;
}

.post-date {
  display: block;
  color: #999;
  font-size: 0.85rem;
  margin-bottom: 0.5rem;
}

.post-stats {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
}

.stat {
  font-size: 0.9rem;
  color: #666;
}

@media (max-width: 768px) {
  .list-header {
    flex-direction: column;
  }

  .search-box {
    min-width: 100%;
  }

  .post-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .post-meta {
    text-align: left;
    margin-left: 0;
    margin-top: 1rem;
    min-width: auto;
  }

  .post-stats {
    justify-content: flex-start;
  }
}
</style>